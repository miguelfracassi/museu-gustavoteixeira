import { timingSafeEqual, scryptSync, randomBytes, createHmac } from "node:crypto";

// Senhas resetadas em /password-reset ficam com hash scrypt no Supabase,
// na tabela noticias com este slug reservado (nunca aparece em público:
// a API de conteúdo filtra este slug e o data.js o trata como reservado).
export const SENHAS_SLUG = "senhas-funcionarios";
// Acessos criados em /acesso/painel ficam em outro slug reservado da mesma
// tabela: JSON { acessos: true, usuarios: [...] } com hash scrypt por usuário.
// Também nunca sai na API pública de conteúdo.
export const ACESSOS_SLUG = "acessos-funcionarios";
export const ADMIN_EMAIL_PADRAO = "museugustavoteixeira@saopedro.sp.gov.br";
export const SECRETARIA_EMAIL_PADRAO = "sso.secretaria@gt.com";

// Todas as permissões que um acesso pode ter. O front (app.js) tem a mesma
// lista com os rótulos; aqui é a lista que o servidor aceita/valida.
export const PERMISSOES = [
  "noticias.criar", "noticias.editar", "noticias.excluir",
  "agendamentos.ver", "agendamentos.gerenciar",
  "contatos.ver", "contatos.gerenciar",
  "publicacoes.criar", "publicacoes.gerenciar",
  "exposicoes.criar", "exposicoes.gerenciar",
  "atividades.criar", "atividades.gerenciar",
  "oficinas.criar", "oficinas.gerenciar",
  "fotos-usuarios.gerenciar",
  "galeria.publicar", "galeria.gerenciar",
  "conteudos.gerenciar",
  "historias.gerenciar",
  "popups.criar", "popups.gerenciar",
  "acessos.criar", "acessos.gerenciar"
];

export function sanitizePermissoes(lista) {
  if (!Array.isArray(lista)) return [];
  return PERMISSOES.filter((permissao) => lista.includes(permissao));
}

// Quem gerencia também pode ver (agendamentos/contatos).
export function temPermissao(usuario, permissao) {
  if (!usuario) return false;
  if (usuario.admin_geral) return true;
  const permissoes = usuario.permissoes || [];
  if (permissoes.includes(permissao)) return true;
  if (permissao.endsWith(".ver")) {
    return permissoes.includes(permissao.replace(/\.ver$/, ".gerenciar"));
  }
  return false;
}

function safeEqual(a, b) {
  if (!a || !b) return false;
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { url, key, configured: Boolean(url && key) };
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return "scrypt$" + salt + "$" + scryptSync(String(password), salt, 64).toString("hex");
}

export function verifyScrypt(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  try {
    const calc = scryptSync(String(password || ""), parts[1], 64);
    const expected = Buffer.from(parts[2], "hex");
    return calc.length === expected.length && timingSafeEqual(calc, expected);
  } catch {
    return false;
  }
}

