/* ==========================================================
   CONFIGURAÇÃO DO BANCO DE DADOS (Supabase)
   ----------------------------------------------------------
   Deixe em branco para usar o modo LOCAL (matérias salvas só
   neste navegador).

   Para colocar o site no ar com banco de dados, siga o passo a
   passo em supabase/LEIAME.md e cole aqui os dois valores que
   aparecem em: Supabase > Project Settings > API.

   A "anon public key" é pública por natureza e pode ficar neste
   arquivo. NUNCA coloque aqui a "service_role key".
   ========================================================== */
window.PORTAL_CONFIG = {
  supabaseUrl: 'https://gkoqxsbzlwnfwsepbkuf.supabase.co/rest/v1/',      // ex.: 'https://abcdefgh.supabase.co'
  supabaseAnonKey: 'sb_publishable_8QTf4Ydg3F0WrIlVFM7u0w_h6b_f_TO',  // ex.: 'eyJhbGciOiJIUzI1NiIsInR5cCI6...'
};
