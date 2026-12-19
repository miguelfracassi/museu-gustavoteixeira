const TYPES = {
  exposicoes: { label: "Exposições", table: "exposicoes", path: "exposicoes.html", detail: "exposicao.html" },
  "atividades-culturais": { label: "Atividades Culturais", table: "atividades_culturais", path: "atividades-culturais.html", detail: "atividade-cultural.html" },
  oficinas: { label: "Oficinas", table: "oficinas", path: "oficinas.html", detail: "oficina.html" },
  noticias: { label: "Notícias", table: "noticias", path: "noticias.html", detail: "noticia.html" },
  excursoes: { label: "Excursões Agendadas", table: "excursoes_agendadas", path: "painel-funcionario.html", detail: "painel-funcionario.html" },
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

// As Histórias editáveis são guardadas como registros de "noticias" com estes
// slugs fixos; elas nunca aparecem nas listagens públicas de notícias.
const HISTORIA_SLUGS = ["historia-do-museu", "historia-do-gustavo-teixeira", "exposicao-longa-duracao"];
const CONTEUDOS_SLUG = "conteudos-do-site";
const POPUPS_SLUG = "popups-do-site";
const SENHAS_SLUG = "senhas-funcionarios";
const ACESSOS_SLUG = "acessos-funcionarios";
const GALERIA_SLUG = "galeria-de-fotos";
const PUBLICACOES_SLUG = "publicacoes-biblioteca";
const AUTORES_SLUG = "fotos-autores";
const REP_SLUGS = ["rep-config", "rep-registros"];
const RESERVED_NOTICIA_SLUGS = [...HISTORIA_SLUGS, CONTEUDOS_SLUG, POPUPS_SLUG, SENHAS_SLUG, ACESSOS_SLUG, GALERIA_SLUG, PUBLICACOES_SLUG, AUTORES_SLUG, ...REP_SLUGS];
const isHistoriaSlug = (slug) => HISTORIA_SLUGS.includes(slug);
const isReservedNoticiaSlug = (slug) => RESERVED_NOTICIA_SLUGS.includes(slug);
const publicItems = (type, items) => type === "noticias" ? items.filter((item) => !isReservedNoticiaSlug(item.slug)) : items;

// Textos fixos das seções, editáveis no painel (Conteúdos do site).
// Guardados como registro de "noticias" com slug fixo, JSON no description.
const CONTEUDOS_PADRAO = {
  homeTitulo: "Museu Municipal Gustavo Teixeira",
  homeSubtitulo: "Exposições, atividades culturais, oficinas e notícias em São Pedro/SP.",
  homeInfoEntrada: "Entrada gratuita",
  homeInfoHorario: "Terça a sexta, 9h às 17h",
  homeInfoLocal: "Centro de São Pedro/SP",
  secaoExposicoesEyebrow: "Em cartaz",
  secaoExposicoesTitulo: "Exposições",
  secaoAtividadesEyebrow: "Percorrer São Pedro",
  secaoAtividadesTitulo: "Exposição de Longa Duração",
  secaoLongaTexto: "A exposição “Percorrer São Pedro” convida os visitantes a conhecer a história e a identidade do município por meio de sete núcleos temáticos. Com fotografias, documentos, objetos históricos e registros culturais, o percurso apresenta as transformações da cidade ao longo dos anos, valorizando seu patrimônio, suas memórias e as histórias que ajudam a construir a identidade são-pedrense.",
  secaoOficinasEyebrow: "Aprenda no museu",
  secaoOficinasTitulo: "Oficinas",
  secaoNoticiasEyebrow: "Fique por dentro",
  secaoNoticiasTitulo: "Confira nossas Notícias",
  sobreEyebrow: "Sobre o museu",
  sobreTitulo: "Um prédio que formou gerações",
  sobreTexto: "Inaugurado em 1972, o Museu Municipal Gustavo Teixeira preserva a história de São Pedro e o legado do poeta Gustavo Teixeira (1881–1937), filho da cidade.\n\nDesde 2008 funciona no prédio do antigo Grupo Escolar Gustavo Teixeira, construído a partir do projeto de José Van Humbeeck e inaugurado em 1913 como escola pública. Em 2010, o edifício foi tombado pelo Condephaat.\n\nSua exposição de longa duração, <strong>“Percorrer São Pedro”</strong>, convida o visitante a descobrir a cidade em sete núcleos temáticos.",
  visitaEyebrow: "Visitação",
  visitaTitulo: "Planeje sua visita",
  visitaHorarioTitulo: "Horário",
  visitaHorarioTexto: "Terça a sexta, das 9h às 17h.\nSábados, domingos e feriados, das 9h às 13h.",
  visitaEnderecoTitulo: "Endereço",
  visitaEnderecoTexto: "Rua Joaquim Teixeira de Toledo, 524 – Centro, São Pedro/SP.",
  visitaEntradaTitulo: "Entrada gratuita",
  visitaEntradaTexto: "Visitas educativas com monitor podem ser agendadas pelo telefone (19) 3481-9205.",
  listaExposicoesTitulo: "Exposições",
  listaExposicoesIntro: "Mostras em cartaz e temporadas do Museu Municipal Gustavo Teixeira.",
  listaAtividadesTitulo: "Atividades Culturais",
  listaAtividadesIntro: "Cinema, música, encontros e programação cultural no museu.",
  listaOficinasTitulo: "Oficinas",
  listaOficinasIntro: "Oficinas para aprender, criar e conhecer o patrimônio de São Pedro.",
  listaNoticiasTitulo: "Notícias",
  listaNoticiasIntro: "Novidades, avisos e bastidores do Museu Municipal Gustavo Teixeira.",
  agendarEyebrow: "Visitas em grupo",
  agendarTitulo: "Agendamento de Visitas",
  agendarIntro: "Preencha os dados da instituição, escola ou grupo. O museu recebe até <strong>duas excursões por dia</strong> e não abre às segundas-feiras.",
  contatoEyebrow: "Contato",
  contatoTitulo: "Fale com o Museu",
  contatoIntro: "Envie sua mensagem pelo formulário e escolha como prefere receber a resposta: presencialmente na sede, por e-mail, telefone ou ligação.",
  contatoEndereco: "Rua Joaquim Teixeira de Toledo, 524 – Centro, São Pedro/SP",
  contatoTelefone: "(19) 3481-9205",
  contatoEmail: "museugustavoteixeira@saopedro.sp.gov.br",
  contatoHorario: "Terça a sexta, 9h às 17h · Sábados, domingos e feriados, 9h às 13h",
  rodapeDescricao: "Preservando a história de São Pedro e o legado do poeta Gustavo Teixeira.",
  rodapeHorarioTitulo: "Horário de funcionamento",
  rodapeHorarioSemana: "Terça a sexta, das 9h às 17h.",
  rodapeHorarioFimSemana: "Fins de semana: sábados, domingos e feriados, das 9h às 13h.",
  rodapeEnderecoTitulo: "Endereço",
  rodapeEndereco: "Rua Joaquim Teixeira de Toledo, 524 – Centro\nSão Pedro/SP",
  rodapeContatoTitulo: "Contato",
  rodapeTelefone: "(19) 3481-9205",
  rodapeEmail: "museugustavoteixeira@saopedro.sp.gov.br",
  rodapeEntrada: "Entrada gratuita."
};

function conteudosFromItem(item) {
  if (!item) return null;
  let dados = {};
  try { dados = JSON.parse(item.description || "{}"); } catch { return null; }
  if (!dados || dados.conteudos !== true || !dados.textos || typeof dados.textos !== "object") return null;
  const merged = { ...CONTEUDOS_PADRAO };
  Object.keys(CONTEUDOS_PADRAO).forEach((key) => {
    if (typeof dados.textos[key] === "string" && dados.textos[key].trim()) merged[key] = dados.textos[key];
  });
  if (merged.agendarTitulo === "Agendar Visita com Grupo") merged.agendarTitulo = CONTEUDOS_PADRAO.agendarTitulo;
  // A seção vermelha da home virou Exposição de Longa Duração (1.11.0):
  // migra os textos antigos salvos, sem apagar edições personalizadas.
  if (merged.secaoAtividadesEyebrow === "Programação") merged.secaoAtividadesEyebrow = CONTEUDOS_PADRAO.secaoAtividadesEyebrow;
  if (["Atividades Culturais", "Atividades culturais"].includes(merged.secaoAtividadesTitulo)) merged.secaoAtividadesTitulo = CONTEUDOS_PADRAO.secaoAtividadesTitulo;
  return merged;
}

function conteudosItemFromCache() {
  return initialItems("noticias").find((item) => item.slug === CONTEUDOS_SLUG) || null;
}

function conteudosAtuais() {
  return conteudosFromItem(conteudosItemFromCache()) || CONTEUDOS_PADRAO;
}

// Popups do site: lista guardada como registro de "noticias" com slug fixo,
// JSON no description. A mídia fica em URL do Storage (campo media de cada popup).
function popupsFromItem(item) {
  if (!item) return [];
  let dados = {};
  try { dados = JSON.parse(item.description || "{}"); } catch { return []; }
  if (!dados || dados.popups !== true || !Array.isArray(dados.lista)) return [];
  return dados.lista.filter((popup) => popup && popup.id && popup.media);
}

function popupsItemFromCache() {
  return initialItems("noticias").find((item) => item.slug === POPUPS_SLUG) || null;
}

function popupsAtuais() {
  return popupsFromItem(popupsItemFromCache());
}


// Galeria de fotos: lista guardada como registro de "noticias" com slug fixo,
// JSON no description. Sem registro salvo, valem as fotos iniciais do site.
const GALERIA_PADRAO = [
  { id: "galeria-fachada", foto: "images/galeria-fachada.webp", legenda: "Fachada do museu" },
  { id: "galeria-quadros", foto: "images/galeria-quadros.webp", legenda: "Quadros da exposição" },
  { id: "galeria-patio", foto: "images/galeria-patio.webp", legenda: "Pátio interno" },
  { id: "galeria-carro-de-boi", foto: "images/galeria-carro-de-boi.webp", legenda: "Carro de boi" },
  { id: "galeria-acervo", foto: "images/galeria-acervo.webp", legenda: "Acervo do museu" },
  { id: "galeria-sala-aula", foto: "images/galeria-sala-aula.webp", legenda: "Sala de aula antiga" },
  { id: "galeria-retratos", foto: "images/galeria-retratos.webp", legenda: "Retratos e documentos" },
  { id: "galeria-quarto", foto: "images/galeria-quarto.webp", legenda: "Quarto antigo" }
];

function galeriaFromItem(item) {
  if (!item) return null;
  let dados = {};
  try { dados = JSON.parse(item.description || "{}"); } catch { return null; }
  if (!dados || dados.galeria !== true || !Array.isArray(dados.lista)) return null;
  return dados.lista.filter((foto) => foto && foto.id && foto.foto)
    .map((foto) => ({ id: String(foto.id), foto: String(foto.foto), legenda: String(foto.legenda || ""), creditos: String(foto.creditos || "") }));
}

function galeriaAtuais() {
  const salva = galeriaFromItem(initialItems("noticias").find((item) => item.slug === GALERIA_SLUG));
  return salva === null ? GALERIA_PADRAO : salva;
}


// Publicações (biblioteca digital): lista de livros guardada como registro de
// "noticias" com slug fixo, JSON no description. Capa e PDF ficam em URL do
// Storage; a avaliação guarda só a soma das notas e o número de votos.
function publicacoesFromItem(item) {
  if (!item) return null;
  let dados = {};
  try { dados = JSON.parse(item.description || "{}"); } catch { return null; }
  if (!dados || dados.publicacoes !== true || !Array.isArray(dados.lista)) return null;
  return dados.lista.filter((livro) => livro && livro.slug && livro.titulo).map((livro) => ({
    id: String(livro.id || livro.slug),
    slug: String(livro.slug),
    titulo: String(livro.titulo),
    capa: String(livro.capa || ""),
    imagens: Array.isArray(livro.imagens) ? livro.imagens.filter(Boolean).map(String) : [],
    descricao: String(livro.descricao || ""),
    ano: String(livro.ano || ""),
    publicadoEm: String(livro.publicadoEm || ""),
    sobre: String(livro.sobre || ""),
    pdf: String(livro.pdf || ""),
    avaliacaoSoma: Number(livro.avaliacaoSoma) || 0,
    avaliacaoVotos: Number(livro.avaliacaoVotos) || 0
  }));
}

function publicacoesAtuais() {
  return publicacoesFromItem(initialItems("noticias").find((item) => item.slug === PUBLICACOES_SLUG)) || [];
}

function mediaAvaliacao(livro) {
  return livro && livro.avaliacaoVotos > 0 ? livro.avaliacaoSoma / livro.avaliacaoVotos : 0;
}

// "agora" é a hora de São Paulo (saoPauloNow no app.js); início/fim são
// horários locais do museu. Sem data = sem limite naquele lado.
function popupStatus(popup, agora) {
  if (!popup.ativo) return "desativado";
  if (popup.inicio && agora < new Date(popup.inicio)) return "agendado";
  if (popup.fim && agora > new Date(popup.fim)) return "expirado";
  return "ativo";
}

const SEED = {
  exposicoes: [],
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
  return [...merged.values()].sort((a, b) => new Date(b.created_at || b.starts_at || 0) - new Date(a.created_at || a.starts_at || 0));
}

async function fetchItems(type) {
  let remote = null;
  for (let attempt = 0; attempt < 2 && remote === null; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      let sessionEmail = "";
      let sessionPassword = "";
      try {
        const sessao = JSON.parse(window.localStorage.getItem("museu-funcionario") || window.sessionStorage.getItem("museu-funcionario") || "{}");
        sessionEmail = sessao.email || "";
        sessionPassword = sessao.password || "";
      } catch {}
      const response = await fetch(`/api/content?type=${encodeURIComponent(type)}`, {
        cache: "no-store",
        signal: controller.signal,
        headers: sessionPassword && (type === "contatos" || type === "excursoes")
          ? { "x-admin-email": sessionEmail, "x-admin-password": sessionPassword } : {}
      });
      clearTimeout(timer);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.items)) remote = data.items;
      }
    } catch {
      remote = null;
    }
  }
  if (remote !== null) {
    const items = [...remote].sort((a, b) => new Date(b.created_at || b.starts_at || 0) - new Date(a.created_at || a.starts_at || 0));
    try {
      window.localStorage.setItem(storageKey(type), JSON.stringify(items));
      window.localStorage.removeItem(`museu-gt:deleted:${type}`);
    } catch {}
    return items;
  }
  return initialItems(type);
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
  const safeHref = (v) => /^(https?:\/\/|mailto:|tel:)/i.test(String(v || "").trim());
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (!allowed.has(child.tagName)) { child.replaceWith(...child.childNodes); return; }
        [...child.attributes].forEach((attr) => {
          let keep = false;
          if (child.tagName === "A" && attr.name === "href" && safeHref(attr.value)) keep = true;
          if (child.tagName === "A" && attr.name === "class" && attr.value.split(/\s+/).includes("conteudo-botao")) { child.setAttribute("class", "conteudo-botao"); keep = true; }
          if (attr.name === "style") {
            const parts = [];
            const fs = attr.value.match(/font-size\s*:\s*(small|medium|large|x-large|\d+px)/i);
            if (fs) parts.push(`font-size:${fs[1]}`);
            if (child.tagName === "A" && child.classList.contains("conteudo-botao")) {
              const bg = attr.value.match(/background(?:-color)?\s*:\s*(#[0-9a-f]{3,8})/i);
              const fg = attr.value.match(/(?:^|;)\s*color\s*:\s*(#[0-9a-f]{3,8})/i);
              const bd = attr.value.match(/border-color\s*:\s*(#[0-9a-f]{3,8})/i);
              if (bg) parts.push(`background:${bg[1]}`);
              if (fg) parts.push(`color:${fg[1]}`);
              if (bd) parts.push(`border-color:${bd[1]}`);
            }
            if (parts.length) { child.setAttribute("style", parts.join(";")); keep = true; }
          }
          if (!keep) child.removeAttribute(attr.name);
        });
        if (child.tagName === "A") {
          if (!safeHref(child.getAttribute("href"))) child.removeAttribute("href");
          else { child.setAttribute("target", "_blank"); child.setAttribute("rel", "noopener noreferrer"); }
        }
        walk(child);
      }
    });
  };
  walk(template.content);
  // Autolink URLs in text nodes outside existing links
  const urlRe = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
  const linkify = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE && urlRe.test(child.nodeValue)) {
        urlRe.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let last = 0; let m;
        while ((m = urlRe.exec(child.nodeValue))) {
          let url = m[1]; let trail = "";
          while (/[.,;:!?]$/.test(url) || (url.endsWith(")") && !url.includes("("))) { trail = url.slice(-1) + trail; url = url.slice(0, -1); }
          frag.append(child.nodeValue.slice(last, m.index));
          const a = document.createElement("a");
          a.href = /^www\./i.test(url) ? `https://${url}` : url;
          a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = url;
          frag.append(a);
          if (trail) frag.append(trail);
          last = m.index + m[1].length;
        }
        frag.append(child.nodeValue.slice(last));
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "A") linkify(child);
    });
  };
  linkify(template.content);
  return template.innerHTML;
}
