// ============================================================
// Hat Trick — Redator IA (Supabase Edge Function)
//
// Duas ações, chamadas pelo painel (admin.html):
//   { acao: "pautas",  foco?: string }              → pautas de esporte do dia
//   { acao: "materia", pauta?: {...}, tema?: string } → matéria pronta para publicar
//
// A chave do Claude fica SÓ aqui, no segredo ANTHROPIC_API_KEY do Supabase.
// Só usuários logados que estão na tabela "editores" conseguem chamar.
// ============================================================
import Anthropic from "npm:@anthropic-ai/sdk@1.21.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.1";

const MODELO = "claude-opus-5-5";

const CATEGORIAS = ["brasileirao", "selecao", "mercado", "copas", "mundo", "mais-esportes", "resenha"];
const NOMES_CATEGORIAS =
  "brasileirao (Brasileirão), selecao (Seleção), mercado (Mercado da bola), " +
  "copas (Libertadores, Sul-Americana, Copa do Brasil e estaduais), mundo (futebol internacional), " +
  "mais-esportes (vôlei, basquete, F1, MMA, tênis etc.), resenha (curiosidades, bastidores, humor)";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ---------- Instruções fixas (iguais em toda chamada: aproveitam o cache) ----------
const SISTEMA = `Você é o redator-chefe de esporte do portal brasileiro "Hat Trick", focado em futebol.
Escreve em português do Brasil, com linguagem clara, direta e jornalística, sem firula.

Regras de apuração, que valem sempre:
- Use a busca na web para checar os fatos. Prefira veículos esportivos sérios e fontes oficiais (clubes, federações, CBF, Conmebol, Fifa).
- Nunca invente fatos, números, placares, datas, declarações ou nomes. Se algo não estiver confirmado nas fontes, não afirme; diga que é especulação e de quem é a informação.
- Citações entre aspas só quando estiverem nas fontes, com o autor identificado.
- Escreva um texto original: não copie frases das fontes, reescreva com suas palavras e atribua a informação ("segundo o clube", "de acordo com o ge").
- Notícias de hoje e de ontem têm prioridade. Descarte o que for velho.`;

// ---------- Ferramentas que a IA usa para entregar o resultado ----------
const FONTES_SCHEMA = {
  type: "array",
  description: "Fontes consultadas (as que sustentam a informação)",
  items: {
    type: "object",
    properties: { titulo: { type: "string" }, url: { type: "string" } },
    required: ["titulo", "url"],
    additionalProperties: false,
  },
};

const ENTREGAR_PAUTAS: Anthropic.Beta.BetaTool = {
  name: "entregar_pautas",
  description: "Entrega a lista final de pautas do dia. Chame uma única vez, no fim da apuração.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      pautas: {
        type: "array",
        items: {
          type: "object",
          properties: {
            titulo: { type: "string", description: "Título provisório da pauta, curto e informativo" },
            resumo: { type: "string", description: "2 ou 3 frases com o que aconteceu e por que importa" },
            angulo: { type: "string", description: "Sugestão de abordagem para a matéria" },
            categoria: { type: "string", enum: CATEGORIAS },
            relevancia: { type: "string", enum: ["alta", "media", "baixa"] },
            fontes: FONTES_SCHEMA,
          },
          required: ["titulo", "resumo", "angulo", "categoria", "relevancia", "fontes"],
          additionalProperties: false,
        },
      },
    },
    required: ["pautas"],
    additionalProperties: false,
  },
};

const ENTREGAR_MATERIA: Anthropic.Beta.BetaTool = {
  name: "entregar_materia",
  description: "Entrega a matéria final, pronta para publicar. Chame uma única vez, no fim.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      titulo: { type: "string", description: "Título da matéria (até ~90 caracteres)" },
      subtitulo: { type: "string", description: "Linha fina, uma frase que complementa o título" },
      categoria: { type: "string", enum: CATEGORIAS },
      tags: { type: "array", items: { type: "string" }, description: "3 a 6 tags (clubes, competições, atletas)" },
      conteudo_html: {
        type: "string",
        description: "Corpo em HTML simples: <p>, <h2>, <blockquote>, <ul>, <li>, <strong>, <em>. Sem <h1>, sem título repetido, sem imagens.",
      },
      fontes: FONTES_SCHEMA,
    },
    required: ["titulo", "subtitulo", "categoria", "tags", "conteudo_html", "fontes"],
    additionalProperties: false,
  },
};

type Pauta = { titulo?: string; resumo?: string; angulo?: string; categoria?: string; fontes?: { titulo: string; url: string }[] };

// ---------- Utilitários ----------
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const hoje = () =>
  new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long", year: "numeric" });

const texto = (v: unknown, max: number) => String(v ?? "").slice(0, max).trim();