// Lê um registro reservado (JSON no description) da tabela noticias.
export async function readReservedJson(slug) {
  const { url, key, configured } = supabase();
  if (!configured) return null;
  try {
    const result = await fetch(`${url}/rest/v1/noticias?slug=eq.${slug}&select=description`, {
      headers: { Authorization: `Bearer ${key}`, apikey: key }
    });
    if (!result.ok) return null;
    const rows = await result.json();
    if (!rows?.length) return null;
    const parsed = JSON.parse(rows[0].description || "null");
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

// Salva um registro reservado sem upsert ?on_conflict=slug (a tabela pode não
// ter unique no slug): consulta primeiro; existe, PATCH; não existe, POST.
export async function saveReservedJson(slug, title, dados) {
  const { url, key, configured } = supabase();
  if (!configured) throw new Error("Supabase não configurado.");
  const headers = {
    Authorization: `Bearer ${key}`,
    apikey: key,
    "Content-Type": "application/json",
    Prefer: "return=minimal"
  };
  const payload = {
    slug,
    title,
    description: JSON.stringify(dados),
    image_url: "",
    photos: [],
    author: ""
  };
  const busca = await fetch(`${url}/rest/v1/noticias?slug=eq.${slug}&select=slug`, {
    headers: { Authorization: `Bearer ${key}`, apikey: key }
  });
  if (!busca.ok) throw new Error("Não foi possível salvar. Tente de novo.");
  const existentes = await busca.json().catch(() => []);
  const existe = Array.isArray(existentes) && existentes.length > 0;
  const result = existe
    ? await fetch(`${url}/rest/v1/noticias?slug=eq.${slug}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(payload)
      })
    : await fetch(`${url}/rest/v1/noticias`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
  if (!result.ok) throw new Error("Não foi possível salvar. Tente de novo.");
}

// Retorna { email: { hash, updated_at } } ou {} se não houver reset salvo.
export async function readResetPasswords() {
  const parsed = await readReservedJson(SENHAS_SLUG);
  return parsed && !Array.isArray(parsed) ? parsed : {};
}

export async function saveResetPassword(email, hash) {
  const atual = await readResetPasswords();
  atual[email] = { hash, updated_at: new Date().toISOString() };
  try {
    await saveReservedJson(SENHAS_SLUG, "Senhas dos funcionários", atual);
  } catch {
    throw new Error("Não foi possível salvar a nova senha. Tente de novo.");
  }
  return atual[email].updated_at;
}

// Acessos criados no painel: [{ id, nome, email, hash, ativo, admin_geral,
// permissoes, criado_em, atualizado_em }]. Sem registro salvo = nenhum.
export async function readAcessos() {
  const parsed = await readReservedJson(ACESSOS_SLUG);
  const lista = Array.isArray(parsed) ? parsed : parsed?.usuarios;
  if (!Array.isArray(lista)) return [];
  return lista.filter((usuario) => usuario && usuario.id && usuario.email).map((usuario) => ({
    id: String(usuario.id),
    nome: String(usuario.nome || ""),
    email: String(usuario.email).trim().toLowerCase(),
    hash: String(usuario.hash || ""),
    ativo: usuario.ativo !== false,
    admin_geral: usuario.admin_geral === true,
    permissoes: sanitizePermissoes(usuario.permissoes),
    criado_em: usuario.criado_em || "",
    atualizado_em: usuario.atualizado_em || ""
  }));
}

export async function saveAcessos(usuarios) {
  await saveReservedJson(ACESSOS_SLUG, "Acessos dos funcionários", {
    acessos: true,
    usuarios
  });
}

// Versão do acesso que pode sair na API (nunca com o hash da senha).
export function acessoPublico(usuario) {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    ativo: usuario.ativo !== false,
    admin_geral: usuario.admin_geral === true,
    permissoes: sanitizePermissoes(usuario.permissoes),
    criado_em: usuario.criado_em || "",
    atualizado_em: usuario.atualizado_em || ""
  };
}

function accounts() {
  return [
    {
      role: "admin",
      nome: "Funcionário",
      email: (process.env.ADMIN_EMAIL || ADMIN_EMAIL_PADRAO).trim().toLowerCase(),
      envPassword: process.env.ADMIN_PASSWORD,
      admin_geral: true,
      permissoes: [...PERMISSOES]
    },
    {
      role: "secretaria",
      nome: "Secretária GT",
      email: (process.env.SECRETARIA_EMAIL || SECRETARIA_EMAIL_PADRAO).trim().toLowerCase(),
      envPassword: process.env.SECRETARIA_PASSWORD,
      admin_geral: false,
      permissoes: ["agendamentos.ver", "contatos.ver"]
    }
  ];
}

export function emailsReservados() {
  return accounts().map((account) => account.email);
}

// Se houver senha resetada salva para o acesso, só ela vale;
// senão, vale a variável da Vercel.
function passwordMatches(account, password, resets) {
  const reset = resets[account.email];
  if (reset?.hash) return verifyScrypt(password, reset.hash);
  return safeEqual(password, account.envPassword);
}

function usuarioDaConta(account) {
  return {
    id: account.role,
    role: account.role,
    nome: account.nome,
    email: account.email,
    admin_geral: account.admin_geral,
    permissoes: [...account.permissoes]
  };
}

// Autentica email+senha: contas das variáveis (admin/secretária) ou acesso
// criado no painel (só se estiver ativo). Retorna o usuário com permissões
// ou null. Nunca retorna hash/senha.
export async function matchCredentials(email, password) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized || !password) return null;
  const account = accounts().find((item) => item.email === normalized);
  if (account) {
    const resets = await readResetPasswords();
    if (!passwordMatches(account, password, resets)) return null;
    return usuarioDaConta(account);
  }
  const usuarios = await readAcessos();
  const usuario = usuarios.find((item) => item.email === normalized);
  if (!usuario || usuario.ativo === false) return null;
  if (!verifyScrypt(password, usuario.hash)) return null;
  return {
    id: usuario.id,
    role: "funcionario",
    nome: usuario.nome || "Funcionário",
    email: usuario.email,
    admin_geral: usuario.admin_geral === true,
    permissoes: usuario.admin_geral ? [...PERMISSOES] : sanitizePermissoes(usuario.permissoes)
  };
}

// Compatibilidade: pedidos antigos só com a senha (sem email) só valem para
// as contas das variáveis. Acesso criado sempre precisa de email+senha.
export async function authenticate(email, password) {
  if (email) return matchCredentials(email, password);
  if (!password) return null;
  const resets = await readResetPasswords();
  for (const account of accounts()) {
    if (passwordMatches(account, password, resets)) return usuarioDaConta(account);
  }
  return null;
}

export async function roleForPassword(password) {
  const usuario = await authenticate("", password);
  return usuario ? usuario.role : null;
}

// Token assinado (HMAC) pra lembranças de login (REP e SSO). Segredo vem de
// variável de ambiente existente; nunca fica escrito no código.
function tokenSecret() {
  return process.env.REP_TOKEN_SECRET || process.env.ADMIN_PASSWORD || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}
export function assinarToken(dados, validadeSegundos) {
  const payload = { ...dados, exp: Math.floor(Date.now() / 1000) + validadeSegundos };
  const corpo = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const assinatura = createHmac("sha256", tokenSecret()).update(corpo).digest("base64url");
  return corpo + "." + assinatura;
}
export function verificarToken(token) {
  const [corpo, assinatura] = String(token || "").split(".");
  if (!corpo || !assinatura || !tokenSecret()) return null;
  const esperada = createHmac("sha256", tokenSecret()).update(corpo).digest("base64url");
  const a = Buffer.from(assinatura), b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(corpo, "base64url").toString());
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}
