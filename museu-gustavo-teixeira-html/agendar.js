const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
const MESES_2027 = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function excursionDetails(item) {
  try {
    return JSON.parse(item.description || "{}");
  } catch {
    return {};
  }
}

function bookingsByDate(items) {
  const counts = {};
  items.forEach((item) => {
    const date = String(item.starts_at || "").slice(0, 10);
    if (date) counts[date] = (counts[date] || 0) + 1;
  });
  return counts;
}

function renderAgendar() {
  const editSlug = params.get("edit") || "";
  let existing = editSlug ? initialItems("excursoes").find((item) => item.slug === editSlug) : null;
  if (editSlug) {
    const sessao = requireAuth();
    if (!sessao) return;
    if (!temPermissao(sessao, "agendamentos.gerenciar")) return renderSemPermissao();
  }
  const details = existing ? excursionDetails(existing) : {};
  let selectedDate = existing?.starts_at ? String(existing.starts_at).slice(0, 10) : "";
  let currentMonth = selectedDate ? Number(selectedDate.slice(5, 7)) - 1 : 0;
  let booked = bookingsByDate(initialItems("excursoes").filter((item) => item.slug !== editSlug));

  const c = conteudosAtuais();
  chrome(`
    <section class="page-shell narrow">
      <span class="eyebrow story-eyebrow" data-conteudo="agendarEyebrow">${escapeHtml(c.agendarEyebrow)}</span>
      <h1${existing ? "" : ' data-conteudo="agendarTitulo"'}>${existing ? "Editar agendamento" : escapeHtml(c.agendarTitulo)}</h1>
      <p class="page-intro" data-conteudo-html="agendarIntro">${historiaParagraphHtml(c.agendarIntro)}</p>
      <form class="admin-form" id="agendarForm">
        <label>Nome da instituição, escola ou grupo
          <input id="instituicao" required placeholder="Ex.: Escola Municipal..." value="${escapeHtml(existing?.title || "")}" />
        </label>
        <div class="form-grid">
          <label>Município de Origem
            <input id="municipio" required placeholder="Ex.: São Pedro" value="${escapeHtml(details.municipio || "")}" />
          </label>
          <label>UF de Origem
            <select id="uf" required>
              <option value="">Selecione a UF</option>
              ${UFS.map((uf) => `<option value="${uf}" ${details.uf === uf ? "selected" : ""}>${uf}</option>`).join("")}
            </select>
          </label>
        </div>
        <label>Nome do responsável pela visita
          <input id="responsavel" required value="${escapeHtml(details.responsavel || existing?.author || "")}" />
        </label>
        <div class="form-grid">
          <label>Telefone/WhatsApp
            <input id="telefone" required inputmode="tel" placeholder="(19) 99999-9999" value="${escapeHtml(details.telefone || "")}" />
          </label>
          <label>E-mail
            <input id="email" type="email" required placeholder="seu@email.com" value="${escapeHtml(details.email || "")}" />
          </label>
        </div>

        <div class="field-label">Data Pretendida (2027)
          <div class="calendar-box">
            <div class="calendar-head">
              <button type="button" id="prevMonth" aria-label="Mês anterior">‹</button>
              <strong id="calendarTitle"></strong>
              <button type="button" id="nextMonth" aria-label="Próximo mês">›</button>
            </div>
            <div class="calendar-weekdays"><span>Dom</span><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span></div>
            <div class="calendar-grid" id="calendarGrid"></div>
            <p class="calendar-note" id="calendarNote">Segundas-feiras o museu não abre. Limite de duas excursões por dia.</p>
          </div>
        </div>

        <label>Horário pretendido
          <select id="horario" required>
            <option value="">Selecione o horário</option>
            ${["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"].map((time) => `<option value="${time}" ${details.horario === time ? "selected" : ""}>${time.replace(":", "h")}</option>`).join("")}
          </select>
        </label>

        <div class="form-grid">
          <div class="field-label">Número de visitantes
            <div class="stepper">
              <button type="button" data-step="visitantes|-1" aria-label="Diminuir visitantes">−</button>
              <input id="visitantes" type="number" min="1" max="300" required value="${details.visitantes || 20}" />
              <button type="button" data-step="visitantes|1" aria-label="Aumentar visitantes">+</button>
            </div>
          </div>
          <div class="field-label">Número de Professores ou Acompanhantes
            <div class="stepper">
              <button type="button" data-step="acompanhantes|-1" aria-label="Diminuir acompanhantes">−</button>
              <input id="acompanhantes" type="number" min="0" max="100" required value="${details.acompanhantes ?? 2}" />
              <button type="button" data-step="acompanhantes|1" aria-label="Aumentar acompanhantes">+</button>
            </div>
          </div>
        </div>

        <div class="form-grid">
          <label>Faixa etária dos visitantes
            <input id="faixaEtaria" required placeholder="Ex.: 9 a 11 anos" value="${escapeHtml(details.faixaEtaria || "")}" />
          </label>
          <label>Ano escolar (quando se tratar de escola) <span class="optional">(opcional)</span>
            <input id="anoEscolar" placeholder="Ex.: 5º ano" value="${escapeHtml(details.anoEscolar || "")}" />
          </label>
        </div>

        <div class="field-label">Modalidade da visita
          <div class="modality-options">
            <label class="modality-card">
              <input type="radio" name="modalidade" value="Mediada" ${details.modalidade !== "Livre" ? "checked" : ""} />
              <span><strong>Mediada</strong><small>Com acompanhamento da equipe do museu</small></span>
            </label>
            <label class="modality-card">
              <input type="radio" name="modalidade" value="Livre" ${details.modalidade === "Livre" ? "checked" : ""} />
              <span class="livre-symbol" aria-hidden="true">L</span>
              <span><strong>Livre</strong><small>Visita por conta do grupo</small></span>
            </label>
          </div>
        </div>

        <label>Necessidades específicas de acessibilidade
          <input id="acessibilidade" placeholder="Ex.: cadeira de rodas, Libras, nenhuma" value="${escapeHtml(details.acessibilidade || "")}" />
        </label>
        <label>Objetivo da visita ou interesse em alguma temática
          <input id="objetivo" placeholder="Ex.: história de São Pedro, poesia, educação" value="${escapeHtml(details.objetivo || "")}" />
        </label>
        <label>Observações Adicionais <span class="optional">(opcional)</span>
          <input id="observacoes" value="${escapeHtml(details.observacoes || "")}" />
        </label>

        <button class="primary-button submit-button" type="submit">${existing ? "Salvar alterações" : "Enviar agendamento"} ${icon("arrow", 16)}</button>
        <p class="form-status" id="agendarStatus" role="status" hidden></p>
      </form>
    </section>

    <div class="modal-backdrop" id="confirmModal" hidden>
      <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">
        <h2 id="confirmTitle">Enviar esse Agendamento?</h2>
        <p>Cancelamento deve ser feito dias antes da excursão para cancelarmos a inscrição.</p>
        <div class="modal-actions">
          <button type="button" class="modal-cancel" id="modalCancel">Cancelar</button>
          <button type="button" class="primary-button" id="modalSend">Enviar</button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop" id="successModal" hidden>
      <div class="modal-box success-box" role="dialog" aria-modal="true" aria-labelledby="successTitle" aria-describedby="successText">
        <span class="success-check" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>
        <h2 id="successTitle">Agendamento realizado!</h2>
        <dl class="success-summary" id="successSummary"></dl>
        <p id="successText">A equipe do museu vai confirmar o agendamento. Para agilizar, você também pode enviar a confirmação pelo WhatsApp do museu: (19) 3481-9205.</p>
        <div class="modal-actions">
          <button type="button" class="modal-cancel" id="successClose">Fechar</button>
          <a class="primary-button" id="successWhatsApp" href="https://wa.me/551934819205" target="_blank" rel="noopener noreferrer">Enviar pelo WhatsApp</a>
        </div>
      </div>
    </div>`);

  const grid = document.getElementById("calendarGrid");
  const title = document.getElementById("calendarTitle");
  const note = document.getElementById("calendarNote");

  function drawCalendar() {
    title.textContent = `${MESES_2027[currentMonth]} de 2027`;
    document.getElementById("prevMonth").disabled = currentMonth === 0;
    document.getElementById("nextMonth").disabled = currentMonth === 11;
    const firstDay = new Date(2027, currentMonth, 1).getDay();
    const daysInMonth = new Date(2027, currentMonth + 1, 0).getDate();
    let html = "";
    for (let blank = 0; blank < firstDay; blank += 1) html += "<span></span>";
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `2027-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const weekday = new Date(2027, currentMonth, day).getDay();
      const count = booked[date] || 0;
      const monday = weekday === 1;
      const fechadoEspecial = ["2027-01-01", "2027-12-24", "2027-12-25"].includes(date);
      const full = count >= 2;
      const disabled = monday || fechadoEspecial || full;
      html += `<button type="button" class="calendar-day ${selectedDate === date ? "selected" : ""}" data-date="${date}" ${disabled ? "disabled" : ""} title="${monday ? "Segunda-feira: museu fechado" : fechadoEspecial ? "Museu fechado nesse dia" : full ? "Dia lotado: duas excursões agendadas" : `${2 - count} vaga(s) neste dia`}">
        <strong>${day}</strong>
        <small>${monday || fechadoEspecial ? "fechado" : full ? "lotado" : `${count}/2`}</small>
      </button>`;
    }
    grid.innerHTML = html;
    grid.querySelectorAll("[data-date]").forEach((button) => {
      button.onclick = () => {
        selectedDate = button.dataset.date;
        note.textContent = `Data escolhida: ${formatDate(selectedDate)}. Restam ${2 - (booked[selectedDate] || 0)} vaga(s) neste dia.`;
        drawCalendar();
      };
    });
    if (selectedDate) {
      note.textContent = `Data escolhida: ${formatDate(selectedDate)}. Restam ${2 - (booked[selectedDate] || 0)} vaga(s) neste dia.`;
    }
  }
  document.getElementById("prevMonth").onclick = () => { if (currentMonth > 0) { currentMonth -= 1; drawCalendar(); } };
  document.getElementById("nextMonth").onclick = () => { if (currentMonth < 11) { currentMonth += 1; drawCalendar(); } };
  drawCalendar();

  fetchItems("excursoes").then((items) => {
    booked = bookingsByDate(items.filter((item) => item.slug !== editSlug));
    drawCalendar();
  }).catch(() => {});

  document.querySelectorAll("[data-step]").forEach((button) => {
    button.onclick = () => {
      const [field, delta] = button.dataset.step.split("|");
      const input = document.getElementById(field);
      const next = Number(input.value || 0) + Number(delta);
      input.value = Math.max(Number(input.min || 0), Math.min(Number(input.max || 999), next));
    };
  });

  const modal = document.getElementById("confirmModal");
  const status = document.getElementById("agendarStatus");
  let pendingItem = null;

  document.getElementById("agendarForm").addEventListener("submit", (event) => {
    event.preventDefault();
    status.hidden = true;
    if (!selectedDate) {
      status.hidden = false;
      status.textContent = "Escolha a data pretendida no calendário de 2027.";
      document.querySelector(".calendar-box").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if ((booked[selectedDate] || 0) >= 2) {
      status.hidden = false;
      status.textContent = "Esse dia já tem duas excursões agendadas. Escolha outra data.";
      return;
    }
    const value = (id) => document.getElementById(id).value.trim();
    const formDetails = {
      municipio: value("municipio"),
      uf: value("uf"),
      responsavel: value("responsavel"),
      telefone: value("telefone"),
      email: value("email"),
      horario: value("horario"),
      visitantes: Number(value("visitantes")),
      acompanhantes: Number(value("acompanhantes")),
      faixaEtaria: value("faixaEtaria"),
      anoEscolar: value("anoEscolar"),
      modalidade: document.querySelector('input[name="modalidade"]:checked')?.value || "Mediada",
      acessibilidade: value("acessibilidade"),
      objetivo: value("objetivo"),
      observacoes: value("observacoes")
    };
    pendingItem = {
      slug: existing?.slug || `${slugify(value("instituicao"))}-${selectedDate}-${Date.now().toString(36)}`,
      title: value("instituicao"),
      description: JSON.stringify(formDetails),
      image_url: "",
      photos: [],
      duration_text: formDetails.horario,
      starts_at: selectedDate,
      ends_at: selectedDate,
      author: formDetails.responsavel,
      created_at: existing?.created_at || new Date().toISOString()
    };
    modal.hidden = false;
  });

  document.getElementById("modalCancel").onclick = () => { modal.hidden = true; };
  modal.addEventListener("click", (event) => { if (event.target === modal) modal.hidden = true; });

  const successModal = document.getElementById("successModal");
  const closeSuccess = () => {
    successModal.hidden = true;
    pendingItem = null;
    if (!existing) {
      document.getElementById("agendarForm").reset();
      selectedDate = "";
      drawCalendar();
    }
  };
  document.getElementById("successClose").onclick = closeSuccess;
  successModal.addEventListener("click", (event) => { if (event.target === successModal) closeSuccess(); });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!successModal.hidden) closeSuccess();
    else if (!modal.hidden) modal.hidden = true;
  });

  document.getElementById("modalSend").onclick = async () => {
    if (!pendingItem) return;
    const sendButton = document.getElementById("modalSend");
    sendButton.disabled = true;
    sendButton.textContent = "Enviando…";
    const session = getSession();
    try {
      const response = await fetch("/api/content?type=excursoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session?.email || "", password: session?.password || "", item: pendingItem })
      }).catch(() => null);
      const data = response ? await response.json().catch(() => ({})) : {};
      // Sem Supabase configurado, o agendamento fica salvo neste navegador
      // e a confirmação segue pelo WhatsApp do museu. Erro do servidor, não:
      // aí avisa a pessoa em vez de mostrar sucesso.
      if (response && !response.ok && response.status !== 501) {
        throw new Error(data.error || "Não foi possível enviar o agendamento. Tente de novo.");
      }
      clearDeleted("excursoes", pendingItem.slug);
      saveLocalItem("excursoes", pendingItem);
      modal.hidden = true;
      sendButton.disabled = false;
      sendButton.textContent = "Enviar";
      const details = excursionDetails(pendingItem);
      document.getElementById("successTitle").textContent = existing ? "Agendamento atualizado!" : "Agendamento realizado!";
      document.getElementById("successSummary").innerHTML = `
        <div><dt>Grupo</dt><dd>${escapeHtml(pendingItem.title)}</dd></div>
        <div><dt>Data</dt><dd>${escapeHtml(formatDate(pendingItem.starts_at))}</dd></div>
        <div><dt>Horário</dt><dd>${escapeHtml(String(details.horario || pendingItem.duration_text || "").replace(":", "h"))}</dd></div>`;
      const message = `Olá! Realizei um agendamento de visita no site do Museu. O nome do grupo ou excursão é ${pendingItem.title}.`;
      document.getElementById("successWhatsApp").href = `https://wa.me/551934819205?text=${encodeURIComponent(message)}`;
      successModal.hidden = false;
      document.getElementById("successClose").focus();
      fetchItems("excursoes").then((items) => {
        booked = bookingsByDate(items.filter((item) => item.slug !== editSlug));
        drawCalendar();
      }).catch(() => {});
    } catch (error) {
      sendButton.disabled = false;
      sendButton.textContent = "Enviar";
      status.hidden = false;
      status.textContent = error.message || "Não foi possível enviar o agendamento.";
      modal.hidden = true;
    }
  };
}

function renderAgendados() {
  // A lista de agendamentos não é pública: só a equipe vê, na área do funcionário.
  chrome(`
    <section class="page-shell narrow agendados-private">
      <span class="eyebrow story-eyebrow">Agendamento de Visitas</span>
      <h1>Agendamentos recebidos</h1>
      <p class="page-intro">Os agendamentos de visita são vistos somente pela equipe do museu, na área do funcionário. Aqui você pode fazer um novo agendamento ou falar com o museu.</p>
      <div class="agendados-actions">
        <a class="primary-button" href="agendar.html">Agendamento de Visitas</a>
        <a class="more-button agendados-contact" href="contato.html">Contato</a>
      </div>
    </section>`);
}
