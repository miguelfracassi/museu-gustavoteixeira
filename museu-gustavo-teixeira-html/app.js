const app = document.getElementById("app");
const page = document.body.dataset.page || "home";
const params = new URLSearchParams(window.location.search);

const ICONS = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  pin: '<path d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  ticket: '<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z"/><path d="M13 6v2M13 11v2M13 16v2"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  message: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  blog: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0V9"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.arrow}</svg>`;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function saoPauloNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
}

const DIAS_FECHADOS = new Set(["2026-12-25", "2027-01-01", "2027-12-24", "2027-12-25"]);
// Fim de ano 2026/2027: esses dias abrem só das 9h às 13h
const HORARIO_ESPECIAL = { "2026-12-24": { open: 9, close: 13 }, "2026-12-31": { open: 9, close: 13 } };

function eFeriado(date) {
  const mes = date.getMonth() + 1;
  const dia = date.getDate();
  const fixos = ["1-1", "4-21", "5-1", "9-7", "10-12", "11-2", "11-15", "11-20", "12-25"];
  if (fixos.includes(`${mes}-${dia}`)) return true;
  // Sexta-feira Santa e Corpus Christi, a partir da Páscoa do ano
  const ano = date.getFullYear();
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const pascoa = new Date(ano, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  const sextaSanta = new Date(pascoa); sextaSanta.setDate(pascoa.getDate() - 2);
  const corpusChristi = new Date(pascoa); corpusChristi.setDate(pascoa.getDate() + 60);
  const mesmoDia = (x) => x.getMonth() === date.getMonth() && x.getDate() === date.getDate();
  return mesmoDia(sextaSanta) || mesmoDia(corpusChristi);
}

function scheduleForDate(date) {
  const chave = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  if (DIAS_FECHADOS.has(chave)) return null;
  if (HORARIO_ESPECIAL[chave]) return HORARIO_ESPECIAL[chave];
  const day = date.getDay();
  if (day === 1) return null;
  if (day === 0 || day === 6 || eFeriado(date)) return { open: 9, close: 13 };
  return { open: 9, close: 17 };
}

function durationText(ms) {
  const totalMinutes = Math.max(1, Math.round(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    return `${days} dia${days > 1 ? "s" : ""}${rest ? ` e ${rest}h` : ""}`;
  }
  if (hours > 0) return `${hours}h${minutes ? ` ${minutes}min` : ""}`;
  return `${minutes} min`;
}

function museumStatus(now = saoPauloNow()) {
  const at = (base, hour) => { const date = new Date(base); date.setHours(hour, 0, 0, 0); return date; };
  const today = scheduleForDate(now);
  if (today && now >= at(now, today.open) && now < at(now, today.close)) {
    return { open: true, label: "Aberto Agora", detail: `Fecha em ${durationText(at(now, today.close) - now)}` };
  }
  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    const schedule = scheduleForDate(candidate);
    if (!schedule) continue;
    const opening = at(candidate, schedule.open);
    if (opening > now) return { open: false, label: "Fechado Agora", detail: `Abre em ${durationText(opening - now)}` };
  }
  return { open: false, label: "Fechado Agora", detail: "" };
}

function getSession() {
  // Login persistente: a sessão fica no localStorage, então quem já
  // logou uma vez continua logado ao fechar e reabrir o navegador.
  try {
    const saved = window.localStorage.getItem("museu-funcionario");
    if (saved) return JSON.parse(saved);
    // Migra sessões antigas que estavam só no sessionStorage.
    const legacy = window.sessionStorage.getItem("museu-funcionario");
    if (legacy) {
      window.localStorage.setItem("museu-funcionario", legacy);
      return JSON.parse(legacy);
    }
    return null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  const value = JSON.stringify(session);
  try { window.localStorage.setItem("museu-funcionario", value); } catch {}
  try { window.sessionStorage.setItem("museu-funcionario", value); } catch {}
}

function clearSession() {
  try { window.localStorage.removeItem("museu-funcionario"); } catch {}
  try { window.sessionStorage.removeItem("museu-funcionario"); } catch {}
}

function isSecretaria(session) {
  return session?.role === "secretaria";
}

// Permissões dos acessos (mesma lista validada no servidor, api/_auth.js).
const PERMISSOES_GRUPOS = [
  ["Notícias", [["noticias.criar", "Criar Notícias"], ["noticias.editar", "Editar Notícias"], ["noticias.excluir", "Excluir Notícias"]]],
  ["Agendamentos e Contatos", [["agendamentos.ver", "Ver Agendamentos"], ["agendamentos.gerenciar", "Gerenciar Agendamentos"], ["contatos.ver", "Ver Contatos"], ["contatos.gerenciar", "Gerenciar Contatos"]]],
  ["Publicações", [["publicacoes.criar", "Criar Publicação"], ["publicacoes.gerenciar", "Gerenciar Publicações"]]],
  ["Exposições", [["exposicoes.criar", "Criar Exposições"], ["exposicoes.gerenciar", "Gerenciar Exposições"]]],
  ["Atividades Culturais", [["atividades.criar", "Criar Atividades Culturais"], ["atividades.gerenciar", "Gerenciar Atividades Culturais"]]],
  ["Oficinas", [["oficinas.criar", "Criar Oficinas"], ["oficinas.gerenciar", "Gerenciar Oficinas"]]],
  ["Fotos", [["fotos-usuarios.gerenciar", "Foto dos Usuários"], ["galeria.publicar", "Publicar Fotos"], ["galeria.gerenciar", "Gerenciar Fotos"]]],
  ["Site", [["conteudos.gerenciar", "Gerenciar Conteúdos do Site"], ["historias.gerenciar", "Gerenciar Histórias"], ["popups.criar", "Criar Popups"], ["popups.gerenciar", "Gerenciar Popups"]]],
  ["Acessos", [["acessos.criar", "Criar Acessos"], ["acessos.gerenciar", "Editar e Gerenciar Acessos"]]]
];
const TODAS_PERMISSOES = PERMISSOES_GRUPOS.flatMap(([, itens]) => itens.map(([chave]) => chave));
const PERMISSAO_ROTULO = Object.fromEntries(PERMISSOES_GRUPOS.flatMap(([, itens]) => itens));

function permissoesDaSessao(session) {
  if (!session?.email) return [];
  // Admin das variáveis, admin geral e sessões antigas sem role: tudo.
  if (session.admin_geral || session.role === "admin" || !session.role) return [...TODAS_PERMISSOES];
  if (isSecretaria(session)) return ["agendamentos.ver", "contatos.ver"];
  return Array.isArray(session.permissoes) ? session.permissoes : [];
}

function temPermissao(session, permissao) {
  const permissoes = permissoesDaSessao(session);
  if (permissoes.includes(permissao)) return true;
  // Quem gerencia também pode ver (agendamentos/contatos).
  return permissao.endsWith(".ver") && permissoes.includes(permissao.replace(/\.ver$/, ".gerenciar"));
}

function temAlgumaPermissao(session, permissoes) {
  return permissoes.some((permissao) => temPermissao(session, permissao));
}

function renderSemPermissao() {
  chrome(`
    <section class="page-shell narrow">
      <span class="eyebrow">Área do funcionário</span>
      <h1>Sem permissão</h1>
      <p class="page-intro">Seu acesso não tem permissão para esta parte do painel. Se precisar, peça para quem gerencia os acessos liberar para você.</p>
      <a class="more-button" href="/configuracoes">Voltar ao painel</a>
    </section>`);
}

function requireAuth(requiredRole) {
  const session = getSession();
  if (!session?.email) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `bemvindo-funcionario.html?next=${next}`;
    return null;
  }
  // Sessões antigas sem role são do admin. Secretária não entra em telas de edição.
  if (requiredRole === "admin" && isSecretaria(session)) {
    window.location.href = "painel-funcionario.html";
    return null;
  }
  return session;
}

// Botão elástico (item 1 do vídeo): a bolinha estica no caminho ao arrastar
// ou pressionar e encaixa redonda no lado, com spring. Clique alterna,
// arrastar move a bolinha e soltar decide pelo lado.
function toggleElasticoHtml({ classe = "", checked = false, rotulo = "", attrs = "" } = {}) {
  return `<button type="button" class="toggle-elastico ${classe}" role="switch" aria-checked="${checked ? "true" : "false"}" aria-label="${escapeHtml(rotulo)}" ${attrs}><span class="toggle-bolinha" aria-hidden="true"></span></button>`;
}

function ligarToggleElastico(el, aoMudar) {
  if (!el || el.dataset.toggleLigado) return;
  el.dataset.toggleLigado = "1";
  const bolinha = el.querySelector(".toggle-bolinha");
  const estaLigado = () => el.getAttribute("aria-checked") === "true";
  const aplicar = (ligado) => {
    el.setAttribute("aria-checked", ligado ? "true" : "false");
    bolinha.style.transform = "";
  };
  el._setToggle = aplicar;
  const mudar = async (ligado) => {
    const antes = estaLigado();
    if (ligado === antes) { aplicar(antes); return; }
    aplicar(ligado);
    if (aoMudar) {
      const resultado = await aoMudar(ligado, el);
      if (resultado === false) aplicar(antes);
    }
  };
  el._mudarToggle = mudar;
  let arrasto = null;
  let suprimirCliqueAte = 0;
  el.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const largura = el.clientWidth;
    const curso = Math.max(0, largura - 32);
    arrasto = {
      inicioX: event.clientX,
      curso,
      posicao: estaLigado() ? curso : 0,
      moveu: false
    };
    el.classList.add("arrastando");
    bolinha.style.transform = `translateX(${arrasto.posicao}px) scaleX(1.45)`;
    try { el.setPointerCapture(event.pointerId); } catch {}
  });
  el.addEventListener("pointermove", (event) => {
    if (!arrasto) return;
    const dx = event.clientX - arrasto.inicioX;
    if (Math.abs(dx) > 4) arrasto.moveu = true;
    if (!arrasto.moveu) return;
    const base = estaLigado() ? arrasto.curso : 0;
    arrasto.posicao = Math.min(arrasto.curso, Math.max(0, base + dx));
    bolinha.style.transform = `translateX(${arrasto.posicao}px) scaleX(1.45)`;
  });
  const soltar = () => {
    if (!arrasto) return;
    const { moveu, posicao, curso } = arrasto;
    arrasto = null;
    el.classList.remove("arrastando");
    suprimirCliqueAte = Date.now() + 350;
    if (!moveu) mudar(!estaLigado());
    else mudar(posicao > curso / 2);
  };
  el.addEventListener("pointerup", soltar);
  el.addEventListener("pointercancel", () => {
    arrasto = null;
    el.classList.remove("arrastando");
    aplicar(estaLigado());
  });
  el.addEventListener("click", (event) => {
    // Teclado (Enter/Espaço) chega como clique sem detalhe de mouse.
    if (event.detail === 0 && Date.now() > suprimirCliqueAte) mudar(!estaLigado());
  });
}

function paragrafosHtml(text = "") {
  return String(text).split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean)
    .map((part) => `<p>${historiaParagraphHtml(part).replace(/\n/g, "<br />")}</p>`).join("");
}

function applyConteudos(textos) {
  document.querySelectorAll("[data-conteudo]").forEach((el) => {
    const value = textos[el.dataset.conteudo];
    if (typeof value === "string") el.textContent = value;
  });
  document.querySelectorAll("[data-conteudo-html]").forEach((el) => {
    const value = textos[el.dataset.conteudoHtml];
    if (typeof value === "string") el.innerHTML = historiaParagraphHtml(value);
  });
  document.querySelectorAll("[data-conteudo-paragrafos]").forEach((el) => {
    const value = textos[el.dataset.conteudoParagrafos];
    if (typeof value === "string") el.innerHTML = paragrafosHtml(value);
  });
  document.querySelectorAll("[data-conteudo-quebras]").forEach((el) => {
    const value = textos[el.dataset.conteudoQuebras];
    if (typeof value === "string") el.innerHTML = escapeHtml(value).replace(/\n/g, "<br />");
  });
}

let conteudosRefreshStarted = false;
function refreshConteudos() {
  if (conteudosRefreshStarted) return;
  conteudosRefreshStarted = true;
  fetchItems("noticias").then((items) => {
    const edited = conteudosFromItem(items.find((item) => item.slug === CONTEUDOS_SLUG));
    if (edited) applyConteudos(edited);
    verificarPopups(popupsFromItem(items.find((item) => item.slug === POPUPS_SLUG)));
  }).catch(() => {});
}

function abrirSsoGt() {
  if (document.querySelector(".sso-gt-overlay")) return;
  const overlay = document.createElement("div");
  overlay.className = "popup-overlay sso-gt-overlay";
  overlay.innerHTML = `
    <div class="popup-box sso-gt-box" role="dialog" aria-modal="true" aria-label="SSO GT">
      <button class="popup-close" type="button" aria-label="Fechar">×</button>
      <h2 class="popup-title">SSO GT</h2>
      <p class="sso-gt-texto">Digite o código de cinco dígitos para continuar.</p>
      <form class="sso-gt-form">
        <div class="sso-gt-caixas">
          ${[0, 1, 2, 3, 4].map((i) => `<input type="text" inputmode="numeric" autocomplete="${i === 0 ? "one-time-code" : "off"}" maxlength="1" aria-label="Dígito ${i + 1} do código" />`).join("")}
        </div>
        <p class="sso-gt-erro" role="alert" hidden></p>
        <button class="primary-button sso-gt-confirmar" type="submit">Confirmar</button>
      </form>
    </div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("popup-open");
  const fechar = () => { overlay.remove(); document.body.classList.remove("popup-open"); };
  overlay.querySelector(".popup-close").addEventListener("click", fechar);
  overlay.addEventListener("click", (event) => { if (event.target === overlay) fechar(); });
  overlay.addEventListener("keydown", (event) => { if (event.key === "Escape") fechar(); });
  const caixas = [...overlay.querySelectorAll(".sso-gt-caixas input")];
  caixas.forEach((caixa, i) => {
    caixa.addEventListener("input", () => {
      caixa.value = caixa.value.replace(/\D/g, "").slice(-1);
      if (caixa.value && caixas[i + 1]) caixas[i + 1].focus();
    });
    caixa.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && !caixa.value && caixas[i - 1]) caixas[i - 1].focus();
    });
    caixa.addEventListener("paste", (event) => {
      event.preventDefault();
      const digitos = (event.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 5);
      digitos.split("").forEach((d, j) => { if (caixas[j]) caixas[j].value = d; });
      caixas[Math.min(digitos.length, 4)]?.focus();
    });
  });
  caixas[0].focus();
  overlay.querySelector(".sso-gt-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const erro = overlay.querySelector(".sso-gt-erro");
    const confirmar = overlay.querySelector(".sso-gt-confirmar");
    const code = caixas.map((caixa) => caixa.value).join("");
    if (code.length < 5) {
      erro.textContent = "Digite os cinco dígitos do código.";
      erro.hidden = false;
      return;
    }
    confirmar.disabled = true;
    erro.hidden = true;
    try {
      const response = await fetch("/api/sso-gt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || "Código incorreto.");
      overlay.querySelector(".sso-gt-box").innerHTML = `
        <button class="popup-close" type="button" aria-label="Fechar">×</button>
        <h2 class="popup-title">SSO GT</h2>
        <p class="sso-gt-texto">Código confirmado.</p>
        <a class="primary-button sso-gt-acessar" href="painel-funcionario.html">Acessar Painel do Funcionário</a>`;
      overlay.querySelector(".popup-close").addEventListener("click", fechar);
      overlay.querySelector(".sso-gt-acessar").focus();
    } catch (error) {
      erro.textContent = error.message || "Código incorreto.";
      erro.hidden = false;
      confirmar.disabled = false;
      caixas.forEach((caixa) => { caixa.value = ""; });
      caixas[0].focus();
    }
  });
}

function chrome(content) {
  const status = museumStatus();
  const c = conteudosAtuais();
  app.innerHTML = `
    <header class="site-header">
      <div class="header-inner">
        <a class="brand" href="index.html" aria-label="Museu Municipal Gustavo Teixeira"><img src="images/logo-preta-transparente.png" alt="Museu Gustavo Teixeira" /></a>
        <nav class="main-nav" aria-label="Navegação principal">
          <div class="nav-stories" id="navStories">
            <button type="button" class="nav-stories-button" id="navStoriesButton" aria-haspopup="true" aria-expanded="false">
              Histórias
              <svg class="nav-stories-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <div class="nav-dropdown">
              <a href="historia-do-museu.html">O Museu</a>
              <a href="historia-gustavo-teixeira.html">Gustavo Teixeira</a>
            </div>
          </div>
          <div class="nav-stories" id="navExplore">
            <button type="button" class="nav-stories-button" aria-haspopup="true" aria-expanded="false">
              Explore o Museu
              <svg class="nav-stories-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <div class="nav-dropdown">
              <a href="exposicoes/longa-duracao">Exposição de Longa Duração</a>
              <a href="/acervo-e-colecoes">Acervo e Coleções</a>
            </div>
          </div>
          <a href="publicacoes.html">Publicações</a>
          <a href="agendar.html">Agendamento de Visitas</a>
          <a href="contato.html">Contato</a>
          <div class="nav-stories nav-mais" id="navExtra">
            <button type="button" class="nav-mais-button" id="navExtraButton" aria-haspopup="true" aria-expanded="false" aria-label="Mais páginas">
              <span></span><span></span><span></span>
            </button>
            <div class="nav-dropdown nav-mais-dropdown">
              <a href="exposicoes.html">Exposições</a>
              <a href="noticias.html">Notícias</a>
              <a href="atividades-culturais.html">Atividades Culturais</a>
              <a href="oficinas.html">Cursos e Oficinas</a>
              <a href="galeria-de-fotos.html">Galeria de Fotos</a>
              <a href="/sou-mgt">Login</a>
            </div>
          </div>
        </nav>
        <button class="hamburger" type="button" id="menuButton" aria-label="Abrir menu" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
        <div class="status-wrap">
          <button type="button" class="status-pill ${status.open ? "is-open" : "is-closed"}" id="statusPill" aria-haspopup="true" aria-expanded="false">
            <span>${status.label}</span>
            <svg class="status-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div class="status-dropdown" id="statusDropdown">
            <strong>Horário de funcionamento</strong>
            <span>Terça a sexta: 9h às 17h</span>
            <span>Sábados, domingos e feriados: 9h às 13h</span>
            <span>Segunda: fechado</span>
            <span>Fechado em 25/12/2026, 01/01/2027, 24/12/2027 e 25/12/2027</span>
            <a class="status-fimdeano" href="/fimdeano">Horários de fim de ano</a>
            <span class="status-detail" id="statusDetail">${status.detail || ""}</span>
          </div>
        </div>
      </div>
    </header>
    <div class="menu-overlay" id="menuOverlay" aria-hidden="true">
      <button class="menu-close" type="button" id="menuClose" aria-label="Fechar menu">×</button>
      <img class="menu-logo" src="images/logo-branca-transparente.png" alt="Museu Gustavo Teixeira" />
      <nav class="menu-links" aria-label="Menu principal">
        <div class="menu-stories" id="menuStories">
          <button type="button" class="menu-stories-button" id="menuStoriesButton" aria-expanded="false">
            Histórias
            <svg class="menu-stories-arrow" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div class="menu-submenu">
            <a href="historia-do-museu.html">O Museu</a>
            <a href="historia-gustavo-teixeira.html">Gustavo Teixeira</a>
          </div>
        </div>
        <div class="menu-stories">
          <button type="button" class="menu-stories-button" aria-expanded="false">
            Explore o Museu
            <svg class="menu-stories-arrow" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div class="menu-submenu">
            <a href="exposicoes/longa-duracao">Exposição de Longa Duração</a>
            <a href="/acervo-e-colecoes">Acervo e Coleções</a>
          </div>
        </div>
        <a href="publicacoes.html">Publicações</a>
        <a href="agendar.html">Agendamento de Visitas</a>
        <a href="contato.html">Contato</a>
        <a href="/sou-mgt">Login</a>
      </nav>
      <div class="menu-hours" id="menuHours">
        <strong class="${status.open ? "is-open" : "is-closed"}">${status.label}</strong>
        <span>Terça a sexta: 9h às 17h · Sábados, domingos e feriados: 9h às 13h</span>
      </div>
    </div>
    <main>${content}</main>
    <footer class="site-footer">
      <div class="footer-grid">
        <div>
          <img class="footer-logo" src="images/logo-branca-transparente.png" alt="Museu Gustavo Teixeira" />
          <p data-conteudo="rodapeDescricao">${escapeHtml(c.rodapeDescricao)}</p>
        </div>
        <div>
          <h3>${icon("clock", 18)} <span data-conteudo="rodapeHorarioTitulo">${escapeHtml(c.rodapeHorarioTitulo)}</span></h3>
          <p data-conteudo="rodapeHorarioSemana">${escapeHtml(c.rodapeHorarioSemana)}</p>
          <p data-conteudo="rodapeHorarioFimSemana">${escapeHtml(c.rodapeHorarioFimSemana)}</p>
          <p class="footer-status" id="footerStatus">${status.label}</p>
        </div>
        <div>
          <h3>${icon("pin", 18)} <span data-conteudo="rodapeEnderecoTitulo">${escapeHtml(c.rodapeEnderecoTitulo)}</span></h3>
          <p data-conteudo-quebras="rodapeEndereco">${escapeHtml(c.rodapeEndereco).replace(/\n/g, "<br />")}</p>
          <a class="footer-link" href="https://www.google.com/maps/search/?api=1&query=Rua+Joaquim+Teixeira+de+Toledo%2C+524+-+Centro%2C+S%C3%A3o+Pedro%2FSP" target="_blank" rel="noreferrer">Abrir no mapa ${icon("arrow", 16)}</a>
        </div>
        <div>
          <h3 data-conteudo="rodapeContatoTitulo">${escapeHtml(c.rodapeContatoTitulo)}</h3>
          <p>${icon("phone", 16)} <span data-conteudo="rodapeTelefone">${escapeHtml(c.rodapeTelefone)}</span></p>
          <p>${icon("mail", 16)} <span data-conteudo="rodapeEmail">${escapeHtml(c.rodapeEmail)}</span></p>
          <p><a href="https://www.instagram.com/museugt/" target="_blank" rel="noopener noreferrer" class="footer-instagram"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg> @museugt</a></p>
          <p data-conteudo="rodapeEntrada">${escapeHtml(c.rodapeEntrada)}</p>
        </div>
      </div>
      <div class="footer-bottom">
        <nav class="footer-legal" aria-label="Links institucionais">
          <a href="privacidade.html">Política de Privacidade</a>
          <a href="termos.html">Termos de Uso</a>
          <a href="https://ti.museugustavoteixeira.com.br" target="_blank" rel="noopener noreferrer">Departamento da Tecnologia da Informação do Museu (TI)</a>
          <button type="button" class="sso-gt-button" id="ssoGtButton">SSO GT</button>
        </nav>
        <p class="footer-credit">
          Programado por
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/></svg>
          <a href="https://www.instagram.com/miguel.fracassi/" target="_blank" rel="noopener noreferrer">Miguel</a>
        </p>
        <p class="footer-version">
          <span>Versão: 1.28.2 - 18/12/2026</span>
          <span>Última Atualização: 17/12/2026 21:32</span>
        </p>
      </div>
    </footer>`;

  const overlay = document.getElementById("menuOverlay");
  const openMenu = () => { overlay?.classList.add("open"); overlay?.setAttribute("aria-hidden", "false"); document.body.classList.add("menu-open"); };
  const closeMenu = () => { overlay?.classList.remove("open"); overlay?.setAttribute("aria-hidden", "true"); document.body.classList.remove("menu-open"); };
  const statusPill = document.getElementById("statusPill");
  statusPill?.addEventListener("click", () => {
    const wrap = statusPill.closest(".status-wrap");
    const isOpen = wrap?.classList.toggle("open");
    statusPill.setAttribute("aria-expanded", String(Boolean(isOpen)));
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".status-wrap")) document.querySelector(".status-wrap")?.classList.remove("open");
  });
  document.getElementById("ssoGtButton")?.addEventListener("click", abrirSsoGt);
  document.getElementById("menuButton")?.addEventListener("click", openMenu);
  document.getElementById("menuClose")?.addEventListener("click", closeMenu);
  overlay?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  const stories = document.getElementById("menuStories");
  const storiesButton = document.getElementById("menuStoriesButton");
  storiesButton?.addEventListener("click", () => {
    const expanded = stories?.classList.toggle("expanded");
    storiesButton.setAttribute("aria-expanded", String(Boolean(expanded)));
  });
  const navStories = document.getElementById("navStories");
  const navStoriesButton = document.getElementById("navStoriesButton");
  navStoriesButton?.addEventListener("click", () => {
    const expanded = navStories?.classList.toggle("open");
    navStoriesButton.setAttribute("aria-expanded", String(Boolean(expanded)));
  });
  const navExtra = document.getElementById("navExtra");
  const navExtraButton = document.getElementById("navExtraButton");
  navExtraButton?.addEventListener("click", () => {
    const expanded = navExtra?.classList.toggle("open");
    navExtraButton.setAttribute("aria-expanded", String(Boolean(expanded)));
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".nav-stories")) {
      navStories?.classList.remove("open");
      navStoriesButton?.setAttribute("aria-expanded", "false");
      navExtra?.classList.remove("open");
      navExtraButton?.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      navStories?.classList.remove("open");
      navStoriesButton?.setAttribute("aria-expanded", "false");
      document.getElementById("navExtra")?.classList.remove("open");
      document.getElementById("navExtraButton")?.setAttribute("aria-expanded", "false");
    }
  });
  window.setInterval(() => {
    const current = museumStatus();
    const pill = document.getElementById("statusPill");
    if (pill) {
      pill.className = `status-pill ${current.open ? "is-open" : "is-closed"}`;
      pill.querySelector("span").textContent = current.label;
    }
    const detail = document.getElementById("statusDetail");
    if (detail) detail.textContent = current.detail || "";
    const menuHours = document.getElementById("menuHours");
    if (menuHours) {
      const strong = menuHours.querySelector("strong");
      strong.textContent = current.label;
      strong.className = current.open ? "is-open" : "is-closed";
    }
    const footer = document.getElementById("footerStatus");
    if (footer) footer.textContent = current.label;
  }, 30000);
  refreshConteudos();
  verificarPopups(popupsAtuais());
}


function atualizarMetaSeo(titulo, descricao, caminho, imagem, tipoLd, dadosLd) {
  document.title = titulo;
  const definir = (seletor, atributo, valor) => { let el = document.head.querySelector(seletor); if (!el) { el = document.createElement(seletor.startsWith("link") ? "link" : "meta"); document.head.appendChild(el); } el.setAttribute(atributo, valor); return el; };
  definir('meta[name="description"]', "content", descricao);
  definir('link[rel="canonical"]', "href", `https://museugustavoteixeira.com.br${caminho}`).setAttribute("rel", "canonical");
  definir('meta[property="og:title"]', "content", titulo).setAttribute("property", "og:title");
  definir('meta[property="og:description"]', "content", descricao).setAttribute("property", "og:description");
  definir('meta[property="og:url"]', "content", `https://museugustavoteixeira.com.br${caminho}`).setAttribute("property", "og:url");
  if (imagem) definir('meta[property="og:image"]', "content", imagem.startsWith("http") ? imagem : `https://museugustavoteixeira.com.br/${imagem.replace(/^\//, "")}`).setAttribute("property", "og:image");
  document.getElementById("seo-jsonld")?.remove();
  if (dadosLd) { const script = document.createElement("script"); script.type = "application/ld+json"; script.id = "seo-jsonld"; script.textContent = JSON.stringify(dadosLd); document.head.appendChild(script); }
}
function textoPuroSeo(html, limite = 160) {
  const texto = String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return texto.length > limite ? `${texto.slice(0, limite - 1).trim()}…` : texto;
}

function cardImage(item, large = false) {
  if (item.image_url) return `<img class="card-image${large ? " large" : ""}" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" />`;
  return `<div class="graphic-image${large ? " large" : ""}" aria-hidden="true"><div class="arches"><span></span><span></span><span></span></div><strong>${escapeHtml(item.title)}</strong><small>Museu Gustavo Teixeira</small></div>`;
}

function expoIndisponivel(item) { return /(^|\|)indisponivel$/.test(item?.duration_text || ""); }
function expoDuracao(item) { return (item?.duration_text || "").replace(/\|?indisponivel$/, ""); }

function card(type, item) {
  const href = `${TYPES[type].detail}?slug=${encodeURIComponent(item.slug)}`;
  const indisponivel = type !== "noticias" && expoIndisponivel(item);
  return `
    <article class="content-card${indisponivel ? " expo-indisponivel" : ""}">
      <a href="${href}" class="card-media">
        ${cardImage(item)}
        <span class="card-overlay">
          <h3>${escapeHtml(item.title)}</h3>
          <span class="card-date">${escapeHtml(dateRange(item) || formatDate(item.created_at))}</span>
          ${type === "noticias" && item.author ? `<span class="author-line">Publicado por: ${escapeHtml(item.author.includes("Miguel") ? "Miguel Fracassi" : item.author)}</span>` : ""}
        </span>
      </a>
    </article>`;
}

function longaDuracaoCard() {
  return `
    <article class="content-card longa-card">
      <a href="exposicoes/longa-duracao" class="longa-card-link">
        <h3>Que tal ver as de longa duração?</h3>
        <p>Conheça o Percorrer São Pedro, a exposição permanente do museu, com sete núcleos sobre a história da cidade.</p>
        <span class="longa-card-button">Ver</span>
      </a>
    </article>`;
}

function grid(type, items, limit) {
  const list = limit ? items.slice(0, limit) : items;
  if (!list.length && type !== "exposicoes") return '<p class="empty-state">Ops, nada foi configurado aqui!</p>';
  return `<div class="card-grid">${list.map((item) => card(type, item)).join("")}${type === "exposicoes" ? longaDuracaoCard() : ""}</div>`;
}

function sectionHeader(eyebrow, title, href, eyebrowKey = "", titleKey = "") {
  return `<div class="section-header"><div><span class="eyebrow"${eyebrowKey ? ` data-conteudo="${eyebrowKey}"` : ""}>${escapeHtml(eyebrow)}</span><h2${titleKey ? ` data-conteudo="${titleKey}"` : ""}>${escapeHtml(title)}</h2></div>${href ? `<a class="more-button" href="${href}">Ver mais ${icon("arrow", 16)}</a>` : ""}</div>`;
}

