import { ACESSOS_SLUG, SENHAS_SLUG, authenticate, temPermissao } from "./_auth.js";

const TABLES = {
  exposicoes: "exposicoes",
  "atividades-culturais": "atividades_culturais",
  oficinas: "oficinas",
  noticias: "noticias",
  excursoes: "excursoes_agendadas",
  contatos: "contatos"
};

// Registros reservados guardados na tabela noticias (nunca são notícia).
const HISTORIA_SLUGS = ["historia-do-museu", "historia-do-gustavo-teixeira", "exposicao-longa-duracao"];
const SLUGS_PROIBIDOS = [SENHAS_SLUG, ACESSOS_SLUG, "rep-config", "rep-registros"];
// Slug reservado -> permissão de gerenciar / de só criar (lista inteira num
// registro só; criar é conferido comparando com a lista atual no servidor).
const SLUG_LISTA = {
  "galeria-de-fotos": { criar: "galeria.publicar", gerenciar: "galeria.gerenciar", chave: "id" },
  "publicacoes-biblioteca": { criar: "publicacoes.criar", gerenciar: "publicacoes.gerenciar", chave: "slug" },
  "popups-do-site": { criar: "popups.criar", gerenciar: "popups.gerenciar", chave: "id" }
};
const SLUG_PERMISSAO = {
  "conteudos-do-site": "conteudos.gerenciar",
  "fotos-autores": "fotos-usuarios.gerenciar"
};
const TIPO_PERMISSAO = {
  exposicoes: { criar: "exposicoes.criar", gerenciar: "exposicoes.gerenciar" },
  "atividades-culturais": { criar: "atividades.criar", gerenciar: "atividades.gerenciar" },
  oficinas: { criar: "oficinas.criar", gerenciar: "oficinas.gerenciar" }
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

function canonico(valor) {
  if (Array.isArray(valor)) return `[${valor.map(canonico).join(",")}]`;
  if (valor && typeof valor === "object") {
    return `{${Object.keys(valor).sort().map((chave) => `${JSON.stringify(chave)}:${canonico(valor[chave])}`).join(",")}}`;
  }
  return JSON.stringify(valor ?? null);
}

// Quem só pode criar (publicação/foto/popup) não pode apagar nem alterar o
// que já existe na lista: todos os itens atuais têm que continuar iguais.
function listaSoAcrescenta(atualDescricao, novaDescricao, chave) {
  let atual = {};
  let nova = {};
  try { atual = JSON.parse(atualDescricao || "{}"); } catch { atual = {}; }
  try { nova = JSON.parse(novaDescricao || "{}"); } catch { return false; }
  const listaAtual = Array.isArray(atual.lista) ? atual.lista : [];
  const listaNova = Array.isArray(nova.lista) ? nova.lista : null;
  if (!listaNova) return false;
  return listaAtual.every((item) => {
    const correspondente = listaNova.find((novo) => novo && novo[chave] === item[chave]);
    return correspondente && canonico(correspondente) === canonico(item);
  });
}

export default async function handler(request, response) {
  const type = request.query.type;
  const table = TABLES[type];
  if (!table) return response.status(404).json({ error: "Tipo inválido." });
  const { url, serviceKey, configured } = supabaseConfig();
  const headersLeitura = { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey };

  const credenciais = () => ({
    email: request.body?.email || request.headers["x-admin-email"] || "",
    password: request.body?.password || request.headers["x-admin-password"] || ""
  });

  if (request.method === "GET") {
    const { email, password } = credenciais();
    const usuario = await authenticate(email, password);
    // Mensagens de contato têm dados pessoais: só quem pode ver contatos lê.
    if (type === "contatos" && !temPermissao(usuario, "contatos.ver")) {
      return response.status(usuario ? 403 : 401).json({ error: "Acesso restrito a quem pode ver contatos.", items: [] });
    }
    if (!configured) return response.status(200).json({ items: [], configured: false });
    const result = await fetch(`${url}/rest/v1/${table}?select=*&order=created_at.desc`, {
      headers: headersLeitura
    });
    if (!result.ok) return response.status(200).json({ items: [], configured: true });
    const items = (await result.json()).filter((item) => !SLUGS_PROIBIDOS.includes(item.slug));
    // Agendamentos têm dados pessoais: sem permissão de ver, só as datas
    // ocupadas saem daqui (é o que o calendário público precisa contar).
    if (type === "excursoes" && !temPermissao(usuario, "agendamentos.ver")) {
      return response.status(200).json({ items: items.map((item) => ({ starts_at: item.starts_at })), configured: true });
    }
    return response.status(200).json({ items, configured: true });
  }

  if (request.method === "DELETE") {
    const { email, password } = credenciais();
    const usuario = await authenticate(email, password);
    if (!usuario) return response.status(401).json({ error: "E-mail ou senha incorretos." });
    const slug = request.query.slug;
    if (type === "noticias" && (SLUGS_PROIBIDOS.includes(slug) || SLUG_LISTA[slug] || SLUG_PERMISSAO[slug] || HISTORIA_SLUGS.includes(slug))) {
      return response.status(403).json({ error: "Esse registro não pode ser excluído por aqui." });
    }
    const permissao =
      type === "noticias" ? "noticias.excluir"
      : type === "excursoes" ? "agendamentos.gerenciar"
      : type === "contatos" ? "contatos.gerenciar"
      : TIPO_PERMISSAO[type]?.gerenciar;
    if (!temPermissao(usuario, permissao)) {
      return response.status(403).json({ error: "Você não tem permissão para excluir isso." });
    }
    if (!configured) return response.status(200).json({ ok: true, localOnly: true });
    const result = await fetch(`${url}/rest/v1/${table}?slug=eq.${encodeURIComponent(slug)}`, {
      method: "DELETE",
      headers: headersLeitura
    });
    if (!result.ok) return response.status(500).json({ error: "Erro ao excluir no Supabase." });
    return response.status(200).json({ ok: true });
  }

  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });

  const { email, password, item, acao } = request.body || {};
  if (!item || !item.slug) return response.status(400).json({ error: "Registro inválido." });
  // Agendamento de grupo e contato são formulários públicos: qualquer
  // visitante cria um registro novo, mas nunca sobrescreve um existente.
  const publicForm = type === "excursoes" || type === "contatos";
  const usuario = await authenticate(email, password);

  if (!configured) {
    return response.status(501).json({ error: "Supabase não configurado.", code: "SUPABASE_NOT_CONFIGURED" });
  }

  try {
    // Existe registro com esse slug? É o que separa criar de editar.
    const busca = await fetch(`${url}/rest/v1/${table}?slug=eq.${encodeURIComponent(item.slug)}&select=slug,description`, {
      headers: headersLeitura
    });
    if (!busca.ok) return response.status(500).json({ error: `Não foi possível salvar (banco respondeu ${busca.status}).` });
    const existentes = await busca.json().catch(() => []);
    const atual = Array.isArray(existentes) && existentes.length ? existentes[0] : null;
    const existe = Boolean(atual);

    if (type === "noticias" && SLUGS_PROIBIDOS.includes(item.slug)) {
      return response.status(403).json({ error: "Esse registro não pode ser alterado por aqui." });
    }

    let permissaoNecessaria = null;
    if (publicForm) {
      if (existe) {
        permissaoNecessaria = type === "excursoes" ? "agendamentos.gerenciar" : "contatos.gerenciar";
      }
    } else if (type === "noticias" && SLUG_LISTA[item.slug]) {
      const regra = SLUG_LISTA[item.slug];
      if (acao === "criar") {
        permissaoNecessaria = regra.criar;
        if (!temPermissao(usuario, regra.gerenciar)
            && !listaSoAcrescenta(atual?.description, item.description, regra.chave)) {
          return response.status(403).json({ error: "Você só pode criar, sem alterar nem apagar o que já existe." });
        }
      } else {
        permissaoNecessaria = regra.gerenciar;
      }
    } else if (type === "noticias" && SLUG_PERMISSAO[item.slug]) {
      permissaoNecessaria = SLUG_PERMISSAO[item.slug];
    } else if (type === "noticias" && HISTORIA_SLUGS.includes(item.slug)) {
      permissaoNecessaria = "historias.gerenciar";
    } else if (type === "noticias") {
      permissaoNecessaria = existe ? "noticias.editar" : "noticias.criar";
    } else if (TIPO_PERMISSAO[type]) {
      permissaoNecessaria = existe ? TIPO_PERMISSAO[type].gerenciar : TIPO_PERMISSAO[type].criar;
    }

    if (permissaoNecessaria) {
      if (!usuario) return response.status(401).json({ error: "E-mail ou senha incorretos." });
      if (!temPermissao(usuario, permissaoNecessaria)) {
        return response.status(403).json({ error: "Você não tem permissão para fazer isso." });
      }
    }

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
    // o PostgREST recusa e nada salva. Editando: PATCH no slug existente.
    // Criando (inclui formulário público): POST simples.
    const result = existe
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
    const data = await result.json().catch(() => []);
    if (!result.ok) return response.status(500).json({ error: `Não foi possível salvar (banco respondeu ${result.status}: ${String(data?.message || data?.hint || "").slice(0, 160)}).` });
    return response.status(200).json({ item: Array.isArray(data) ? data[0] : data });
  } catch (error) {
    return response.status(500).json({ error: error.message || "Erro ao salvar." });
  }
}
