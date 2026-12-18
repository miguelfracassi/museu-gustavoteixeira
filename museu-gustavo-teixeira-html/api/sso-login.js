import crypto from "node:crypto";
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
  return res.status(200).json({ ok: true, usuario: String(usuario).trim().toLowerCase(), role: u.role, nome: u.nome });
}
