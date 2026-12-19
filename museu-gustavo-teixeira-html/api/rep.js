import { randomBytes } from "node:crypto";
import { readReservedJson, saveReservedJson, hashPassword, verifyScrypt, assinarToken, verificarToken } from "./_auth.js";

// REP: registro de ponto com código de 4 dígitos + foto do rosto.
// Configuração e registros ficam em slugs reservados da tabela noticias
// (nunca saem na API pública). Códigos só como hash scrypt.
export const REP_CONFIG_SLUG = "rep-config";
export const REP_REGISTROS_SLUG = "rep-registros";
export const TOLERANCIA_MIN = 5;

export const PONTOS = [
  { tipo: "entrada", rotulo: "Ponto de Entrada", cor: "verde" },
  { tipo: "almoco", rotulo: "Ponto de Saída para o Almoço", cor: "vermelho" },
  { tipo: "volta", rotulo: "Ponto de Entrada do Almoço", cor: "verde" },
  { tipo: "saida", rotulo: "Ponto de Saída", cor: "vermelho" }
];

// Seed inicial (só hashes; horários editáveis em /sso/rep/configurar).
const SEED = [
  {
    id: "luiz-fernando", nome: "Luiz Fernando", ativo: true,
    hash: "scrypt$7007aea0fbf29ffae895fec201531a65$0542e6c3b6ef451aa6fb0efebacd6505f87b3550c084412825c58c29caf7f80edf99b703a8bfd1581a6d584bfa57a6db51526f31e18b03d94ba8e3f7f6d5eb3c",
    horarios: { entrada: "09:00", almoco: "12:00", volta: "13:00", saida: "17:00" }
  },
  {
    id: "miguel-fracassi", nome: "Miguel Fracassi", ativo: true,
    hash: "scrypt$c342445d3c3dced50b87e735545234a5$945fb63828014d315288ad271b044ed9909b9e819eadd07f13272b9a492b994e95c62b5d2cd5409872e01ce546bb2e4a35b6b046db89e5847befba7423769e1a",
    horarios: { entrada: "09:00", almoco: "12:00", volta: "13:00", saida: "17:00" }
  }
];

function horarioValido(h) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h || "")); }
function sanitizarFuncionarios(lista) {
  if (!Array.isArray(lista)) return [];
  return lista.filter((f) => f && f.id && f.nome && f.hash).map((f) => ({
    id: String(f.id),
    nome: String(f.nome),
    hash: String(f.hash),
    ativo: f.ativo !== false,
    horarios: {
      entrada: horarioValido(f.horarios?.entrada) ? f.horarios.entrada : "09:00",
      almoco: horarioValido(f.horarios?.almoco) ? f.horarios.almoco : "12:00",
      volta: horarioValido(f.horarios?.volta) ? f.horarios.volta : "13:00",
      saida: horarioValido(f.horarios?.saida) ? f.horarios.saida : "17:00"
    }
  }));
}

export async function lerConfig() {
  const salvo = await readReservedJson(REP_CONFIG_SLUG);
  const lista = sanitizarFuncionarios(salvo?.funcionarios);
  return lista.length ? lista : structuredClone(SEED);
}
async function salvarConfig(funcionarios) {
  await saveReservedJson(REP_CONFIG_SLUG, "REP configuração", { rep: true, funcionarios });
}
export async function lerRegistros() {
  const salvo = await readReservedJson(REP_REGISTROS_SLUG);
  return Array.isArray(salvo?.registros) ? salvo.registros : [];
}
async function salvarRegistros(registros) {
  await saveReservedJson(REP_REGISTROS_SLUG, "REP registros", { rep: true, registros });
}

// Agora em America/Sao_Paulo: { data: "2026-12-19", hora: "14:10:37", minutos }
export function agoraSP(agora = new Date()) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
  }).formatToParts(agora);
  const p = Object.fromEntries(partes.map((x) => [x.type, x.value]));
  const hora = p.hour === "24" ? "00" : p.hour;
  return {
    data: `${p.year}-${p.month}-${p.day}`,
    hora: `${hora}:${p.minute}:${p.second}`,
    minutos: Number(hora) * 60 + Number(p.minute)
  };
}

