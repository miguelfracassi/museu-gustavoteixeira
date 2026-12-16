import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { ADMIN_EMAIL_PADRAO, SECRETARIA_EMAIL_PADRAO, saveResetPassword } from "./_auth.js";

// Só o hash do código de três dígitos fica aqui (conferido no servidor, nunca vai ao navegador).
const CODIGO_HASH = "9e6a72557ada15d02001f024f43f06edc4a31437e0e1bb3eeac36ca2d0c4fda7";
const EMAILS_PERMITIDOS = [ADMIN_EMAIL_PADRAO, SECRETARIA_EMAIL_PADRAO];

// Limite simples de tentativas erradas por IP (em memória).
const tentativas = new Map();
function bloqueado(ip) {
  const registro = tentativas.get(ip);
  return Boolean(registro && registro.count >= 10 && Date.now() - registro.first < 15 * 60 * 1000);
}
function registrarErro(ip) {
  const agora = Date.now();
  const registro = tentativas.get(ip);
  if (!registro || agora - registro.first >= 15 * 60 * 1000) tentativas.set(ip, { count: 1, first: agora });
  else registro.count += 1;
}

function codigoCerto(codigo) {
  const hash = createHash("sha256").update(String(codigo || "")).digest("hex");
  const a = Buffer.from(hash);
  const b = Buffer.from(CODIGO_HASH);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });
  const ip = String(request.headers["x-forwarded-for"] || "local").split(",")[0].trim();
  if (bloqueado(ip)) {
    return response.status(429).json({ error: "Muitas tentativas. Aguarde alguns minutos e tente de novo." });
  }
  const { action, code, email, password, confirm } = request.body || {};
  if (!codigoCerto(code)) {
    registrarErro(ip);
    return response.status(401).json({ error: "Código incorreto." });
  }
  if (action === "verify") return response.status(200).json({ ok: true });
  if (action !== "reset") return response.status(400).json({ error: "Ação inválida." });

  const mail = String(email || "").trim().toLowerCase();
  if (!EMAILS_PERMITIDOS.includes(mail)) {
    return response.status(400).json({ error: "Este acesso não pode ser resetado aqui." });
  }
  if (!password || String(password).length < 6) {
    return response.status(400).json({ error: "A nova senha precisa ter pelo menos 6 caracteres." });
  }
  if (password !== confirm) {
    return response.status(400).json({ error: "As senhas não conferem." });
  }
  try {
    const salt = randomBytes(16).toString("hex");
    const hash = "scrypt$" + salt + "$" + scryptSync(String(password), salt, 64).toString("hex");
    const updatedAt = await saveResetPassword(mail, hash);
    tentativas.delete(ip);
    return response.status(200).json({ ok: true, email: mail, updated_at: updatedAt });
  } catch (error) {
    return response.status(500).json({ error: error.message || "Erro ao resetar a senha." });
  }
}
