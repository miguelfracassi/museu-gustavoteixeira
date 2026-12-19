import { matchCredentials } from "./_auth.js";

export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });
  const { email, password } = request.body || {};
  const match = await matchCredentials(email, password);
  if (!match) return response.status(401).json({ error: "E-mail ou senha incorretos." });
  return response.status(200).json({
    ok: true,
    role: match.role,
    nome: match.nome,
    email: match.email,
    admin_geral: match.admin_geral === true,
    permissoes: match.permissoes || []
  });
}