async function renderHome(refreshed = false) {
  const exposicoes = initialItems("exposicoes");
  const oficinas = initialItems("oficinas");
  const noticias = publicItems("noticias", initialItems("noticias"));
  const c = conteudosAtuais();

  chrome(`
    <section class="hero">
      <video class="hero-video" src="images/museu-video-tour.mp4" autoplay preload="auto" fetchpriority="high" muted loop playsinline aria-label="Vídeo do Museu Municipal Gustavo Teixeira"></video>
      <div class="hero-bar">
        <div>
          <h1 data-conteudo="homeTitulo">${escapeHtml(c.homeTitulo)}</h1>
          <p data-conteudo="homeSubtitulo">${escapeHtml(c.homeSubtitulo)}</p>
        </div>
        <div class="hero-info">
          <span>${icon("ticket", 16)} <span data-conteudo="homeInfoEntrada">${escapeHtml(c.homeInfoEntrada)}</span></span>
          <span>${icon("clock", 16)} <span data-conteudo="homeInfoHorario">${escapeHtml(c.homeInfoHorario)}</span></span>
          <span>${icon("pin", 16)} <span data-conteudo="homeInfoLocal">${escapeHtml(c.homeInfoLocal)}</span></span>
        </div>
      </div>
    </section>


    <section class="section">
      ${sectionHeader(c.secaoExposicoesEyebrow, c.secaoExposicoesTitulo, "exposicoes.html", "secaoExposicoesEyebrow", "secaoExposicoesTitulo")}
      <div id="exhibitionCarousel"></div>
    </section>

    <section class="section dark-band">
      ${sectionHeader(c.secaoAtividadesEyebrow, c.secaoAtividadesTitulo, "exposicoes/longa-duracao", "secaoAtividadesEyebrow", "secaoAtividadesTitulo")}
      <p class="longa-home-texto" data-conteudo="secaoLongaTexto">${escapeHtml(c.secaoLongaTexto)}</p>
      <div class="longa-home-fotos" aria-label="Fotos da exposição Percorrer São Pedro">
        <div class="longa-home-track">
          ${[1, 2, 3, 4].map((n) => `<a class="longa-home-foto" href="exposicoes/longa-duracao"><img src="images/longa-duracao-${n}.webp" alt="Foto ${n} da exposição de longa duração" loading="lazy" /></a>`).join("")}
          ${[1, 2, 3, 4].map((n) => `<a class="longa-home-foto longa-home-foto-copia" href="exposicoes/longa-duracao" aria-hidden="true" tabindex="-1"><img src="images/longa-duracao-${n}.webp" alt="" loading="lazy" /></a>`).join("")}
        </div>
      </div>
      <div style="height:54px"></div>
      ${sectionHeader(c.secaoOficinasEyebrow, c.secaoOficinasTitulo, "oficinas.html", "secaoOficinasEyebrow", "secaoOficinasTitulo")}
      ${grid("oficinas", oficinas, 3)}
    </section>

    ${galeriaHomeHtml()}

    <section class="section">
      ${sectionHeader(c.secaoNoticiasEyebrow, c.secaoNoticiasTitulo, "noticias.html", "secaoNoticiasEyebrow", "secaoNoticiasTitulo")}
      ${grid("noticias", noticias, 3)}
    </section>

    <section class="section" id="sobre">
      <div class="about-grid">
        <img src="images/museu-fachada.webp" alt="Prédio histórico do Museu Gustavo Teixeira" />
        <div class="about-copy">
          <span class="eyebrow" data-conteudo="sobreEyebrow">${escapeHtml(c.sobreEyebrow)}</span>
          <h2 data-conteudo="sobreTitulo">${escapeHtml(c.sobreTitulo)}</h2>
          <div data-conteudo-paragrafos="sobreTexto">${paragrafosHtml(c.sobreTexto)}</div>
        </div>
      </div>
    </section>

    <section class="section" id="visitacao">
      ${sectionHeader(c.visitaEyebrow, c.visitaTitulo, "", "visitaEyebrow", "visitaTitulo")}
      <div class="visit-card">
        <div class="visit-item">${icon("clock", 26)}<h3 data-conteudo="visitaHorarioTitulo">${escapeHtml(c.visitaHorarioTitulo)}</h3><p data-conteudo-quebras="visitaHorarioTexto">${escapeHtml(c.visitaHorarioTexto).replace(/\n/g, "<br />")}</p></div>
        <div class="visit-item">${icon("pin", 26)}<h3 data-conteudo="visitaEnderecoTitulo">${escapeHtml(c.visitaEnderecoTitulo)}</h3><p data-conteudo="visitaEnderecoTexto">${escapeHtml(c.visitaEnderecoTexto)}</p></div>
        <div class="visit-item">${icon("ticket", 26)}<h3 data-conteudo="visitaEntradaTitulo">${escapeHtml(c.visitaEntradaTitulo)}</h3><p data-conteudo="visitaEntradaTexto">${escapeHtml(c.visitaEntradaTexto)}</p></div>
      </div>
      <iframe class="map-frame" title="Mapa do Museu Municipal Gustavo Teixeira" loading="lazy" src="https://www.google.com/maps?q=Rua%20Joaquim%20Teixeira%20de%20Toledo%2C%20524%20-%20Centro%2C%20S%C3%A3o%20Pedro%2FSP&output=embed"></iframe>
    </section>`);

  startCarousel(exposicoes);
  if (window.location.hash) document.querySelector(window.location.hash)?.scrollIntoView();
  if (!refreshed) {
    const remote = await Promise.all([
      fetchItems("exposicoes"), fetchItems("oficinas"), fetchItems("noticias")
    ]);
    const before = [exposicoes, oficinas, noticias].map((list) => list.map((item) => item.slug).join(",")).join("|") + "#" + JSON.stringify(galeriaAtuais());
    const after = remote.map((list, i) => publicItems(["exposicoes","oficinas","noticias"][i], list).map((item) => item.slug).join(",")).join("|") + "#" + JSON.stringify(galeriaFromItem(remote[2].find((item) => item.slug === GALERIA_SLUG)) ?? GALERIA_PADRAO);
    if (before !== after) renderHome(true);
  }
}

function startCarousel(items) {
  const holder = document.getElementById("exhibitionCarousel");
  if (!holder) return;
  const visible = items.slice(0, 9);
  if (!visible.length) { holder.innerHTML = `<div class="carousel-track">${longaDuracaoCard()}</div>`; return; }
  let index = 0;
  const draw = () => {
    const ordered = visible.map((_, offset) => visible[(index + offset) % visible.length]).slice(0, 2);
    holder.innerHTML = `
      <div class="carousel-track">${ordered.map((item) => card("exposicoes", item)).join("")}${longaDuracaoCard()}</div>
      <div class="carousel-controls">
        <button type="button" id="carouselPrev" aria-label="Exposição anterior">‹</button>
        <button type="button" id="carouselNext" aria-label="Próxima exposição">›</button>
      </div>`;
    document.getElementById("carouselPrev").onclick = () => { index = (index - 1 + visible.length) % visible.length; draw(); };
    document.getElementById("carouselNext").onclick = () => { index = (index + 1) % visible.length; draw(); };
  };
  draw();
  if (visible.length > 1) window.setInterval(() => { index = (index + 1) % visible.length; draw(); }, 4500);
}

const LIST_INFO = {
  exposicoes: ["listaExposicoesTitulo", "listaExposicoesIntro"],
  "atividades-culturais": ["listaAtividadesTitulo", "listaAtividadesIntro"],
  oficinas: ["listaOficinasTitulo", "listaOficinasIntro"],
  noticias: ["listaNoticiasTitulo", "listaNoticiasIntro"]
};

async function renderList(type, refreshed = false) {
  const [titleKey, introKey] = LIST_INFO[type];
  const c = conteudosAtuais();
  const items = publicItems(type, initialItems(type));
  const buscaSalva = type === "noticias" ? (window.__museuNewsSearch || "") : "";
  const filtros = type === "noticias" ? `<div class="news-tools"><details class="news-filters-box"><summary><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg> Filtrar por:</summary><div class="news-filters"><select id="newsTagFilter"><option value="todas">Todas</option><option value="cultura">Cultura</option><option value="museu">Museu</option></select><select id="newsOrder"><option value="novas">Mais novas</option><option value="antigas">Mais antigas</option></select><label>Data inicial<input id="newsDateStart" type="date" /></label><label>Data final<input id="newsDateEnd" type="date" /></label></div></details><div class="news-search${buscaSalva ? " open" : ""}" id="newsSearchBox"><button type="button" id="newsSearchToggle" aria-label="Pesquisar notícias" aria-expanded="${buscaSalva ? "true" : "false"}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg></button><input id="newsSearchInput" type="search" placeholder="Pesquisar notícia..." aria-label="Pesquisar notícia" value="${escapeHtml(buscaSalva)}" /><button type="button" id="newsSearchClose" aria-label="Fechar pesquisa"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div><div id="newsGrid">${grid(type, items)}</div>` : grid(type, items);
  chrome(`<section class="page-shell"><span class="eyebrow">Museu Gustavo Teixeira</span><h1 data-conteudo="${titleKey}">${escapeHtml(c[titleKey])}</h1><p class="page-intro" data-conteudo="${introKey}">${escapeHtml(c[introKey])}</p>${filtros}</section>`);
  if (type === "noticias") {
    const aplicar = () => {
      const tag = document.getElementById("newsTagFilter").value;
      const ordem = document.getElementById("newsOrder").value;
      const ini = document.getElementById("newsDateStart").value;
      const fim = document.getElementById("newsDateEnd").value;
      const normalizar = (t) => String(t || "").replace(/<[^>]*>/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const busca = normalizar(document.getElementById("newsSearchInput").value).trim();
      window.__museuNewsSearch = document.getElementById("newsSearchInput").value;
      let lista = items.filter((i) => (tag === "todas" || (i.duration_text || "museu") === tag) && (!ini || (i.created_at || "").slice(0, 10) >= ini) && (!fim || (i.created_at || "").slice(0, 10) <= fim) && (!busca || normalizar([i.title, i.description, i.author].join(" ")).includes(busca)));
      lista.sort((a, b) => ordem === "novas" ? String(b.created_at || "").localeCompare(String(a.created_at || "")) : String(a.created_at || "").localeCompare(String(b.created_at || "")));
      document.getElementById("newsGrid").innerHTML = grid(type, lista);
    };
    ["newsTagFilter", "newsOrder", "newsDateStart", "newsDateEnd"].forEach((id) => document.getElementById(id).onchange = aplicar);
    const caixaBusca = document.getElementById("newsSearchBox");
    const campoBusca = document.getElementById("newsSearchInput");
    const botaoBusca = document.getElementById("newsSearchToggle");
    botaoBusca.onclick = () => { caixaBusca.classList.add("open"); botaoBusca.setAttribute("aria-expanded", "true"); window.setTimeout(() => campoBusca.focus(), 180); };
    document.getElementById("newsSearchClose").onclick = () => { campoBusca.value = ""; window.__museuNewsSearch = ""; caixaBusca.classList.remove("open"); botaoBusca.setAttribute("aria-expanded", "false"); aplicar(); botaoBusca.focus(); };
    campoBusca.oninput = aplicar;
    campoBusca.onkeydown = (e) => { if (e.key === "Escape") document.getElementById("newsSearchClose").click(); };
    if (buscaSalva) aplicar();
  }
  if (!refreshed) {
    const remote = publicItems(type, await fetchItems(type));
    if (remote.map((item) => item.slug).join(",") !== items.map((item) => item.slug).join(",")) renderList(type, true);
  }
}

async function renderDetail(type, refreshed = false) {
  const slug = params.get("slug") || "";
  if (type === "noticias" && isReservedNoticiaSlug(slug)) {
    window.location.href = slug === GALERIA_SLUG ? "galeria-de-fotos.html"
      : slug === PUBLICACOES_SLUG ? "publicacoes.html"
      : slug === CONTEUDOS_SLUG || slug === POPUPS_SLUG || slug === SENHAS_SLUG ? "index.html"
      : slug === "exposicao-longa-duracao" ? "exposicoes/longa-duracao"
      : slug === "historia-do-museu" ? "historia-do-museu.html" : "historia-gustavo-teixeira.html";
    return;
  }
  const items = initialItems(type);
  const item = items.find((entry) => entry.slug === slug);
  if (!item && !refreshed) {
    const remote = await fetchItems(type);
    if (remote.some((entry) => entry.slug === slug)) return renderDetail(type, true);
  }
  if (!item) {
    chrome(`<section class="page-shell"><h1>Não encontrado</h1><p class="page-intro">Este conteúdo não foi encontrado ou ainda não foi publicado neste navegador.</p><a class="primary-button" href="${TYPES[type].path}">Voltar para ${TYPES[type].label}</a></section>`);
    return;
  }
  atualizarMetaSeo(`${item.title} | Museu Gustavo Teixeira`, textoPuroSeo(item.description) || `${item.title} no Museu Municipal Gustavo Teixeira, em São Pedro/SP.`, `/${TYPES[type].detail.replace(".html", "")}?slug=${encodeURIComponent(item.slug)}`, item.image_url, type, { "@context": "https://schema.org", "@type": type === "noticias" ? "NewsArticle" : type === "exposicoes" ? "ExhibitionEvent" : "Event", headline: item.title, name: item.title, description: textoPuroSeo(item.description, 300), image: item.image_url || undefined, startDate: item.starts_at || undefined, endDate: item.ends_at || undefined, datePublished: item.created_at || undefined, author: item.author ? { "@type": "Person", name: item.author } : undefined, location: { "@type": "Museum", name: "Museu Municipal Gustavo Teixeira", address: { "@type": "PostalAddress", streetAddress: "Rua Joaquim Teixeira de Toledo, 524 - Centro", addressLocality: "São Pedro", addressRegion: "SP", addressCountry: "BR" } }, isAccessibleForFree: true });
  const photos = Array.isArray(item.photos) ? item.photos.filter(Boolean) : [];
  chrome(`
    <article class="detail-shell${type !== "noticias" && expoIndisponivel(item) ? " expo-indisponivel" : ""}">
      <a class="back-link" href="${TYPES[type].path}">‹ Voltar para ${TYPES[type].label}</a>
      <span class="eyebrow">${TYPES[type].label}</span>
      <h1>${escapeHtml(item.title)}</h1>
      <div class="detail-meta">
        <span>${icon("calendar", 17)} ${escapeHtml(dateRange(item) || formatDate(item.created_at))}</span>
        ${expoDuracao(item) ? `<span>${icon("clock", 17)} ${escapeHtml(expoDuracao(item))}</span>` : ""}
        ${item.author ? `<span class="author-line">${fotoAutor(item.author) ? `<img class="author-photo" src="${escapeHtml(fotoAutor(item.author))}" alt="${escapeHtml(item.author)}" />` : ""}Publicado por: ${escapeHtml(item.author.includes("Miguel") ? "Miguel Fracassi" : item.author)}</span>` : ""}
      </div>
      ${cardImage(item, true)}
      <div class="rich-text">${sanitizeHtml(item.description || "")}</div>
      ${photos.length > 1 ? `<div class="photo-grid">${photos.map((photo, index) => `<img src="${escapeHtml(photo)}" alt="${escapeHtml(item.title)} — foto ${index + 1}" />`).join("")}</div>` : ""}
    </article>`);
}

async function fileToDataUrl(file) {
  if (!file) return "";
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.84);
}


// Monta o item da notícia pra salvar a partir do atual, preservando slug,
// data de criação e tudo que não foi alterado. Se a imagem/banner mudou,
// troca a foto antiga pela nova na lista de fotos (ou coloca na frente).
function montarItemNoticia(atual, mudancas = {}) {
  const item = {
    slug: atual.slug,
    title: atual.title || "",
    description: atual.description || "",
    image_url: atual.image_url || "",
    photos: Array.isArray(atual.photos) ? [...atual.photos] : [],
    duration_text: atual.duration_text || "",
    starts_at: atual.starts_at || null,
    ends_at: atual.ends_at || null,
    author: atual.author || "",
    created_at: atual.created_at || new Date().toISOString()
  };
  for (const campo of ["title", "description", "duration_text", "author"]) {
    if (mudancas[campo] !== undefined) item[campo] = mudancas[campo];
  }
  if (Array.isArray(mudancas.photos)) item.photos = [...mudancas.photos];
  if (mudancas.image_url && mudancas.image_url !== atual.image_url) {
    const antiga = atual.image_url || "";
    const posicao = antiga ? item.photos.indexOf(antiga) : -1;
    if (posicao >= 0) item.photos[posicao] = mudancas.image_url;
    else item.photos.unshift(mudancas.image_url);
    item.image_url = mudancas.image_url;
  }
  item.photos = [...new Set(item.photos.filter(Boolean))];
  return item;
}

// Progresso do botão "segure para excluir": 0 a 1 conforme o tempo segurando.
function progressoSegurar(inicio, agora, duracao = 1500) {
  if (!inicio) return 0;
  return Math.max(0, Math.min(1, (agora - inicio) / duracao));
}

const FORM_INFO = {
  exposicoes: ["Registrar exposição", "Cadastre foto, nome, descrição formatada, tempo de permanência e período da exposição."],
  "atividades-culturais": ["Registrar atividade cultural", "Cadastre foto, título, descrição e os dias da atividade."],
  oficinas: ["Registrar oficina", "Cadastre banner, título, descrição e o período da oficina."],
  noticias: ["Publicar notícia", "Cadastre banner, título, descrição formatada, fotos e quem está publicando."]
};

