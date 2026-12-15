import { adminConfigured, roleForPassword } from "./_auth.js";

export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });
  const { password } = request.body || {};
  if (!adminConfigured() && !process.env.SECRETARIA_PASSWORD) {
    return response.status(503).json({ error: "ADMIN_PASSWORD não configurada." });
  }
  const role = roleForPassword(password);
  if (!role) return response.status(401).json({ error: "Senha incorreta." });
  return response.status(200).json({ ok: true, role, nome: role === "secretaria" ? "Secretária GT" : "Funcionário" });
}
