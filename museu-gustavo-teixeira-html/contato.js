function renderContato() {
  const c = conteudosAtuais();
  chrome(`
    <section class="page-shell narrow">
      <span class="eyebrow story-eyebrow" data-conteudo="contatoEyebrow">${escapeHtml(c.contatoEyebrow)}</span>
      <h1 data-conteudo="contatoTitulo">${escapeHtml(c.contatoTitulo)}</h1>
      <p class="page-intro" data-conteudo="contatoIntro">${escapeHtml(c.contatoIntro)}</p>

      <div class="contact-info">
        <p>${icon("pin", 16)} <span data-conteudo="contatoEndereco">${escapeHtml(c.contatoEndereco)}</span></p>
        <p>${icon("phone", 16)} <span data-conteudo="contatoTelefone">${escapeHtml(c.contatoTelefone)}</span></p>
        <p>${icon("mail", 16)} <span data-conteudo="contatoEmail">${escapeHtml(c.contatoEmail)}</span></p>
        <p>${icon("clock", 16)} <span data-conteudo="contatoHorario">${escapeHtml(c.contatoHorario)}</span></p>
      </div>

      <form class="admin-form" id="contatoForm">
        <label>Seu nome
          <input id="contatoNome" required placeholder="Nome completo" />
        </label>
        <div class="form-grid">
          <label>E-mail
            <input id="contatoEmail" type="email" required placeholder="seu@email.com" />
          </label>
          <label>Telefone/WhatsApp
            <input id="contatoTelefone" inputmode="tel" placeholder="(19) 99999-9999" />
          </label>
        </div>
        <label>Assunto
          <input id="contatoAssunto" required placeholder="Ex.: Dúvida sobre visita, doação de peça, pesquisa" />
        </label>
        <label>Mensagem
          <textarea id="contatoMensagem" required rows="5" placeholder="Escreva sua mensagem para o museu"></textarea>
        </label>

        <div class="field-label">Como você prefere receber a resposta?
          <div class="modality-options contact-options">
            <label class="modality-card">
              <input type="radio" name="resposta" value="Presencial na sede" />
              <span><strong>Presencial na sede</strong><small>Você vem ao museu para conversar pessoalmente</small></span>
            </label>
            <label class="modality-card">
              <input type="radio" name="resposta" value="Por e-mail" checked />
              <span><strong>Por e-mail</strong><small>Resposta no e-mail informado acima</small></span>
            </label>
            <label class="modality-card">
              <input type="radio" name="resposta" value="Por telefone" />
              <span><strong>Por telefone</strong><small>Mensagem ou retorno no telefone informado</small></span>
            </label>
            <label class="modality-card">
              <input type="radio" name="resposta" value="Por ligação" />
              <span><strong>Por ligação</strong><small>O museu liga para você</small></span>
            </label>
          </div>
        </div>

        <button class="primary-button submit-button" type="submit">Enviar mensagem ${icon("arrow", 16)}</button>
        <p class="form-status" id="contatoStatus" role="status" hidden></p>
      </form>
    </section>`);

  document.getElementById("contatoForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = (id) => document.getElementById(id).value.trim();
    const status = document.getElementById("contatoStatus");
    const resposta = document.querySelector('input[name="resposta"]:checked')?.value || "Por e-mail";
    const details = {
      nome: value("contatoNome"),
      email: value("contatoEmail"),
      telefone: value("contatoTelefone"),
      assunto: value("contatoAssunto"),
      mensagem: value("contatoMensagem"),
      resposta
    };
    const item = {
      slug: `contato-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      title: `${details.assunto} — ${details.nome}`,
      description: JSON.stringify(details),
      image_url: "",
      photos: [],
      duration_text: resposta,
      starts_at: null,
      ends_at: null,
      author: details.nome,
      created_at: new Date().toISOString()
    };
    status.hidden = false;
    status.textContent = "Enviando…";
    const session = getSession();
    const response = await fetch("/api/content?type=contatos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: session && !isSecretaria(session) ? session.password || "" : "", item })
    }).catch(() => null);
    saveLocalItem("contatos", item);
    if (response?.ok) {
      status.textContent = `Mensagem enviada. O museu responderá ${resposta.toLowerCase()}. Obrigado pelo contato.`;
      event.target.reset();
    } else {
      status.textContent = "Mensagem registrada neste navegador. Para falar agora com o museu, ligue (19) 3481-9205 ou escreva para museugustavoteixeira@saopedro.sp.gov.br.";
    }
  });
}
