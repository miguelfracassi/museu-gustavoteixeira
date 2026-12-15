export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });
  const { password } = request.body || {};
  if (!process.env.ADMIN_PASSWORD) return response.status(503).json({ error: "ADMIN_PASSWORD não configurada." });
  if (!password || password !== process.env.ADMIN_PASSWORD) return response.status(401).json({ error: "Senha incorreta." });
  return response.status(200).json({ ok: true });
}