function renderForm(type) {
  const session = requireAuth();
  if (!session) return;
  const editSlug = params.get("edit") || "";
  const existing = editSlug ? initialItems(type).find((item) => item.slug === editSlug) : null;
  const permissaoForm = type === "noticias"
    ? (existing ? "noticias.editar" : "noticias.criar")
    : { exposicoes: "exposicoes", "atividades-culturais": "atividades", oficinas: "oficinas" }[type]
      + (existing ? ".gerenciar" : ".criar");
  if (!temPermissao(session, permissaoForm)) return renderSemPermissao();
  const [heading, intro] = FORM_INFO[type];
  const isExhibition = type === "exposicoes";
  const isNews = type === "noticias";
  chrome(`
    <section class="page-shell narrow">
      <span class="eyebrow">Área de cadastro</span>
      <h1>${existing ? "Editar" : heading}</h1>
      <p class="page-intro">${intro}</p>
      <form class="admin-form" id="adminForm">
        <label>${isNews || type === "oficinas" ? "Banner" : "Foto"}<input type="file" id="imageFile" accept="image/*" /></label>
        <label>${isExhibition ? "Nome da exposição" : "Título"}<input id="title" required placeholder="${isExhibition ? "Ex.: Percorrer São Pedro" : "Digite o título"}" /></label>
        <div class="field-label">Descrição
          <div class="editor">
            <div class="editor-toolbar">
              <button type="button" data-command="bold"><strong>N</strong></button>
              <button type="button" data-command="italic"><em>I</em></button>
              <button type="button" data-command="underline"><u>S</u></button>
              <span class="toolbar-separator"></span>
              <button type="button" data-block="P">Texto</button>
              <button type="button" data-block="H2">Título grande</button>
              <button type="button" data-block="H3">Título médio</button>
              <span class="toolbar-separator"></span>
              <button type="button" data-size="2">A−</button>
              <button type="button" data-size="5">A+</button>
              <button type="button" data-command="insertUnorderedList">• Lista</button>
              <button type="button" data-command="insertOrderedList">1. Lista</button>
              <button type="button" id="linkButton">Link</button>
              <button type="button" id="contentButton">Botão</button>
            </div>
            <div class="editor-area" id="description" contenteditable="true" data-placeholder="Escreva a descrição aqui…"></div>
          </div>
        </div>
        ${isExhibition ? '<label>Tempo que vai ficar<input id="duration" placeholder="Ex.: 3 meses / exposição de longa duração" /></label>' : ""}
        ${!isNews ? `<div class="form-grid"><label>Começa em<input type="date" id="startsAt" required /></label><label>Termina em<input type="date" id="endsAt" required /></label></div>` : ""}
        ${isNews ? `
          <label>Fotos da notícia<input type="file" id="photoFiles" accept="image/*" multiple /></label>
          <div class="field-label">Publicado por:
            <div class="author-select">
              <button type="button" class="author-button" id="authorButton"><span id="authorLabel">Selecione quem publica</span><span>⌄</span></button>
              <div class="author-menu" id="authorMenu" hidden>
                ${["Luiz Fernando", "Outro", "Miguel Fracassi"].map((name) => `<button type="button" data-author="${name}"><span class="author-avatar">${name[0]}</span>${name}</button>`).join("")}
              </div>
            </div>
          </div>
          <label id="otherAuthorWrap" hidden>Nome de quem publica<input id="otherAuthor" placeholder="Digite o nome" /></label><label>Tag<select id="newsTag"><option value="museu">Museu</option><option value="cultura">Cultura</option></select></label>` : ""}
        <button class="primary-button submit-button" type="submit" id="submitButton"><span class="btn-progress" aria-hidden="true"></span><span class="btn-label">${isNews ? "Publicar notícia" : "Cadastrar"} ${icon("arrow", 17)}</span></button>
        <p class="form-status" id="formStatus" role="status" hidden></p>
      </form>
    </section>`);

  const editor = document.getElementById("description");
  if (existing) {
    document.getElementById("title").value = existing.title || "";
    editor.innerHTML = existing.description || "";
    if (isExhibition) document.getElementById("duration").value = expoDuracao(existing);
    if (!isNews) {
      document.getElementById("startsAt").value = existing.starts_at || "";
      document.getElementById("endsAt").value = existing.ends_at || "";
    }
  }
  document.querySelectorAll("[data-command]").forEach((button) => {
    button.onclick = () => { document.execCommand(button.dataset.command, false, null); editor.focus(); };
  });
  document.querySelectorAll("[data-block]").forEach((button) => {
    button.onclick = () => { document.execCommand("formatBlock", false, button.dataset.block); editor.focus(); };
  });
  document.querySelectorAll("[data-size]").forEach((button) => {
    button.onclick = () => { document.execCommand("fontSize", false, button.dataset.size); editor.focus(); };
  });
  const normalizeUrl = (raw) => {
    let url = String(raw || "").trim();
    if (!url) return "";
    if (/^(mailto:|tel:)/i.test(url)) return url;
    if (!/^https?:\/\//i.test(url)) url = `https://${url.replace(/^www\./i, "www.")}`;
    return url;
  };
  document.getElementById("linkButton").onclick = () => {
    const selected = String(window.getSelection() || "").trim();
    const url = normalizeUrl(window.prompt("Cole o link:"));
    if (!url) { editor.focus(); return; }
    if (selected) document.execCommand("createLink", false, url);
    else {
      const title = window.prompt("Texto do link:", url) || url;
      document.execCommand("insertHTML", false, `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)}</a>&nbsp;`);
    }
    editor.focus();
  };
  document.getElementById("contentButton").onclick = () => {
    const selected = String(window.getSelection() || "").trim();
    const title = window.prompt("Título do botão:", selected || "Saiba mais");
    if (!title) { editor.focus(); return; }
    const url = normalizeUrl(window.prompt("Link do botão:"));
    if (!url) { editor.focus(); return; }
    const choice = String(window.prompt("Cor do botão: vermelho, preto, branco ou código hex (ex.: #049ad4)", "vermelho") || "vermelho").trim().toLowerCase();
    const colors = { vermelho: ["#D9A631", "#ffffff", "#D9A631"], preto: ["#222222", "#ffffff", "#222222"], branco: ["#ffffff", "#D9A631", "#D9A631"] };
    const hex = choice.match(/^#[0-9a-f]{3,8}$/i) ? choice : null;
    const [bg, fg, bd] = hex ? [hex, "#ffffff", hex] : (colors[choice] || colors.vermelho);
    document.execCommand("insertHTML", false, `<a class="conteudo-botao" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="background:${bg};color:${fg};border-color:${bd}">${escapeHtml(title)}</a>&nbsp;`);
    editor.focus();
  };

  let author = "";
  if (isNews) {
    const menu = document.getElementById("authorMenu");
    document.getElementById("authorButton").onclick = () => { menu.hidden = !menu.hidden; };
    menu.querySelectorAll("[data-author]").forEach((button) => {
      button.onclick = () => {
        author = button.dataset.author;
        document.getElementById("authorLabel").textContent = author;
        document.getElementById("otherAuthorWrap").hidden = author !== "Outro";
        menu.hidden = true;
      };
    });
  }

  document.getElementById("adminForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = document.getElementById("formStatus");
    const submit = document.getElementById("submitButton");
    const rotuloOriginal = submit.querySelector(".btn-label").innerHTML;
    const restaurarBotao = () => {
      submit.classList.remove("is-progress");
      submit.querySelector(".btn-progress").style.width = "0%";
      submit.querySelector(".btn-label").innerHTML = rotuloOriginal;
      submit.disabled = false;
    };
    if (isNews) {
      const autorEscolhido = author === "Outro" ? document.getElementById("otherAuthor").value.trim() : author;
      if (!autorEscolhido) {
        status.hidden = false;
        status.textContent = "Selecione quem está publicando a notícia.";
        return;
      }
    }
    status.hidden = false;
    status.textContent = isNews ? "Publicando…" : "Salvando…";
    submit.disabled = true;
    try {
      if (isNews) {
        // Botão vira progresso: enche em 5 segundos e só então publica
        submit.classList.add("is-progress");
        const barra = submit.querySelector(".btn-progress");
        const rotulo = submit.querySelector(".btn-label");
        const inicio = performance.now();
        await new Promise((resolve) => {
          const passo = (agora) => {
            const pct = Math.min(100, Math.round(((agora - inicio) / 5000) * 100));
            barra.style.width = `${pct}%`;
            rotulo.textContent = `Publicando… ${pct}%`;
            if (pct < 100) requestAnimationFrame(passo); else resolve();
          };
          requestAnimationFrame(passo);
        });
      }
      const imageUrl = await fileToDataUrl(document.getElementById("imageFile").files[0]);
      const photoFiles = isNews ? [...document.getElementById("photoFiles").files] : [];
      const photos = isNews ? await Promise.all(photoFiles.map(fileToDataUrl)) : [];
      const title = document.getElementById("title").value.trim();
      const item = {
        slug: existing?.slug || slugify(title),
        title,
        description: editor.innerHTML,
        image_url: imageUrl || photos[0] || existing?.image_url || "",
        photos: isNews ? ([imageUrl, ...photos].filter(Boolean).length ? [imageUrl, ...photos].filter(Boolean) : (existing?.photos || [])) : [],
        duration_text: isNews ? document.getElementById("newsTag").value : ((isExhibition ? document.getElementById("duration").value.trim() : expoDuracao(existing || {})) + (existing && expoIndisponivel(existing) ? "|indisponivel" : "")),
        starts_at: isNews ? null : document.getElementById("startsAt").value || null,
        ends_at: isNews ? null : document.getElementById("endsAt").value || null,
        author: isNews ? (author === "Outro" ? document.getElementById("otherAuthor").value.trim() : author) : "",
        created_at: new Date().toISOString()
      };
      if (isNews && !item.author) throw new Error("Selecione quem está publicando a notícia.");
      const password = session.password || "";

      const response = await fetch(`/api/content?type=${encodeURIComponent(type)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.email || "", password, item, acao: existing ? "editar" : "criar" })
      }).catch(() => null);
      const data = response ? await response.json().catch(() => ({})) : {};

      if (response?.ok) {
        if (isNews) {
          submit.querySelector(".btn-label").textContent = "Publicado!";
          status.textContent = "Notícia publicada.";
          await new Promise((resolve) => setTimeout(resolve, 700));
          restaurarBotao();
        }
        window.location.href = `${TYPES[type].detail}?slug=${encodeURIComponent(data.item?.slug || item.slug)}`;
        return;
      }
      if (!response || data.code === "SUPABASE_NOT_CONFIGURED") {
        const verify = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: session.email || "", password })
        }).catch(() => null);
        if (!verify?.ok) throw new Error("Sessão expirada ou login não configurado na Vercel. Entre novamente pela área do funcionário.");
        clearDeleted(type, item.slug); saveLocalItem(type, item);
        if (isNews) {
          submit.querySelector(".btn-label").textContent = "Publicado!";
          status.textContent = "Notícia publicada.";
          await new Promise((resolve) => setTimeout(resolve, 700));
          restaurarBotao();
        }
        window.location.href = `${TYPES[type].detail}?slug=${encodeURIComponent(item.slug)}`;
        return;
      }
      throw new Error(data.error || "Não foi possível salvar.");
    } catch (error) {
      status.textContent = error.message || "Não foi possível salvar.";
      restaurarBotao();
    }
  });
}


function renderLogin() {
  const next = params.get("next") || "painel-funcionario.html";
  // Já logado: entra direto, sem pedir a senha de novo.
  const session = getSession();
  if (session?.email) {
    const destinoSeguro = !next.includes("://") && !next.startsWith("//") && !next.includes("bemvindo-funcionario")
      ? next : "painel-funcionario.html";
    const destino = isSecretaria(session) ? "painel-funcionario.html" : destinoSeguro;
    window.location.replace(destino);
    return;
  }
  chrome(`
    <section class="login-shell">
      <div class="login-photo">
        <img src="images/museu-sala-aula.webp" alt="Sala de aula antiga do Museu Gustavo Teixeira" />
      </div>
      <div class="login-box">
        <img class="login-logo" src="images/logo-preta-transparente.png" alt="Museu Gustavo Teixeira" />
        <h1>Bem-vindo, funcionário</h1>
        <p>Entre para cadastrar, editar e excluir exposições, atividades culturais, oficinas e notícias.</p>
        <form id="loginForm" class="login-form">
          <label>E-mail<input type="email" id="loginEmail" required placeholder="seu@email.com" autocomplete="username" /></label>
          <label>Senha<input type="password" id="loginPassword" required placeholder="Sua senha" autocomplete="current-password" /></label>
          <button class="primary-button" type="submit" id="loginButton">Entrar ${icon("arrow", 16)}</button>
          <p class="form-status" id="loginStatus" role="status" hidden></p>
        </form>
      </div>
    </section>`);

  document.getElementById("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const status = document.getElementById("loginStatus");
    const button = document.getElementById("loginButton");
    status.hidden = false;
    status.textContent = "Entrando…";
    button.disabled = true;
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      }).catch(() => null);
      const data = response ? await response.json().catch(() => ({})) : {};
      const local = window.MUSEU_ACESSO_LOCAL;
      const localOk = local && email === local.email && password === local.password;
      if (!response?.ok && !localOk) throw new Error(data.error || "E-mail ou senha incorretos.");
      const role = response?.ok ? (data.role || "admin") : "admin";
      const nome = response?.ok ? (data.nome || "Funcionário") : "Funcionário";
      saveSession({
        email,
        password,
        role,
        nome,
        admin_geral: response?.ok ? data.admin_geral === true : true,
        permissoes: response?.ok && Array.isArray(data.permissoes) ? data.permissoes : [...TODAS_PERMISSOES]
      });
      const destinoSeguro = !next.includes("://") && !next.startsWith("//") && !next.includes("bemvindo-funcionario")
        ? next : "painel-funcionario.html";
      window.location.href = role === "secretaria" ? "painel-funcionario.html" : destinoSeguro;
    } catch (error) {
      status.textContent = error.message || "Não foi possível entrar.";
      button.disabled = false;
    }
  });
}

const REGISTER_PAGES = {
  exposicoes: "registrar-exposicao.html",
  "atividades-culturais": "registrar-atividade-cultural.html",
  oficinas: "registrar-oficinas.html",
  noticias: "publicar-noticia.html",
  excursoes: "agendar.html",
  contatos: "contato.html"
};


const REQUEST_LABELS = {
  nome: "Nome", email: "E-mail", telefone: "Telefone/WhatsApp", assunto: "Assunto",
  mensagem: "Mensagem", resposta: "Responder", municipio: "Município", uf: "UF",
  responsavel: "Responsável", horario: "Horário pretendido", visitantes: "Visitantes",
  acompanhantes: "Professores/acompanhantes", faixaEtaria: "Faixa etária",
  anoEscolar: "Ano escolar", modalidade: "Modalidade", acessibilidade: "Acessibilidade",
  objetivo: "Objetivo da visita", observacoes: "Observações"
};

function requestDetailsHtml(item, type) {
  let details = {};
  try { details = JSON.parse(item.description || "{}"); } catch { details = {}; }
  const lines = [];
  if (type === "excursoes" && item.starts_at) lines.push(["Data pretendida", formatDate(item.starts_at)]);
  if (item.created_at) lines.push(["Recebido em", formatDate(item.created_at)]);
  Object.entries(details).forEach(([key, value]) => {
    if (value === "" || value === null || value === undefined) return;
    lines.push([REQUEST_LABELS[key] || key, String(value)]);
  });
  if (!lines.length && item.description) lines.push(["Detalhes", plainText(item.description)]);
  return lines.map(([label, value]) => `<span><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</span>`).join("");
}

async function renderPainelSecretaria(session) {
  const types = ["excursoes", "contatos"];
  const draw = () => {
    chrome(`
      <section class="page-shell">
        <span class="eyebrow">Área do funcionário</span>
        <h1>Bem vindo(a), Secretária GT</h1>
        <p class="page-intro">Aqui você vê as solicitações de agendamento e as mensagens de contato recebidas pelo site. Você entrou como ${escapeHtml(session.email)}.</p>
        <button class="more-button" type="button" id="logoutButton">Sair</button>
        ${types.map((type) => {
          const items = initialItems(type);
          return `
            <div class="panel-section" id="painel-${type}">
              <div class="section-header"><h2>${TYPES[type].label}</h2></div>
              ${items.length ? `<div class="panel-list">${items.map((item) => `
                <div class="panel-item">
                  <div>
                    <strong>${escapeHtml(item.title)}</strong>
                    <span>${escapeHtml(dateRange(item) || formatDate(item.created_at))}</span>
                    <div class="request-details">${requestDetailsHtml(item, type)}</div>
                  </div>
                </div>`).join("")}</div>` : '<p class="empty-state">Nenhuma solicitação ainda.</p>'}
            </div>`;
        }).join("")}
      </section>`);
    document.getElementById("logoutButton").onclick = () => {
      clearSession();
      window.location.href = "bemvindo-funcionario.html";
    };
  };
  draw();
  await Promise.all(types.map((type) => fetchItems(type)));
  draw();
}


function autoresAtuais(){try{const i=initialItems("noticias").find(x=>x.slug===AUTORES_SLUG);return i?JSON.parse(i.description||"{}"):{}}catch{return{}}}
function fotoAutor(nome){const a=autoresAtuais();return a[nome]||a[nome.includes("Miguel")?"Miguel Fracassi":nome]||(nome.includes("Miguel")?"images/miguel-fracassi.webp?v=2":"")}
async function salvarAutores(session,mapa){await saveHistoriaItem(session,{slug:AUTORES_SLUG,title:"Fotos dos autores",description:JSON.stringify(mapa),author:"",photos:[]})}


function abrirCorteFoto(file, aoSalvar){
  const url = URL.createObjectURL(file);
  const fundo = document.createElement("div"); fundo.className = "corte-fundo";
  fundo.innerHTML = `<div class="corte-caixa"><h2>Ajustar foto</h2><div class="corte-area"><img id="corteImg" src="${url}" alt="" /><div class="corte-circulo"></div></div><label>Zoom <input type="range" id="corteZoom" min="1" max="3" step="0.01" value="1" /></label><p>Arraste a foto pra posicionar</p><div class="corte-botoes"><button type="button" id="corteCancelar">Cancelar</button><button type="button" id="corteSalvar" class="primary-button">Salvar foto</button></div></div>`;
  document.body.appendChild(fundo);
  const img = fundo.querySelector("#corteImg"), zoom = fundo.querySelector("#corteZoom");
  let escala=1, x=0, y=0, arrastando=false, sx=0, sy=0;
  const aplicar=()=>{ img.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px) scale(${escala})`; };
  img.onload=()=>{ const base=280/Math.min(img.naturalWidth,img.naturalHeight); img.style.width=img.naturalWidth*base+"px"; img.style.height=img.naturalHeight*base+"px"; aplicar(); };
  zoom.oninput=()=>{ escala=Number(zoom.value); aplicar(); };
  img.onpointerdown=e=>{ arrastando=true; sx=e.clientX-x; sy=e.clientY-y; img.setPointerCapture(e.pointerId); };
  img.onpointermove=e=>{ if(!arrastando) return; x=e.clientX-sx; y=e.clientY-sy; aplicar(); };
  img.onpointerup=()=>arrastando=false;
  fundo.querySelector("#corteCancelar").onclick=()=>fundo.remove();
  fundo.querySelector("#corteSalvar").onclick=async()=>{
    const bitmap=await createImageBitmap(file);
    const base=280/Math.min(bitmap.width,bitmap.height);
    const lado=280/(base*escala);
    const cx=bitmap.width/2 - x/(base*escala), cy=bitmap.height/2 - y/(base*escala);
    const canvas=document.createElement("canvas"); canvas.width=400; canvas.height=400;
    const ctx=canvas.getContext("2d"); ctx.beginPath(); ctx.arc(200,200,200,0,Math.PI*2); ctx.clip(); ctx.drawImage(bitmap, cx-lado/2, cy-lado/2, lado, lado, 0, 0, 400, 400);
    fundo.remove(); aoSalvar(canvas.toDataURL("image/png"));
  };
}


function renderComoUso(){
  chrome(`<section class="page-shell como-uso"><span class="eyebrow">Área do funcionário</span><h1>Como uso essa interface?</h1>
  <p>Esta é a área de configurações do site do museu. Na tela principal ficam só os quadrados vermelhos. Cada quadrado abre uma parte do site para gerenciar.</p>
  <h2>Os quadrados</h2><p>Publicações: livros da biblioteca digital. Foto dos usuários: foto de quem publica notícia, com zoom e arrastar para ajustar redonda. Conteúdos do site: textos fixos das páginas. Exposições, Atividades culturais e Oficinas: cadastrar, editar e excluir. Notícias: o blog do museu. Agendamentos: visitas de grupos recebidas. Contatos: mensagens do formulário. Histórias: textos de O Museu, Gustavo Teixeira e Exposição de Longa Duração. Popups: avisos que aparecem no site. Galeria de fotos: fotos da galeria.</p>
  <h2>Cadastrar</h2><p>Dentro de cada parte tem o botão + Novo, que abre o formulário de cadastro. Também dá para ir direto: /publicar/blog, /publicar/livro, /publicar/exposicao, /publicar/oficina e /publicar/atividade.</p>
  <h2>Editar e excluir</h2><p>Na lista de cada parte, Ver abre a página pública, Editar abre o formulário já preenchido e Excluir apaga depois de confirmar. Excluir não tem volta.</p>
  <h2>Notícias e foto de quem publica</h2><p>Ao publicar notícia, escolha quem publica. A foto aparece só dentro da notícia, não no card da lista. Para trocar a foto, vá em Foto dos usuários, clique em Mudar foto, dê zoom na barrinha, arraste para posicionar e salve.</p>
  <h2>Endereços diretos</h2><p>/configuracoes abre os quadrados. /configuracoes/blog, /configuracoes/contatos, /configuracoes/oficinas e os outros nomes abrem direto aquela parte.</p>
  <h2>Voltar</h2><p>Dentro de cada parte, o botão Voltar aos quadrados volta para a tela dos quadrados.</p>
  <h2>Sair</h2><p>O botão Sair encerra o acesso neste aparelho. Na próxima vez será preciso entrar de novo com e-mail e senha.</p>
  </section>`);
}


function ssoSession(){try{return JSON.parse(localStorage.getItem("museu-sso")||"null")}catch{return null}}
async function renderSso(){
  const path=location.pathname;
  if(path==="/sso"||path==="/sso/"){
    document.body.innerHTML=`<main class="sso-login"><h1>Olá! Bem Vindo(a) ao SSO</h1><form id="ssoForm"><label>Nome de Usuário<input id="ssoUsuario" autocomplete="username" required /></label><label>Senha<input id="ssoSenha" type="password" autocomplete="current-password" required /></label><button class="primary-button" type="submit">Entrar</button><p id="ssoErro" role="status"></p></form></main>`;
    document.getElementById("ssoForm").onsubmit=async e=>{e.preventDefault();const r=await fetch("/api/sso-login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({usuario:document.getElementById("ssoUsuario").value,senha:document.getElementById("ssoSenha").value})});const d=await r.json().catch(()=>({}));if(!d.ok){document.getElementById("ssoErro").textContent=d.erro||"Não foi possível entrar.";return}localStorage.setItem("museu-sso",JSON.stringify(d));location.href="/sso/introducao"};
    return;
  }
  const sess=ssoSession(); if(!sess){location.href="/sso";return}
  const menu=`<aside class="sso-menu"><div class="sso-menu-topo"><strong>SSO</strong><button type="button" id="ssoHamburguer" aria-label="Abrir menu" aria-expanded="false"><span></span><span></span><span></span></button></div><div class="sso-menu-links" id="ssoMenuLinks"><span>${escapeHtml(sess.nome)}${sess.role==="ti"?" · TI":""}</span><a href="/sso/visao-geral">Visão geral</a><a href="/configuracoes/excursoes">Agendamentos</a><a href="/configuracoes/contatos">Solicitação de contato</a><a href="/configuracoes/blog">Blog</a><a href="/configuracoes/publicacoes">Publicações</a><a href="/configuracoes">Painel de funcionários</a><a href="/password-reset">Mudar senha</a>${sess.role==="ti"?'<a href="/sso/rep/registros">REP · Registros</a><a href="/sso/rep/configurar">REP · Configurar</a><a href="/danger-ti">Danger TI</a>':""}<button type="button" id="ssoSair">Sair</button></div></aside>`;
  if(path.startsWith("/sso/rep/")){renderSsoRep(sess,path,menu);return}
  const ag=initialItems("excursoes").length, ct=initialItems("contatos").length;
  let corpo="";
  if(path.includes("update-ti")) corpo=`<h1>Atualizações do Site</h1><p>Última atualização do site, com texto, horário e quem publicou.</p><div class="panel-item"><div><strong>Versão 1.28.2</strong><span>17/12/2026 · Publicado por Miguel Fracassi</span></div></div>`;
  else if(path.includes("danger")) corpo=sess.role==="ti"?`<h1>Danger TI</h1><p>Publicar avisos importantes, como site com instabilidade, e marcar como resolvido.</p><form id="dangerForm"><label>Aviso<input id="dangerTitulo" required /></label><button class="primary-button" type="submit">Publicar aviso</button></form><div id="dangerLista"></div>`:`<h1>Danger TI</h1><p>Área só do TI.</p>`;
  else corpo=`<h1>Visão geral</h1><div class="painel-grade"><div class="panel-item"><div><strong>${ag}</strong><span>agendamentos</span></div></div><div class="panel-item"><div><strong>${ct}</strong><span>contatos para responder</span></div></div></div><h2>Atualizações do Site</h2><div class="panel-item"><div><strong>Versão 1.28.2</strong><span>17/12/2026 · Publicado por Miguel Fracassi</span></div><a class="more-button" href="/sso/update-ti">Ver mais</a></div><h2>Criar solicitação pro site</h2><form id="solicForm"><label>Pra quando essa atualização?<input id="solQuando" required /></label><label>Qual essa atualização?<textarea id="solQual" required></textarea></label><label>Retirar algo?<input id="solRetirar" /></label><button class="primary-button" type="submit">Enviar solicitação</button><p id="solOk"></p></form>`;
  chrome(`<section class="page-shell sso-layout">${menu}<div class="sso-corpo">${corpo}</div></section>`);
  const hb=document.getElementById("ssoHamburguer");hb.onclick=()=>{const l=document.getElementById("ssoMenuLinks");const aberto=l.classList.toggle("aberto");hb.setAttribute("aria-expanded",aberto);hb.setAttribute("aria-label",aberto?"Fechar menu":"Abrir menu")};document.getElementById("ssoSair").onclick=()=>{localStorage.removeItem("museu-sso");location.href="/sso"};
  const sf=document.getElementById("solicForm"); if(sf) sf.onsubmit=e=>{e.preventDefault();document.getElementById("solOk").textContent="Solicitação registrada.";sf.reset()};
  const df=document.getElementById("dangerForm"); if(df) df.onsubmit=e=>{e.preventDefault();const t=document.getElementById("dangerTitulo").value;document.getElementById("dangerLista").innerHTML+=`<div class="panel-item"><div><strong>${escapeHtml(t)}</strong><span>Em andamento</span></div><button type="button" onclick="this.parentElement.querySelector('span').textContent='Resolvido'">Marcar resolvido</button></div>`;df.reset()};
}


function renderSsoIntroducao(){
  const sess=ssoSession(); if(!sess){location.href="/sso";return}
  const passos=[
    ["Pra que serve o SSO","O SSO é a entrada única da equipe do museu. Com um usuário e uma senha você acessa a visão geral, os agendamentos, os contatos e as atualizações do site, sem precisar de várias senhas."],
    ["Níveis de segurança",`<div class="sso-niveis"><div class="sso-nivel"><span class="sso-nivel-icone">👁️</span><span>→ <strong>Nível 1:</strong> só vê. Acompanha agendamentos e contatos, sem alterar nada.</span></div><div class="sso-nivel"><span class="sso-nivel-icone">✏️</span><span>→ <strong>Nível 2:</strong> gerencia o conteúdo do museu, publica e edita, mas não mexe nas coisas de TI.</span></div><div class="sso-nivel"><span class="sso-nivel-icone">🛡️</span><span>→ <strong>Nível 3:</strong> TI. Vê e faz tudo, incluindo o Danger TI e as atualizações do site.</span></div></div>`],
    ["Visão geral","Na visão geral você vê o resumo: quantos agendamentos chegaram, quantos contatos faltam responder e a última atualização do site."],
    ["Solicitações","Precisa de uma mudança no site? Crie uma solicitação dizendo pra quando é, qual é a atualização e se é pra retirar algo. O TI recebe e faz."],
    ["Pronto pra começar","Use o menu do lado para navegar. No celular, toque no hambúrguer. Bom trabalho!"]
  ];
  let i=0;
  const draw=()=>{document.body.innerHTML=`<main class="sso-intro"><div class="sso-intro-card" key="${i}"><span class="sso-intro-passo">${i+1} de ${passos.length}</span><h1>${passos[i][0]}</h1><p>${passos[i][1]}</p><button class="primary-button" id="introContinuar" type="button">${i===passos.length-1?"Entrar":"Continuar"}</button></div></main>`;
    document.getElementById("introContinuar").onclick=()=>{i++; if(i>=passos.length) location.href="/sso/visao-geral"; else draw();};};
  draw();
}

async function renderPainel() {
  const session = requireAuth();
  if (!session) return;
  if (isSecretaria(session)) return renderPainelSecretaria(session);
  const types = Object.keys(TYPES);
  const secaoUrl = location.pathname.startsWith("/configuracoes/") ? location.pathname.split("/")[2] : "";
  const AREA_PERMISSOES = {
    "painel-publicacoes": ["publicacoes.criar", "publicacoes.gerenciar"],
    "painel-fotos": ["fotos-usuarios.gerenciar"],
    "painel-conteudos": ["conteudos.gerenciar", "historias.gerenciar"],
    "painel-exposicoes": ["exposicoes.criar", "exposicoes.gerenciar"],
    "painel-atividades-culturais": ["atividades.criar", "atividades.gerenciar"],
    "painel-oficinas": ["oficinas.criar", "oficinas.gerenciar"],
    "painel-noticias": ["noticias.criar", "noticias.editar", "noticias.excluir"],
    "painel-excursoes": ["agendamentos.ver", "agendamentos.gerenciar"],
    "painel-contatos": ["contatos.ver", "contatos.gerenciar"],
    "painel-historias": ["historias.gerenciar"],
    "painel-popups": ["popups.criar", "popups.gerenciar"],
    "painel-galeria": ["galeria.publicar", "galeria.gerenciar"],
    "painel-acesso": ["acessos.criar", "acessos.gerenciar"]
  };
  const podeArea = (id) => temAlgumaPermissao(session, AREA_PERMISSOES[id] || []);

  // ----- Cards de notícias (blog) com menu "Mais" e popups -----
  const podeEditarNoticia = temPermissao(session, "noticias.editar");
  const podeExcluirNoticia = temPermissao(session, "noticias.excluir");
  const nomeAutor = (item) => (item.author || "").includes("Miguel") ? "Miguel Fracassi" : (item.author || "");
  const categoriaNoticia = (item) => item.duration_text === "cultura" ? "Cultura" : item.duration_text === "museu" ? "Museu" : "";

  function blogCardHtml(item) {
    const autor = nomeAutor(item);
    const foto = autor ? fotoAutor(autor) : "";
    const categoria = categoriaNoticia(item);
    const mostrarMais = podeEditarNoticia || podeExcluirNoticia;
    return `
      <article class="blog-card" data-blog-card="${escapeHtml(item.slug)}">
        <a class="blog-card-media" href="noticia.html?slug=${encodeURIComponent(item.slug)}">
          ${cardImage(item)}
          ${categoria ? `<span class="blog-card-categoria">${categoria}</span>` : ""}
        </a>
        <div class="blog-card-body">
          <h3>${escapeHtml(item.title)}</h3>
          <div class="blog-card-meta">
            ${autor ? `<span class="blog-card-autor">Publicado por: ${foto ? `<img class="author-photo" src="${escapeHtml(foto)}" alt="" />` : `<span class="blog-avatar">${escapeHtml(autor.trim().charAt(0).toUpperCase())}</span>`}<strong>${escapeHtml(autor)}</strong></span>` : ""}
            <span class="blog-card-data">${icon("calendar", 16)} ${escapeHtml(formatDate(item.created_at))}</span>
          </div>
          ${podeEditarNoticia || mostrarMais ? `<div class="blog-card-acoes">
            ${podeEditarNoticia ? `<button type="button" class="blog-btn" data-blog-editar="${escapeHtml(item.slug)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Editar</button>` : ""}
            ${mostrarMais ? `<div class="blog-mais-wrap">
              <button type="button" class="blog-btn" data-blog-mais="${escapeHtml(item.slug)}" aria-haspopup="menu" aria-expanded="false">${icon("menu", 16)} Mais</button>
              <div class="blog-mais-menu" role="menu" hidden>
                ${podeEditarNoticia ? `
                <button type="button" role="menuitem" data-blog-opcao="publicador" data-blog-slug="${escapeHtml(item.slug)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg></span> Mudar Publicador</button>
                <button type="button" role="menuitem" data-blog-opcao="imagem" data-blog-slug="${escapeHtml(item.slug)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg></span> Mudar Imagem</button>
                <button type="button" role="menuitem" data-blog-opcao="categoria" data-blog-slug="${escapeHtml(item.slug)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.3 9.3a1 1 0 0 0 1.4 0l8.6-8.6a1 1 0 0 0 0-1.4Z"/><circle cx="7" cy="7" r="1.4"/></svg></span> Mudar Categoria</button>` : ""}
                ${podeExcluirNoticia ? `<button type="button" role="menuitem" class="blog-mais-excluir" data-blog-opcao="excluir" data-blog-slug="${escapeHtml(item.slug)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></span> Excluir</button>` : ""}
              </div>
            </div>` : ""}
          </div>` : ""}
        </div>
      </article>`;
  }


  const podeGerenciarExpo = temPermissao(session, "exposicoes.gerenciar");
  function expoCardHtml(item) {
    const indisponivel = expoIndisponivel(item);
    return `
      <article class="blog-card${indisponivel ? " expo-indisponivel" : ""}" data-expo-card="${escapeHtml(item.slug)}">
        <a class="blog-card-media" href="${TYPES.exposicoes.detail}?slug=${encodeURIComponent(item.slug)}">${cardImage(item)}${indisponivel ? `<span class="blog-card-categoria">Indisponível</span>` : ""}</a>
        <div class="blog-card-body">
          <h3>${escapeHtml(item.title)}</h3>
          <div class="blog-card-meta"><span class="blog-card-data">${icon("calendar", 16)} ${escapeHtml(dateRange(item) || formatDate(item.created_at))}</span></div>
          <div class="blog-card-acoes">
            ${podeGerenciarExpo ? `<a class="blog-btn" href="${REGISTER_PAGES.exposicoes}?edit=${encodeURIComponent(item.slug)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Editar</a>` : ""}
            <div class="blog-mais-wrap">
              <button type="button" class="blog-btn" data-blog-mais="${escapeHtml(item.slug)}" aria-haspopup="menu" aria-expanded="false">${icon("menu", 16)} Mais</button>
              <div class="blog-mais-menu" role="menu" hidden>
                <a role="menuitem" class="expo-menu-link" href="${TYPES.exposicoes.detail}?slug=${encodeURIComponent(item.slug)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span> Ver</a>
                ${podeGerenciarExpo ? `<button type="button" role="menuitem" data-expo-opcao="indisponivel" data-expo-slug="${escapeHtml(item.slug)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 4.2A9.5 9.5 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-2.2 3.1M6.6 6.6A16.9 16.9 0 0 0 2 12s3.5 8 10 8c1.6 0 3-.4 4.3-1.1"/><path d="m2 2 20 20"/><path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/></svg></span> ${indisponivel ? "Tornar Disponível" : "Deixar Indisponível"}</button>
                <button type="button" role="menuitem" class="blog-mais-excluir" data-expo-opcao="excluir" data-expo-slug="${escapeHtml(item.slug)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></span> Excluir</button>` : ""}
              </div>
            </div>
          </div>
        </div>
      </article>`;
  }
  const expoPorSlug = (slug) => publicItems("exposicoes", initialItems("exposicoes")).find((item) => item.slug === slug);
  async function salvarExpoIndisponivel(item, indisponivel) {
    const duracao = expoDuracao(item);
    const novo = { slug: item.slug, title: item.title || "", description: item.description || "", image_url: item.image_url || "", photos: Array.isArray(item.photos) ? [...item.photos] : [], duration_text: duracao + (indisponivel ? (duracao ? "|indisponivel" : "indisponivel") : ""), starts_at: item.starts_at || null, ends_at: item.ends_at || null, author: item.author || "" };
    const resposta = await fetch("/api/content?type=exposicoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.email || "", password: session.password || "", item: novo }) }).catch(() => null);
    const dados = resposta ? await resposta.json().catch(() => ({})) : {};
    if (!resposta?.ok) throw new Error(dados.error || "Não foi possível salvar. Tente de novo.");
    saveLocalItem("exposicoes", { ...item, ...novo });
  }
  function popupIndisponivelExpo(item) {
    const indisponivel = expoIndisponivel(item);
    const { fundo, fechar } = abrirPopupBlog("", `
      <p class="blog-popup-texto grande"><strong>${indisponivel ? "Tornar disponível?" : "Deixar Indisponível?"}</strong></p>
      <p class="blog-popup-texto">${indisponivel ? "A exposição volta a aparecer colorida na página. Deseja realizar essa operação mesmo?" : "O Deixar indisponível deixa a exposição na página, mas ela fica cinza, com imagem e texto cinza. Deseja realizar essa operação mesmo?"}</p>
      <p class="blog-popup-erro" role="alert" hidden></p>
      <div class="blog-popup-botoes">
        <button type="button" class="blog-btn-segurar" data-segurar-indisponivel>
          <span class="blog-segurar-preenchimento"></span>
          <span class="blog-segurar-rotulo">${indisponivel ? "Segure pra tornar disponível" : "Segure pra deixar indisponível"}</span>
        </button>
      </div>`);
    const botao = fundo.querySelector("[data-segurar-indisponivel]");
    const preenchimento = botao.querySelector(".blog-segurar-preenchimento");
    const rotulo = botao.querySelector(".blog-segurar-rotulo");
    const erro = fundo.querySelector(".blog-popup-erro");
    const rotuloPadrao = rotulo.textContent;
    let inicio = 0, quadro = 0, salvando = false;
    const parar = () => { if (salvando) return; inicio = 0; cancelAnimationFrame(quadro); preenchimento.style.width = "0%"; rotulo.textContent = rotuloPadrao; };
    const concluir = async () => {
      salvando = true; botao.disabled = true; rotulo.textContent = "Salvando…"; erro.hidden = true;
      try { await salvarExpoIndisponivel(item, !indisponivel); fechar(); draw(); }
      catch (falha) { erro.textContent = falha.message; erro.hidden = false; salvando = false; botao.disabled = false; parar(); }
    };
    const passo = () => {
      const progresso = progressoSegurar(inicio, performance.now(), 1500);
      preenchimento.style.width = `${Math.round(progresso * 100)}%`;
      rotulo.textContent = `Continue segurando… ${Math.round(progresso * 100)}%`;
      if (progresso >= 1) { concluir(); return; }
      quadro = requestAnimationFrame(passo);
    };
    const comecar = () => { if (salvando || inicio) return; inicio = performance.now(); quadro = requestAnimationFrame(passo); };
    botao.addEventListener("pointerdown", (evento) => { evento.preventDefault(); botao.setPointerCapture?.(evento.pointerId); comecar(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((nome) => botao.addEventListener(nome, parar));
    botao.addEventListener("contextmenu", (evento) => evento.preventDefault());
    botao.addEventListener("keydown", (evento) => { if ((evento.key === "Enter" || evento.key === " ") && !evento.repeat) { evento.preventDefault(); comecar(); } });
    botao.addEventListener("keyup", (evento) => { if (evento.key === "Enter" || evento.key === " ") parar(); });
  }


  const podeGerenciarLivro = temPermissao(session, "publicacoes.gerenciar");
  function livroCardHtml(livro) {
    const indisponivel = Boolean(livro.indisponivel);
    return `
      <article class="blog-card${indisponivel ? " expo-indisponivel" : ""}">
        <a class="blog-card-media" href="blib-digital/${encodeURIComponent(livro.slug)}">${livro.capa ? `<img class="card-image" src="${escapeHtml(livro.capa)}" alt="${escapeHtml(livro.titulo)}" loading="lazy" />` : `<div class="graphic-image" aria-hidden="true"><strong>${escapeHtml(livro.titulo)}</strong></div>`}${indisponivel ? `<span class="blog-card-categoria">Indisponível</span>` : ""}</a>
        <div class="blog-card-body">
          <h3>${escapeHtml(livro.titulo)}</h3>
          <div class="blog-card-meta"><span class="blog-card-data">${escapeHtml([livro.ano, livro.avaliacaoVotos ? `${mediaAvaliacao(livro).toFixed(1).replace(".", ",")} ★ (${livro.avaliacaoVotos})` : ""].filter(Boolean).join(" · "))}</span></div>
          <div class="blog-card-acoes">
            ${podeGerenciarLivro ? `<a class="blog-btn" href="publicar-livro.html?edit=${encodeURIComponent(livro.slug)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Editar</a>` : ""}
            <div class="blog-mais-wrap">
              <button type="button" class="blog-btn" data-blog-mais="${escapeHtml(livro.slug)}" aria-haspopup="menu" aria-expanded="false">${icon("menu", 16)} Mais</button>
              <div class="blog-mais-menu" role="menu" hidden>
                <a role="menuitem" class="expo-menu-link" href="blib-digital/${encodeURIComponent(livro.slug)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span> Ver</a>
                ${podeGerenciarLivro ? `<button type="button" role="menuitem" data-livro-opcao="indisponivel" data-livro-slug="${escapeHtml(livro.slug)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 4.2A9.5 9.5 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-2.2 3.1M6.6 6.6A16.9 16.9 0 0 0 2 12s3.5 8 10 8c1.6 0 3-.4 4.3-1.1"/><path d="m2 2 20 20"/><path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/></svg></span> ${indisponivel ? "Tornar Disponível" : "Deixar Indisponível"}</button>
                <button type="button" role="menuitem" class="blog-mais-excluir" data-livro-opcao="excluir" data-livro-slug="${escapeHtml(livro.slug)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></span> Excluir</button>` : ""}
              </div>
            </div>
          </div>
        </div>
      </article>`;
  }
  function popupIndisponivelLivro(livro) {
    const indisponivel = Boolean(livro.indisponivel);
    const { fundo, fechar } = abrirPopupBlog("", `
      <p class="blog-popup-texto grande"><strong>${indisponivel ? "Tornar disponível?" : "Deixar Indisponível?"}</strong></p>
      <p class="blog-popup-texto">${indisponivel ? "A publicação volta a aparecer colorida na página. Deseja realizar essa operação mesmo?" : "O Deixar indisponível deixa a publicação na página, mas ela fica cinza, com imagem e texto cinza. Deseja realizar essa operação mesmo?"}</p>
      <p class="blog-popup-erro" role="alert" hidden></p>
      <div class="blog-popup-botoes">
        <button type="button" class="blog-btn-segurar" data-segurar-indisponivel>
          <span class="blog-segurar-preenchimento"></span>
          <span class="blog-segurar-rotulo">${indisponivel ? "Segure pra tornar disponível" : "Segure pra deixar indisponível"}</span>
        </button>
      </div>`);
    const botao = fundo.querySelector("[data-segurar-indisponivel]");
    const preenchimento = botao.querySelector(".blog-segurar-preenchimento");
    const rotulo = botao.querySelector(".blog-segurar-rotulo");
    const erro = fundo.querySelector(".blog-popup-erro");
    const rotuloPadrao = rotulo.textContent;
    let inicio = 0, quadro = 0, salvando = false;
    const parar = () => { if (salvando) return; inicio = 0; cancelAnimationFrame(quadro); preenchimento.style.width = "0%"; rotulo.textContent = rotuloPadrao; };
    const concluir = async () => {
      salvando = true; botao.disabled = true; rotulo.textContent = "Salvando…"; erro.hidden = true;
      try { await salvarPublicacoes(session, publicacoesAtuais().map((item) => item.slug === livro.slug ? { ...item, indisponivel: !indisponivel } : item)); fechar(); draw(); }
      catch (falha) { erro.textContent = falha.message || "Não foi possível salvar. Tente de novo."; erro.hidden = false; salvando = false; botao.disabled = false; parar(); }
    };
    const passo = () => {
      const progresso = progressoSegurar(inicio, performance.now(), 1500);
      preenchimento.style.width = `${Math.round(progresso * 100)}%`;
      rotulo.textContent = `Continue segurando… ${Math.round(progresso * 100)}%`;
      if (progresso >= 1) { concluir(); return; }
      quadro = requestAnimationFrame(passo);
    };
    const comecar = () => { if (salvando || inicio) return; inicio = performance.now(); quadro = requestAnimationFrame(passo); };
    botao.addEventListener("pointerdown", (evento) => { evento.preventDefault(); botao.setPointerCapture?.(evento.pointerId); comecar(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((nome) => botao.addEventListener(nome, parar));
    botao.addEventListener("contextmenu", (evento) => evento.preventDefault());
    botao.addEventListener("keydown", (evento) => { if ((evento.key === "Enter" || evento.key === " ") && !evento.repeat) { evento.preventDefault(); comecar(); } });
    botao.addEventListener("keyup", (evento) => { if (evento.key === "Enter" || evento.key === " ") parar(); });
  }


  // Popup de segurar genérico (sem Cancelar, X em cima)
  function popupSegurar(titulo, pergunta, texto, rotuloPadrao, aoConcluir) {
    const { fundo, fechar } = abrirPopupBlog("", `
      <p class="blog-popup-texto grande"><strong>${pergunta}</strong></p>
      <p class="blog-popup-texto">${texto}</p>
      <p class="blog-popup-erro" role="alert" hidden></p>
      <div class="blog-popup-botoes">
        <button type="button" class="blog-btn-segurar" data-segurar-generico>
          <span class="blog-segurar-preenchimento"></span>
          <span class="blog-segurar-rotulo">${rotuloPadrao}</span>
        </button>
      </div>`);
    const botao = fundo.querySelector("[data-segurar-generico]");
    const preenchimento = botao.querySelector(".blog-segurar-preenchimento");
    const rotulo = botao.querySelector(".blog-segurar-rotulo");
    const erro = fundo.querySelector(".blog-popup-erro");
    let inicio = 0, quadro = 0, salvando = false;
    const parar = () => { if (salvando) return; inicio = 0; cancelAnimationFrame(quadro); preenchimento.style.width = "0%"; rotulo.textContent = rotuloPadrao; };
    const concluir = async () => {
      salvando = true; botao.disabled = true; rotulo.textContent = "Salvando…"; erro.hidden = true;
      try { await aoConcluir(); fechar(); draw(); }
      catch (falha) { erro.textContent = falha.message || "Não foi possível salvar. Tente de novo."; erro.hidden = false; salvando = false; botao.disabled = false; parar(); }
    };
    const passo = () => {
      const progresso = progressoSegurar(inicio, performance.now(), 1500);
      preenchimento.style.width = `${Math.round(progresso * 100)}%`;
      rotulo.textContent = `Continue segurando… ${Math.round(progresso * 100)}%`;
      if (progresso >= 1) { concluir(); return; }
      quadro = requestAnimationFrame(passo);
    };
    const comecar = () => { if (salvando || inicio) return; inicio = performance.now(); quadro = requestAnimationFrame(passo); };
    botao.addEventListener("pointerdown", (evento) => { evento.preventDefault(); botao.setPointerCapture?.(evento.pointerId); comecar(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((nome) => botao.addEventListener(nome, parar));
    botao.addEventListener("contextmenu", (evento) => evento.preventDefault());
    botao.addEventListener("keydown", (evento) => { if ((evento.key === "Enter" || evento.key === " ") && !evento.repeat) { evento.preventDefault(); comecar(); } });
    botao.addEventListener("keyup", (evento) => { if (evento.key === "Enter" || evento.key === " ") parar(); });
  }
  const NOMES_CONTEUDO = { "atividades-culturais": ["a atividade", "Atividade"], oficinas: ["a oficina", "Oficina"] };
  function conteudoCardHtml(type, item) {
    const indisponivel = expoIndisponivel(item);
    const permissao = type === "oficinas" ? "oficinas.gerenciar" : "atividades.gerenciar";
    const pode = temPermissao(session, permissao);
    return `
      <article class="blog-card${indisponivel ? " expo-indisponivel" : ""}">
        <a class="blog-card-media" href="${TYPES[type].detail}?slug=${encodeURIComponent(item.slug)}">${cardImage(item)}${indisponivel ? `<span class="blog-card-categoria">Indisponível</span>` : ""}</a>
        <div class="blog-card-body">
          <h3>${escapeHtml(item.title)}</h3>
          <div class="blog-card-meta"><span class="blog-card-data">${icon("calendar", 16)} ${escapeHtml(dateRange(item) || formatDate(item.created_at))}</span></div>
          <div class="blog-card-acoes">
            ${pode ? `<a class="blog-btn" href="${REGISTER_PAGES[type]}?edit=${encodeURIComponent(item.slug)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Editar</a>` : ""}
            <div class="blog-mais-wrap">
              <button type="button" class="blog-btn" data-blog-mais="${escapeHtml(item.slug)}" aria-haspopup="menu" aria-expanded="false">${icon("menu", 16)} Mais</button>
              <div class="blog-mais-menu" role="menu" hidden>
                <a role="menuitem" class="expo-menu-link" href="${TYPES[type].detail}?slug=${encodeURIComponent(item.slug)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span> Ver</a>
                ${pode ? `<button type="button" role="menuitem" data-conteudo-opcao="indisponivel" data-conteudo-type="${type}" data-conteudo-slug="${escapeHtml(item.slug)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 4.2A9.5 9.5 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-2.2 3.1M6.6 6.6A16.9 16.9 0 0 0 2 12s3.5 8 10 8c1.6 0 3-.4 4.3-1.1"/><path d="m2 2 20 20"/><path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/></svg></span> ${indisponivel ? "Tornar Disponível" : "Deixar Indisponível"}</button>
                <button type="button" role="menuitem" class="blog-mais-excluir" data-conteudo-opcao="excluir" data-conteudo-type="${type}" data-conteudo-slug="${escapeHtml(item.slug)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></span> Excluir</button>` : ""}
              </div>
            </div>
          </div>
        </div>
      </article>`;
  }
  function galeriaCardHtml(foto) {
    const indisponivel = Boolean(foto.indisponivel);
    const pode = temPermissao(session, "galeria.gerenciar");
    return `
      <article class="blog-card${indisponivel ? " expo-indisponivel" : ""}">
        <a class="blog-card-media" href="galeria-de-fotos.html"><img class="card-image" src="${escapeHtml(foto.foto)}" alt="${escapeHtml(foto.legenda || "Foto do museu")}" loading="lazy" />${indisponivel ? `<span class="blog-card-categoria">Indisponível</span>` : ""}</a>
        <div class="blog-card-body">
          <h3>${escapeHtml(foto.legenda || "Foto sem nome")}</h3>
          ${foto.creditos ? `<div class="blog-card-meta"><span class="blog-card-data">${escapeHtml(foto.creditos)}</span></div>` : ""}
          <div class="blog-card-acoes">
            ${pode ? `<button type="button" class="blog-btn" data-galeria-editar="${escapeHtml(foto.id)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Editar</button>` : ""}
            <div class="blog-mais-wrap">
              <button type="button" class="blog-btn" data-blog-mais="${escapeHtml(foto.id)}" aria-haspopup="menu" aria-expanded="false">${icon("menu", 16)} Mais</button>
              <div class="blog-mais-menu" role="menu" hidden>
                <a role="menuitem" class="expo-menu-link" href="galeria-de-fotos.html"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span> Ver</a>
                ${pode ? `<button type="button" role="menuitem" data-galeria-opcao="indisponivel" data-galeria-id="${escapeHtml(foto.id)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 4.2A9.5 9.5 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-2.2 3.1M6.6 6.6A16.9 16.9 0 0 0 2 12s3.5 8 10 8c1.6 0 3-.4 4.3-1.1"/><path d="m2 2 20 20"/><path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/></svg></span> ${indisponivel ? "Tornar Disponível" : "Deixar Indisponível"}</button>
                <button type="button" role="menuitem" class="blog-mais-excluir" data-galeria-opcao="excluir" data-galeria-id="${escapeHtml(foto.id)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></span> Excluir</button>` : ""}
              </div>
            </div>
          </div>
          <form class="galeria-editar-form" data-galeria-editar-form="${escapeHtml(foto.id)}" hidden>
            <label>Nome da foto<input type="text" name="legenda" maxlength="120" value="${escapeHtml(foto.legenda || "")}" /></label>
            <label>Créditos<input type="text" name="creditos" maxlength="120" placeholder="Ex.: Foto: nome do fotógrafo" value="${escapeHtml(foto.creditos || "")}" /></label>
            <button class="more-button" type="submit">Salvar</button>
            <button type="button" data-galeria-cancelar>Cancelar</button>
          </form>
        </div>
      </article>`;
  }
  function popupCardHtml(popup) {
    const pode = temPermissao(session, "popups.gerenciar");
    const video = popup.tipo !== "imagem";
    return `
      <article class="blog-card${popup.ativo ? "" : " expo-indisponivel"}">
        <div class="blog-card-media">${video ? `<video class="card-image" src="${escapeHtml(popup.media)}" muted playsinline preload="metadata"></video>` : `<img class="card-image" src="${escapeHtml(popup.media)}" alt="${escapeHtml(popup.titulo || "Popup")}" loading="lazy" />`}${popup.ativo ? "" : `<span class="blog-card-categoria">Desativado</span>`}</div>
        <div class="blog-card-body">
          <h3>${escapeHtml(popup.titulo || "Popup sem título")}</h3>
          <div class="blog-card-meta"><span class="blog-card-data">${escapeHtml(POPUP_TIPO_LABEL[popup.tipo] || "Imagem")} · ${escapeHtml(POPUP_STATUS_LABEL[popupStatus(popup, saoPauloNow())])} · ${escapeHtml(popupPeriodoTexto(popup))}</span></div>
          <div class="blog-card-acoes">
            ${pode ? `<a class="blog-btn" href="editar-popup.html?id=${encodeURIComponent(popup.id)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Editar</a>` : ""}
            <div class="blog-mais-wrap">
              <button type="button" class="blog-btn" data-blog-mais="${escapeHtml(popup.id)}" aria-haspopup="menu" aria-expanded="false">${icon("menu", 16)} Mais</button>
              <div class="blog-mais-menu" role="menu" hidden>
                <button type="button" role="menuitem" data-popup-opcao="ver" data-popup-id="${escapeHtml(popup.id)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span> Ver</button>
                ${pode ? `<button type="button" role="menuitem" data-popup-opcao="alternar" data-popup-id="${escapeHtml(popup.id)}"><span class="blog-mais-icone expo-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 4.2A9.5 9.5 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-2.2 3.1M6.6 6.6A16.9 16.9 0 0 0 2 12s3.5 8 10 8c1.6 0 3-.4 4.3-1.1"/><path d="m2 2 20 20"/><path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/></svg></span> ${popup.ativo ? "Desativar" : "Ativar"}</button>
                <button type="button" role="menuitem" class="blog-mais-excluir" data-popup-opcao="excluir" data-popup-id="${escapeHtml(popup.id)}"><span class="blog-mais-icone" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></span> Excluir</button>` : ""}
              </div>
            </div>
          </div>
        </div>
      </article>`;
  }

  const noticiaPorSlug = (slug) => publicItems("noticias", initialItems("noticias")).find((item) => item.slug === slug);

  async function salvarNoticiaBlog(atual, mudancas) {
    const item = montarItemNoticia(atual, mudancas);
    const resposta = await fetch("/api/content?type=noticias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: session.email || "", password: session.password || "", item, acao: "editar" })
    }).catch(() => null);
    const dados = resposta ? await resposta.json().catch(() => ({})) : {};
    if (!resposta?.ok) throw new Error(dados.error || "Não foi possível salvar. Tente de novo.");
    const salvo = dados.item?.slug ? { ...item, ...dados.item } : item;
    if (!salvo.created_at) salvo.created_at = atual.created_at;
    clearDeleted("noticias", salvo.slug);
    saveLocalItem("noticias", salvo);
    return salvo;
  }

  // Popup genérico: entra com animação, X em cima, clique fora/Esc fecha.
  function abrirPopupBlog(titulo, corpoHtml, grande = false) {
    const semTitulo = titulo === "";
    document.querySelector(".blog-popup-fundo")?.remove();
    const fundo = document.createElement("div");
    fundo.className = "blog-popup-fundo";
    fundo.innerHTML = `
      <div class="blog-popup${grande ? " grande" : ""}" role="dialog" aria-modal="true" aria-label="${escapeHtml(titulo)}">
        <div class="blog-popup-topo${semTitulo ? " sem-titulo" : ""}">
          ${semTitulo ? "<span></span>" : `<h2>${escapeHtml(titulo)}</h2>`}
          <button type="button" class="blog-popup-x" aria-label="Fechar">×</button>
        </div>
        <div class="blog-popup-corpo">${corpoHtml}</div>
      </div>`;
    document.body.appendChild(fundo);
    document.body.classList.add("blog-popup-aberto");
    const fechar = () => {
      fundo.remove();
      document.body.classList.remove("blog-popup-aberto");
      document.removeEventListener("keydown", aoTeclar);
    };
    const aoTeclar = (evento) => { if (evento.key === "Escape") fechar(); };
    document.addEventListener("keydown", aoTeclar);
    fundo.querySelector(".blog-popup-x").onclick = fechar;
    fundo.addEventListener("pointerdown", (evento) => { if (evento.target === fundo) fechar(); });
    fundo.querySelector("input, select, textarea, [contenteditable]")?.focus();
    return { fundo, fechar };
  }

  const botoesPopup = (rotuloSalvar) => `
    <p class="blog-popup-erro" role="alert" hidden></p>
    <div class="blog-popup-botoes">
      <button type="button" class="more-button" data-popup-cancelar>Cancelar</button>
      <button type="submit" class="blog-btn blog-btn-salvar">${rotuloSalvar}</button>
    </div>`;

  // Liga o salvar de um popup simples: mostra erro sem fechar se falhar.
  function ligarSalvarPopup(fundo, fechar, aoSalvar) {
    const form = fundo.querySelector("form");
    const erro = fundo.querySelector(".blog-popup-erro");
    fundo.querySelector("[data-popup-cancelar]").onclick = fechar;
    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const salvar = form.querySelector('[type="submit"]');
      const rotulo = salvar.textContent;
      salvar.disabled = true;
      salvar.textContent = "Salvando…";
      erro.hidden = true;
      try {
        await aoSalvar();
        fechar();
        draw();
      } catch (falha) {
        erro.textContent = falha.message || "Não foi possível salvar. Tente de novo.";
        erro.hidden = false;
        salvar.disabled = false;
        salvar.textContent = rotulo;
      }
    });
  }

  function popupPublicador(item) {
    const atual = nomeAutor(item);
    const conhecido = ["Luiz Fernando", "Miguel Fracassi"].includes(atual);
    let escolhido = conhecido ? atual : "Outro";
    const { fundo, fechar } = abrirPopupBlog("Mudar publicador", `
      <form>
          <div class="blog-opcoes">
          ${["Luiz Fernando", "Miguel Fracassi", "Outro"].map((nome) => `
            <button type="button" class="blog-opcao${escolhido === nome ? " selecionada" : ""}" data-autor-opcao="${nome}">
              ${nome !== "Outro" && fotoAutor(nome) ? `<img class="author-photo" src="${escapeHtml(fotoAutor(nome))}" alt="" />` : `<span class="blog-avatar">${nome.charAt(0)}</span>`}
              ${nome}
            </button>`).join("")}
        </div>
        <label data-outro-wrap ${conhecido ? "hidden" : ""}>Nome de quem publica
          <input type="text" data-outro-nome value="${conhecido ? "" : escapeHtml(atual)}" placeholder="Digite o nome" />
        </label>
        ${botoesPopup("Salvar publicador")}
      </form>`);
    fundo.querySelectorAll("[data-autor-opcao]").forEach((botao) => {
      botao.onclick = () => {
        escolhido = botao.dataset.autorOpcao;
        fundo.querySelectorAll("[data-autor-opcao]").forEach((b) => b.classList.toggle("selecionada", b === botao));
        fundo.querySelector("[data-outro-wrap]").hidden = escolhido !== "Outro";
        if (escolhido === "Outro") fundo.querySelector("[data-outro-nome]").focus();
      };
    });
    ligarSalvarPopup(fundo, fechar, async () => {
      const autor = escolhido === "Outro" ? fundo.querySelector("[data-outro-nome]").value.trim() : escolhido;
      if (!autor) throw new Error("Digite o nome de quem publica.");
      await salvarNoticiaBlog(item, { author: autor });
    });
  }

  function popupImagem(item) {
    let novaImagem = "";
    const { fundo, fechar } = abrirPopupBlog("Mudar imagem", `
      <form>
        <p class="blog-popup-texto">Troque a imagem principal (banner) de “${escapeHtml(item.title)}”.</p>
        <img class="blog-popup-preview" data-preview src="${escapeHtml(item.image_url || "")}" alt="Imagem atual da notícia" ${item.image_url ? "" : "hidden"} />
        <label>Nova imagem<input type="file" accept="image/*" data-nova-imagem /></label>
        ${botoesPopup("Salvar imagem")}
      </form>`);
    const salvar = fundo.querySelector('[type="submit"]');
    salvar.disabled = true;
    fundo.querySelector("[data-nova-imagem]").onchange = async (evento) => {
      const arquivo = evento.target.files[0];
      if (!arquivo) return;
      novaImagem = await fileToDataUrl(arquivo);
      const preview = fundo.querySelector("[data-preview]");
      preview.src = novaImagem;
      preview.hidden = false;
      salvar.disabled = false;
    };
    ligarSalvarPopup(fundo, fechar, async () => {
      if (!novaImagem) throw new Error("Escolha a nova imagem.");
      await salvarNoticiaBlog(item, { image_url: novaImagem });
    });
  }

  function popupCategoria(item) {
    let escolhida = item.duration_text === "cultura" ? "cultura" : "museu";
    const { fundo, fechar } = abrirPopupBlog("Mudar categoria", `
      <form>
        <p class="blog-popup-texto">Em qual categoria “${escapeHtml(item.title)}” fica no blog?</p>
        <div class="blog-opcoes">
          ${[["museu", "", "Museu"], ["cultura", "", "Cultura"]].map(([valor, emoji, rotulo]) => `
            <button type="button" class="blog-opcao${escolhida === valor ? " selecionada" : ""}" data-categoria-opcao="${valor}">
              <span aria-hidden="true">${emoji}</span> ${rotulo}
            </button>`).join("")}
        </div>
        ${botoesPopup("Salvar categoria")}
      </form>`);
    fundo.querySelectorAll("[data-categoria-opcao]").forEach((botao) => {
      botao.onclick = () => {
        escolhida = botao.dataset.categoriaOpcao;
        fundo.querySelectorAll("[data-categoria-opcao]").forEach((b) => b.classList.toggle("selecionada", b === botao));
      };
    });
    ligarSalvarPopup(fundo, fechar, async () => {
      await salvarNoticiaBlog(item, { duration_text: escolhida });
    });
  }

  function popupExcluir(item) {
    const { fundo, fechar } = abrirPopupBlog("Excluir Postagem", `
      <p class="blog-popup-texto grande">Você deseja excluir essa publicação?</p>
      <p class="blog-popup-texto">“${escapeHtml(item.title)}” sai do site e não dá pra desfazer. Pra confirmar, segure o botão vermelho até ele encher.</p>
      <p class="blog-popup-erro" role="alert" hidden></p>
      <div class="blog-popup-botoes">
        <button type="button" class="more-button" data-popup-cancelar>Cancelar</button>
        <button type="button" class="blog-btn-segurar" data-segurar-excluir>
          <span class="blog-segurar-preenchimento"></span>
          <span class="blog-segurar-rotulo">Segure pra excluir</span>
        </button>
      </div>`);
    fundo.querySelector("[data-popup-cancelar]").onclick = fechar;
    const botao = fundo.querySelector("[data-segurar-excluir]");
    const preenchimento = botao.querySelector(".blog-segurar-preenchimento");
    const rotulo = botao.querySelector(".blog-segurar-rotulo");
    const erro = fundo.querySelector(".blog-popup-erro");
    let inicio = 0;
    let quadro = 0;
    let excluindo = false;
    const parar = () => {
      if (excluindo) return;
      inicio = 0;
      cancelAnimationFrame(quadro);
      preenchimento.style.width = "0%";
      rotulo.textContent = "Segure pra excluir";
    };
    const excluir = async () => {
      excluindo = true;
      botao.disabled = true;
      rotulo.textContent = "Excluindo…";
      erro.hidden = true;
      const resposta = await fetch(`/api/content?type=noticias&slug=${encodeURIComponent(item.slug)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.email || "", password: session.password || "" })
      }).catch(() => null);
      if (resposta && !resposta.ok) {
        const dados = await resposta.json().catch(() => ({}));
        erro.textContent = dados.error || "Não foi possível excluir. Tente de novo.";
        erro.hidden = false;
        excluindo = false;
        botao.disabled = false;
        parar();
        return;
      }
      deleteLocalItem("noticias", item.slug);
      fechar();
      draw();
    };
    const passo = () => {
      const progresso = progressoSegurar(inicio, performance.now(), 1500);
      preenchimento.style.width = `${Math.round(progresso * 100)}%`;
      rotulo.textContent = `Continue segurando… ${Math.round(progresso * 100)}%`;
      if (progresso >= 1) { excluir(); return; }
      quadro = requestAnimationFrame(passo);
    };
    const comecar = () => {
      if (excluindo || inicio) return;
      inicio = performance.now();
      quadro = requestAnimationFrame(passo);
    };
    botao.addEventListener("pointerdown", (evento) => { evento.preventDefault(); botao.setPointerCapture?.(evento.pointerId); comecar(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((nome) => botao.addEventListener(nome, parar));
    botao.addEventListener("contextmenu", (evento) => evento.preventDefault());
    botao.addEventListener("keydown", (evento) => {
      if ((evento.key === "Enter" || evento.key === " ") && !evento.repeat) { evento.preventDefault(); comecar(); }
    });
    botao.addEventListener("keyup", (evento) => {
      if (evento.key === "Enter" || evento.key === " ") parar();
    });
  }

  function popupEditar(item) {
    const autorAtual = nomeAutor(item);
    const conhecido = ["Luiz Fernando", "Miguel Fracassi"].includes(autorAtual);
    let bannerNovo = "";
    let fotos = Array.isArray(item.photos) ? [...item.photos] : [];
    const { fundo, fechar } = abrirPopupBlog("Editar notícia", `
      <form>
        <label>Título<input type="text" data-campo-titulo required value="${escapeHtml(item.title)}" /></label>
        <label>Banner (imagem principal)
          <img class="blog-popup-preview" data-preview-banner src="${escapeHtml(item.image_url || "")}" alt="Banner atual" ${item.image_url ? "" : "hidden"} />
          <input type="file" accept="image/*" data-campo-banner />
        </label>
        <div class="field-label">Descrição
          <div class="editor">
            <div class="editor-toolbar">
              <button type="button" data-cmd="bold"><strong>N</strong></button>
              <button type="button" data-cmd="italic"><em>I</em></button>
              <button type="button" data-cmd="underline"><u>S</u></button>
              <span class="toolbar-separator"></span>
              <button type="button" data-bloco="P">Texto</button>
              <button type="button" data-bloco="H2">Título grande</button>
              <button type="button" data-bloco="H3">Título médio</button>
              <span class="toolbar-separator"></span>
              <button type="button" data-cmd="insertUnorderedList">• Lista</button>
              <button type="button" data-cmd="insertOrderedList">1. Lista</button>
            </div>
            <div class="editor-area blog-editor" data-campo-descricao contenteditable="true" data-placeholder="Escreva a descrição aqui…"></div>
          </div>
        </div>
        <div class="field-label">Fotos da notícia
          <div class="blog-fotos" data-fotos></div>
          <label class="blog-adicionar-fotos">Adicionar fotos<input type="file" accept="image/*" multiple data-campo-fotos /></label>
        </div>
        <div class="form-grid">
          <label>Publicado por
            <select data-campo-autor>
              ${["Luiz Fernando", "Miguel Fracassi", "Outro"].map((nome) => `<option value="${nome}" ${(conhecido ? autorAtual : "Outro") === nome ? "selected" : ""}>${nome}</option>`).join("")}
            </select>
          </label>
          <label>Categoria
            <select data-campo-categoria>
              <option value="museu" ${item.duration_text !== "cultura" ? "selected" : ""}>Museu</option>
              <option value="cultura" ${item.duration_text === "cultura" ? "selected" : ""}>Cultura</option>
            </select>
          </label>
        </div>
        <label data-outro-wrap ${conhecido ? "hidden" : ""}>Nome de quem publica
          <input type="text" data-outro-nome value="${conhecido ? "" : escapeHtml(autorAtual)}" placeholder="Digite o nome" />
        </label>
        ${botoesPopup("Salvar alterações")}
      </form>`, true);
    const editor = fundo.querySelector("[data-campo-descricao]");
    editor.innerHTML = item.description || "";
    fundo.querySelectorAll("[data-cmd]").forEach((botao) => {
      botao.onclick = () => { document.execCommand(botao.dataset.cmd, false, null); editor.focus(); };
    });
    fundo.querySelectorAll("[data-bloco]").forEach((botao) => {
      botao.onclick = () => { document.execCommand("formatBlock", false, botao.dataset.bloco); editor.focus(); };
    });
    fundo.querySelector("[data-campo-banner]").onchange = async (evento) => {
      const arquivo = evento.target.files[0];
      if (!arquivo) return;
      bannerNovo = await fileToDataUrl(arquivo);
      const preview = fundo.querySelector("[data-preview-banner]");
      preview.src = bannerNovo;
      preview.hidden = false;
    };
    const desenharFotos = () => {
      fundo.querySelector("[data-fotos]").innerHTML = fotos.length
        ? fotos.map((foto, indice) => `
          <span class="blog-foto">
            <img src="${escapeHtml(foto)}" alt="Foto ${indice + 1} da notícia" />
            <button type="button" data-remover-foto="${indice}" aria-label="Remover foto ${indice + 1}">×</button>
          </span>`).join("")
        : '<span class="blog-sem-fotos">Nenhuma foto além do banner.</span>';
      fundo.querySelectorAll("[data-remover-foto]").forEach((botao) => {
        botao.onclick = () => { fotos.splice(Number(botao.dataset.removerFoto), 1); desenharFotos(); };
      });
    };
    desenharFotos();
    fundo.querySelector("[data-campo-fotos]").onchange = async (evento) => {
      const arquivos = [...evento.target.files];
      for (const arquivo of arquivos) fotos.push(await fileToDataUrl(arquivo));
      evento.target.value = "";
      desenharFotos();
    };
    fundo.querySelector("[data-campo-autor]").onchange = (evento) => {
      fundo.querySelector("[data-outro-wrap]").hidden = evento.target.value !== "Outro";
    };
    ligarSalvarPopup(fundo, fechar, async () => {
      const titulo = fundo.querySelector("[data-campo-titulo]").value.trim();
      if (!titulo) throw new Error("Digite o título da notícia.");
      const autorEscolhido = fundo.querySelector("[data-campo-autor]").value;
      const autor = autorEscolhido === "Outro" ? fundo.querySelector("[data-outro-nome]").value.trim() : autorEscolhido;
      if (!autor) throw new Error("Selecione quem está publicando a notícia.");
      const mudancas = {
        title: titulo,
        description: editor.innerHTML,
        author: autor,
        duration_text: fundo.querySelector("[data-campo-categoria]").value,
        photos: fotos
      };
      if (bannerNovo) mudancas.image_url = bannerNovo;
      await salvarNoticiaBlog(item, mudancas);
    });
  }

  function ligarCardsBlog() {
    const fecharMenus = (exceto) => {
      document.querySelectorAll(".blog-mais-wrap.aberto").forEach((wrap) => {
        if (wrap === exceto) return;
        wrap.classList.remove("aberto", "fixado");
        wrap.querySelector(".blog-mais-menu").hidden = true;
        wrap.querySelector("[data-blog-mais]").setAttribute("aria-expanded", "false");
      });
    };
    const abrirMenu = (wrap, fixado) => {
      fecharMenus(wrap);
      wrap.classList.add("aberto");
      if (fixado) wrap.classList.add("fixado");
      wrap.querySelector(".blog-mais-menu").hidden = false;
      wrap.querySelector("[data-blog-mais]").setAttribute("aria-expanded", "true");
    };
    const fecharMenu = (wrap) => {
      wrap.classList.remove("aberto", "fixado");
      wrap.querySelector(".blog-mais-menu").hidden = true;
      wrap.querySelector("[data-blog-mais]").setAttribute("aria-expanded", "false");
    };
    const comHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    document.querySelectorAll(".blog-mais-wrap").forEach((wrap) => {
      const botao = wrap.querySelector("[data-blog-mais]");
      botao.onclick = () => {
        if (wrap.classList.contains("fixado")) fecharMenu(wrap);
        else abrirMenu(wrap, true);
      };
      if (comHover) {
        wrap.addEventListener("mouseenter", () => abrirMenu(wrap, false));
        wrap.addEventListener("mouseleave", () => { if (!wrap.classList.contains("fixado")) fecharMenu(wrap); });
      }
    });
    if (window.__blogFecharMenus) {
      document.removeEventListener("pointerdown", window.__blogFecharMenus);
      document.removeEventListener("keydown", window.__blogFecharMenusTecla);
    }
    window.__blogFecharMenus = (evento) => {
      if (!evento.target.closest(".blog-mais-wrap")) fecharMenus(null);
    };
    window.__blogFecharMenusTecla = (evento) => {
      if (evento.key === "Escape") fecharMenus(null);
    };
    document.addEventListener("pointerdown", window.__blogFecharMenus);
    document.addEventListener("keydown", window.__blogFecharMenusTecla);
    document.querySelectorAll("[data-blog-editar]").forEach((botao) => {
      botao.onclick = () => {
        const item = noticiaPorSlug(botao.dataset.blogEditar);
        if (item) popupEditar(item);
      };
    });
    document.querySelectorAll("[data-expo-opcao]").forEach((botao) => {
      botao.onclick = async () => {
        fecharMenus(null);
        const item = expoPorSlug(botao.dataset.expoSlug);
        if (!item) return;
        if (botao.dataset.expoOpcao === "indisponivel") popupIndisponivelExpo(item);
        else if (botao.dataset.expoOpcao === "excluir") {
          if (!window.confirm("Excluir esta exposição do site?")) return;
          const resposta = await fetch(`/api/content?type=exposicoes&slug=${encodeURIComponent(item.slug)}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.email || "", password: session.password || "" }) }).catch(() => null);
          if (resposta && !resposta.ok) { const dados = await resposta.json().catch(() => ({})); window.alert(dados.error || "Não foi possível excluir. Tente de novo."); return; }
          deleteLocalItem("exposicoes", item.slug); draw();
        }
      };
    });
    document.querySelectorAll("[data-livro-opcao]").forEach((botao) => {
      botao.onclick = async () => {
        fecharMenus(null);
        const livro = publicacoesAtuais().find((item) => item.slug === botao.dataset.livroSlug);
        if (!livro) return;
        if (botao.dataset.livroOpcao === "indisponivel") popupIndisponivelLivro(livro);
        else if (botao.dataset.livroOpcao === "excluir") {
          if (!window.confirm("Excluir este livro das Publicações?")) return;
          try { await salvarPublicacoes(session, publicacoesAtuais().filter((item) => item.slug !== livro.slug)); } catch { window.alert("Não foi possível excluir. Tente de novo."); }
          draw();
        }
      };
    });
    document.querySelectorAll("[data-conteudo-opcao]").forEach((botao) => {
      botao.onclick = async () => {
        fecharMenus(null);
        const type = botao.dataset.conteudoType;
        const item = publicItems(type, initialItems(type)).find((i) => i.slug === botao.dataset.conteudoSlug);
        if (!item) return;
        const [nome] = NOMES_CONTEUDO[type] || ["o conteúdo"];
        if (botao.dataset.conteudoOpcao === "indisponivel") {
          const indisponivel = expoIndisponivel(item);
          popupSegurar(indisponivel ? "Tornar Disponível" : "Deixar Indisponível",
            indisponivel ? "Tornar disponível?" : "Deixar Indisponível?",
            indisponivel ? `${nome[0].toUpperCase() + nome.slice(1)} volta a aparecer colorida na página. Deseja realizar essa operação mesmo?` : `O Deixar indisponível deixa ${nome} na página, mas fica cinza, com imagem e texto cinza. Deseja realizar essa operação mesmo?`,
            indisponivel ? "Segure pra tornar disponível" : "Segure pra deixar indisponível",
            async () => {
              const duracao = expoDuracao(item);
              const novo = { slug: item.slug, title: item.title || "", description: item.description || "", image_url: item.image_url || "", photos: Array.isArray(item.photos) ? [...item.photos] : [], duration_text: duracao + (!indisponivel ? (duracao ? "|indisponivel" : "indisponivel") : ""), starts_at: item.starts_at || null, ends_at: item.ends_at || null, author: item.author || "" };
              const resposta = await fetch(`/api/content?type=${encodeURIComponent(type)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.email || "", password: session.password || "", item: novo }) }).catch(() => null);
              const dados = resposta ? await resposta.json().catch(() => ({})) : {};
              if (!resposta?.ok) throw new Error(dados.error || "Não foi possível salvar. Tente de novo.");
              saveLocalItem(type, { ...item, ...novo });
            });
        } else if (botao.dataset.conteudoOpcao === "excluir") {
          if (!window.confirm(`Excluir ${nome} do site?`)) return;
          const resposta = await fetch(`/api/content?type=${encodeURIComponent(type)}&slug=${encodeURIComponent(item.slug)}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.email || "", password: session.password || "" }) }).catch(() => null);
          if (resposta && !resposta.ok) { const dados = await resposta.json().catch(() => ({})); window.alert(dados.error || "Não foi possível excluir. Tente de novo."); return; }
          deleteLocalItem(type, item.slug); draw();
        }
      };
    });
    document.querySelectorAll("[data-galeria-opcao]").forEach((botao) => {
      botao.onclick = async () => {
        fecharMenus(null);
        const foto = galeriaAtuais().find((item) => item.id === botao.dataset.galeriaId);
        if (!foto) return;
        if (botao.dataset.galeriaOpcao === "indisponivel") {
          const indisponivel = Boolean(foto.indisponivel);
          popupSegurar(indisponivel ? "Tornar Disponível" : "Deixar Indisponível",
            indisponivel ? "Tornar disponível?" : "Deixar Indisponível?",
            indisponivel ? "A foto volta a aparecer colorida na página. Deseja realizar essa operação mesmo?" : "O Deixar indisponível deixa a foto na página, mas ela fica cinza, com imagem e texto cinza. Deseja realizar essa operação mesmo?",
            indisponivel ? "Segure pra tornar disponível" : "Segure pra deixar indisponível",
            async () => { await salvarGaleria(session, galeriaAtuais().map((item) => item.id === foto.id ? { ...item, indisponivel: !indisponivel } : item)); });
        } else if (botao.dataset.galeriaOpcao === "excluir") {
          if (!window.confirm("Excluir esta foto da galeria?")) return;
          try { await salvarGaleria(session, galeriaAtuais().filter((item) => item.id !== foto.id)); } catch { window.alert("Não foi possível excluir. Tente de novo."); }
          draw();
        }
      };
    });
    document.querySelectorAll("[data-popup-opcao]").forEach((botao) => {
      botao.onclick = async () => {
        fecharMenus(null);
        const popup = popupsAtuais().find((item) => item.id === botao.dataset.popupId);
        if (!popup) return;
        if (botao.dataset.popupOpcao === "ver") mostrarPopup(popup, { forcar: true });
        else if (botao.dataset.popupOpcao === "alternar") {
          popupSegurar(popup.ativo ? "Desativar Popup" : "Ativar Popup",
            popup.ativo ? "Desativar popup?" : "Ativar popup?",
            popup.ativo ? "O popup para de aparecer no site até ser ativado de novo. Deseja realizar essa operação mesmo?" : "O popup volta a aparecer no site no período dele. Deseja realizar essa operação mesmo?",
            popup.ativo ? "Segure pra desativar" : "Segure pra ativar",
            async () => { await salvarPopups(session, popupsAtuais().map((item) => item.id === popup.id ? { ...item, ativo: !item.ativo, atualizadoEm: new Date().toISOString() } : item)); });
        } else if (botao.dataset.popupOpcao === "excluir") {
          if (!window.confirm("Excluir este popup do site?")) return;
          try { await salvarPopups(session, popupsAtuais().filter((item) => item.id !== popup.id)); } catch { window.alert("Não foi possível excluir. Tente de novo."); }
          draw();
        }
      };
    });
    document.querySelectorAll("[data-blog-opcao]").forEach((botao) => {
      botao.onclick = () => {
        fecharMenus(null);
        const item = noticiaPorSlug(botao.dataset.blogSlug);
        if (!item) return;
        const opcao = botao.dataset.blogOpcao;
        if (opcao === "publicador") popupPublicador(item);
        else if (opcao === "imagem") popupImagem(item);
        else if (opcao === "categoria") popupCategoria(item);
        else if (opcao === "excluir") popupExcluir(item);
      };
    });
  }

  const draw = () => {
    chrome(`
      <section class="page-shell">
        <span class="eyebrow">Área do funcionário</span>
        <h1>Painel do funcionário</h1>
        <p class="page-intro">Cadastre, edite e exclua o conteúdo do site. Você entrou como ${escapeHtml(session.email)}.</p>
        <button class="more-button" type="button" id="logoutButton">Sair</button>
        <div class="painel-grade">
          ${[["📚 Publicações","painel-publicacoes","#D9A631"],["📷 Foto dos usuários","painel-fotos","#D9A631"],["✏️ Conteúdos do site","painel-conteudos","#D9A631"],["🖼️ Exposições","painel-exposicoes","#D9A631"],["🎭 Atividades culturais","painel-atividades-culturais","#D9A631"],["🎨 Oficinas","painel-oficinas","#D9A631"],["📰 Notícias","painel-noticias","#D9A631"],["📅 Agendamentos","painel-excursoes","#D9A631"],["✉️ Contatos","painel-contatos","#D9A631"],["📖 Histórias","painel-historias","#D9A631"],["💬 Popups","painel-popups","#D9A631"],["🖼️ Galeria de fotos","painel-galeria","#D9A631"],["🔑 Acessos","painel-acesso","#D9A631"]].filter(([,id])=>podeArea(id)).map(([nome,id,cor])=>`<button type="button" class="painel-quadrado" style="background:${cor}" data-painel-ir="${id}"><svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${{"painel-publicacoes":`<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,"painel-fotos":`<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>`,"painel-conteudos":`<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>`,"painel-exposicoes":`<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>`,"painel-atividades-culturais":`<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>`,"painel-oficinas":`<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H18c2.2 0 4-1.8 4-4C22 6.5 17.5 2 12 2z"/>`,"painel-noticias":`<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0V9"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>`,"painel-excursoes":`<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>`,"painel-contatos":`<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>`,"painel-historias":`<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3Z"/>`,"painel-popups":`<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,"painel-galeria":`<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>`,"painel-acesso":`<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3"/><path d="m16.5 6.5 3 3"/>`}[id]}</svg><span>${nome.replace(/^[^ ]+ /,"")}</span></button>`).join("")}
          <button type="button" class="painel-quadrado painel-info" onclick="location.href='/como-uso-a-interface'"><svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg><span>Como uso essa interface?</span></button>
        </div>
        <div class="panel-section" id="painel-publicacoes">
          <div class="section-header"><h2>Publicações</h2><a class="primary-button publicar-livro-destaque" href="publicar-livro.html">+ Publicar livro</a></div>
          ${publicacoesAtuais().length ? `<div class="blog-cards">${publicacoesAtuais().map((livro) => livroCardHtml(livro)).join("")}</div>` : '<p class="empty-state">Nenhum livro publicado ainda. Clique em + Publicar livro para publicar o primeiro.</p>'}
        </div>

        <div class="panel-section" id="painel-fotos">
          <div class="section-header"><h2>Foto dos usuários</h2></div>
          ${["Luiz Fernando","Miguel Fracassi"].map(nome=>`<div class="panel-item"><div class="galeria-panel-item">${fotoAutor(nome)?`<img class="author-photo" src="${escapeHtml(fotoAutor(nome))}" alt="" />`:""}<div><strong>${nome}</strong></div></div><label class="more-button">Mudar foto<input type="file" accept="image/*" data-autor-foto="${nome}" hidden /></label></div>`).join("")}
        </div>
        <div class="panel-section" id="painel-conteudos">
          <div class="section-header"><h2>Conteúdos do site</h2><a class="more-button" href="editar-conteudos.html">Editar conteúdos</a></div>
          <div class="panel-list">
            <div class="panel-item">
              <div>
                <strong>Textos das seções</strong>
                <span>${conteudosItemFromCache() ? "Editado no painel" : "Textos padrão do site"} · página inicial, agendamento, contato e rodapé</span>
              </div>
              <div class="panel-actions"><a href="editar-conteudos.html">Editar</a></div>
            </div>
            <div class="panel-item">
              <div>
                <strong>Histórias e Exposição de Longa Duração</strong>
                <span>O Museu, Gustavo Teixeira e Exposição de Longa Duração</span>
              </div>
              <div class="panel-actions">
                <a href="editar-historia.html?historia=museu">O Museu</a>
                <a href="editar-historia.html?historia=gustavo">Gustavo Teixeira</a>
                <a href="editar-historia.html?historia=longa">Exposição de Longa Duração</a>
              </div>
            </div>
          </div>
        </div>
        <div class="panel-section" id="painel-historias">
          <div class="section-header"><h2>Histórias e Exposição de Longa Duração</h2></div>
          <div class="panel-list">${Object.entries(HISTORIAS).map(([key, info]) => `
            <div class="panel-item">
              <div>
                <strong>${escapeHtml(info.label)}</strong>
                <span>${historiaItemFromCache(key) ? "Editada no painel" : "Texto padrão do site"}</span>
              </div>
              <div class="panel-actions">
                <a href="${info.page}">Ver</a>
                <a href="editar-historia.html?historia=${key}">Editar</a>
              </div>
            </div>`).join("")}</div>
        </div>
        <div class="panel-section" id="painel-popups">
          <div class="section-header"><h2>Popups</h2><a class="more-button" href="editar-popup.html">+ Novo popup</a></div>
          ${popupsAtuais().length ? `<div class="blog-cards">${popupsAtuais().map((popup) => popupCardHtml(popup)).join("")}</div>` : '<p class="empty-state">Nenhum popup cadastrado ainda.</p>'}
        </div>
        <div class="panel-section" id="painel-galeria">
          <div class="section-header"><h2>Galeria de fotos</h2><a class="more-button" href="galeria-de-fotos.html">Ver galeria</a></div>
          <form id="galeriaForm" class="galeria-form">
            <label>Foto<input type="file" id="galeriaArquivo" accept="image/*" required /></label>
            <label>Nome da foto<input type="text" id="galeriaLegenda" maxlength="120" placeholder="Ex.: Fachada do museu" /></label>
            <label>Créditos<input type="text" id="galeriaCreditos" maxlength="120" placeholder="Ex.: Foto: nome do fotógrafo" /></label>
            <button class="more-button" type="submit" id="galeriaSubmit">+ Adicionar foto</button>
            <p class="form-status" id="galeriaStatus" hidden></p>
          </form>
          ${galeriaAtuais().length ? `<div class="blog-cards">${galeriaAtuais().map((foto) => galeriaCardHtml(foto)).join("")}</div>` : '<p class="empty-state">Nenhuma foto na galeria ainda.</p>'}
        </div>
        ${types.map((type) => {
          const items = publicItems(type, initialItems(type));
          if (type === "exposicoes") {
            return `
            <div class="panel-section" id="painel-exposicoes">
              <div class="section-header">
                <h2>Exposições</h2>
                <a class="more-button" href="${REGISTER_PAGES[type]}">+ Novo</a>
              </div>
              ${items.length ? `<div class="blog-cards">${items.map((item) => expoCardHtml(item)).join("")}</div>` : '<p class="empty-state">Nada cadastrado ainda.</p>'}
            </div>`;
          }
          if (type === "atividades-culturais" || type === "oficinas") {
            return `
            <div class="panel-section" id="painel-${type}">
              <div class="section-header">
                <h2>${TYPES[type].label}</h2>
                <a class="more-button" href="${REGISTER_PAGES[type]}">+ Novo</a>
              </div>
              ${items.length ? `<div class="blog-cards">${items.map((item) => conteudoCardHtml(type, item)).join("")}</div>` : '<p class="empty-state">Nada cadastrado ainda.</p>'}
            </div>`;
          }
          if (type === "noticias") {
            return `
            <div class="panel-section" id="painel-noticias">
              <div class="section-header">
                <h2>Notícias</h2>
                <a class="more-button" href="${REGISTER_PAGES[type]}">+ Novo</a>
              </div>
              ${items.length ? `<div class="blog-cards">${items.map((item) => blogCardHtml(item)).join("")}</div>` : '<p class="empty-state">Nada cadastrado ainda.</p>'}
            </div>`;
          }
          return `
            <div class="panel-section" id="painel-${type}">
              <div class="section-header">
                <h2>${TYPES[type].label}</h2>
                <a class="more-button" href="${REGISTER_PAGES[type]}">+ Novo</a>
              </div>
              ${items.length ? `<div class="panel-list">${items.map((item) => `
                <div class="panel-item">
                  <div>
                    <strong>${escapeHtml(item.title)}</strong>
                    <span>${escapeHtml(dateRange(item) || formatDate(item.created_at))}${item.author ? ` · ${escapeHtml(item.author)}` : ""}</span>
                    ${type === "excursoes" || type === "contatos" ? `<div class="request-details">${requestDetailsHtml(item, type)}</div>` : ""}
                  </div>
                  <div class="panel-actions">
                    ${type === "excursoes" || type === "contatos" ? "" : `<a href="${TYPES[type].detail}?slug=${encodeURIComponent(item.slug)}">Ver</a>`}
                    <a href="${REGISTER_PAGES[type]}?edit=${encodeURIComponent(item.slug)}">Editar</a>
                    <button type="button" data-delete-type="${type}" data-delete-slug="${escapeHtml(item.slug)}">Excluir</button>
                  </div>
                </div>`).join("")}</div>` : '<p class="empty-state">Nada cadastrado ainda.</p>'}
            </div>`;
        }).join("")}
      </section>`);
    document.getElementById("logoutButton").onclick = () => {
      clearSession();
      window.location.href = "bemvindo-funcionario.html";
    };
    // Só aparecem as áreas e ações que o acesso pode usar.
    document.querySelectorAll(".panel-section").forEach((sec) => { if (!podeArea(sec.id)) sec.remove(); });
    const esconderSem = (permissao, seletor) => {
      if (!temPermissao(session, permissao)) document.querySelectorAll(seletor).forEach((el) => el.remove());
    };
    esconderSem("publicacoes.criar", "#painel-publicacoes .publicar-livro-destaque");
    esconderSem("publicacoes.gerenciar", '#painel-publicacoes a[href^="publicar-livro.html?edit"], #painel-publicacoes [data-livro-opcao]');
    esconderSem("conteudos.gerenciar", '#painel-conteudos a[href="editar-conteudos.html"]');
    esconderSem("historias.gerenciar", 'a[href^="editar-historia.html"]');
    esconderSem("popups.criar", '#painel-popups a[href="editar-popup.html"]');
    esconderSem("popups.gerenciar", '#painel-popups a[href^="editar-popup.html?id"], #painel-popups [data-popup-alternar], #painel-popups [data-popup-excluir]');
    esconderSem("galeria.publicar", "#painel-galeria #galeriaForm");
    esconderSem("galeria.gerenciar", "#painel-galeria [data-galeria-editar], #painel-galeria [data-galeria-excluir], #painel-galeria .galeria-editar-form");
    [["noticias", "noticias.criar", "noticias.editar", "noticias.excluir"],
     ["exposicoes", "exposicoes.criar", "exposicoes.gerenciar", "exposicoes.gerenciar"],
     ["atividades-culturais", "atividades.criar", "atividades.gerenciar", "atividades.gerenciar"],
     ["oficinas", "oficinas.criar", "oficinas.gerenciar", "oficinas.gerenciar"],
     ["excursoes", "agendamentos.gerenciar", "agendamentos.gerenciar", "agendamentos.gerenciar"],
     ["contatos", "contatos.gerenciar", "contatos.gerenciar", "contatos.gerenciar"]
    ].forEach(([type, criar, editar, excluir]) => {
      esconderSem(criar, `#painel-${type} .section-header a.more-button`);
      esconderSem(editar, `#painel-${type} .panel-actions a[href*="?edit="]`);
      esconderSem(excluir, `#painel-${type} [data-delete-slug]`);
    });
    document.querySelectorAll("[data-painel-ir]").forEach(b=>b.onclick=()=>{location.href=b.dataset.painelIr==="painel-acesso"?"/acesso/painel":"/configuracoes/"+b.dataset.painelIr.replace("painel-","")}); if(secaoUrl){const alias={blog:"noticias",agendamentos:"excursoes",atividades:"atividades-culturais",fotos:"fotos"}; const alvo="painel-"+(alias[secaoUrl]||secaoUrl); document.querySelector(".painel-grade")?.remove(); document.querySelector(".page-intro")?.remove(); document.querySelectorAll(".panel-section").forEach(sec=>{if(sec.id!==alvo) sec.remove()}); const voltar=document.createElement("button"); voltar.type="button"; voltar.className="more-button"; voltar.textContent="← Voltar aos quadrados"; voltar.onclick=()=>{location.href="/configuracoes"}; document.getElementById("logoutButton")?.after(voltar); if(!document.querySelector(".panel-section")){const aviso=document.createElement("p");aviso.className="empty-state";aviso.textContent="Seu acesso não tem permissão para esta parte do painel.";voltar.after(aviso);}} else {document.querySelectorAll(".panel-section").forEach(sec=>sec.remove());}
    document.querySelectorAll("[data-autor-foto]").forEach((input) => {
      input.onchange = async () => {
        const file = input.files[0]; if (!file) return;
        abrirCorteFoto(file, async (dataUrl) => { const mapa = autoresAtuais(); mapa[input.dataset.autorFoto] = dataUrl; await salvarAutores(session, mapa); draw(); });
      };
    });
    document.querySelectorAll("[data-delete-slug]").forEach((button) => {
      button.onclick = async () => {
        const type = button.dataset.deleteType;
        const slug = button.dataset.deleteSlug;
        if (!window.confirm("Excluir este conteúdo do site?")) return;
        const resposta = await fetch(`/api/content?type=${encodeURIComponent(type)}&slug=${encodeURIComponent(slug)}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: session.email || "", password: session.password || "" })
        }).catch(() => null);
        if (resposta && !resposta.ok) {
          const dados = await resposta.json().catch(() => ({}));
          window.alert(dados.error || "Não foi possível excluir. Tente de novo.");
          return;
        }
        deleteLocalItem(type, slug);
        draw();
      };
    });
    document.querySelectorAll("[data-popup-ver]").forEach((button) => {
      button.onclick = () => {
        const popup = popupsAtuais().find((item) => item.id === button.dataset.popupVer);
        if (popup) mostrarPopup(popup, { forcar: true });
      };
    });
    document.querySelectorAll("[data-popup-alternar]").forEach((button) => {
      button.onclick = async () => {
        const lista = popupsAtuais().map((item) => item.id === button.dataset.popupAlternar
          ? { ...item, ativo: !item.ativo, atualizadoEm: new Date().toISOString() } : item);
        button.disabled = true;
        try { await salvarPopups(session, lista); } catch { window.alert("Não foi possível salvar. Tente de novo."); }
        draw();
      };
    });
    document.querySelectorAll("[data-popup-excluir]").forEach((button) => {
      button.onclick = async () => {
        if (!window.confirm("Excluir este popup do site?")) return;
        const lista = popupsAtuais().filter((item) => item.id !== button.dataset.popupExcluir);
        button.disabled = true;
        try { await salvarPopups(session, lista); } catch { window.alert("Não foi possível excluir. Tente de novo."); }
        draw();
      };
    });
    document.querySelectorAll("[data-galeria-editar]").forEach((button) => {
      button.onclick = () => {
        const form = document.querySelector(`[data-galeria-editar-form="${CSS.escape(button.dataset.galeriaEditar)}"]`);
        if (form) { form.hidden = !form.hidden; if (!form.hidden) form.querySelector("input")?.focus(); }
      };
    });
    document.querySelectorAll("[data-galeria-cancelar]").forEach((button) => {
      button.onclick = () => { button.closest("form").hidden = true; };
    });
    document.querySelectorAll("[data-galeria-editar-form]").forEach((form) => {
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const id = form.dataset.galeriaEditarForm;
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        try {
          await salvarGaleria(session, galeriaAtuais().map((foto) => foto.id === id
            ? { ...foto, legenda: form.legenda.value.trim(), creditos: form.creditos.value.trim() }
            : foto));
        } catch { window.alert("Não foi possível salvar. Tente de novo."); }
        draw();
      });
    });
    document.querySelectorAll("[data-galeria-excluir]").forEach((button) => {
      button.onclick = async () => {
        if (!window.confirm("Excluir esta foto da galeria?")) return;
        button.disabled = true;
        try { await salvarGaleria(session, galeriaAtuais().filter((foto) => foto.id !== button.dataset.galeriaExcluir)); }
        catch { window.alert("Não foi possível excluir. Tente de novo."); }
        draw();
      };
    });
    document.querySelectorAll("[data-livro-excluir]").forEach((button) => {
      button.onclick = async () => {
        if (!window.confirm("Excluir este livro das Publicações?")) return;
        button.disabled = true;
        try { await salvarPublicacoes(session, publicacoesAtuais().filter((livro) => livro.slug !== button.dataset.livroExcluir)); }
        catch { window.alert("Não foi possível excluir. Tente de novo."); }
        draw();
      };
    });
    document.getElementById("galeriaForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = document.getElementById("galeriaSubmit");
      const status = document.getElementById("galeriaStatus");
      submit.disabled = true;
      status.hidden = false;
      status.textContent = "Enviando foto…";
      try {
        const arquivo = document.getElementById("galeriaArquivo").files[0];
        if (!arquivo) throw new Error("Escolha a foto.");
        const foto = {
          id: `foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          foto: await fileToDataUrl(arquivo),
          legenda: document.getElementById("galeriaLegenda").value.trim(),
          creditos: document.getElementById("galeriaCreditos").value.trim()
        };
        await salvarGaleria(session, [...galeriaAtuais(), foto], "criar");
        draw();
      } catch (error) {
        status.textContent = error.message || "Não foi possível adicionar a foto.";
        submit.disabled = false;
      }
    });
    ligarCardsBlog();
  };
  draw();
  await Promise.all(types.map((type) => fetchItems(type)));
  draw();
}

async function saveHistoriaItem(session, item, acao = "gerenciar") {
  const password = session.password || "";
  const response = await fetch("/api/content?type=noticias", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: session.email || "", password, item, acao })
  }).catch(() => null);
  const data = response ? await response.json().catch(() => ({})) : {};
  if (response?.ok) {
    clearDeleted("noticias", item.slug);
    const saved = data.item?.slug ? { ...item, ...data.item } : item;
    saveLocalItem("noticias", saved);
    return saved;
  }
  if (!response || data.code === "SUPABASE_NOT_CONFIGURED") {
    const verify = await fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: session.email || "", password })
    }).catch(() => null);
    if (!verify?.ok) throw new Error("Sessão expirada ou login não configurado na Vercel. Entre novamente pela área do funcionário.");
    clearDeleted("noticias", item.slug);
    saveLocalItem("noticias", item);
    return item;
  }
  throw new Error(data.error || "Não foi possível salvar.");
}

