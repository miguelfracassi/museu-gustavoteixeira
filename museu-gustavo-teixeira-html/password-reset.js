const EMAILS = [
  "museugustavoteixeira@saopedro.sp.gov.br",
  "sso.secretaria@gt.com"
];
const content = document.getElementById("reset-content");
const esc = (value) => String(value || "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

async function api(payload) {
  const result = await fetch("/api/password-reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await result.json().catch(() => ({}));
  if (!result.ok) throw new Error(data.error || "Algo deu errado. Tente de novo.");
  return data;
}

function showCode(onOk) {
  content.innerHTML = `
    <h1>Para continuarmos, preciso que você diga o código de três dígitos</h1>
    <form id="code-form">
      <div class="reset-code">
        <input inputmode="numeric" autocomplete="one-time-code" maxlength="1" aria-label="Primeiro dígito" />
        <input inputmode="numeric" maxlength="1" aria-label="Segundo dígito" />
        <input inputmode="numeric" maxlength="1" aria-label="Terceiro dígito" />
      </div>
      <p class="reset-error" hidden></p>
      <button class="reset-btn" type="submit">Continuar</button>
    </form>`;
  const inputs = [...content.querySelectorAll(".reset-code input")];
  const error = content.querySelector(".reset-error");
  inputs.forEach((input, index) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(-1);
      if (input.value && index < 2) inputs[index + 1].focus();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && !input.value && index > 0) inputs[index - 1].focus();
    });
  });
  inputs[0].focus();
  content.querySelector("#code-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = inputs.map((input) => input.value).join("");
    if (code.length !== 3) {
      error.textContent = "Digite os três dígitos.";
      error.hidden = false;
      return;
    }
    try {
      await api({ action: "verify", code });
      sessionStorage.setItem("reset-code", code);
      onOk();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });
}

function showChoices() {
  content.innerHTML = `
    <h1>Qual acesso você quer resetar?</h1>
    ${EMAILS.map((email) => `
      <a class="reset-choice" href="/password-reset/${encodeURIComponent(email)}">
        Resetar a senha de ${esc(email)}
      </a>`).join("")}`;
}

function showNewPassword(email) {
  content.innerHTML = `
    <h1>Qual sua nova senha?</h1>
    <p class="reset-sub">Resetando a senha de ${esc(email)}</p>
    <form id="password-form">
      <label>Nova Senha
        <input type="password" name="password" autocomplete="new-password" required />
      </label>
      <label>Confirmar Senha
        <input type="password" name="confirm" autocomplete="new-password" required />
      </label>
      <p class="reset-error" hidden></p>
      <button class="reset-btn" type="submit">Resetar senha</button>
    </form>`;
  const error = content.querySelector(".reset-error");
  content.querySelector("#password-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    try {
      const data = await api({
        action: "reset",
        code: sessionStorage.getItem("reset-code") || "",
        email,
        password: form.get("password"),
        confirm: form.get("confirm")
      });
      sessionStorage.setItem("reset-done", JSON.stringify(data));
      sessionStorage.removeItem("reset-code");
      location.href = "/password-reset/sucesso";
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });
}

function showSuccess() {
  let done = {};
  try { done = JSON.parse(sessionStorage.getItem("reset-done") || "{}"); } catch { done = {}; }
  const when = done.updated_at
    ? new Date(done.updated_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
    : "";
  content.innerHTML = `
    <h1>Senha resetada</h1>
    <p>A senha desse acesso foi resetada e restaurada, por favor, avise quem utiliza esse acesso sair da conta e logar com essa nova senha.</p>
    <div class="reset-details" hidden>
      <p><strong>Acesso:</strong> ${esc(done.email || "-")}</p>
      <p><strong>Data e hora:</strong> ${esc(when || "-")}</p>
    </div>
    <button class="reset-btn reset-btn-gray" id="toggle-details" type="button">Ver Mudança</button>
    <a class="reset-btn reset-btn-gray" href="/bemvindo-funcionario">Ir para a Página de Login do Funcionário</a>`;
  const details = content.querySelector(".reset-details");
  const toggle = content.querySelector("#toggle-details");
  toggle.addEventListener("click", () => {
    details.hidden = !details.hidden;
    toggle.textContent = details.hidden ? "Ver Mudança" : "Mostrar Menos";
  });
}

const path = location.pathname.replace(/\/$/, "");
if (path === "/password-reset/sucesso") {
  showSuccess();
} else if (path.startsWith("/password-reset/")) {
  const email = decodeURIComponent(path.slice("/password-reset/".length)).toLowerCase();
  if (!EMAILS.includes(email)) {
    content.innerHTML = `<h1>Acesso não encontrado</h1>
      <p>Este acesso não pode ser resetado aqui.</p>
      <a class="reset-btn reset-btn-gray" href="/password-reset">Voltar</a>`;
  } else if (sessionStorage.getItem("reset-code")) {
    showNewPassword(email);
  } else {
    showCode(() => showNewPassword(email));
  }
} else {
  showCode(showChoices);
}