export function proximoPonto(registrosHoje) {
  const feitos = new Set(registrosHoje.map((r) => r.tipo));
  return PONTOS.find((p) => !feitos.has(p.tipo)) || null;
}

export function calcularAtraso(tipo, previsto, minutosAgora) {
  const [h, m] = String(previsto).split(":").map(Number);
  const diferenca = minutosAgora - (h * 60 + m);
  const contaAtraso = tipo === "entrada" || tipo === "volta";
  const atrasado = contaAtraso && diferenca > TOLERANCIA_MIN;
  return { diferenca_min: diferenca, atrasado, atraso_min: atrasado ? diferenca : 0 };
}

async function uploadFoto(dataUrl) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "museum-media";
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/.exec(dataUrl || "");
  if (!match) throw new Error("Foto inválida. Tire a foto de novo.");
  if (match[2].length > 2_800_000) throw new Error("Foto muito grande. Tire de novo.");
  const ext = match[1] === "jpg" ? "jpeg" : match[1];
  const path = `rep/${Date.now()}-${randomBytes(6).toString("hex")}.${ext === "jpeg" ? "jpg" : ext}`;
  const result = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, apikey: key, "Content-Type": `image/${ext}`, "x-upsert": "false" },
    body: Buffer.from(match[2], "base64")
  });
  if (!result.ok) throw new Error("Não foi possível enviar a foto. Tente de novo.");
  return `${url}/storage/v1/object/public/${bucket}/${path}`;
}

// Rate-limit simples por IP (memória da instância serverless).
const tentativas = new Map();
function muitasTentativas(ip) {
  const agora = Date.now();
  const lista = (tentativas.get(ip) || []).filter((t) => agora - t < 5 * 60 * 1000);
  lista.push(agora);
  tentativas.set(ip, lista);
  return lista.length > 12;
}

function funcionarioDoToken(token, funcionarios) {
  const payload = verificarToken(token);
  if (!payload || payload.tipo !== "rep") return null;
  return funcionarios.find((f) => f.id === payload.funcionario && f.ativo) || null;
}
function ehTI(ssoToken) {
  const payload = verificarToken(ssoToken);
  return Boolean(payload && payload.tipo === "sso" && payload.role === "ti");
}

function estadoDoDia(funcionario, registros, agora = agoraSP()) {
  const hoje = registros.filter((r) => r.funcionario_id === funcionario.id && r.data === agora.data);
  const proximo = proximoPonto(hoje);
  return {
    funcionario: { id: funcionario.id, nome: funcionario.nome },
    data: agora.data,
    horarios: funcionario.horarios,
    tolerancia_min: TOLERANCIA_MIN,
    pontos: PONTOS.map((p) => ({
      ...p,
      previsto: funcionario.horarios[p.tipo],
      registro: hoje.find((r) => r.tipo === p.tipo) || null
    })),
    proximo: proximo ? { ...proximo, previsto: funcionario.horarios[proximo.tipo] } : null
  };
}

