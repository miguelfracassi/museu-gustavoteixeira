import { timingSafeEqual } from "node:crypto";

function safeEqual(a, b) {
  if (!a || !b) return false;
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function matchCredentials(email, password) {
  const normalized = String(email || "").trim().toLowerCase();
  const adminEmail = (process.env.ADMIN_EMAIL || "museugustavoteixeira@saopedro.sp.gov.br").toLowerCase();
  if (normalized === adminEmail && safeEqual(password, process.env.ADMIN_PASSWORD)) {
    return { role: "admin", nome: "Funcionário" };
  }
  const secretariaEmail = (process.env.SECRETARIA_EMAIL || "").trim().toLowerCase();
  if (secretariaEmail && normalized === secretariaEmail && safeEqual(password, process.env.SECRETARIA_PASSWORD)) {
    return { role: "secretaria", nome: "Secretária GT" };
  }
  return null;
}

export function roleForPassword(password) {
  if (safeEqual(password, process.env.ADMIN_PASSWORD)) return "admin";
  if (safeEqual(password, process.env.SECRETARIA_PASSWORD)) return "secretaria";
  return null;
}