function historiaFormItem(key, content, imageUrl) {
  return {
    slug: HISTORIAS[key].slug,
    title: content.title,
    description: JSON.stringify({
      historia: true,
      caption: content.caption || "",
      paragraphs: content.paragraphs,
      highlight: content.highlight || "",
      timeline: content.timeline || [],
      carouselPhotos: (content.carouselPhotos || []).filter((foto) => !String(foto).startsWith("data:"))
    }),
    image_url: imageUrl || content.image || "",
    photos: content.carouselPhotos || [],
    duration_text: "",
    starts_at: null,
    ends_at: null,
    author: "",
    created_at: new Date().toISOString()
  };
}


// /acesso/painel — criar acessos do painel do funcionário e gerenciar as
// permissões de cada um, com o botão elástico em cada permissão.
function permissoesFormHtml(selecionadas = [], adminGeral = false) {
  return `
    <div class="acesso-presets">
      <div class="acesso-preset">
        <div>
          <strong>Tudo</strong>
          <p>Marca todas as permissões de uma vez.</p>
        </div>
        <button type="button" class="more-button" data-marcar-tudo>Marcar tudo</button>
      </div>
      <div class="acesso-preset">
        <div>
          <strong>Admin geral</strong>
          <p>Acesso total: pode tudo, incluindo criar e gerenciar acessos.</p>
        </div>
        ${toggleElasticoHtml({ classe: "toggle-admin-geral", checked: adminGeral, rotulo: "Admin geral", attrs: "data-admin-geral" })}
      </div>
    </div>
    ${PERMISSOES_GRUPOS.map(([grupo, itens]) => `
      <fieldset class="acesso-grupo">
        <legend>${escapeHtml(grupo)}</legend>
        ${itens.map(([chave, rotulo]) => `
          <div class="acesso-permissao">
            <span>${escapeHtml(rotulo)}</span>
            ${toggleElasticoHtml({ checked: adminGeral || selecionadas.includes(chave), rotulo, attrs: `data-permissao="${chave}"` })}
          </div>`).join("")}
      </fieldset>`).join("")}`;
}

