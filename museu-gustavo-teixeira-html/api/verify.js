import { authenticate } from "./_auth.js";

export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });
  const { email, password } = request.body || {};
  const usuario = await authenticate(email, password);
  if (!usuario) return response.status(401).json({ error: "Senha incorreta." });
  return response.status(200).json({
    ok: true,
    role: usuario.role,
    nome: usuario.nome,
    email: usuario.email,
    admin_geral: usuario.admin_geral === true,
    permissoes: usuario.permissoes || []
  });
}