export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });
  const { acao } = request.body || {};
  try {
    if (acao === "entrar") {
      const ip = String(request.headers["x-forwarded-for"] || request.socket?.remoteAddress || "sem-ip").split(",")[0].trim();
      if (muitasTentativas(ip)) return response.status(429).json({ error: "Muitas tentativas. Aguarde alguns minutos e tente de novo." });
      const codigo = String(request.body.codigo || "").replace(/\D/g, "");
      if (codigo.length !== 4) return response.status(400).json({ error: "Digite o código de 4 dígitos." });
      const funcionarios = await lerConfig();
      const funcionario = funcionarios.find((f) => f.ativo && verifyScrypt(codigo, f.hash));
      if (!funcionario) return response.status(401).json({ error: "Código incorreto. Confira o código que você recebeu via e-mail." });
      const token = assinarToken({ tipo: "rep", funcionario: funcionario.id }, 60 * 60 * 24 * 365);
      return response.status(200).json({ ok: true, token, nome: funcionario.nome });
    }

    if (acao === "estado" || acao === "registrar") {
      const funcionarios = await lerConfig();
      const funcionario = funcionarioDoToken(request.body.token, funcionarios);
      if (!funcionario) return response.status(401).json({ error: "Sessão expirada. Digite seu código de novo." });
      const registros = await lerRegistros();
      if (acao === "estado") return response.status(200).json({ ok: true, estado: estadoDoDia(funcionario, registros) });

      const agora = agoraSP();
      const hoje = registros.filter((r) => r.funcionario_id === funcionario.id && r.data === agora.data);
      const proximo = proximoPonto(hoje);
      if (!proximo) return response.status(409).json({ error: "Os pontos de hoje já foram concluídos." });
      if (!request.body.foto) return response.status(400).json({ error: "Tire a foto do rosto para registrar o ponto." });
      const fotoUrl = await uploadFoto(request.body.foto);
      const previsto = funcionario.horarios[proximo.tipo];
      const registro = {
        id: `rep-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`,
        funcionario_id: funcionario.id,
        funcionario_nome: funcionario.nome,
        tipo: proximo.tipo,
        rotulo: proximo.rotulo,
        data: agora.data,
        hora: agora.hora,
        previsto,
        foto: fotoUrl,
        ...calcularAtraso(proximo.tipo, previsto, agora.minutos)
      };
      const todos = [...registros, registro];
      await salvarRegistros(todos);
      return response.status(200).json({ ok: true, registro, estado: estadoDoDia(funcionario, todos, agora) });
    }

    if (acao === "config-ler" || acao === "config-salvar" || acao === "registros") {
      if (!ehTI(request.body.ssoToken)) {
        return response.status(403).json({ error: "Área só do TI. Entre no SSO de novo para continuar." });
      }
      if (acao === "registros") {
        const registros = await lerRegistros();
        return response.status(200).json({ ok: true, registros: [...registros].sort((a, b) => `${b.data} ${b.hora}`.localeCompare(`${a.data} ${a.hora}`)) });
      }
      const atuais = await lerConfig();
      if (acao === "config-ler") {
        return response.status(200).json({
          ok: true,
          funcionarios: atuais.map(({ hash, ...f }) => f),
          tolerancia_min: TOLERANCIA_MIN
        });
      }
      const entrada = Array.isArray(request.body.funcionarios) ? request.body.funcionarios : [];
      if (!entrada.length) return response.status(400).json({ error: "Nenhum funcionário para salvar." });
      const novos = [];
      for (const item of entrada) {
        const nome = String(item.nome || "").trim();
        if (!nome) return response.status(400).json({ error: "Todo funcionário precisa de nome." });
        const existente = atuais.find((f) => f.id === item.id);
        let hash = existente?.hash || "";
        const novoCodigo = String(item.novoCodigo || "").replace(/\D/g, "");
        if (novoCodigo) {
          if (novoCodigo.length !== 4) return response.status(400).json({ error: `O código de ${nome} precisa ter 4 dígitos.` });
          hash = hashPassword(novoCodigo);
        }
        if (!hash) return response.status(400).json({ error: `Defina um código de 4 dígitos para ${nome}.` });
        const horarios = {};
        for (const tipo of ["entrada", "almoco", "volta", "saida"]) {
          if (!horarioValido(item.horarios?.[tipo])) return response.status(400).json({ error: `Horário inválido para ${nome}.` });
          horarios[tipo] = item.horarios[tipo];
        }
        novos.push({
          id: existente?.id || `func-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`,
          nome, hash, ativo: item.ativo !== false, horarios
        });
      }
      // Código não pode repetir entre funcionários.
      for (let i = 0; i < novos.length; i++) {
        for (let j = i + 1; j < novos.length; j++) {
          // Compara testando códigos novos contra hashes dos outros via entrada.
          const codigoI = String(entrada[i].novoCodigo || "").replace(/\D/g, "");
          const codigoJ = String(entrada[j].novoCodigo || "").replace(/\D/g, "");
          if ((codigoI && verifyScrypt(codigoI, novos[j].hash)) || (codigoJ && verifyScrypt(codigoJ, novos[i].hash))) {
            return response.status(400).json({ error: "Dois funcionários não podem ter o mesmo código." });
          }
        }
      }
      await salvarConfig(novos);
      return response.status(200).json({ ok: true, funcionarios: novos.map(({ hash, ...f }) => f) });
    }

    return response.status(400).json({ error: "Ação inválida." });
  } catch (error) {
    return response.status(500).json({ error: error.message || "Erro no REP. Tente de novo." });
  }
}
