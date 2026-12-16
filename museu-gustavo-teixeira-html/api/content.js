import { roleForPassword } from "./_auth.js";

const TABLES = {
  exposicoes: "exposicoes",
  "atividades-culturais": "atividades_culturais",
  oficinas: "oficinas",
  noticias: "noticias",
  excursoes: "excursoes_agendadas",
  contatos: "contatos"
};

function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return { url, serviceKey, anonKey, configured: Boolean(url && serviceKey) };
}

async function uploadDataUrl(dataUrl, folder) {
  const { url, serviceKey } = supabaseConfig();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "museum-media";
  const match = /^data:((?:image|video)\/[a-zA-Z0-9.+-]+|application\/pdf);base64,(.+)$/.exec(dataUrl || "");
  if (!match) return dataUrl || "";
  if (match[2].length > 4_200_000) throw new Error("Arquivo muito grande para enviar por aqui. Use um PDF de até 3 MB ou cole o link do PDF.");
  const extension = match[1].split("/")[1].replace("jpeg", "jpg").replace("quicktime", "mov").replace(/[^a-z0-9]/gi, "");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
  const result = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      "Content-Type": match[1],
      "x-upsert": "false"
    },
    body: Buffer.from(match[2], "base64")
  });
  if (!result.ok) throw new Error("Não foi possível enviar a mídia para o Supabase Storage. Se for vídeo, use um arquivo curto e leve.");
  return `${url}/storage/v1/object/public/${bucket}/${path}`;
}

export default async function handler(request, response) {
  const type = request.query.type;
  const table = TABLES[type];
  if (!table) return response.status(404).json({ error: "Tipo inválido." });
  const { url, serviceKey, anonKey, configured } = supabaseConfig();

  if (request.method === "GET") {
    const role = await roleForPassword(request.headers["x-admin-password"]);
    // Secretária só lê solicitações de contato e agendamento.
    if (role === "secretaria" && type !== "contatos" && type !== "excursoes") {
      return response.status(403).json({ error: "Acesso não permitido para este perfil.", items: [] });
    }
    // Mensagens de contato têm dados pessoais: só funcionário logado (admin ou secretária) lê.
    if (type === "contatos" && !role) {
      return response.status(401).json({ error: "Acesso restrito ao funcionário.", items: [] });
    }
    if (!configured) return response.status(200).json({ items: [], configured: false });
    const result = await fetch(`${url}/rest/v1/${table}?select=*&order=created_at.desc`, {
      headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey }
    });
    if (!result.ok) return response.status(200).json({ items: [], configured: true });
    const items = (await result.json()).filter((item) => item.slug !== "senhas-funcionarios");
    // Agendamentos têm dados pessoais: sem login de funcionário, só as datas
    // ocupadas saem daqui (é o que o calendário público precisa contar).
    if (type === "excursoes" && !role) {
      return response.status(200).json({ items: items.map((item) => ({ starts_at: item.starts_at })), configured: true });
    }
    return response.status(200).json({ items, configured: true });
  }

  if (request.method === "DELETE") {
    const { password } = request.body || {};
    const role = await roleForPassword(password);
    if (role === "secretaria") {
      return response.status(403).json({ error: "Acesso somente leitura para este perfil." });
    }
    if (role !== "admin") {
      return response.status(401).json({ error: "Senha incorreta ou ADMIN_PASSWORD não configurada." });
    }
    if (!configured) return response.status(200).json({ ok: true, localOnly: true });
    const slug = request.query.slug;
    const result = await fetch(`${url}/rest/v1/${table}?slug=eq.${encodeURIComponent(slug)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey }
    });
    if (!result.ok) return response.status(500).json({ error: "Erro ao excluir no Supabase." });
    return response.status(200).json({ ok: true });
  }

  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });

  const { password, item } = request.body || {};
  // Agendamento de grupo e contato são formulários públicos: qualquer visitante envia,
  // mas sem senha de funcionário só dá para criar um registro novo, nunca editar outro.
  const publicForm = type === "excursoes" || type === "contatos";
  const role = await roleForPassword(password);
  if (role === "secretaria") {
    return response.status(403).json({ error: "Acesso somente leitura para este perfil." });
  }
  const isAdmin = role === "admin";
  if (!publicForm && !isAdmin) {
    return response.status(401).json({ error: "Senha incorreta ou ADMIN_PASSWORD não configurada." });
  }
  if (!configured) {
    return response.status(501).json({ error: "Supabase não configurado.", code: "SUPABASE_NOT_CONFIGURED" });
  }

  try {
    const imageUrl = await uploadDataUrl(item.image_url, type);
    const photos = [];
    for (const photo of item.photos || []) {
      photos.push(photo === item.image_url ? imageUrl : await uploadDataUrl(photo, type));
    }
    const payload = {
      slug: item.slug,
      title: item.title,
      description: item.description || "",
      image_url: imageUrl,
      photos,
      duration_text: item.duration_text || "",
      starts_at: item.starts_at || null,
      ends_at: item.ends_at || null,
      author: item.author || ""
    };
    const headers = {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    };
    // Sem upsert ?on_conflict=slug: se a tabela não tiver unique no slug,
    // o PostgREST recusa e nada salva. Admin editando: consulta o slug,
    // se já existe faz PATCH nele, se não existe faz POST simples.
    // Formulário público sempre cria registro novo (POST).
    let result;
    if (isAdmin && payload.slug) {
      const busca = await fetch(`${url}/rest/v1/${table}?slug=eq.${encodeURIComponent(payload.slug)}&select=slug`, {
        headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey }
      });
      if (!busca.ok) return response.status(500).json({ error: `Não foi possível salvar (banco respondeu ${busca.status}).` });
      const existentes = await busca.json().catch(() => []);
      const existe = Array.isArray(existentes) && existentes.length > 0;
      result = existe
        ? await fetch(`${url}/rest/v1/${table}?slug=eq.${encodeURIComponent(payload.slug)}`, {
            method: "PATCH",
            headers,
            body: JSON.stringify(payload)
          })
        : await fetch(`${url}/rest/v1/${table}`, {
            method: "POST",
            headers,
            body: JSON.stringify(payload)
          });
    } else {
      result = await fetch(`${url}/rest/v1/${table}`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
    }
    const data = await result.json().catch(() => []);
    if (!result.ok) return response.status(500).json({ error: `Não foi possível salvar (banco respondeu ${result.status}: ${String(data?.message || data?.hint || "").slice(0, 160)}).` });
    return response.status(200).json({ item: Array.isArray(data) ? data[0] : data });
  } catch (error) {
    return response.status(500).json({ error: error.message || "Erro ao salvar." });
  }
}
