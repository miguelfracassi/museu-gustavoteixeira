# Site do Museu Municipal Gustavo Teixeira — versão HTML

Versão com páginas `.html`, para hospedar na Vercel com banco de dados e imagens no Supabase.

## Páginas

- `index.html` — página inicial
- `exposicoes.html` — lista de exposições
- `exposicao.html?slug=nome-da-exposicao` — página de uma exposição
- `atividades-culturais.html`
- `atividade-cultural.html?slug=...`
- `oficinas.html`
- `oficina.html?slug=...`
- `noticias.html`
- `noticia.html?slug=...`
- `registrar-exposicao.html`
- `registrar-atividade-cultural.html`
- `registrar-oficinas.html`
- `publicar-noticia.html`
- `bemvindo-funcionario.html` — login do funcionário (e-mail e senha)
- `painel-funcionario.html` — cadastrar, editar e excluir conteúdo

Arquivos principais: `style.css` (visual), `data.js` (conteúdo inicial e leitura do banco) e `app.js` (menu, rodapé, carrossel, páginas e formulários).

## Como colocar no ar

1. Crie um projeto no Supabase.
2. No Supabase, abra **SQL Editor**, cole o conteúdo de `supabase/schema.sql` e execute.
3. Suba esta pasta para um repositório no GitHub.
4. Importe o repositório na Vercel.
5. Na Vercel, em **Settings > Environment Variables**, cadastre:
   - `ADMIN_EMAIL` — e-mail do funcionário.
   - `ADMIN_PASSWORD` — a senha do funcionário.
   - `NEXT_PUBLIC_SUPABASE_URL` — URL do projeto Supabase.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — chave pública/anon do Supabase.
   - `SUPABASE_SERVICE_ROLE_KEY` — chave secreta do Supabase. Nunca coloque essa chave no navegador ou em código público.
   - `SUPABASE_STORAGE_BUCKET` — `museum-media`.
6. Faça o deploy na Vercel.

O e-mail e a senha não ficam escritos nos arquivos HTML/JS. Quem confere o login é a função `api/login.js`, rodando no servidor da Vercel. As páginas de cadastro redirecionam para `bemvindo-funcionario.html` quando não há login.

Para testar o login no computador, use `npx vercel dev` (o Live Server não roda as funções da pasta `api/`).

Sem o Supabase configurado, cadastros de teste ficam salvos apenas no navegador de quem cadastrou. Com o Supabase configurado, exposições, atividades, oficinas, notícias e fotos ficam publicados para todo mundo.
