import { timingSafeEqual, scryptSync } from "node:crypto";

// Senhas resetadas em /password-reset ficam com hash scrypt no Supabase,
// na tabela noticias com este slug reservado (nunca aparece em público:
// a API de conteúdo filtra este slug e o data.js o trata como reservado).
export const SENHAS_SLUG = "senhas-funcionarios";
export const ADMIN_EMAIL_PADRAO = "museugustavoteixeira@saopedro.sp.gov.br";
export const SECRETARIA_EMAIL_PADRAO = "sso.secretaria@gt.com";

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

// Retorna { email: { hash, updated_at } } ou {} se não houver reset salvo.
export async function readResetPasswords() {
  const { url, key, configured } = supabase();
  if (!configured) return {};
  try {
    const result = await fetch(`${url}/rest/v1/noticias?slug=eq.${SENHAS_SLUG}&select=description`, {
      headers: { Authorization: `Bearer ${key}`, apikey: key }
    });
    if (!result.ok) return {};
    const rows = await result.json();
    const parsed = JSON.parse(rows?.[0]?.description || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveResetPassword(email, hash) {
  const { url, key, configured } = supabase();
  if (!configured) throw new Error("Supabase não configurado.");
  const atual = await readResetPasswords();
  atual[email] = { hash, updated_at: new Date().toISOString() };
  const headers = {
    Authorization: `Bearer ${key}`,
    apikey: key,
    "Content-Type": "application/json",
    Prefer: "return=minimal"
  };
  const payload = {
    slug: SENHAS_SLUG,
    title: "Senhas dos funcionários",
    description: JSON.stringify(atual),
    image_url: "",
    photos: [],
    author: ""
  };
  // Sem upsert ?on_conflict=slug: se a tabela não tiver unique no slug,
  // o PostgREST recusa. Consulta primeiro: existe, PATCH; não existe, POST.
  const busca = await fetch(`${url}/rest/v1/noticias?slug=eq.${SENHAS_SLUG}&select=slug`, {
    headers: { Authorization: `Bearer ${key}`, apikey: key }
  });
  if (!busca.ok) throw new Error("Não foi possível salvar a nova senha. Tente de novo.");
  const existentes = await busca.json().catch(() => []);
  const existe = Array.isArray(existentes) && existentes.length > 0;
  const result = existe
    ? await fetch(`${url}/rest/v1/noticias?slug=eq.${SENHAS_SLUG}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(payload)
      })
    : await fetch(`${url}/rest/v1/noticias`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
  if (!result.ok) throw new Error("Não foi possível salvar a nova senha. Tente de novo.");
  return atual[email].updated_at;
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

function accounts() {
  return [
    {
      role: "admin",
      nome: "Funcionário",
      email: (process.env.ADMIN_EMAIL || ADMIN_EMAIL_PADRAO).trim().toLowerCase(),
      envPassword: process.env.ADMIN_PASSWORD
    },
    {
      role: "secretaria",
      nome: "Secretária GT",
      email: (process.env.SECRETARIA_EMAIL || SECRETARIA_EMAIL_PADRAO).trim().toLowerCase(),
      envPassword: process.env.SECRETARIA_PASSWORD
    }
  ];
}

// Se houver senha resetada salva para o acesso, só ela vale;
// senão, vale a variável da Vercel.
function passwordMatches(account, password, resets) {
  const reset = resets[account.email];
  if (reset?.hash) return verifyScrypt(password, reset.hash);
  return safeEqual(password, account.envPassword);
}

export async function matchCredentials(email, password) {
  const normalized = String(email || "").trim().toLowerCase();
  const account = accounts().find((item) => item.email === normalized);
  if (!account) return null;
  const resets = await readResetPasswords();
  return passwordMatches(account, password, resets)
    ? { role: account.role, nome: account.nome }
    : null;
}

export async function roleForPassword(password) {
  if (!password) return null;
  const resets = await readResetPasswords();
  for (const account of accounts()) {
    if (passwordMatches(account, password, resets)) return account.role;
  }
  return null;
}
