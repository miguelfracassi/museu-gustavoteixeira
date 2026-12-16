// Avaliação pública dos livros de Publicações: soma a nota no registro
// reservado "publicacoes-biblioteca" da tabela noticias. O navegador guarda
// a nota anterior e manda junto, para trocar a nota sem contar voto novo.
export default async function handler(request, response) {
  if (request.method !== "POST") return response.status(405).json({ error: "Método não permitido." });
  const { slug, nota, anterior } = request.body || {};
  const notaNum = Number(nota);
  const anteriorNum = Number(anterior) || 0;
  if (!slug || !Number.isInteger(notaNum) || notaNum < 1 || notaNum > 5
      || !Number.isInteger(anteriorNum) || anteriorNum < 0 || anteriorNum > 5) {
    return response.status(400).json({ error: "Avaliação inválida." });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return response.status(501).json({ error: "Supabase não configurado.", code: "SUPABASE_NOT_CONFIGURED" });
  const headers = { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey };

  const busca = await fetch(`${url}/rest/v1/noticias?slug=eq.publicacoes-biblioteca&select=*`, { headers });
  if (!busca.ok) return response.status(500).json({ error: "Erro ao buscar as publicações." });
  const registros = await busca.json().catch(() => []);
  const registro = Array.isArray(registros) ? registros[0] : null;
  let dados = {};
  try { dados = JSON.parse(registro?.description || "{}"); } catch { dados = {}; }
  if (!registro || dados.publicacoes !== true || !Array.isArray(dados.lista)) {
    return response.status(404).json({ error: "Livro não encontrado." });
  }
  const livro = dados.lista.find((item) => item.slug === slug);
  if (!livro) return response.status(404).json({ error: "Livro não encontrado." });

  livro.avaliacaoSoma = Math.max(0, (Number(livro.avaliacaoSoma) || 0) + notaNum - anteriorNum);
  livro.avaliacaoVotos = Math.max(0, (Number(livro.avaliacaoVotos) || 0) + (anteriorNum ? 0 : 1));

  const salvar = await fetch(`${url}/rest/v1/noticias?slug=eq.publicacoes-biblioteca`, {
    method: "PATCH",
    headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ description: JSON.stringify(dados) })
  });
  if (!salvar.ok) return response.status(500).json({ error: "Erro ao salvar a avaliação." });
  return response.status(200).json({ ok: true, soma: livro.avaliacaoSoma, votos: livro.avaliacaoVotos });
}
