# Publicar o site do Museu Gustavo Teixeira

## 1. Criar o banco no Supabase
1. Entre em https://supabase.com e crie uma conta (pode ser com GitHub ou e-mail).
2. Clique em **New project**, nome `museu-gustavo-teixeira`, crie uma senha forte para o banco e guarde.
3. Aguarde o projeto ficar pronto.
4. Abra **SQL Editor**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
5. Em **Project Settings > API**, copie:
   - **Project URL**
   - **anon public** (chave pública)
   - **service_role** (chave secreta: nunca mandar em chat nem colocar no código)

## 2. Publicar na Vercel
1. Entre em https://vercel.com e crie uma conta.
2. **Add New > Project** e importe a pasta/zip deste site (ou conecte o repositório do GitHub).
3. Em **Environment Variables**, cadastre:
   - `ADMIN_EMAIL` = e-mail do funcionário
   - `ADMIN_PASSWORD` = senha do funcionário
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL do Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = chave anon public
   - `SUPABASE_SERVICE_ROLE_KEY` = chave service_role (secreta)
   - `SUPABASE_STORAGE_BUCKET` = `museum-media`
4. Clique em **Deploy** e aguarde o link do site.

## 3. Testar depois de publicar
- Abrir o site no celular e no computador.
- Entrar em **Área do funcionário** com o e-mail e a senha cadastrados na Vercel.
- Cadastrar uma exposição de teste, ver se aparece na página inicial e excluir.
- Enviar um agendamento de grupo e uma mensagem de contato de teste e conferir no painel.
- Ligar o domínio comprado em **Settings > Domains** na Vercel.