function ligarPermissoesForm(container) {
  const toggles = [...container.querySelectorAll("[data-permissao]")];
  const adminToggle = container.querySelector("[data-admin-geral]");
  toggles.forEach((toggle) => ligarToggleElastico(toggle, (ligado) => {
    // Desligou qualquer permissão: deixa de ser admin geral.
    if (!ligado && adminToggle?.getAttribute("aria-checked") === "true") {
      adminToggle._setToggle(false);
    }
  }));
  if (adminToggle) {
    ligarToggleElastico(adminToggle, (ligado) => {
      if (ligado) toggles.forEach((toggle) => toggle._setToggle(true));
    });
  }
  container.querySelector("[data-marcar-tudo]")?.addEventListener("click", () => {
    toggles.forEach((toggle) => toggle._setToggle(true));
  });
}

function coletarPermissoesForm(container) {
  const adminGeral = container.querySelector("[data-admin-geral]")?.getAttribute("aria-checked") === "true";
  const permissoes = [...container.querySelectorAll("[data-permissao]")]
    .filter((toggle) => toggle.getAttribute("aria-checked") === "true")
    .map((toggle) => toggle.dataset.permissao);
  return { admin_geral: adminGeral, permissoes: adminGeral ? [...TODAS_PERMISSOES] : permissoes };
}

