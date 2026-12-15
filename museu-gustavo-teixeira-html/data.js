const TYPES = {
  exposicoes: { label: "Exposições", table: "exposicoes", path: "exposicoes.html", detail: "exposicao.html" },
  "atividades-culturais": { label: "Atividades Culturais", table: "atividades_culturais", path: "atividades-culturais.html", detail: "atividade-cultural.html" },
  oficinas: { label: "Oficinas", table: "oficinas", path: "oficinas.html", detail: "oficina.html" },
  noticias: { label: "Notícias", table: "noticias", path: "noticias.html", detail: "noticia.html" },
  excursoes: { label: "Excursões Agendadas", table: "excursoes_agendadas", path: "excursoes-agendadas.html", detail: "excursoes-agendadas.html" },
  contatos: { label: "Mensagens de Contato", table: "contatos", path: "contato.html", detail: "contato.html" }
};

function slugify(text = "") {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "sem-titulo";
}

const SEED = {
  exposicoes: [
    {
      id: "seed-percorrer-sao-pedro",
      slug: "percorrer-sao-pedro",
      title: "Percorrer São Pedro",
      description: "<p>Exposição de longa duração que convida o visitante a descobrir São Pedro em sete núcleos temáticos — da chegada dos tropeiros e do Pouso do Picadão à literatura e à educação.</p><p>Uma viagem pela memória da cidade dentro do prédio histórico do antigo Grupo Escolar Gustavo Teixeira.</p>",
      image_url: "images/museu-fachada.webp",
      duration_text: "Exposição de longa duração",
      starts_at: "2025-01-01",
      ends_at: "2027-12-31",
      created_at: "2026-12-14T00:00:00.000Z"
    }
  ],
  "atividades-culturais": [],
  oficinas: [],
  noticias: []
};

SEED.excursoes = [];
SEED.contatos = [];

const storageKey = (type) => `museu-gt:${type}`;

function localItems(type) {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey(type)) || "[]");
  } catch {
    return [];
  }
}

function saveLocalItem(type, item) {
  const items = [item, ...localItems(type).filter((entry) => entry.slug !== item.slug)];
  window.localStorage.setItem(storageKey(type), JSON.stringify(items));
  return item;
}

function deletedSlugs(type) {
  try {
    return JSON.parse(window.localStorage.getItem(`museu-gt:deleted:${type}`) || "[]");
  } catch {
    return [];
  }
}

function deleteLocalItem(type, slug) {
  const deleted = [...new Set([...deletedSlugs(type), slug])];
  window.localStorage.setItem(`museu-gt:deleted:${type}`, JSON.stringify(deleted));
  const items = localItems(type).filter((item) => item.slug !== slug);
  window.localStorage.setItem(storageKey(type), JSON.stringify(items));
}

function clearDeleted(type, slug) {
  const deleted = deletedSlugs(type).filter((entry) => entry !== slug);
  window.localStorage.setItem(`museu-gt:deleted:${type}`, JSON.stringify(deleted));
}

function initialItems(type) {
  const merged = new Map();
  const deleted = deletedSlugs(type);
  [...SEED[type], ...localItems(type)].forEach((item) => {
    if (item?.slug && !deleted.includes(item.slug)) merged.set(item.slug, item);
  });
  const items = [...merged.values()].sort((a, b) => new Date(b.created_at || b.starts_at || 0) - new Date(a.created_at || a.starts_at || 0));  try { window.localStorage.setItem(storageKey(type), JSON.stringify(items)); } catch {}  return items;
}

async function fetchItems(type) {
  let remote = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    let sessionPassword = "";
    try { sessionPassword = JSON.parse(window.sessionStorage.getItem("museu-funcionario") || "{}").password || ""; } catch {}
    const response = await fetch(`/api/content?type=${encodeURIComponent(type)}`, {
      cache: "no-store",
      signal: controller.signal,
      headers: sessionPassword ? { "x-admin-password": sessionPassword } : {}
    });
    clearTimeout(timer);
    if (response.ok) {
      const data = await response.json();
      remote = Array.isArray(data.items) ? data.items : [];
    }
  } catch {
    remote = [];
  }
  const merged = new Map();
  const deleted = deletedSlugs(type);
  [...SEED[type], ...remote, ...localItems(type)].forEach((item) => {
    if (item?.slug && !deleted.includes(item.slug)) merged.set(item.slug, item);
  });
  const items = [...merged.values()].sort((a, b) => new Date(b.created_at || b.starts_at || 0) - new Date(a.created_at || a.starts_at || 0));  try { window.localStorage.setItem(storageKey(type), JSON.stringify(items)); } catch {}  return items;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function dateRange(item) {
  if (!item.starts_at && !item.ends_at) return item.duration_text || "";
  if (item.starts_at && item.ends_at && item.starts_at !== item.ends_at) {
    return `De ${formatDate(item.starts_at)} a ${formatDate(item.ends_at)}`;
  }
  return formatDate(item.starts_at || item.ends_at);
}

function plainText(html = "") {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function sanitizeHtml(html = "") {
  if (typeof window === "undefined") return "";
  const template = document.createElement("template");
  template.innerHTML = html;
  const allowed = new Set(["P", "BR", "STRONG", "B", "EM", "I", "U", "H2", "H3", "UL", "OL", "LI", "A", "BLOCKQUOTE", "SPAN"]);
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (!allowed.has(child.tagName)) {
          child.replaceWith(...child.childNodes);
          return;
        }
        [...child.attributes].forEach((attr) => {
          const keep = child.tagName === "A" && attr.name === "href" && /^https?:\/\//i.test(attr.value);
          const keepStyle = attr.name === "style" && /font-size\s*:\s*(small|medium|large|x-large|\d+px)/i.test(attr.value);
          if (!keep && !keepStyle) child.removeAttribute(attr.name);
        });
        if (child.tagName === "A") {
          child.setAttribute("target", "_blank");
          child.setAttribute("rel", "noreferrer");
        }
        walk(child);
      }
    });
  };
  walk(template.content);
  return template.innerHTML;
}
