import {
  PERMISSOES,
  acessoPublico,
  authenticate,
  emailsReservados,
  hashPassword,
  readAcessos,
  sanitizePermissoes,
  saveAcessos,
  temPermissao
} from "./_auth.js";

// Gestão dos acessos do painel do funcionário (/acesso/painel).
// Quem chama manda email+senha do próprio login; o servidor confere as
// permissões acessos.criar / acessos.gerenciar (admin geral pode tudo).
// Senha de acesso novo só é guardada como hash scrypt com salt.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizarEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function validarDados({ nome, email, senha, senhaObrigatoria }) {
  if (!String(nome || "").trim()) return "Digite o nome da pessoa.";
  if (!EMAIL_RE.test(normalizarEmail(email))) return "Digite um e-mail válido.";
  if (senhaObrigatoria && String(senha || "").length < 6) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  if (senha && String(senha).length < 6) {
    return "A nova senha precisa ter pelo menos 6 caracteres.";
  }
  return "";
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    return response.status(405).json({ error: "Método não permitido." });
  }
  const body = request.body || {};
  const { action } = body;
  const eu = await authenticate(body.email, body.password);
  if (!eu) return response.status(401).json({ error: "E-mail ou senha incorretos." });

  const podeCriar = temPermissao(eu, "acessos.criar");
  const podeGerenciar = temPermissao(eu, "acessos.gerenciar");

  try {
    if (action === "listar") {
      if (!podeGerenciar && !podeCriar) {
        return response.status(403).json({ error: "Você não tem permissão para ver os acessos." });
      }
      const usuarios = await readAcessos();
      return response.status(200).json({
        ok: true,
        usuarios: usuarios.map(acessoPublico),
        permissoes: PERMISSOES,
        eu: { id: eu.id, email: eu.email, admin_geral: eu.admin_geral === true, permissoes: eu.permissoes }
      });
    }

    if (action === "criar") {
      if (!podeCriar) {
        return response.status(403).json({ error: "Você não tem permissão para criar acessos." });
      }
      const erro = validarDados({ nome: body.nome, email: body.novoEmail, senha: body.novaSenha, senhaObrigatoria: true });
      if (erro) return response.status(400).json({ error: erro });
      const email = normalizarEmail(body.novoEmail);
      if (emailsReservados().includes(email)) {
        return response.status(400).json({ error: "Esse e-mail já é de um acesso principal do museu." });
      }
      const usuarios = await readAcessos();
      if (usuarios.some((usuario) => usuario.email === email)) {
        return response.status(400).json({ error: "Já existe um acesso com esse e-mail." });
      }
      const adminGeral = body.admin_geral === true;
      const agora = new Date().toISOString();
      const novo = {
        id: `acesso-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        nome: String(body.nome).trim(),
        email,
        hash: hashPassword(body.novaSenha),
        ativo: true,
        admin_geral: adminGeral,
        permissoes: adminGeral ? [...PERMISSOES] : sanitizePermissoes(body.permissoes),
        criado_em: agora,
        atualizado_em: agora
      };
      usuarios.push(novo);
      await saveAcessos(usuarios);
      return response.status(200).json({ ok: true, usuario: acessoPublico(novo), usuarios: usuarios.map(acessoPublico) });
    }

    if (action === "editar" || action === "ativar" || action === "desativar" || action === "excluir") {
      if (!podeGerenciar) {
        return response.status(403).json({ error: "Você não tem permissão para gerenciar acessos." });
      }
      const usuarios = await readAcessos();
      const alvo = usuarios.find((usuario) => usuario.id === body.id);
      if (!alvo) return response.status(404).json({ error: "Acesso não encontrado." });
      const souEu = eu.role === "funcionario" && eu.id === alvo.id;

      if (action === "excluir") {
        if (souEu) return response.status(400).json({ error: "Você não pode excluir o seu próprio acesso." });
        const restantes = usuarios.filter((usuario) => usuario.id !== alvo.id);
        await saveAcessos(restantes);
        return response.status(200).json({ ok: true, usuarios: restantes.map(acessoPublico) });
      }

      if (action === "ativar" || action === "desativar") {
        if (souEu && action === "desativar") {
          return response.status(400).json({ error: "Você não pode desativar o seu próprio acesso." });
        }
        alvo.ativo = action === "ativar";
        alvo.atualizado_em = new Date().toISOString();
        await saveAcessos(usuarios);
        return response.status(200).json({ ok: true, usuario: acessoPublico(alvo), usuarios: usuarios.map(acessoPublico) });
      }

      // editar
      const erro = validarDados({ nome: body.nome, email: body.novoEmail, senha: body.novaSenha, senhaObrigatoria: false });
      if (erro) return response.status(400).json({ error: erro });
      const email = normalizarEmail(body.novoEmail);
      if (emailsReservados().includes(email)) {
        return response.status(400).json({ error: "Esse e-mail já é de um acesso principal do museu." });
      }
      if (usuarios.some((usuario) => usuario.id !== alvo.id && usuario.email === email)) {
        return response.status(400).json({ error: "Já existe um acesso com esse e-mail." });
      }
      const adminGeral = body.admin_geral === true;
      alvo.nome = String(body.nome).trim();
      alvo.email = email;
      alvo.admin_geral = adminGeral;
      alvo.permissoes = adminGeral ? [...PERMISSOES] : sanitizePermissoes(body.permissoes);
      if (body.novaSenha) alvo.hash = hashPassword(body.novaSenha);
      alvo.atualizado_em = new Date().toISOString();
      await saveAcessos(usuarios);
      return response.status(200).json({ ok: true, usuario: acessoPublico(alvo), usuarios: usuarios.map(acessoPublico) });
    }

    return response.status(400).json({ error: "Ação inválida." });
  } catch (error) {
    return response.status(500).json({ error: error.message || "Não foi possível salvar. Tente de novo." });
  }
}