async function renderAcessoPainel() {
  const session = requireAuth();
  if (!session) return;
  const podeCriar = temPermissao(session, "acessos.criar");
  const podeGerenciar = temPermissao(session, "acessos.gerenciar");
  if (!podeCriar && !podeGerenciar) return renderSemPermissao();

  let usuarios = [];

  const chamarAcessos = async (action, extra = {}) => {
    const response = await fetch("/api/acessos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: session.email || "", password: session.password || "", action, ...extra })
    }).catch(() => null);
    const data = response ? await response.json().catch(() => ({})) : {};
    if (!response?.ok) throw new Error(data.error || "Não foi possível salvar. Tente de novo.");
    return data;
  };

  chrome(`
    <section class="page-shell">
      <a class="back-link" href="/configuracoes">‹ Voltar para o painel</a>
      <span class="eyebrow">Área do funcionário</span>
      <h1>Acessos do painel</h1>
      <p class="page-intro">Crie um acesso com e-mail e senha para cada pessoa da equipe e escolha o que cada um pode fazer no painel. Arraste o botão elástico para ligar ou desligar cada permissão.</p>
      <p class="form-status" id="acessoStatus" role="status" hidden></p>
      <div id="acessoCriar"></div>
      <div id="acessoLista"></div>
    </section>`);

  const status = document.getElementById("acessoStatus");
  const mostrarStatus = (texto) => {
    status.hidden = false;
    status.textContent = texto;
  };

  const desenharCriar = () => {
    const area = document.getElementById("acessoCriar");
    if (!podeCriar) {
      area.innerHTML = "";
      return;
    }
    area.innerHTML = `
      <form class="admin-form acesso-form" id="acessoCriarForm">
        <h2>Criar acesso</h2>
        <div class="form-grid">
          <label>Nome<input id="novoAcessoNome" required placeholder="Nome da pessoa" autocomplete="off" /></label>
          <label>E-mail<input id="novoAcessoEmail" type="email" required placeholder="pessoa@email.com" autocomplete="off" /></label>
        </div>
        <label>Senha<input id="novoAcessoSenha" type="password" required minlength="6" placeholder="Pelo menos 6 caracteres" autocomplete="new-password" /></label>
        ${permissoesFormHtml()}
        <button class="primary-button submit-button" type="submit" id="acessoCriarSubmit">Criar acesso ${icon("arrow", 17)}</button>
      </form>`;
    const form = document.getElementById("acessoCriarForm");
    ligarPermissoesForm(form);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = document.getElementById("acessoCriarSubmit");
      submit.disabled = true;
      try {
        const { admin_geral, permissoes } = coletarPermissoesForm(form);
        const data = await chamarAcessos("criar", {
          nome: document.getElementById("novoAcessoNome").value.trim(),
          novoEmail: document.getElementById("novoAcessoEmail").value.trim(),
          novaSenha: document.getElementById("novoAcessoSenha").value,
          admin_geral,
          permissoes
        });
        usuarios = data.usuarios || usuarios;
        mostrarStatus("Acesso criado. A pessoa já pode entrar no painel com esse e-mail e senha.");
        desenharCriar();
        desenharLista();
      } catch (error) {
        mostrarStatus(error.message || "Não foi possível criar o acesso.");
        submit.disabled = false;
      }
    });
  };

  const desenharLista = () => {
    const area = document.getElementById("acessoLista");
    if (!podeGerenciar) {
      area.innerHTML = "";
      return;
    }
    area.innerHTML = `
      <h2 class="acesso-lista-titulo">Acessos criados</h2>
      ${usuarios.length ? `<div class="acesso-cards">${usuarios.map((usuario) => {
        const souEu = session.role === "funcionario" && usuario.email === session.email;
        return `
        <article class="acesso-card ${usuario.ativo ? "" : "desativado"}" data-acesso-card="${escapeHtml(usuario.id)}">
          <div class="acesso-card-topo">
            <div>
              <strong>${escapeHtml(usuario.nome || "Sem nome")}</strong>
              <span>${escapeHtml(usuario.email)}</span>
              <span class="acesso-card-meta">${usuario.ativo ? "Ativo" : "Desativado"}${usuario.admin_geral ? " · Admin geral" : ""}${souEu ? " · Seu acesso" : ""}${usuario.criado_em ? ` · criado em ${formatDate(usuario.criado_em)}` : ""}</span>
            </div>
            <div class="acesso-card-ativo">
              <span>${usuario.ativo ? "Ativado" : "Desativado"}</span>
              ${toggleElasticoHtml({
                checked: usuario.ativo,
                rotulo: `${usuario.ativo ? "Desativar" : "Ativar"} acesso de ${usuario.nome || usuario.email}`,
                attrs: `data-acesso-ativo="${escapeHtml(usuario.id)}" ${souEu ? "disabled" : ""}`
              })}
            </div>
          </div>
          <div class="acesso-chips">
            ${usuario.admin_geral
              ? '<span class="acesso-chip destaque">Admin geral — pode tudo</span>'
              : (usuario.permissoes?.length
                ? usuario.permissoes.map((permissao) => `<span class="acesso-chip">${escapeHtml(PERMISSAO_ROTULO[permissao] || permissao)}</span>`).join("")
                : '<span class="acesso-chip">Nenhuma permissão</span>')}
          </div>
          <div class="panel-actions">
            <button type="button" data-acesso-editar="${escapeHtml(usuario.id)}">Editar</button>
          </div>
          <div data-acesso-edicao="${escapeHtml(usuario.id)}" hidden></div>
        </article>`;
      }).join("")}</div>` : '<p class="empty-state">Nenhum acesso criado ainda.</p>'}`;

    area.querySelectorAll("[data-acesso-ativo]").forEach((toggle) => {
      ligarToggleElastico(toggle, async (ligado) => {
        try {
          const data = await chamarAcessos(ligado ? "ativar" : "desativar", { id: toggle.dataset.acessoAtivo });
          usuarios = data.usuarios || usuarios;
          mostrarStatus(ligado ? "Acesso ativado." : "Acesso desativado. A pessoa não consegue mais entrar.");
          desenharLista();
          return true;
        } catch (error) {
          mostrarStatus(error.message || "Não foi possível salvar. Tente de novo.");
          return false;
        }
      });
    });

    area.querySelectorAll("[data-acesso-editar]").forEach((botao) => {
      botao.onclick = () => {
        const usuario = usuarios.find((item) => item.id === botao.dataset.acessoEditar);
        const edicao = area.querySelector(`[data-acesso-edicao="${CSS.escape(botao.dataset.acessoEditar)}"]`);
        if (!usuario || !edicao) return;
        if (!edicao.hidden) {
          edicao.hidden = true;
          edicao.innerHTML = "";
          return;
        }
        const souEu = session.role === "funcionario" && usuario.email === session.email;
        edicao.innerHTML = `
          <form class="admin-form acesso-form" data-acesso-editar-form>
            <div class="form-grid">
              <label>Nome<input name="nome" required value="${escapeHtml(usuario.nome || "")}" autocomplete="off" /></label>
              <label>E-mail<input name="email" type="email" required value="${escapeHtml(usuario.email)}" autocomplete="off" /></label>
            </div>
            <label>Nova senha (só se quiser trocar)<input name="senha" type="password" minlength="6" placeholder="Deixe vazio para manter a atual" autocomplete="new-password" /></label>
            ${permissoesFormHtml(usuario.permissoes || [], usuario.admin_geral === true)}
            <div class="acesso-edicao-botoes">
              <button class="primary-button" type="submit">Salvar</button>
              <button type="button" class="more-button" data-acesso-cancelar>Cancelar</button>
              ${souEu ? "" : '<button type="button" class="more-button acesso-excluir" data-acesso-excluir>Excluir acesso</button>'}
            </div>
          </form>`;
        edicao.hidden = false;
        const form = edicao.querySelector("[data-acesso-editar-form]");
        ligarPermissoesForm(form);
        form.querySelector("[data-acesso-cancelar]").onclick = () => {
          edicao.hidden = true;
          edicao.innerHTML = "";
        };
        form.querySelector("[data-acesso-excluir]")?.addEventListener("click", async () => {
          if (!window.confirm(`Excluir o acesso de ${usuario.nome || usuario.email}? A pessoa não vai mais conseguir entrar.`)) return;
          try {
            const data = await chamarAcessos("excluir", { id: usuario.id });
            usuarios = data.usuarios || usuarios;
            mostrarStatus("Acesso excluído.");
            desenharLista();
          } catch (error) {
            mostrarStatus(error.message || "Não foi possível excluir. Tente de novo.");
          }
        });
        form.addEventListener("submit", async (event) => {
          event.preventDefault();
          const submit = form.querySelector('[type="submit"]');
          submit.disabled = true;
          try {
            const { admin_geral, permissoes } = coletarPermissoesForm(form);
            const data = await chamarAcessos("editar", {
              id: usuario.id,
              nome: form.nome.value.trim(),
              novoEmail: form.email.value.trim(),
              novaSenha: form.senha.value,
              admin_geral,
              permissoes
            });
            usuarios = data.usuarios || usuarios;
            mostrarStatus("Acesso atualizado.");
            desenharLista();
          } catch (error) {
            mostrarStatus(error.message || "Não foi possível salvar. Tente de novo.");
            submit.disabled = false;
          }
        });
      };
    });
  };

  desenharCriar();
  try {
    const data = await chamarAcessos("listar");
    usuarios = data.usuarios || [];
  } catch (error) {
    mostrarStatus(error.message || "Não foi possível carregar os acessos.");
  }
  desenharLista();
}

function renderEditarHistoria() {
  const session = requireAuth();
  if (!session) return;
  if (!temPermissao(session, "historias.gerenciar")) return renderSemPermissao();
  const key = HISTORIAS[params.get("historia")] ? params.get("historia") : "museu";
  const info = HISTORIAS[key];
  let current = historiaFromItem(historiaItemFromCache(key), info.padrao) || info.padrao;
  let dirty = false;

  const draw = () => {
    chrome(`
      <section class="page-shell narrow">
        <a class="back-link" href="painel-funcionario.html">‹ Voltar para o painel</a>
        <span class="eyebrow">Área do funcionário · ${key === "longa" ? "Exposição de Longa Duração" : "Histórias"}</span>
        <h1>Editar ${escapeHtml(info.label)}</h1>
        <p class="page-intro">Altere título, imagem, legenda e texto. Ao salvar, a página pública é atualizada. Parágrafos são separados por uma linha em branco; você pode usar &lt;em&gt; e &lt;strong&gt; para itálico e negrito.</p>
        <form class="admin-form" id="historiaForm">
          <label>Título<input id="historiaTitle" required /></label>
          <label>Imagem<input type="file" id="historiaImage" accept="image/*" /></label>
          <p class="form-status">Imagem atual: <span id="historiaImageName"></span>. Envie outra só se quiser trocar.</p>
          <label>Legenda da imagem<input id="historiaCaption" /></label>
          ${key === "longa" ? `
          <label>Fotos do carrossel<input type="file" id="historiaCarousel" accept="image/*" multiple /></label>
          <p class="form-status">Carrossel atual: <span id="historiaCarouselCount"></span>. Envie fotos só se quiser trocar ou adicionar.</p>
          <label class="checkbox-label"><input type="checkbox" id="historiaCarouselAdd" /> Adicionar às fotos atuais (sem marcar, as enviadas substituem as atuais)</label>` : ""}
          <label>Texto<textarea id="historiaText" class="historia-textarea" required></textarea></label>
          ${key === "gustavo" ? '<label>Destaque final<textarea id="historiaHighlight" rows="4"></textarea></label>' : ""}
          ${key === "museu" ? '<label>Linha do tempo (uma por linha: ano | título | texto)<textarea id="historiaTimeline" rows="7"></textarea></label>' : ""}
          <button class="primary-button submit-button" type="submit" id="historiaSubmit">Salvar página ${icon("arrow", 17)}</button>
          <button class="more-button" type="button" id="historiaRestore">Restaurar padrão</button>
          <a class="more-button" href="${info.page}">Ver página pública</a>
          <p class="form-status" id="historiaStatus" role="status" hidden></p>
        </form>
      </section>`);

    document.getElementById("historiaTitle").value = current.title || "";
    document.getElementById("historiaCaption").value = current.caption || "";
    document.getElementById("historiaText").value = (current.paragraphs || []).join("\n\n");
    document.getElementById("historiaImageName").textContent = current.image || "padrão do site";
    if (key === "longa") document.getElementById("historiaCarouselCount").textContent = `${(current.carouselPhotos || []).length} foto(s)`;
    if (key === "gustavo") document.getElementById("historiaHighlight").value = current.highlight || "";
    if (key === "museu") {
      document.getElementById("historiaTimeline").value = (current.timeline || [])
        .map((item) => `${item.year} | ${item.title} | ${item.text}`).join("\n");
    }
    document.getElementById("historiaForm").addEventListener("input", () => { dirty = true; });

    const status = document.getElementById("historiaStatus");
    const showStatus = (text) => { status.hidden = false; status.textContent = text; };

    document.getElementById("historiaForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = document.getElementById("historiaSubmit");
      showStatus("Salvando…");
      submit.disabled = true;
      try {
        const paragraphs = document.getElementById("historiaText").value
          .split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
        if (!paragraphs.length) throw new Error("Escreva pelo menos um parágrafo.");
        const timeline = key === "museu"
          ? document.getElementById("historiaTimeline").value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
              const [year = "", title = "", ...rest] = line.split("|").map((part) => part.trim());
              return { year, title, text: rest.join(" | ") };
            }).filter((item) => item.year && item.title)
          : [];
        const imageUrl = await fileToDataUrl(document.getElementById("historiaImage").files[0]);
        let carouselPhotos = current.carouselPhotos || [];
        if (key === "longa") {
          const arquivos = [...document.getElementById("historiaCarousel").files];
          if (arquivos.length) {
            const novas = await Promise.all(arquivos.map(fileToDataUrl));
            carouselPhotos = document.getElementById("historiaCarouselAdd").checked ? [...carouselPhotos, ...novas] : novas;
          }
        }
        const content = {
          ...current,
          title: document.getElementById("historiaTitle").value.trim(),
          caption: document.getElementById("historiaCaption").value.trim(),
          paragraphs,
          highlight: key === "gustavo" ? document.getElementById("historiaHighlight").value.trim() : "",
          timeline,
          carouselPhotos
        };
        const saved = await saveHistoriaItem(session, historiaFormItem(key, content, imageUrl || current.image));
        current = { ...content, image: saved?.image_url || current.image, carouselPhotos: saved?.photos?.length ? saved.photos : carouselPhotos };
        dirty = false;
        showStatus("Página salva. A página pública já mostra a nova versão.");
      } catch (error) {
        showStatus(error.message || "Não foi possível salvar.");
      } finally {
        submit.disabled = false;
      }
    });

    document.getElementById("historiaRestore").onclick = async () => {
      if (!window.confirm("Restaurar o texto e a imagem padrão desta página?")) return;
      showStatus("Restaurando padrão…");
      try {
        await saveHistoriaItem(session, historiaFormItem(key, info.padrao, info.padrao.image));
        current = info.padrao;
        dirty = false;
        draw();
        const restored = document.getElementById("historiaStatus");
        restored.hidden = false;
        restored.textContent = "Padrão restaurado.";
      } catch (error) {
        showStatus(error.message || "Não foi possível restaurar.");
      }
    };
  };

  draw();
  fetchItems("noticias").then((items) => {
    const edited = historiaFromItem(items.find((item) => item.slug === info.slug), info.padrao);
    if (edited && !dirty && JSON.stringify(edited) !== JSON.stringify(current)) {
      current = edited;
      draw();
    }
  }).catch(() => {});
}


const CONTEUDOS_CAMPOS = [
  ["Página inicial", [
    ["homeTitulo", "Título principal"], ["homeSubtitulo", "Subtítulo"],
    ["homeInfoEntrada", "Info: entrada"], ["homeInfoHorario", "Info: horário"], ["homeInfoLocal", "Info: local"]
  ]],
  ["Títulos das seções da página inicial", [
    ["secaoExposicoesEyebrow", "Exposições: texto pequeno"], ["secaoExposicoesTitulo", "Exposições: título"],
    ["secaoAtividadesEyebrow", "Longa duração: texto pequeno"], ["secaoAtividadesTitulo", "Longa duração: título"],
    ["secaoLongaTexto", "Longa duração: texto da seção vermelha", "textarea"],
    ["secaoOficinasEyebrow", "Oficinas: texto pequeno"], ["secaoOficinasTitulo", "Oficinas: título"],
    ["secaoNoticiasEyebrow", "Notícias: texto pequeno"], ["secaoNoticiasTitulo", "Notícias: título"]
  ]],
  ["Sobre o museu", [
    ["sobreEyebrow", "Texto pequeno"], ["sobreTitulo", "Título"], ["sobreTexto", "Texto (parágrafos separados por linha em branco)", "textarea"]
  ]],
  ["Visitação (página inicial)", [
    ["visitaEyebrow", "Texto pequeno"], ["visitaTitulo", "Título"],
    ["visitaHorarioTitulo", "Horário: título"], ["visitaHorarioTexto", "Horário: texto", "textarea"],
    ["visitaEnderecoTitulo", "Endereço: título"], ["visitaEnderecoTexto", "Endereço: texto"],
    ["visitaEntradaTitulo", "Entrada: título"], ["visitaEntradaTexto", "Entrada: texto", "textarea"]
  ]],
  ["Páginas de lista", [
    ["listaExposicoesTitulo", "Exposições: título"], ["listaExposicoesIntro", "Exposições: introdução", "textarea"],
    ["listaAtividadesTitulo", "Atividades: título"], ["listaAtividadesIntro", "Atividades: introdução", "textarea"],
    ["listaOficinasTitulo", "Oficinas: título"], ["listaOficinasIntro", "Oficinas: introdução", "textarea"],
    ["listaNoticiasTitulo", "Notícias: título"], ["listaNoticiasIntro", "Notícias: introdução", "textarea"]
  ]],
  ["Agendamento de Visitas", [
    ["agendarEyebrow", "Texto pequeno"], ["agendarTitulo", "Título"], ["agendarIntro", "Introdução/instruções", "textarea"]
  ]],
  ["Contato", [
    ["contatoEyebrow", "Texto pequeno"], ["contatoTitulo", "Título"], ["contatoIntro", "Introdução", "textarea"],
    ["contatoEndereco", "Endereço exibido"], ["contatoTelefone", "Telefone exibido"],
    ["contatoEmail", "E-mail exibido"], ["contatoHorario", "Horário exibido"]
  ]],
  ["Rodapé", [
    ["rodapeDescricao", "Descrição", "textarea"],
    ["rodapeHorarioTitulo", "Horário: título"], ["rodapeHorarioSemana", "Horário: terça a sexta"], ["rodapeHorarioFimSemana", "Horário: fins de semana"],
    ["rodapeEnderecoTitulo", "Endereço: título"], ["rodapeEndereco", "Endereço", "textarea"],
    ["rodapeContatoTitulo", "Contato: título"], ["rodapeTelefone", "Telefone"], ["rodapeEmail", "E-mail"], ["rodapeEntrada", "Entrada"]
  ]]
];

function conteudosFormItem(textos) {
  return {
    slug: CONTEUDOS_SLUG,
    title: "Conteúdos do site",
    description: JSON.stringify({ conteudos: true, textos }),
    image_url: "",
    photos: [],
    duration_text: "",
    starts_at: null,
    ends_at: null,
    author: "",
    created_at: new Date().toISOString()
  };
}

function renderEditarConteudos() {
  const session = requireAuth();
  if (!session) return;
  if (!temPermissao(session, "conteudos.gerenciar")) return renderSemPermissao();
  let current = conteudosAtuais();
  let dirty = false;

  const draw = () => {
    chrome(`
      <section class="page-shell narrow">
        <a class="back-link" href="painel-funcionario.html">‹ Voltar para o painel</a>
        <span class="eyebrow">Área do funcionário · Conteúdos do site</span>
        <h1>Editar conteúdos do site</h1>
        <p class="page-intro">Altere os textos fixos das seções e páginas. Ao salvar, o site público é atualizado. O Museu e Gustavo Teixeira são editados na seção Histórias do painel.</p>
        <form class="admin-form" id="conteudosForm">
          ${CONTEUDOS_CAMPOS.map(([secao, campos]) => `
            <h2 class="conteudos-secao">${escapeHtml(secao)}</h2>
            ${campos.map(([key, label, tipo]) => tipo === "textarea"
              ? `<label>${escapeHtml(label)}<textarea id="conteudo-${key}" rows="4"></textarea></label>`
              : `<label>${escapeHtml(label)}<input id="conteudo-${key}" /></label>`).join("")}
          `).join("")}
          <button class="primary-button submit-button" type="submit" id="conteudosSubmit">Salvar conteúdos ${icon("arrow", 17)}</button>
          <button class="more-button" type="button" id="conteudosRestore">Restaurar padrão</button>
          <a class="more-button" href="index.html">Ver página inicial</a>
          <p class="form-status" id="conteudosStatus" role="status" hidden></p>
        </form>
      </section>`);

    CONTEUDOS_CAMPOS.forEach(([, campos]) => campos.forEach(([key]) => {
      document.getElementById(`conteudo-${key}`).value = current[key] || "";
    }));
    const form = document.getElementById("conteudosForm");
    form.addEventListener("input", () => { dirty = true; });
    const status = document.getElementById("conteudosStatus");
    const showStatus = (text) => { status.hidden = false; status.textContent = text; };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = document.getElementById("conteudosSubmit");
      showStatus("Salvando…");
      submit.disabled = true;
      try {
        const textos = {};
        CONTEUDOS_CAMPOS.forEach(([, campos]) => campos.forEach(([key]) => {
          textos[key] = document.getElementById(`conteudo-${key}`).value.trim() || CONTEUDOS_PADRAO[key];
        }));
        await saveHistoriaItem(session, conteudosFormItem(textos));
        current = textos;
        dirty = false;
        applyConteudos(textos);
        showStatus("Conteúdos salvos. O site público já mostra os novos textos.");
      } catch (error) {
        showStatus(error.message || "Não foi possível salvar.");
      } finally {
        submit.disabled = false;
      }
    });

    document.getElementById("conteudosRestore").onclick = async () => {
      if (!window.confirm("Restaurar todos os textos padrão do site?")) return;
      showStatus("Restaurando padrão…");
      try {
        await saveHistoriaItem(session, conteudosFormItem({ ...CONTEUDOS_PADRAO }));
        current = { ...CONTEUDOS_PADRAO };
        dirty = false;
        draw();
        const restored = document.getElementById("conteudosStatus");
        restored.hidden = false;
        restored.textContent = "Textos padrão restaurados.";
      } catch (error) {
        showStatus(error.message || "Não foi possível restaurar.");
      }
    };
  };

  draw();
  fetchItems("noticias").then((items) => {
    const edited = conteudosFromItem(items.find((item) => item.slug === CONTEUDOS_SLUG));
    if (edited && !dirty && JSON.stringify(edited) !== JSON.stringify(current)) {
      current = edited;
      draw();
    }
  }).catch(() => {});
}



// ---- Popups do site (cadastrados na área do funcionário) ----
const POPUP_PAGINAS_SEM = ["painel", "login", "editar-historia", "editar-conteudos", "editar-popup"];
let popupExibidoNestaPagina = false;

function popupCacheKey(popup) {
  return `museu-gt:popup-fechado:${popup.id}:${popup.atualizadoEm || ""}`;
}

function popupJaFechado(popup) {
  try { return window.localStorage.getItem(popupCacheKey(popup)) === "1"; } catch { return false; }
}

function popupMidiaHtml(popup) {
  const titulo = escapeHtml(popup.titulo || "Aviso do Museu Gustavo Teixeira");
  let midia;
  if (popup.tipo === "video-sem-som") {
    midia = `<video class="popup-media" src="${escapeHtml(popup.media)}" autoplay muted loop playsinline></video>`;
  } else if (popup.tipo === "video-com-som") {
    // Navegador bloqueia autoplay com som: mostra controles e a pessoa dá play.
    midia = `<video class="popup-media" src="${escapeHtml(popup.media)}" controls playsinline preload="metadata"></video>`;
  } else {
    midia = `<img class="popup-media" src="${escapeHtml(popup.media)}" alt="${titulo}" />`;
  }
  const link = String(popup.link || "").trim();
  const linkSeguro = /^(https?:\/\/|\/)/i.test(link) || /^[\w-]+\.html([?#].*)?$/i.test(link);
  return linkSeguro
    ? `<a class="popup-media-link" href="${escapeHtml(link)}" ${/^https?:\/\//i.test(link) ? 'target="_blank" rel="noopener noreferrer"' : ""}>${midia}</a>`
    : midia;
}

function mostrarPopup(popup, { forcar = false } = {}) {
  if (!popup || document.querySelector(".popup-overlay")) return;
  if (!forcar && popupJaFechado(popup)) return;
  const overlay = document.createElement("div");
  overlay.className = "popup-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", popup.titulo || "Aviso do museu");
  overlay.innerHTML = `
    <div class="popup-box">
      <button type="button" class="popup-close" aria-label="Fechar aviso">×</button>
      ${popup.titulo ? `<h2 class="popup-title">${escapeHtml(popup.titulo)}</h2>` : ""}
      ${popupMidiaHtml(popup)}
    </div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("popup-open");
  const fechar = () => {
    // Fica no cache do navegador: não mostra de novo neste aparelho.
    // Se o popup for editado (atualizadoEm muda), ele volta a aparecer.
    try { window.localStorage.setItem(popupCacheKey(popup), "1"); } catch {}
    overlay.remove();
    document.body.classList.remove("popup-open");
    document.removeEventListener("keydown", aoTeclar);
  };
  const aoTeclar = (event) => { if (event.key === "Escape") fechar(); };
  overlay.querySelector(".popup-close").addEventListener("click", fechar);
  overlay.addEventListener("click", (event) => { if (event.target === overlay) fechar(); });
  document.addEventListener("keydown", aoTeclar);
  overlay.querySelector(".popup-close").focus();
}

function verificarPopups(lista) {
  if (popupExibidoNestaPagina) return;
  if (POPUP_PAGINAS_SEM.includes(page) || page.startsWith("form:")) return;
  const agora = saoPauloNow();
  const popup = (lista || []).find((item) => popupStatus(item, agora) === "ativo" && !popupJaFechado(item));
  if (!popup) return;
  popupExibidoNestaPagina = true;
  mostrarPopup(popup);
}

function popupsFormItem(lista) {
  return {
    slug: POPUPS_SLUG,
    title: "Popups do site",
    description: JSON.stringify({ popups: true, lista }),
    image_url: "",
    photos: lista.map((popup) => popup.media).filter((media) => media && !String(media).startsWith("data:")),
    duration_text: "",
    starts_at: null,
    ends_at: null,
    author: "",
    created_at: new Date().toISOString()
  };
}

// Salva a lista de popups. Mídia nova (data URL) sobe para o Storage pelo
// campo photos da API: primeiro salva com marcadores, troca pelos links
// retornados e salva de novo, para o JSON guardar só URL, nunca base64.
async function salvarPopups(session, lista, acao = "gerenciar") {
  const pendentes = lista.filter((popup) => String(popup.media).startsWith("data:"));
  if (!pendentes.length) {
    await saveHistoriaItem(session, popupsFormItem(lista), acao);
    return lista;
  }
  const comMarcadores = lista.map((popup) => String(popup.media).startsWith("data:")
    ? { ...popup, media: `__upload_${pendentes.indexOf(popup)}__` }
    : popup);
  const item = popupsFormItem(comMarcadores);
  item.photos = pendentes.map((popup) => popup.media);
  const saved = await saveHistoriaItem(session, item, acao);
  const urls = Array.isArray(saved?.photos) ? saved.photos : [];
  const subiu = urls.length === pendentes.length && urls.every((url) => url && !String(url).startsWith("data:"));
  if (!subiu) {
    // Sem Supabase (só local): mantém a mídia no próprio registro local.
    saveLocalItem("noticias", popupsFormItem(lista));
    return lista;
  }
  const final = lista.map((popup) => String(popup.media).startsWith("data:")
    ? { ...popup, media: urls[pendentes.indexOf(popup)] }
    : popup);
  await saveHistoriaItem(session, popupsFormItem(final), acao);
  return final;
}

const POPUP_TIPO_LABEL = { imagem: "Imagem", "video-sem-som": "Vídeo sem som", "video-com-som": "Vídeo com som" };
const POPUP_STATUS_LABEL = { ativo: "Ativo agora", agendado: "Agendado", expirado: "Expirado", desativado: "Desativado" };

function popupPeriodoTexto(popup) {
  const fmt = (valor) => valor ? new Date(valor).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  if (popup.inicio && popup.fim) return `de ${fmt(popup.inicio)} até ${fmt(popup.fim)}`;
  if (popup.inicio) return `a partir de ${fmt(popup.inicio)}`;
  if (popup.fim) return `até ${fmt(popup.fim)}`;
  return "sem data para desativar";
}

function renderEditarPopup() {
  const session = requireAuth();
  if (!session) return;
  const id = params.get("id") || "";
  if (!temPermissao(session, id ? "popups.gerenciar" : "popups.criar")) return renderSemPermissao();
  let lista = popupsAtuais();
  let atual = lista.find((popup) => popup.id === id) || null;
  let dirty = false;

  const draw = () => {
    const editando = Boolean(atual);
    chrome(`
      <section class="page-shell narrow">
        <a class="back-link" href="painel-funcionario.html">‹ Voltar para o painel</a>
        <span class="eyebrow">Área do funcionário · Popups</span>
        <h1>${editando ? "Editar popup" : "Novo popup"}</h1>
        <p class="page-intro">O popup aparece para o visitante ao abrir o site, com a tela escurecida atrás. Ao fechar no X, ele não aparece de novo naquele navegador. Se você editar o popup, ele volta a aparecer para todo mundo.</p>
        <form class="admin-form" id="popupForm">
          <label>Título (opcional)<input id="popupTitulo" placeholder="Ex.: Feriado: museu fechado" /></label>
          <label>Tipo de mídia
            <select id="popupTipo">
              <option value="imagem">Imagem</option>
              <option value="video-sem-som">Vídeo sem som (passa sozinho)</option>
              <option value="video-com-som">Vídeo com som (visitante aperta o play)</option>
            </select>
          </label>
          <label>Imagem ou vídeo<input type="file" id="popupArquivo" accept="image/*" /></label>
          <p class="form-status" id="popupArquivoInfo">${editando ? "Mídia atual já cadastrada. Envie outra só se quiser trocar." : "Escolha a imagem ou o vídeo do popup."} Para vídeo, use um arquivo curto e leve (até cerca de 3 MB), senão o envio pode falhar.</p>
          <div id="popupPreview"></div>
          <label>Link ao clicar na mídia (opcional)<input id="popupLink" placeholder="https://… ou agendar.html" /></label>
          <label>Começa a aparecer em (opcional)<input type="datetime-local" id="popupInicio" /></label>
          <label>Para de aparecer em (opcional)<input type="datetime-local" id="popupFim" /></label>
          <p class="form-status">Sem datas, o popup fica ativo enquanto estiver ligado. Com data final, ele desativa sozinho ao passar do tempo.</p>
          <label class="checkbox-label"><input type="checkbox" id="popupAtivo" checked /> Popup ativo</label>
          <button class="primary-button submit-button" type="submit" id="popupSubmit">Salvar popup ${icon("arrow", 17)}</button>
          <p class="form-status" id="popupStatus" role="status" hidden></p>
        </form>
      </section>`);

    const tipoEl = document.getElementById("popupTipo");
    const arquivoEl = document.getElementById("popupArquivo");
    const ajustarAccept = () => { arquivoEl.accept = tipoEl.value === "imagem" ? "image/*" : "video/*"; };
    tipoEl.addEventListener("change", ajustarAccept);
    if (atual) {
      document.getElementById("popupTitulo").value = atual.titulo || "";
      tipoEl.value = atual.tipo || "imagem";
      document.getElementById("popupLink").value = atual.link || "";
      document.getElementById("popupInicio").value = atual.inicio || "";
      document.getElementById("popupFim").value = atual.fim || "";
      document.getElementById("popupAtivo").checked = Boolean(atual.ativo);
      document.getElementById("popupPreview").innerHTML = `<p class="form-status">Mídia atual:</p>${popupMidiaHtml({ ...atual, link: "" })}`;
    }
    ajustarAccept();
    document.getElementById("popupForm").addEventListener("input", () => { dirty = true; });

    const status = document.getElementById("popupStatus");
    const showStatus = (text) => { status.hidden = false; status.textContent = text; };

    document.getElementById("popupForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = document.getElementById("popupSubmit");
      showStatus("Salvando…");
      submit.disabled = true;
      try {
        const tipo = tipoEl.value;
        const arquivo = arquivoEl.files[0];
        if (arquivo && tipo !== "imagem" && arquivo.size > 3.5 * 1024 * 1024) {
          throw new Error("Vídeo muito pesado para enviar pelo site. Use um vídeo curto e leve, de até cerca de 3 MB.");
        }
        const media = arquivo ? await fileToDataUrl(arquivo) : (atual?.media || "");
        if (!media) throw new Error("Escolha a imagem ou o vídeo do popup.");
        const inicio = document.getElementById("popupInicio").value || "";
        const fim = document.getElementById("popupFim").value || "";
        if (inicio && fim && new Date(fim) <= new Date(inicio)) {
          throw new Error("A data final precisa ser depois da data de início.");
        }
        const link = document.getElementById("popupLink").value.trim();
        if (link && !/^(https?:\/\/|\/)/i.test(link) && !/^[\w-]+\.html([?#].*)?$/i.test(link)) {
          throw new Error("Link inválido. Use um endereço começando com https:// ou uma página do site, como agendar.html.");
        }
        const popup = {
          id: atual?.id || `popup-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          titulo: document.getElementById("popupTitulo").value.trim(),
          tipo,
          media,
          link,
          inicio,
          fim,
          ativo: document.getElementById("popupAtivo").checked,
          atualizadoEm: new Date().toISOString()
        };
        const novaLista = atual
          ? lista.map((item) => item.id === popup.id ? popup : item)
          : [popup, ...lista];
        lista = await salvarPopups(session, novaLista, atual ? "gerenciar" : "criar");
        atual = lista.find((item) => item.id === popup.id) || popup;
        dirty = false;
        showStatus("Popup salvo. Ele já vale para quem abrir o site.");
        draw();
        const salvo = document.getElementById("popupStatus");
        salvo.hidden = false;
        salvo.textContent = "Popup salvo. Ele já vale para quem abrir o site.";
      } catch (error) {
        showStatus(error.message || "Não foi possível salvar o popup.");
      } finally {
        submit.disabled = false;
      }
    });
  };

  draw();
  fetchItems("noticias").then((items) => {
    const remota = popupsFromItem(items.find((item) => item.slug === POPUPS_SLUG));
    if (!dirty && JSON.stringify(remota) !== JSON.stringify(lista)) {
      lista = remota;
      atual = lista.find((popup) => popup.id === id) || atual;
      draw();
    }
  }).catch(() => {});
}


// ---- Galeria de fotos ----
function galeriaOverlayHtml(foto) {
  if (!foto.legenda && !foto.creditos) return "";
  return `<span class="galeria-foto-info">${foto.legenda ? `<strong>${escapeHtml(foto.legenda)}</strong>` : ""}${foto.creditos ? `<small>${escapeHtml(foto.creditos)}</small>` : ""}</span>`;
}

