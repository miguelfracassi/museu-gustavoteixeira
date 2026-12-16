import { createHash, timingSafeEqual } from "node:crypto";

// Só o hash do código de cinco dígitos fica aqui (conferido no servidor, nunca vai ao navegador).
const CODIGO_HASH = "d8b776672064474841e199f1bd3e20bc5bae604a57968329cc7796bb8bb4fe85";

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
  const { code } = request.body || {};
  if (!codigoCerto(code)) {
    registrarErro(ip);
    return response.status(401).json({ error: "Código incorreto." });
  }
  tentativas.delete(ip);
  return response.status(200).json({ ok: true });
}