// Roda a conversa até a IA chamar a ferramenta de entrega (ou desistir).
async function executar(
  client: Anthropic,
  pedido: string,
  ferramenta: Anthropic.Beta.BetaTool,
  maxBuscas: number,
): Promise<Record<string, unknown>> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: pedido }];
  const tools: Anthropic.Beta.BetaToolUnion[] = [
    { type: "web_search_20260318", name: "web_search", max_uses: maxBuscas, user_location: { type: "approximate", country: "BR", timezone: "America/Sao_Paulo" } },
    ferramenta,
  ];

  for (let volta = 0; volta < 6; volta++) {
    const r = await client.beta.messages.create({
      model: MODELO,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // se o modelo recusar, o próprio servidor tenta outro modelo
      output_config: { effort: "medium" },
      cache_control: { type: "ephemeral" },
      system: SISTEMA,
      tools,
      messages,
    });

    const entrega = r.content.find(
      (b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use" && b.name === ferramenta.name,
    );
    if (entrega) return entrega.input as Record<string, unknown>;

    if (r.stop_reason === "refusal") throw new Error("A IA recusou este pedido. Tente outro tema.");
    if (r.stop_reason === "max_tokens") throw new Error("A resposta ficou longa demais. Tente de novo.");

    messages.push({ role: "assistant", content: r.content });
    if (r.stop_reason === "pause_turn") continue; // busca longa: o servidor continua de onde parou

    // Terminou sem entregar: pede a entrega explicitamente
    messages.push({ role: "user", content: `Agora chame a ferramenta ${ferramenta.name} com o resultado final.` });
  }
  throw new Error("A IA não concluiu a tarefa. Tente de novo.");
}

// ---------- Ações ----------
async function buscarPautas(client: Anthropic, foco: string) {
  const pedido = `Hoje é ${hoje()}.
Levante as 6 a 8 pautas mais importantes do esporte de hoje para o Hat Trick, com prioridade para o futebol brasileiro (Brasileirão, Seleção, mercado da bola, Libertadores e Copa do Brasil) e espaço para futebol internacional e outros esportes quando houver assunto forte.
${foco ? `Foco pedido pelo editor: ${foco}. Dê prioridade a esse assunto.\n` : ""}Categorias possíveis: ${NOMES_CATEGORIAS}.
Para cada pauta, informe as fontes que encontrou. No fim, chame entregar_pautas.`;
  const r = await executar(client, pedido, ENTREGAR_PAUTAS, 6);
  return { pautas: Array.isArray(r.pautas) ? r.pautas : [] };
}

async function escreverMateria(client: Anthropic, pauta: Pauta | null, tema: string) {
  const base = pauta
    ? `Pauta: ${texto(pauta.titulo, 300)}
Resumo: ${texto(pauta.resumo, 1200)}
Ângulo sugerido: ${texto(pauta.angulo, 600)}
Fontes já levantadas:
${(pauta.fontes ?? []).slice(0, 8).map((f) => `- ${texto(f.titulo, 200)}: ${texto(f.url, 500)}`).join("\n")}`
    : `Tema pedido pelo editor: ${tema}`;

  const pedido = `Hoje é ${hoje()}.
${base}

Apure de novo na web os fatos mais recentes e escreva a matéria completa para o Hat Trick:
- Título forte e fiel aos fatos, linha fina complementar.
- Lide (primeiro parágrafo) respondendo o essencial: o quê, quem, quando, onde e por quê.
- De 4 a 8 parágrafos, com intertítulos <h2> se o texto for longo. Contexto: tabela, números, próximos jogos.
- Atribua as informações às fontes no texto.
- Categoria entre: ${NOMES_CATEGORIAS}.
No fim, chame entregar_materia.`;
  return await executar(client, pedido, ENTREGAR_MATERIA, 5);
}

// ---------- Servidor ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resposta({ erro: "Use POST." }, 405);

  try {
    // 1) Quem está chamando é editor?
    const auth = req.headers.get("Authorization") ?? "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
      auth: { persistSession: false },
    });
    const { data: ehEditor, error: erroEditor } = await sb.rpc("eh_editor");
    if (erroEditor) return resposta({ erro: "Não foi possível verificar seu acesso: " + erroEditor.message }, 401);
    if (!ehEditor) return resposta({ erro: 'Sem permissão. Seu e-mail precisa estar na tabela "editores".' }, 403);

    // 2) Chave do Claude configurada?
    if (!Deno.env.get("ANTHROPIC_API_KEY")) {
      return resposta({ erro: "Falta configurar o segredo ANTHROPIC_API_KEY nas Edge Functions do Supabase." }, 500);
    }
    const client = new Anthropic({ timeout: 140_000, maxRetries: 1 });

    // 3) Ação pedida
    const corpo = await req.json().catch(() => ({}));
    if (corpo.acao === "pautas") {
      return resposta(await buscarPautas(client, texto(corpo.foco, 200)));
    }
    if (corpo.acao === "materia") {
      const tema = texto(corpo.tema, 500);
      const pauta = corpo.pauta && typeof corpo.pauta === "object" ? (corpo.pauta as Pauta) : null;
      if (!pauta && !tema) return resposta({ erro: "Informe uma pauta ou um tema." }, 400);
      return resposta({ materia: await escreverMateria(client, pauta, tema) });
    }
    return resposta({ erro: 'Ação inválida. Use "pautas" ou "materia".' }, 400);
  } catch (e) {
    console.error(e);
    let msg = e instanceof Error ? e.message : String(e);
    if (e instanceof Anthropic.AuthenticationError) msg = "Chave do Claude (ANTHROPIC_API_KEY) inválida.";
    else if (e instanceof Anthropic.PermissionDeniedError) msg = "A chave do Claude não tem permissão. Confira créditos e limites no Console da Anthropic.";
    else if (e instanceof Anthropic.RateLimitError) msg = "Limite de uso do Claude atingido. Espere um pouco e tente de novo.";
    else if (e instanceof Anthropic.APIConnectionTimeoutError) msg = "A IA demorou demais para responder. Tente de novo.";
    else if (e instanceof Anthropic.APIError) msg = `Erro na API do Claude (${e.status}): ${e.message}`;
    return resposta({ erro: msg }, 502);
  }
});