function galeriaHomeHtml() {
  const fotos = galeriaAtuais();
  if (!fotos.length) return "";
  const faixa = (copia) => fotos.map((foto) => `
    <a class="galeria-faixa-foto${copia ? " galeria-faixa-copia" : ""}${foto.indisponivel ? " expo-indisponivel" : ""}" href="galeria-de-fotos.html"${copia ? ' aria-hidden="true" tabindex="-1"' : ""}>
      <img src="${escapeHtml(foto.foto)}" alt="${copia ? "" : escapeHtml(foto.legenda || "Foto do museu")}" loading="lazy" />
      ${galeriaOverlayHtml(foto)}
    </a>`).join("");
  return `
    <section class="section galeria-home">
      ${sectionHeader("Conheça o museu", "Galeria de fotos", "galeria-de-fotos.html")}
      <div class="galeria-faixa" aria-label="Fotos do museu passando">
        <div class="galeria-faixa-track" style="--galeria-duracao:${Math.max(24, fotos.length * 5)}s">${faixa(false)}${faixa(true)}</div>
      </div>
    </section>`;
}

function galeriaFormItem(lista) {
  return {
    slug: GALERIA_SLUG,
    title: "Galeria de fotos",
    description: JSON.stringify({ galeria: true, lista }),
    image_url: "",
    photos: lista.map((foto) => foto.foto).filter((foto) => foto && !String(foto).startsWith("data:")),
    duration_text: "",
    starts_at: null,
    ends_at: null,
    author: "",
    created_at: new Date().toISOString()
  };
}

// Igual aos popups: foto nova (data URL) sobe para o Storage pelo campo
// photos da API e o JSON guarda só a URL, nunca base64.
async function salvarGaleria(session, lista, acao = "gerenciar") {
  const pendentes = lista.filter((foto) => String(foto.foto).startsWith("data:"));
  if (!pendentes.length) {
    await saveHistoriaItem(session, galeriaFormItem(lista), acao);
    return lista;
  }
  const comMarcadores = lista.map((foto) => String(foto.foto).startsWith("data:")
    ? { ...foto, foto: `__upload_${pendentes.indexOf(foto)}__` }
    : foto);
  const item = galeriaFormItem(comMarcadores);
  item.photos = pendentes.map((foto) => foto.foto);
  const saved = await saveHistoriaItem(session, item, acao);
  const urls = Array.isArray(saved?.photos) ? saved.photos : [];
  const subiu = urls.length === pendentes.length && urls.every((url) => url && !String(url).startsWith("data:"));
  if (!subiu) {
    saveLocalItem("noticias", galeriaFormItem(lista));
    return lista;
  }
  const final = lista.map((foto) => String(foto.foto).startsWith("data:")
    ? { ...foto, foto: urls[pendentes.indexOf(foto)] }
    : foto);
  await saveHistoriaItem(session, galeriaFormItem(final), acao);
  return final;
}

async function renderGaleria(refreshed = false) {
  const fotos = galeriaAtuais();
  chrome(`
    <section class="page-shell">
      <span class="eyebrow">Conheça o museu</span>
      <h1>Galeria de fotos</h1>
      <p class="page-intro">Fotos do prédio, das salas e do acervo do Museu Municipal Gustavo Teixeira. Clique numa foto para ver maior.</p>
      ${fotos.length ? `<div class="galeria-grid">${fotos.map((foto, i) => `
        <button type="button" class="galeria-item${foto.indisponivel ? " expo-indisponivel" : ""}" data-galeria-abrir="${i}" aria-label="Ampliar foto: ${escapeHtml(foto.legenda || "Foto do museu")}">
          <img src="${escapeHtml(foto.foto)}" alt="${escapeHtml(foto.legenda || "Foto do museu")}" loading="lazy" />
          ${galeriaOverlayHtml(foto)}
        </button>`).join("")}</div>` : '<p class="empty-state">Ops, nada foi configurado aqui!</p>'}
    </section>`);
  document.querySelectorAll("[data-galeria-abrir]").forEach((button) => {
    button.onclick = () => abrirFotoGaleria(fotos, Number(button.dataset.galeriaAbrir));
  });
  if (!refreshed) {
    const items = await fetchItems("noticias").catch(() => null);
    if (items) {
      const remota = galeriaFromItem(items.find((item) => item.slug === GALERIA_SLUG)) ?? GALERIA_PADRAO;
      if (JSON.stringify(remota) !== JSON.stringify(fotos)) renderGaleria(true);
    }
  }
}

function abrirFotoGaleria(fotos, indice) {
  document.querySelector(".galeria-lightbox")?.remove();
  let atual = indice;
  const overlay = document.createElement("div");
  overlay.className = "galeria-lightbox";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Foto ampliada da galeria");
  overlay.innerHTML = `
    <figure class="galeria-lightbox-figura">
      <img alt="" />
      <figcaption></figcaption>
    </figure>
    <button type="button" class="galeria-lightbox-fechar" aria-label="Fechar">×</button>
    ${fotos.length > 1 ? `
    <button type="button" class="galeria-lightbox-seta galeria-lightbox-anterior" aria-label="Foto anterior">‹</button>
    <button type="button" class="galeria-lightbox-seta galeria-lightbox-proxima" aria-label="Próxima foto">›</button>` : ""}`;
  document.body.appendChild(overlay);
  document.body.classList.add("menu-open");
  const img = overlay.querySelector("img");
  const legenda = overlay.querySelector("figcaption");
  const mostrar = () => {
    const foto = fotos[atual];
    img.src = foto.foto;
    img.alt = foto.legenda || "Foto do museu";
    legenda.innerHTML = `${foto.legenda ? `<strong>${escapeHtml(foto.legenda)}</strong>` : ""}${foto.creditos ? `<small>${escapeHtml(foto.creditos)}</small>` : ""}`;
    legenda.hidden = !foto.legenda && !foto.creditos;
  };
  const fechar = () => {
    overlay.remove();
    document.body.classList.remove("menu-open");
    document.removeEventListener("keydown", teclado);
  };
  const passo = (delta) => { atual = (atual + delta + fotos.length) % fotos.length; mostrar(); };
  const teclado = (event) => {
    if (event.key === "Escape") fechar();
    else if (event.key === "ArrowLeft") passo(-1);
    else if (event.key === "ArrowRight") passo(1);
  };
  overlay.querySelector(".galeria-lightbox-fechar").onclick = fechar;
  overlay.querySelector(".galeria-lightbox-anterior")?.addEventListener("click", () => passo(-1));
  overlay.querySelector(".galeria-lightbox-proxima")?.addEventListener("click", () => passo(1));
  overlay.addEventListener("click", (event) => { if (event.target === overlay) fechar(); });
  document.addEventListener("keydown", teclado);
  mostrar();
  overlay.querySelector(".galeria-lightbox-fechar").focus();
}


// ---------- Publicações / biblioteca digital ----------
function estrelasHtml(media, votos) {
  if (!votos) return "";
  const cheias = Math.round(media);
  return `<span class="livro-estrelas" aria-label="Avaliação ${media.toFixed(1).replace(".", ",")} de 5">${"★".repeat(cheias)}${"☆".repeat(5 - cheias)}</span> <span class="livro-media">${media.toFixed(1).replace(".", ",")} (${votos} ${votos === 1 ? "avaliação" : "avaliações"})</span>`;
}

function livroCapaHtml(livro) {
  return livro.capa
    ? `<img src="${escapeHtml(livro.capa)}" alt="Capa de ${escapeHtml(livro.titulo)}" loading="lazy" />`
    : `<span class="livro-capa-vazia">${icon("book", 44)}<strong>${escapeHtml(livro.titulo)}</strong></span>`;
}

async function atualizarPublicacoes(render, atual) {
  const items = await fetchItems("noticias").catch(() => null);
  if (!items) return;
  const remota = publicacoesFromItem(items.find((item) => item.slug === PUBLICACOES_SLUG)) || [];
  if (JSON.stringify(remota) !== JSON.stringify(atual)) render(true);
}

async function renderPublicacoes(refreshed = false) {
  const livros = publicacoesAtuais();
  chrome(`
    <section class="page-shell">
      <span class="eyebrow">Biblioteca digital</span>
      <h1>Publicações</h1>
      <p class="page-intro">Livros e publicações do Museu Municipal Gustavo Teixeira para ler online. Clique numa capa para abrir o livro.</p>
      ${livros.length ? `<div class="livros-grid">${livros.map((livro) => `
        <a class="livro-card${livro.indisponivel ? " expo-indisponivel" : ""}" href="blib-digital/${encodeURIComponent(livro.slug)}">
          <span class="livro-capa">${livroCapaHtml(livro)}</span>
          <strong>${escapeHtml(livro.titulo)}</strong>
          ${livro.ano ? `<span class="livro-ano">${escapeHtml(livro.ano)}</span>` : ""}
          ${estrelasHtml(mediaAvaliacao(livro), livro.avaliacaoVotos)}
        </a>`).join("")}</div>` : '<p class="empty-state">Ops, nada foi configurado aqui!</p>'}
    </section>`);
  if (!refreshed) atualizarPublicacoes((r) => renderPublicacoes(r), livros);
}

async function renderLivro(refreshed = false) {
  const slug = params.get("slug") || decodeURIComponent(window.location.pathname.split("/").filter(Boolean).pop() || "");
  const livros = publicacoesAtuais();
  const livro = livros.find((item) => item.slug === slug);
  if (!livro) {
    if (!refreshed) {
      const items = await fetchItems("noticias").catch(() => null);
      const remota = items ? publicacoesFromItem(items.find((item) => item.slug === PUBLICACOES_SLUG)) || [] : [];
      if (remota.some((item) => item.slug === slug)) return renderLivro(true);
    }
    chrome(`<section class="page-shell"><h1>Não encontrado</h1><p class="page-intro">Este livro não foi encontrado nas Publicações.</p><a class="primary-button" href="publicacoes.html">Voltar para Publicações</a></section>`);
    return;
  }
  atualizarMetaSeo(`${livro.titulo} | Publicações do Museu Gustavo Teixeira`, textoPuroSeo(livro.descricao || livro.sobre) || `${livro.titulo}, livro da biblioteca digital do Museu Municipal Gustavo Teixeira.`, `/blib-digital/${encodeURIComponent(livro.slug)}`, livro.capa, "Book", { "@context": "https://schema.org", "@type": "Book", name: livro.titulo, description: textoPuroSeo(livro.descricao || livro.sobre, 300), image: livro.capa || undefined, datePublished: livro.ano || undefined, inLanguage: "pt-BR", publisher: { "@type": "Museum", name: "Museu Municipal Gustavo Teixeira" } });
  const minhaNota = Number(window.localStorage.getItem(`museu-gt:avaliacao:${livro.slug}`)) || 0;
  const publicado = livro.publicadoEm ? formatDate(livro.publicadoEm) : "";
  chrome(`
    <article class="detail-shell livro-detalhe${livro.indisponivel ? " expo-indisponivel" : ""}">
      <a class="back-link" href="publicacoes.html">‹ Voltar para Publicações</a>
      <span class="eyebrow">Biblioteca digital</span>
      <div class="livro-topo">
        <span class="livro-capa livro-capa-grande">${livroCapaHtml(livro)}</span>
        <div>
          <h1>${escapeHtml(livro.titulo)}</h1>
          <p class="livro-avaliacao-topo">${estrelasHtml(mediaAvaliacao(livro), livro.avaliacaoVotos) || "Ainda sem avaliações. Seja a primeira pessoa a avaliar!"}</p>
          ${livro.descricao ? `<p class="page-intro">${escapeHtml(livro.descricao)}</p>` : ""}
          <div class="detail-meta">
            ${publicado ? `<span>${icon("calendar", 17)} Publicado em ${escapeHtml(publicado)}</span>` : ""}
            ${livro.ano ? `<span>Ano: ${escapeHtml(livro.ano)}</span>` : ""}
          </div>
        </div>
      </div>
      ${livro.sobre ? `<h2>Sobre o que fala</h2><div class="rich-text">${paragrafosHtml(livro.sobre)}</div>` : ""}
      ${livro.imagens?.length ? `
        <h2>Imagens do livro</h2>
        <div class="livro-imagens">${livro.imagens.map((url, i) => `
          <button type="button" class="livro-imagem" data-livro-imagem="${i}" aria-label="Ampliar imagem ${i + 1} de ${escapeHtml(livro.titulo)}">
            <img src="${escapeHtml(url)}" alt="Imagem de ${escapeHtml(livro.titulo)}" loading="lazy" />
          </button>`).join("")}</div>` : ""}
      ${livro.pdf ? `
        <h2>Leia o livro</h2>
        <p><a class="primary-button" href="${escapeHtml(livro.pdf)}" target="_blank" rel="noopener noreferrer">Ler em PDF ${icon("arrow", 17)}</a></p>
        <iframe class="livro-pdf" src="${escapeHtml(livro.pdf)}" title="PDF de ${escapeHtml(livro.titulo)}" loading="lazy"></iframe>` : ""}
      <section class="livro-avaliar">
        <h2>Avalie o livro</h2>
        <div class="livro-notas" role="radiogroup" aria-label="Sua avaliação de 1 a 5 estrelas">
          ${[1, 2, 3, 4, 5].map((nota) => `<button type="button" class="livro-nota${nota <= minhaNota ? " ativa" : ""}" data-nota="${nota}" role="radio" aria-checked="${nota === minhaNota}" aria-label="${nota} ${nota === 1 ? "estrela" : "estrelas"}">★</button>`).join("")}
        </div>
        <p class="form-status" id="avaliacaoStatus" role="status">${minhaNota ? `Você avaliou com ${minhaNota} ${minhaNota === 1 ? "estrela" : "estrelas"}. Toque em outra estrela para trocar.` : ""}</p>
      </section>
    </article>`);
  document.querySelectorAll("[data-livro-imagem]").forEach((button) => {
    button.onclick = () => abrirFotoGaleria(
      livro.imagens.map((url) => ({ foto: url, legenda: livro.titulo, creditos: "" })),
      Number(button.dataset.livroImagem));
  });
  document.querySelectorAll("[data-nota]").forEach((button) => {
    button.onclick = async () => {
      const nota = Number(button.dataset.nota);
      const anterior = Number(window.localStorage.getItem(`museu-gt:avaliacao:${livro.slug}`)) || 0;
      if (nota === anterior) return;
      const status = document.getElementById("avaliacaoStatus");
      status.textContent = "Salvando sua avaliação…";
      let soma = livro.avaliacaoSoma + nota - anterior;
      let votos = livro.avaliacaoVotos + (anterior ? 0 : 1);
      try {
        const response = await fetch("/api/avaliar-livro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: livro.slug, nota, anterior })
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok && typeof data.soma === "number") { soma = data.soma; votos = data.votos; }
      } catch {}
      window.localStorage.setItem(`museu-gt:avaliacao:${livro.slug}`, String(nota));
      const lista = publicacoesAtuais().map((item) => item.slug === livro.slug
        ? { ...item, avaliacaoSoma: soma, avaliacaoVotos: votos } : item);
      saveLocalItem("noticias", publicacoesFormItem(lista));
      renderLivro(true);
      const novoStatus = document.getElementById("avaliacaoStatus");
      if (novoStatus) novoStatus.textContent = `Obrigado! Você avaliou com ${nota} ${nota === 1 ? "estrela" : "estrelas"}.`;
    };
  });
  if (!refreshed) atualizarPublicacoes((r) => renderLivro(r), livros);
}

function publicacoesFormItem(lista) {
  return {
    slug: PUBLICACOES_SLUG,
    title: "Publicações",
    description: JSON.stringify({ publicacoes: true, lista }),
    image_url: "",
    photos: lista.flatMap((livro) => [livro.capa, livro.pdf, ...(livro.imagens || [])]).filter((url) => url && !String(url).startsWith("data:")),
    duration_text: "",
    starts_at: null,
    ends_at: null,
    author: "",
    created_at: new Date().toISOString()
  };
}

// Capa/PDF novos (data URL) sobem para o Storage pelo campo photos da API e o
// JSON guarda só a URL, nunca base64. Igual a popups e galeria.
async function salvarPublicacoes(session, lista, acao = "gerenciar") {
  // Envia capa, imagens e PDF UM POR VEZ: juntos em base64 estouram o
  // limite de tamanho da Vercel (~4,5 MB) e nada salva.
  const pendentes = [];
  lista.forEach((livro) => {
    ["capa", "pdf"].forEach((campo) => {
      if (String(livro[campo]).startsWith("data:")) pendentes.push({ livro, campo, valor: livro[campo] });
    });
    (livro.imagens || []).forEach((url, indice) => {
      if (String(url).startsWith("data:")) pendentes.push({ livro, campo: "imagens", indice, valor: url });
    });
  });
  const final = lista.map((livro) => ({ ...livro, imagens: [...(livro.imagens || [])] }));
  for (const pendente of pendentes) {
    const item = publicacoesFormItem(final.map((livro) => ({
      ...livro,
      capa: String(livro.capa).startsWith("data:") ? "" : livro.capa,
      pdf: String(livro.pdf).startsWith("data:") ? "" : livro.pdf,
      imagens: (livro.imagens || []).filter((url) => !String(url).startsWith("data:"))
    })));
    item.photos = [pendente.valor];
    const saved = await saveHistoriaItem(session, item, acao);
    const url = Array.isArray(saved?.photos) ? saved.photos[0] : "";
    if (!url || String(url).startsWith("data:")) {
      throw new Error("Um arquivo do livro não subiu. Tente de novo ou use o link do arquivo.");
    }
    const alvo = final[lista.indexOf(pendente.livro)];
    if (pendente.campo === "imagens") alvo.imagens[pendente.indice] = url;
    else alvo[pendente.campo] = url;
  }
  await saveHistoriaItem(session, publicacoesFormItem(final), acao);
  return final;
}

function renderEditarPublicacao() {
  const session = requireAuth();
  if (!session) return;
  const editSlug = params.get("edit") || "";
  const existing = editSlug ? publicacoesAtuais().find((livro) => livro.slug === editSlug) : null;
  if (!temPermissao(session, existing ? "publicacoes.gerenciar" : "publicacoes.criar")) return renderSemPermissao();
  chrome(`
    <section class="page-shell narrow">
      <a class="back-link" href="painel-funcionario.html">‹ Voltar para o painel</a>
      <span class="eyebrow">Área do funcionário · Publicações</span>
      <h1>${existing ? "Editar livro" : "Publicar livro"}</h1>
      <p class="page-intro">O livro aparece em Publicações, na biblioteca digital do site, com capa, descrição e leitura em PDF.</p>
      <form class="admin-form" id="livroForm">
        <label>Imagem da capa do livro<input type="file" id="livroCapa" accept="image/*" /></label>
        <label>Ou link da imagem da capa<input id="livroCapaLink" placeholder="https://…" value="${escapeHtml(existing?.capa || "")}" /></label>
        ${existing?.capa ? `<img class="livro-capa-preview" src="${escapeHtml(existing.capa)}" alt="Capa atual" />` : ""}
        <div class="livro-imagens-campo">
          <span class="livro-imagens-titulo">Outras imagens do livro</span>
          <p class="form-hint">Coloque várias imagens diferentes do livro: envie do aparelho ou cole os links, um por linha. Elas aparecem na página do livro e ampliam ao clicar.</p>
          <div class="livro-imagens-lista" id="livroImagensLista"></div>
          <label>Enviar imagens<input type="file" id="livroImagensArquivos" accept="image/*" multiple /></label>
          <label>Ou links das imagens (um por linha)<textarea id="livroImagensLinks" rows="3" placeholder="https://…&#10;https://…"></textarea></label>
          <button type="button" class="primary-button livro-imagens-adicionar" id="livroImagensAdicionar">Adicionar links</button>
        </div>
        <label>Título<input id="livroTitulo" required placeholder="Ex.: História de São Pedro" value="${escapeHtml(existing?.titulo || "")}" /></label>
        <label>Descrição<textarea id="livroDescricao" rows="3" placeholder="Um resumo curto do livro">${escapeHtml(existing?.descricao || "")}</textarea></label>
        <div class="form-grid">
          <label>Ano do livro<input id="livroAno" inputmode="numeric" maxlength="4" placeholder="Ex.: 2026" value="${escapeHtml(existing?.ano || "")}" /></label>
          <label>Data de publicação<input type="date" id="livroPublicadoEm" value="${escapeHtml(existing?.publicadoEm || "")}" /></label>
        </div>
        <label>Sobre o que fala<textarea id="livroSobre" rows="5" placeholder="Conte sobre o que o livro fala">${escapeHtml(existing?.sobre || "")}</textarea></label>
        <label>PDF do livro (até 3 MB)<input type="file" id="livroPdf" accept="application/pdf" /></label>
        <label>Ou link do PDF<input id="livroPdfLink" placeholder="https://…" value="${escapeHtml(existing?.pdf || "")}" /></label>
        <button class="primary-button submit-button" type="submit" id="livroSubmit">${existing ? "Salvar livro" : "Publicar livro"} ${icon("arrow", 17)}</button>
        <p class="form-status" id="livroStatus" role="status" hidden></p>
      </form>
    </section>`);
  const imagensLivro = [...(existing?.imagens || [])];
  const listaImagens = document.getElementById("livroImagensLista");
  const desenharImagens = () => {
    listaImagens.innerHTML = imagensLivro.length ? imagensLivro.map((url, i) => `
      <span class="livro-imagem-mini">
        <img src="${escapeHtml(url)}" alt="Imagem ${i + 1} do livro" />
        <button type="button" data-remover-imagem="${i}" aria-label="Remover imagem ${i + 1}">×</button>
      </span>`).join("") : '<p class="form-hint">Nenhuma imagem extra ainda.</p>';
    listaImagens.querySelectorAll("[data-remover-imagem]").forEach((button) => {
      button.onclick = () => { imagensLivro.splice(Number(button.dataset.removerImagem), 1); desenharImagens(); };
    });
  };
  desenharImagens();
  document.getElementById("livroImagensArquivos").addEventListener("change", async (event) => {
    for (const arquivo of event.target.files) imagensLivro.push(await fileToDataUrl(arquivo));
    event.target.value = "";
    desenharImagens();
  });
  const pegarLinksImagens = () => document.getElementById("livroImagensLinks").value
    .split(/\s+/).map((link) => link.trim()).filter(Boolean);
  document.getElementById("livroImagensAdicionar").onclick = () => {
    const links = pegarLinksImagens();
    if (links.some((link) => !/^https?:\/\//i.test(link))) {
      window.alert("Cada link de imagem precisa começar com https://");
      return;
    }
    imagensLivro.push(...links);
    document.getElementById("livroImagensLinks").value = "";
    desenharImagens();
  };
  document.getElementById("livroForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = document.getElementById("livroStatus");
    const submit = document.getElementById("livroSubmit");
    status.hidden = false;
    status.textContent = "Salvando…";
    submit.disabled = true;
    try {
      const titulo = document.getElementById("livroTitulo").value.trim();
      if (!titulo) throw new Error("Digite o título do livro.");
      const capaArquivo = document.getElementById("livroCapa").files[0];
      const pdfArquivo = document.getElementById("livroPdf").files[0];
      if (pdfArquivo && pdfArquivo.size > 3 * 1024 * 1024) {
        throw new Error("O PDF passou de 3 MB. Envie um PDF menor ou cole o link do PDF.");
      }
      const pdfLink = document.getElementById("livroPdfLink").value.trim();
      if (pdfLink && !/^https?:\/\//i.test(pdfLink)) throw new Error("O link do PDF precisa começar com https://");
      const capaLink = document.getElementById("livroCapaLink").value.trim();
      if (!capaArquivo && capaLink && !/^https?:\/\//i.test(capaLink)) throw new Error("O link da capa precisa começar com https://");
      const linksRestantes = pegarLinksImagens();
      if (linksRestantes.some((link) => !/^https?:\/\//i.test(link))) throw new Error("Cada link de imagem precisa começar com https://");
      const imagens = [...imagensLivro, ...linksRestantes];
      const livro = {
        id: existing?.id || `livro-${Date.now().toString(36)}`, indisponivel: Boolean(existing?.indisponivel),
        slug: existing?.slug || slugify(titulo),
        titulo,
        capa: capaArquivo ? await fileToDataUrl(capaArquivo) : capaLink,
        imagens,
        descricao: document.getElementById("livroDescricao").value.trim(),
        ano: document.getElementById("livroAno").value.trim(),
        publicadoEm: document.getElementById("livroPublicadoEm").value || "",
        sobre: document.getElementById("livroSobre").value.trim(),
        pdf: pdfArquivo ? await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(pdfArquivo);
        }) : (pdfLink || existing?.pdf || ""),
        avaliacaoSoma: existing?.avaliacaoSoma || 0,
        avaliacaoVotos: existing?.avaliacaoVotos || 0
      };
      const lista = publicacoesAtuais();
      if (!existing && lista.some((item) => item.slug === livro.slug)) livro.slug = `${livro.slug}-${Date.now().toString(36)}`;
      const novaLista = existing
        ? lista.map((item) => item.slug === existing.slug ? livro : item)
        : [livro, ...lista];
      await salvarPublicacoes(session, novaLista, existing ? "gerenciar" : "criar");
      window.location.href = `blib-digital/${encodeURIComponent(livro.slug)}`;
    } catch (error) {
      status.textContent = error.message || "Não foi possível salvar o livro.";
      submit.disabled = false;
    }
  });
}

function renderPrivacidade() {
  chrome(`
    <section class="page-shell narrow">
      <h1>Política de Privacidade</h1>
      <p class="page-intro">Vigente desde 15 de dezembro de 2026.</p>
      <div class="rich-text legal-text">
        <p>Esta Política de Privacidade explica, de forma simples, quais dados pessoais o site do Museu Municipal Gustavo Teixeira coleta, para que eles são usados e quais são os seus direitos, em conformidade com a Lei Geral de Proteção de Dados (LGPD).</p>

        <h2>Quais dados coletamos</h2>
        <p>Só coletamos os dados que você mesmo informa nos formulários do site:</p>
        <ul>
          <li><strong>Agendamento de visita com grupo:</strong> nome da instituição, escola ou grupo, município e UF de origem, nome do responsável pela visita, telefone/WhatsApp, e-mail, data e horário pretendidos, número de visitantes e de professores ou acompanhantes, faixa etária, ano escolar (opcional), modalidade da visita, necessidades específicas de acessibilidade, objetivo da visita e observações adicionais (opcional).</li>
          <li><strong>Contato:</strong> nome, e-mail e/ou telefone, a mensagem enviada e a sua preferência de resposta (presencial na sede, por e-mail, por telefone ou por ligação).</li>
        </ul>
        <p>Não pedimos documentos, senhas ou dados de pagamento nos formulários públicos do site.</p>

        <h2>Para que usamos os dados</h2>
        <p>Os dados são usados somente para responder às suas solicitações, organizar e confirmar as visitas em grupo, planejar o atendimento (inclusive acessibilidade) e manter contato sobre o agendamento ou a mensagem enviada. Não usamos os dados para publicidade e não vendemos nem compartilhamos os dados com terceiros para fins comerciais.</p>

        <h2>Onde os dados ficam e quem acessa</h2>
        <p>As informações enviadas pelos formulários ficam guardadas no banco de dados do site e são acessadas apenas pela equipe do museu e por funcionários autorizados, por meio da área restrita do funcionário. O acesso a essa área é protegido por login e senha.</p>

        <h2>Armazenamento no seu navegador</h2>
        <p>O site guarda informações no próprio navegador para funcionar melhor: a sessão de login do funcionário (somente na área restrita) e uma cópia temporária do conteúdo publicado, para as páginas abrirem mais rápido. Não usamos esse armazenamento para rastrear você em outros sites.</p>

        <h2>Links externos</h2>
        <p>Este site tem links para serviços de terceiros, como Instagram, WhatsApp e Google Maps. Ao acessar esses serviços, passam a valer as políticas de privacidade deles, sobre as quais o museu não tem controle.</p>

        <h2>Por quanto tempo guardamos</h2>
        <p>Guardamos os dados pelo tempo necessário para atender à solicitação, realizar a visita e cumprir as rotinas administrativas do museu. Depois disso, eles podem ser excluídos.</p>

        <h2>Segurança</h2>
        <p>Adotamos medidas para proteger os dados, como acesso restrito à área do funcionário e conexão segura do site. Mesmo assim, nenhum sistema é totalmente livre de riscos; se você notar algo estranho envolvendo seus dados, avise o museu pelos canais abaixo.</p>

        <h2>Seus direitos</h2>
        <p>Você pode pedir, a qualquer momento, a confirmação de que tratamos seus dados, o acesso a eles, a correção de dados incompletos ou desatualizados, a exclusão dos dados e informações sobre o compartilhamento, nos termos da LGPD. Para isso, fale com o museu pelos canais de contato abaixo.</p>

        <h2>Fale com o museu</h2>
        <p>E-mail: <a href="mailto:museugustavoteixeira@saopedro.sp.gov.br">museugustavoteixeira@saopedro.sp.gov.br</a><br />
        Telefone: (19) 3481-9205<br />
        Endereço: Rua Joaquim Teixeira de Toledo, 524 – Centro, São Pedro/SP</p>

        <h2>Alterações desta política</h2>
        <p>Esta política pode ser atualizada para acompanhar mudanças no site ou na legislação. A versão vigente é sempre a publicada nesta página, com a data de vigência indicada no início.</p>
      </div>
    </section>`);
}

function renderTermos() {
  chrome(`
    <section class="page-shell narrow">
      <h1>Termos de Uso</h1>
      <p class="page-intro">Vigente desde 15 de dezembro de 2026.</p>
      <div class="rich-text legal-text">
        <p>Ao acessar e usar o site do Museu Municipal Gustavo Teixeira, você concorda com estes Termos de Uso. Se não concordar, pedimos que não utilize os serviços oferecidos por aqui.</p>

        <h2>Uso do site e do conteúdo</h2>
        <p>O site divulga informações sobre o museu, suas exposições, atividades culturais, oficinas, notícias e visitação. O conteúdo é oferecido para consulta pública, gratuita e informativa.</p>

        <h2>Informações de visitação</h2>
        <p>Horários de funcionamento, exposições, atividades e demais informações podem mudar sem aviso prévio, por exemplo em feriados, manutenções ou eventos especiais. Em caso de dúvida, confirme pelo telefone (19) 3481-9205 ou pelo e-mail <a href="mailto:museugustavoteixeira@saopedro.sp.gov.br">museugustavoteixeira@saopedro.sp.gov.br</a> antes de se deslocar.</p>

        <h2>Agendamento de visita com grupo</h2>
        <p>O envio do formulário de agendamento é uma solicitação e está sujeito à confirmação pela equipe do museu, conforme a disponibilidade de datas, horários e o limite de excursões por dia. Se precisar cancelar ou remarcar, avise o museu com antecedência, para que a vaga possa ser liberada para outros grupos.</p>

        <h2>Conduta nos formulários</h2>
        <p>Ao preencher os formulários de contato e agendamento, informe dados verdadeiros e atualizados e não envie conteúdo ofensivo, ilegal ou que viole direitos de terceiros. Solicitações com dados falsos ou incompletos podem não ser atendidas.</p>

        <h2>Propriedade intelectual</h2>
        <p>Textos, imagens, logotipo e demais conteúdos deste site pertencem ao museu ou são usados com autorização. A reprodução para fins comerciais depende de autorização prévia. O compartilhamento para fins educativos e de divulgação, com a devida referência ao Museu Municipal Gustavo Teixeira, é bem-vindo.</p>

        <h2>Links externos</h2>
        <p>O site contém links para serviços de terceiros, como Instagram, WhatsApp e Google Maps. O museu não se responsabiliza pelo conteúdo nem pelas práticas desses serviços.</p>

        <h2>Disponibilidade do site</h2>
        <p>Trabalhamos para manter o site no ar e atualizado, mas ele pode ficar temporariamente indisponível por manutenção ou problemas técnicos, sem que isso gere direito a indenização.</p>

        <h2>Privacidade</h2>
        <p>O tratamento dos dados pessoais informados nos formulários segue a nossa <a href="privacidade.html">Política de Privacidade</a>.</p>

        <h2>Contato</h2>
        <p>Dúvidas sobre estes termos podem ser enviadas para <a href="mailto:museugustavoteixeira@saopedro.sp.gov.br">museugustavoteixeira@saopedro.sp.gov.br</a>, pelo telefone (19) 3481-9205 ou presencialmente na Rua Joaquim Teixeira de Toledo, 524 – Centro, São Pedro/SP.</p>

        <h2>Alterações destes termos</h2>
        <p>Estes termos podem ser atualizados a qualquer momento. A versão vigente é sempre a publicada nesta página, com a data de vigência indicada no início.</p>
      </div>
    </section>`);
}

function renderMgtIa() {
  const msgs = [
    ["visitante", "Faz um agendamento pra mim?"],
    ["mgt", "Claro que posso! Vou te pedir algumas informações rapidinho. Qual é o nome do grupo ou da escola?"],
    ["visitante", "Escola Municipal Exemplo"],
    ["mgt", "Perfeito! Qual data vocês querem visitar o museu?"],
    ["visitante", "Dia 20 de janeiro"],
    ["mgt", "Ótimo. E qual horário fica melhor: de manhã ou à tarde?"],
    ["visitante", "Às 9h da manhã"],
    ["mgt", "Anotado! Quantas pessoas vão na visita?"],
    ["visitante", "30 alunos e 2 professores"],
    ["mgt", "Certo. Quem é o responsável pelo grupo?"],
    ["visitante", "Professora Ana"],
    ["mgt", "E qual telefone ou WhatsApp posso usar para confirmar?"],
    ["visitante", "(19) 99999-0000"],
    ["mgt", "Pronto! Agendamento registrado para a Escola Municipal Exemplo, dia 20 de janeiro às 9h, com 30 alunos e 2 professores. A equipe do museu vai confirmar pelo WhatsApp. Até lá!"]
  ];
  chrome(`
    <section class="mgt-hero">
      <p class="mgt-badge">Em desenvolvimento</p>
      <h1 class="mgt-title">Em breve, <span class="mgt-swap" id="mgtSwap">pergunte pro</span> <span class="mgt-name">MGT&nbsp;IA</span>.</h1>
      <p class="mgt-intro">O MGT IA é o assistente virtual do Museu Municipal Gustavo Teixeira. Ele está em desenvolvimento e vai ajudar você com informações do museu, a história da cidade e agendamentos de visitas, tudo conversando.</p>
      <video class="mgt-mascot" src="images/mgt-ia-mascote.mp4" autoplay muted loop playsinline aria-label="Mascote MGT IA pensando e acenando"></video>
      <p class="mgt-scroll-hint">Role a página e veja uma simulação de como vai ser ↓</p>
    </section>
    <section class="page-shell narrow mgt-chat-section">
      <h2>Simulação de conversa</h2>
      <p class="page-intro">Demonstração de como o MGT IA vai atender. Isto ainda não é o chat de verdade.</p>
      <div class="mgt-chat" id="mgtChat">
        <div class="mgt-chat-head"><span class="mgt-avatar">MGT</span><div><strong>MGT IA</strong><small>Assistente do museu · em breve</small></div></div>
        ${msgs.map(([who, text]) => `<div class="mgt-msg ${who}"><span>${text}</span></div>`).join("")}
      </div>
      <p class="mgt-note">Enquanto o MGT IA não chega, você já pode <a href="agendar.html">agendar sua visita</a> pelo formulário do site ou falar com o museu na página de <a href="contato.html">contato</a>.</p>
    </section>`);
  const swap = document.getElementById("mgtSwap");
  if (swap) {
    const phrases = ["pergunte pro", "fale com o", "peça pro"];
    let i = 0;
    setInterval(() => {
      swap.classList.add("swap-out");
      setTimeout(() => {
        i = (i + 1) % phrases.length;
        swap.textContent = phrases[i];
        swap.classList.remove("swap-out");
      }, 350);
    }, 2200);
  }
  const bubbles = document.querySelectorAll(".mgt-msg");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35, rootMargin: "0px 0px -8% 0px" });
    bubbles.forEach((b) => io.observe(b));
  } else {
    bubbles.forEach((b) => b.classList.add("show"));
  }
}

