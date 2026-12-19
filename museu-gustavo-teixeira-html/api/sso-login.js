import crypto from "node:crypto";
import { assinarToken } from "./_auth.js";
const USERS = {
  "mig.fracassi": { hash: "cffa9a5cd779e20a38bc94634b64e76054ec90298c5a5c2ecc108dc064330a76", role: "ti", nome: "Miguel Fracassi" },
  "luiz.fernando": { hash: "20fa24e1e256935528372fd3e6aed74acc6bbeb3bb8b2e56732290f1ee746320", role: "museu", nome: "Luiz Fernando" }
};
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  const { usuario, senha } = req.body || {};
  const u = USERS[String(usuario || "").trim().toLowerCase()];
  const hash = crypto.createHash("sha256").update(String(senha || "")).digest("hex");
  if (!u || hash !== u.hash) return res.status(401).json({ ok: false, erro: "Usuário ou senha incorretos." });
  const nomeUsuario = String(usuario).trim().toLowerCase();
  const token = assinarToken({ tipo: "sso", usuario: nomeUsuario, role: u.role, nome: u.nome }, 60 * 60 * 24 * 30);
  return res.status(200).json({ ok: true, usuario: nomeUsuario, role: u.role, nome: u.nome, token });
}
