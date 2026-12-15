export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });
  const { email, password } = request.body || {};
  const adminEmail = (process.env.ADMIN_EMAIL || "museugustavoteixeira@saopedro.sp.gov.br").toLowerCase();
  if (!process.env.ADMIN_PASSWORD) {
    return response.status(503).json({ error: "Login ainda não configurado na Vercel (ADMIN_PASSWORD)." });
  }
  if (!email || email.trim().toLowerCase() !== adminEmail || password !== process.env.ADMIN_PASSWORD) {
    return response.status(401).json({ error: "E-mail ou senha incorretos." });
  }
  return response.status(200).json({ ok: true });
}