function renderFerias() {
  chrome(`
    <section class="ferias-hero">
      <div class="ferias-hero-texto">
        <p class="ferias-selo">Entrada gratuita</p>
        <h1>Férias no Museu</h1>
        <p class="ferias-chamada">Chame seus filhos nessas férias para conhecer a história de São Pedro!</p>
        <p>Um passeio pertinho, divertido e cheio de descobertas: quadros, objetos antigos, salas de outro tempo e as histórias da nossa cidade esperando a criançada.</p>
        <div class="ferias-acoes">
          <a class="ferias-botao ferias-botao-amarelo" href="agendar.html">Agendar visita</a>
          <a class="ferias-botao ferias-botao-branco" href="historia-do-museu.html">Conhecer o museu</a>
        </div>
      </div>
      <img class="ferias-hero-foto" src="images/galeria-fachada.webp" alt="Fachada histórica do Museu Municipal Gustavo Teixeira" />
    </section>
    <section class="ferias-blocos" aria-label="O que tem para ver">
      <a class="ferias-card ferias-vermelho" href="exposicoes.html">
        <img src="images/galeria-quadros.webp" alt="Quadros em exposição no museu" />
        <h2>Exposições</h2><p>Arte e história espalhadas pelas salas do museu.</p><span>Ver exposições →</span>
      </a>
      <a class="ferias-card ferias-azul" href="exposicoes/longa-duracao">
        <img src="images/galeria-carro-de-boi.webp" alt="Carro de boi do acervo do museu" />
        <h2>Percorrer São Pedro</h2><p>A exposição permanente com sete núcleos sobre a cidade.</p><span>Conhecer →</span>
      </a>
      <a class="ferias-card ferias-verde" href="galeria-de-fotos.html">
        <img src="images/galeria-patio.webp" alt="Pátio interno do museu" />
        <h2>Galeria de fotos</h2><p>Veja os cantinhos do museu antes de vir passear.</p><span>Ver fotos →</span>
      </a>
      <a class="ferias-card ferias-laranja" href="publicacoes.html">
        <img src="images/galeria-acervo.webp" alt="Acervo e publicações do museu" />
        <h2>Publicações</h2><p>Livros da biblioteca digital para ler em casa também.</p><span>Ler agora →</span>
      </a>
    </section>
    <section class="ferias-info">
      <div class="ferias-info-card ferias-info-amarelo">
        <h2>Horários</h2>
        <p>Terça a sexta: 9h às 17h</p>
        <p>Sábados, domingos e feriados: 9h às 13h</p>
      </div>
      <div class="ferias-info-card ferias-info-azul">
        <h2>Entrada gratuita</h2>
        <p>É só chegar! Para grupos e escolas, agende a visita pelo site.</p>
      </div>
      <div class="ferias-info-card ferias-info-verde">
        <h2>Onde fica</h2>
        <p>Rua Joaquim Teixeira de Toledo, 524 – Centro, São Pedro/SP</p>
      </div>
    </section>
    <section class="ferias-final">
      <h2>Nessas férias, história também é diversão!</h2>
      <p>Traga a família, tire fotos, faça perguntas e descubra como São Pedro era antigamente.</p>
      <a class="ferias-botao ferias-botao-amarelo" href="agendar.html">Agendar visita do meu grupo</a>
    </section>`);
}



function renderFimDeAno() {
  const dia = (data, semana, horario, fechado) => `
    <li class="fimdeano-dia${fechado ? " fechado" : ""}">
      <span class="fimdeano-data">${data} <small>(${semana})</small></span>
      <span class="fimdeano-horario">${horario}</span>
    </li>`;
  chrome(`
    <section class="page-shell fimdeano">
      <span class="eyebrow">Festividades</span>
      <h1>Horários de fim de ano</h1>
      <p class="page-intro">Confira os horários de atendimento do Museu Municipal Gustavo Teixeira durante as festividades de Natal e Ano-Novo.</p>
      <div class="fimdeano-grade">
        <div class="fimdeano-card">
          <h2>Natal</h2>
          <ul>
            ${dia("24 de dezembro", "quinta-feira", "9h às 13h")}
            ${dia("25 de dezembro", "sexta-feira", "Fechado", true)}
            ${dia("26 de dezembro", "sábado", "9h às 13h")}
            ${dia("27 de dezembro", "domingo", "9h às 13h")}
          </ul>
        </div>
        <div class="fimdeano-card">
          <h2>Ano-Novo</h2>
          <ul>
            ${dia("31 de dezembro", "quinta-feira", "9h às 13h")}
            ${dia("1º de janeiro", "sexta-feira", "Fechado", true)}
            ${dia("2 de janeiro", "sábado", "9h às 13h")}
            ${dia("3 de janeiro", "domingo", "9h às 13h")}
          </ul>
        </div>
      </div>
      <p class="fimdeano-nota">Nos demais dias, o museu funciona no horário normal: terça a sexta, das 9h às 17h; sábados, domingos e feriados, das 9h às 13h; segunda-feira, fechado. A entrada é gratuita.</p>
      <p class="fimdeano-nota">Rua Joaquim Teixeira de Toledo, 524 – Centro, São Pedro/SP · WhatsApp (19) 3481-9205</p>
    </section>`);
}

function renderAcervoColecoes(){
  chrome(`<section class="page-shell"><span class="eyebrow">Explore o Museu</span><h1>Acervo e Coleções</h1><p class="page-intro">O acervo do Museu Municipal Gustavo Teixeira guarda peças, documentos e fotografias que contam a história de São Pedro e do patrono Gustavo Teixeira. Em breve, as coleções estarão aqui, item por item.</p></section>`);
}


/* REP: registro de ponto com código + foto do rosto */
const REP_TOKEN_KEY = "museu-rep-token";
async function repApi(corpo) {
  const r = await fetch("/api/rep", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }).catch(() => null);
  const d = r ? await r.json().catch(() => ({})) : {};
  if (!r || !r.ok) throw new Error(d.error || "Não foi possível falar com o servidor. Tente de novo.");
  return d;
}
function repRelogio(el) {
  const tick = () => { el.textContent = new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour12: false }); };
  tick();
  return setInterval(tick, 1000);
}

function renderRep() {
  if (localStorage.getItem(REP_TOKEN_KEY)) { location.replace("/rep/join"); return; }
  chrome(`<section class="page-shell rep-shell">
    <div class="rep-card">
      <span class="eyebrow">REP · Registro de ponto</span>
      <h1>Olá! Para continuar, coloque seu código que você recebeu via E-mail</h1>
      <div class="rep-codigo" id="repCodigo">
        ${[0,1,2,3].map((i) => `<input inputmode="numeric" autocomplete="one-time-code" maxlength="1" aria-label="Dígito ${i + 1} do código" data-rep-digito="${i}" />`).join("")}
      </div>
      <p class="rep-erro" id="repErro" role="alert" hidden></p>
      <button type="button" class="primary-button rep-entrar" id="repEntrar" disabled>Continuar</button>
      <p class="rep-nota">Depois de entrar, este aparelho lembra de você e não pede o código de novo.</p>
    </div>
  </section>`);
  const inputs = [...document.querySelectorAll("[data-rep-digito]")];
  const erro = document.getElementById("repErro");
  const entrar = document.getElementById("repEntrar");
  const codigo = () => inputs.map((i) => i.value).join("");
  const atualizar = () => { entrar.disabled = codigo().length !== 4; };
  inputs.forEach((input, i) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(-1);
      erro.hidden = true;
      if (input.value && i < 3) inputs[i + 1].focus();
      atualizar();
      if (codigo().length === 4) entrar.click();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value && i > 0) { inputs[i - 1].focus(); inputs[i - 1].value = ""; atualizar(); }
      if (e.key === "Enter" && codigo().length === 4) entrar.click();
    });
    input.addEventListener("paste", (e) => {
      e.preventDefault();
      const digitos = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 4);
      digitos.split("").forEach((d, j) => { inputs[j].value = d; });
      inputs[Math.min(digitos.length, 3)].focus();
      atualizar();
      if (digitos.length === 4) entrar.click();
    });
  });
  inputs[0].focus();
  entrar.onclick = async () => {
    entrar.disabled = true;
    entrar.textContent = "Entrando…";
    try {
      const d = await repApi({ acao: "entrar", codigo: codigo() });
      localStorage.setItem(REP_TOKEN_KEY, d.token);
      location.href = "/rep/join";
    } catch (e) {
      erro.textContent = e.message;
      erro.hidden = false;
      document.getElementById("repCodigo").classList.remove("rep-tremer");
      void document.getElementById("repCodigo").offsetWidth;
      document.getElementById("repCodigo").classList.add("rep-tremer");
      inputs.forEach((i) => { i.value = ""; });
      inputs[0].focus();
      entrar.textContent = "Continuar";
      atualizar();
    }
  };
}

function renderRepJoin() {
  const token = localStorage.getItem(REP_TOKEN_KEY);
  if (!token) { location.replace("/rep"); return; }
  let estado = null;
  let fotoData = "";
  let stream = null;
  const pararCamera = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };

  const desenhar = () => {
    const proximo = estado.proximo;
    const bloco = proximo
      ? `<button type="button" class="rep-bloco ${proximo.cor}" id="repBloco">
           <span class="rep-bloco-rotulo">${escapeHtml(proximo.rotulo)}</span>
           <span class="rep-bloco-previsto">Horário previsto: ${escapeHtml(proximo.previsto)}</span>
           <span class="rep-bloco-acao">Toque para tirar a foto e registrar</span>
         </button>`
      : `<div class="rep-bloco concluido">
           <span class="rep-bloco-rotulo">Pontos de hoje concluídos</span>
           <span class="rep-bloco-acao">Bom descanso! Até o próximo dia de trabalho.</span>
         </div>`;
    chrome(`<section class="page-shell rep-shell">
      <div class="rep-topo">
        <div><span class="eyebrow">REP · Registro de ponto</span>
        <h1>Olá, ${escapeHtml(estado.funcionario.nome.split(" ")[0])}!</h1></div>
        <button type="button" class="more-button" id="repTrocar">Trocar funcionário</button>
      </div>
      ${bloco}
      <div class="rep-relogio" id="repRelogio" aria-label="Horário atual">00:00:00</div>
      <div id="repCameraArea"></div>
      <h2 class="rep-hoje-titulo">Pontos de hoje</h2>
      <div class="rep-hoje">
        ${estado.pontos.map((p) => `<div class="rep-hoje-item ${p.registro ? "feito" : ""}">
          <span class="rep-hoje-ponto ${p.cor}"></span>
          <span class="rep-hoje-nome">${escapeHtml(p.rotulo.replace("Ponto de ", ""))}</span>
          <span class="rep-hoje-hora">${p.registro ? escapeHtml(p.registro.hora) : "previsto " + escapeHtml(p.previsto)}</span>
          ${p.registro?.atrasado ? `<span class="rep-atraso">atraso de ${p.registro.atraso_min} min</span>` : ""}
        </div>`).join("")}
      </div>
    </section>`);
    repRelogio(document.getElementById("repRelogio"));
    document.getElementById("repTrocar").onclick = () => {
      pararCamera();
      localStorage.removeItem(REP_TOKEN_KEY);
      location.href = "/rep";
    };
    document.getElementById("repBloco")?.addEventListener("click", abrirCamera);
  };

  const comprimir = (fonte, largura, altura) => {
    const escala = Math.min(1, 720 / Math.max(largura, altura));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(largura * escala);
    canvas.height = Math.round(altura * escala);
    canvas.getContext("2d").drawImage(fonte, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  };

  const mostrarPreview = () => {
    pararCamera();
    document.getElementById("repCameraArea").innerHTML = `<div class="rep-camera">
      <img class="rep-foto-preview" src="${fotoData}" alt="Foto do rosto para o ponto" />
      <p class="rep-erro" id="repErro" role="alert" hidden></p>
      <div class="rep-camera-botoes">
        <button type="button" class="more-button" id="repOutra">Tirar de novo</button>
        <button type="button" class="primary-button" id="repConfirmar">Confirmar e registrar</button>
      </div>
    </div>`;
    document.getElementById("repOutra").onclick = abrirCamera;
    document.getElementById("repConfirmar").onclick = async (e) => {
      e.target.disabled = true;
      e.target.textContent = "Registrando…";
      try {
        const d = await repApi({ acao: "registrar", token, foto: fotoData });
        estado = d.estado;
        fotoData = "";
        desenhar();
      } catch (err) {
        const erro = document.getElementById("repErro");
        erro.textContent = err.message;
        erro.hidden = false;
        e.target.disabled = false;
        e.target.textContent = "Confirmar e registrar";
      }
    };
    document.getElementById("repCameraArea").scrollIntoView({ behavior: "smooth", block: "center" });
  };

  async function abrirCamera() {
    const area = document.getElementById("repCameraArea");
    area.innerHTML = `<div class="rep-camera">
      <p class="rep-camera-texto">Mostre seu rosto na câmera para registrar o ponto.</p>
      <video class="rep-video" id="repVideo" autoplay playsinline muted></video>
      <p class="rep-erro" id="repErro" role="alert" hidden></p>
      <div class="rep-camera-botoes">
        <label class="more-button rep-arquivo">Enviar foto<input type="file" accept="image/*" capture="user" id="repArquivo" hidden /></label>
        <button type="button" class="primary-button" id="repTirar" disabled>Tirar foto</button>
      </div>
    </div>`;
    area.scrollIntoView({ behavior: "smooth", block: "center" });
    const video = document.getElementById("repVideo");
    const tirar = document.getElementById("repTirar");
    document.getElementById("repArquivo").onchange = (e) => {
      const arquivo = e.target.files[0];
      if (!arquivo) return;
      const img = new Image();
      img.onload = () => { fotoData = comprimir(img, img.naturalWidth, img.naturalHeight); mostrarPreview(); };
      img.src = URL.createObjectURL(arquivo);
    };
    tirar.onclick = () => {
      const canvas = document.createElement("canvas");
      const escala = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * escala);
      canvas.height = Math.round(video.videoHeight * escala);
      const ctx = canvas.getContext("2d");
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      fotoData = canvas.toDataURL("image/jpeg", 0.82);
      mostrarPreview();
    };
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      video.srcObject = stream;
      await video.play();
      tirar.disabled = false;
    } catch {
      const erro = document.getElementById("repErro");
      erro.textContent = "Não consegui abrir a câmera. Use o botão Enviar foto.";
      erro.hidden = false;
      video.hidden = true;
    }
  }

  chrome(`<section class="page-shell rep-shell"><div class="carregando" aria-label="Carregando"></div></section>`);
  repApi({ acao: "estado", token })
    .then((d) => { estado = d.estado; desenhar(); })
    .catch(() => { localStorage.removeItem(REP_TOKEN_KEY); location.replace("/rep"); });
}

async function renderSsoRep(sess, path, menu) {
  const ssoToken = sess.token || "";
  const montar = (corpo) => {
    chrome(`<section class="page-shell sso-layout">${menu}<div class="sso-corpo">${corpo}</div></section>`);
    const hb = document.getElementById("ssoHamburguer");
    if (hb) hb.onclick = () => { const l = document.getElementById("ssoMenuLinks"); const aberto = l.classList.toggle("aberto"); hb.setAttribute("aria-expanded", aberto); };
    document.getElementById("ssoSair").onclick = () => { localStorage.removeItem("museu-sso"); location.href = "/sso"; };
  };
  if (sess.role !== "ti") { montar(`<h1>REP</h1><p>Área só do TI.</p>`); return; }
  montar(`<h1>REP</h1><p>Carregando…</p>`);

  if (path.includes("configurar")) {
    let funcionarios = [];
    try {
      funcionarios = (await repApi({ acao: "config-ler", ssoToken })).funcionarios;
    } catch (e) {
      montar(`<h1>REP · Configurar</h1><p class="rep-erro">${escapeHtml(e.message)}</p><p><a href="/sso">Entrar no SSO de novo</a></p>`);
      return;
    }
    const campoFuncionario = (f, i) => `<fieldset class="rep-config-func" data-rep-func="${i}">
      <legend>${escapeHtml(f.nome || "Novo funcionário")}</legend>
      <label>Nome<input name="nome" value="${escapeHtml(f.nome || "")}" required /></label>
      <label>${f.id ? "Trocar código (deixe vazio para manter)" : "Código de 4 dígitos"}<input name="novoCodigo" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••" /></label>
      <div class="rep-config-horarios">
        <label>Entrada<input name="entrada" type="time" value="${f.horarios.entrada}" required /></label>
        <label>Saída p/ almoço<input name="almoco" type="time" value="${f.horarios.almoco}" required /></label>
        <label>Volta do almoço<input name="volta" type="time" value="${f.horarios.volta}" required /></label>
        <label>Saída<input name="saida" type="time" value="${f.horarios.saida}" required /></label>
      </div>
      <label class="rep-config-ativo"><input name="ativo" type="checkbox" ${f.ativo ? "checked" : ""} /> Ativo (pode registrar ponto)</label>
    </fieldset>`;
    const desenhar = (mensagem = "") => {
      montar(`<h1>REP · Configurar funcionários</h1>
        <p>Código e horários de cada funcionário. Atraso conta a partir de 5 minutos depois do horário previsto de entrada e volta do almoço.</p>
        ${mensagem ? `<p class="rep-ok">${escapeHtml(mensagem)}</p>` : ""}
        <form id="repConfigForm">${funcionarios.map(campoFuncionario).join("")}
          <p class="rep-erro" id="repConfigErro" role="alert" hidden></p>
          <div class="rep-camera-botoes">
            <button type="button" class="more-button" id="repAdicionar">+ Adicionar funcionário</button>
            <button type="submit" class="primary-button">Salvar configuração</button>
          </div>
        </form>
        <p><a href="/sso/rep/registros">Ver registros de ponto</a></p>`);
      document.getElementById("repAdicionar").onclick = () => {
        funcionarios.push({ id: "", nome: "", ativo: true, horarios: { entrada: "09:00", almoco: "12:00", volta: "13:00", saida: "17:00" } });
        desenhar();
      };
      document.getElementById("repConfigForm").onsubmit = async (e) => {
        e.preventDefault();
        const dados = [...document.querySelectorAll("[data-rep-func]")].map((fs, i) => ({
          id: funcionarios[i].id,
          nome: fs.querySelector('[name="nome"]').value.trim(),
          novoCodigo: fs.querySelector('[name="novoCodigo"]').value.trim(),
          ativo: fs.querySelector('[name="ativo"]').checked,
          horarios: {
            entrada: fs.querySelector('[name="entrada"]').value,
            almoco: fs.querySelector('[name="almoco"]').value,
            volta: fs.querySelector('[name="volta"]').value,
            saida: fs.querySelector('[name="saida"]').value
          }
        }));
        try {
          funcionarios = (await repApi({ acao: "config-salvar", ssoToken, funcionarios: dados })).funcionarios;
          desenhar("Configuração salva.");
        } catch (err) {
          const erro = document.getElementById("repConfigErro");
          erro.textContent = err.message;
          erro.hidden = false;
        }
      };
    };
    desenhar();
    return;
  }

  // Registros
  let registros = [];
  try {
    registros = (await repApi({ acao: "registros", ssoToken })).registros;
  } catch (e) {
    montar(`<h1>REP · Registros</h1><p class="rep-erro">${escapeHtml(e.message)}</p><p><a href="/sso">Entrar no SSO de novo</a></p>`);
    return;
  }
  if (!registros.length) {
    montar(`<h1>REP · Registros de ponto</h1><p class="empty-state">Nenhum ponto registrado ainda.</p><p><a href="/sso/rep/configurar">Configurar funcionários</a></p>`);
    return;
  }
  const grupos = new Map();
  registros.forEach((r) => {
    const chave = `${r.data}|${r.funcionario_id}`;
    if (!grupos.has(chave)) grupos.set(chave, { data: r.data, nome: r.funcionario_nome, itens: [] });
    grupos.get(chave).itens.push(r);
  });
  const dataBr = (d) => d.split("-").reverse().join("/");
  const rotulos = { entrada: "Entrada", almoco: "Almoço", volta: "Volta", saida: "Saída" };
  montar(`<h1>REP · Registros de ponto</h1>
    <p>Visão geral por dia e funcionário. Expanda para ver foto, horário previsto e atrasos.</p>
    <div class="rep-registros">
    ${[...grupos.values()].map((g) => {
      const porTipo = Object.fromEntries(g.itens.map((r) => [r.tipo, r]));
      const atrasos = g.itens.filter((r) => r.atrasado);
      return `<details class="rep-registro-dia">
        <summary>
          <strong>${dataBr(g.data)}</strong> · ${escapeHtml(g.nome)}
          <span class="rep-registro-resumo">${["entrada","almoco","volta","saida"].map((t) => `${rotulos[t]} ${porTipo[t] ? porTipo[t].hora.slice(0,5) : "—"}`).join(" · ")}</span>
          ${atrasos.length ? `<span class="rep-atraso">${atrasos.map((r) => `${rotulos[r.tipo]} +${r.atraso_min} min`).join(", ")}</span>` : ""}
        </summary>
        <div class="rep-registro-detalhe">
          ${g.itens.sort((a,b) => a.hora.localeCompare(b.hora)).map((r) => `<div class="rep-registro-item">
            ${r.foto ? `<img src="${escapeHtml(r.foto)}" alt="Foto do ponto de ${escapeHtml(r.funcionario_nome)}" loading="lazy" />` : ""}
            <div>
              <strong>${escapeHtml(r.rotulo)}</strong>
              <span>Registrado: ${dataBr(r.data)} às ${escapeHtml(r.hora)}</span>
              <span>Previsto: ${escapeHtml(r.previsto)}</span>
              <span>${r.atrasado ? `<span class="rep-atraso">Atrasou ${r.atraso_min} min</span>` : "Sem atraso"}</span>
            </div>
          </div>`).join("")}
        </div>
      </details>`;
    }).join("")}
    </div>
    <p><a href="/sso/rep/configurar">Configurar funcionários</a></p>`);
}

if (page === "home") renderHome();
else if (page.startsWith("list:")) renderList(page.split(":")[1]);
else if (page.startsWith("detail:")) renderDetail(page.split(":")[1]);
else if (page.startsWith("form:")) renderForm(page.split(":")[1]);
else if (page === "login") renderLogin();
else if (page === "painel") renderPainel();
else if (page === "acesso-painel") renderAcessoPainel();
else if (page === "rep") renderRep();
else if (page === "rep-join") renderRepJoin();
else if (page === "como-uso") renderComoUso();
else if (page === "sso") { if(location.pathname.includes("introducao")) renderSsoIntroducao(); else renderSso(); }
else if (page === "editar-historia") renderEditarHistoria();
else if (page === "editar-conteudos") renderEditarConteudos();
else if (page === "editar-popup") renderEditarPopup();
else if (page === "historia-museu") renderHistoriaMuseu();
else if (page === "historia-gustavo") renderHistoriaGustavo();

else if (page === "exposicao-longa-duracao") renderExposicaoLongaDuracao();
else if (page === "acervo-e-colecoes") renderAcervoColecoes();
else if (page === "agendar") renderAgendar();
else if (page === "agendados") renderAgendados();
else if (page === "contato") renderContato();
else if (page === "privacidade") renderPrivacidade();
else if (page === "termos") renderTermos();
else if (page === "mgt-ia") renderMgtIa();
else if (page === "galeria-de-fotos") renderGaleria();
else if (page === "publicacoes") renderPublicacoes();
else if (page === "livro") renderLivro();
else if (page === "editar-publicacao") renderEditarPublicacao();
else if (page === "ferias-no-museu") renderFerias();
else if (page === "fimdeano") renderFimDeAno();

function renderAdministrarCookies() {
  document.body.insertAdjacentHTML("beforeend", `
  <div class="cookie-overlay" id="cookie-overlay">
    <div class="cookie-modal" role="dialog" aria-modal="true" aria-label="Administrar Cookies">
      <button class="cookie-fechar" id="cookie-fechar" aria-label="Fechar">×</button>
      <h2>Administrar Cookies</h2>
      <p>Escolha quais cookies você aceita. Os necessários fazem o site funcionar, como manter o login do funcionário e lembrar o que você já fechou. Os de medição ajudam a saber quantas pessoas visitam o site.</p>
      <div class="cookie-opcao"><span><strong>Necessários</strong><br>Essenciais para o site funcionar.</span><input type="checkbox" checked disabled></div>
      <div class="cookie-opcao"><span><strong>Medição e visitas</strong><br>Ajuda a entender como o site é usado.</span><input type="checkbox" id="cookie-medicao"></div>
      <div class="cookie-botoes" style="margin-top:16px">
        <button class="cookie-btn cookie-aceito" id="cookie-salvar">Salvar escolhas</button>
        <button class="cookie-btn cookie-branco" id="cookie-aceitar-todos">Aceitar todos</button>
      </div>
    </div>
  </div>`);
  const fechar = () => { location.href = "index.html"; };
  document.getElementById("cookie-fechar").onclick = fechar;
  document.getElementById("cookie-overlay").addEventListener("click", (e) => { if (e.target.id === "cookie-overlay") fechar(); });
  document.getElementById("cookie-salvar").onclick = () => {
    localStorage.setItem("museu-cookies", document.getElementById("cookie-medicao").checked ? "aceito" : "necessarios");
    fechar();
  };
  document.getElementById("cookie-aceitar-todos").onclick = () => { localStorage.setItem("museu-cookies", "aceito"); fechar(); };
}

function mostrarBannerCookies() {
  if (localStorage.getItem("museu-cookies")) return;
  if (page === "administrar-cookies") return;
  document.body.insertAdjacentHTML("beforeend", `
  <div class="cookie-banner" id="cookie-banner" role="region" aria-label="Aviso de cookies">
    <p><strong>Esse site utiliza Cookies.</strong> Cookies são arquivinhos guardados no seu navegador para o site lembrar de você, como manter o login e o que você já fechou. Acesse a nossa política de cookies clicando <a href="privacidade.html">aqui</a>.</p>
    <div class="cookie-botoes">
      <button class="cookie-btn cookie-aceito" id="cookie-aceito">Aceito</button>
      <button class="cookie-btn cookie-branco" id="cookie-nao-aceito">Não Aceito</button>
      <a class="cookie-btn cookie-branco" href="administrar-cookies.html">Administrar Cookies</a>
    </div>
  </div>`);
  document.getElementById("cookie-aceito").onclick = () => { localStorage.setItem("museu-cookies", "aceito"); document.getElementById("cookie-banner").remove(); };
  document.getElementById("cookie-nao-aceito").onclick = () => { localStorage.setItem("museu-cookies", "necessarios"); document.getElementById("cookie-banner").remove(); };
}
if (page === "administrar-cookies") renderAdministrarCookies();
mostrarBannerCookies();
