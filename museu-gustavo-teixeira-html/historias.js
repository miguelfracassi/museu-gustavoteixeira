
function historiaParagraphHtml(text = "") {
  return sanitizeHtml(escapeHtml(text)
    .replace(/&lt;(\/?)(em|strong|i|b)&gt;/gi, "<$1$2>"));
}

function storyPage({ eyebrow, title, image, imageAlt, caption, paragraphs, highlight, timeline, carouselPhotos }) {
  const fotosCarrossel = Array.isArray(carouselPhotos) ? carouselPhotos.filter(Boolean) : [];
  chrome(`
    <article class="story-shell">
      <span class="eyebrow story-eyebrow">${escapeHtml(eyebrow)}</span>
      <h1>${escapeHtml(title)}</h1>
      ${fotosCarrossel.length ? `
      <figure class="story-photo story-carousel" data-story-carousel>
        <div class="story-carousel-viewport">
          ${fotosCarrossel.map((foto, i) => `<img class="${i === 0 ? "active" : ""}" src="${escapeHtml(foto)}" alt="${escapeHtml(imageAlt)} — foto ${i + 1}" ${i ? 'loading="lazy"' : ""} />`).join("")}
          ${fotosCarrossel.length > 1 ? `
          <button type="button" class="story-carousel-arrow prev" data-carousel-prev aria-label="Foto anterior">‹</button>
          <button type="button" class="story-carousel-arrow next" data-carousel-next aria-label="Próxima foto">›</button>` : ""}
        </div>
        ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ""}
      </figure>` : `
      <figure class="story-photo">
        <img src="${escapeHtml(image)}" alt="${escapeHtml(imageAlt)}" />
        ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ""}
      </figure>`}
      <div class="story-text">
        ${paragraphs.map((paragraph) => `<p>${historiaParagraphHtml(paragraph)}</p>`).join("")}
        ${highlight ? `<p class="story-highlight"><strong>${escapeHtml(highlight)}</strong></p>` : ""}
      </div>
      ${timeline ? `
        <section class="timeline-section">
          <h2>Linha do Tempo</h2>
          <div class="timeline">
            ${timeline.map((item) => `
              <div class="timeline-item">
                <span class="timeline-dot"></span>
                <span class="timeline-year">${escapeHtml(item.year)}</span>
                <div class="timeline-card">
                  <h3>${escapeHtml(item.title)}</h3>
                  <p>${escapeHtml(item.text)}</p>
                </div>
              </div>`).join("")}
          </div>
        </section>` : ""}
    </article>`);

  const carrossel = document.querySelector("[data-story-carousel]");
  if (window.__storyCarouselTimer) clearInterval(window.__storyCarouselTimer);
  if (carrossel) {
    const fotos = [...carrossel.querySelectorAll(".story-carousel-viewport img")];
    let atual = 0, pausado = false;
    const mostrar = (i) => { atual = (i + fotos.length) % fotos.length; fotos.forEach((f, j) => f.classList.toggle("active", j === atual)); };
    carrossel.querySelector("[data-carousel-prev]")?.addEventListener("click", () => mostrar(atual - 1));
    carrossel.querySelector("[data-carousel-next]")?.addEventListener("click", () => mostrar(atual + 1));
    carrossel.addEventListener("mouseenter", () => { pausado = true; });
    carrossel.addEventListener("mouseleave", () => { pausado = false; });
    if (fotos.length > 1) window.__storyCarouselTimer = setInterval(() => { if (!pausado && document.contains(carrossel)) mostrar(atual + 1); }, 4000);
  }

  const items = document.querySelectorAll(".timeline-item");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });
    items.forEach((item) => observer.observe(item));
  } else {
    items.forEach((item) => item.classList.add("visible"));
  }
}

const HISTORIA_GUSTAVO_PADRAO = {
    eyebrow: "Histórias",
    title: "História do Gustavo Teixeira",
    image: "images/gustavo-teixeira-busto.webp",
    imageAlt: "Busto de Gustavo Teixeira em São Pedro",
    caption: "Busto de Gustavo Teixeira: “Nasceu, viveu e morreu em São Pedro”.",
    paragraphs: [
      "Gustavo Teixeira (1881–1937) foi um importante poeta brasileiro, nascido em São Pedro, no interior do estado de São Paulo. Reconhecido por sua contribuição à literatura nacional, tornou-se uma das figuras mais representativas da história cultural do município, levando o nome de sua cidade natal ao cenário literário brasileiro nas primeiras décadas do século XX.",
      "Desde cedo, dedicou-se à escrita e à expressão poética, construindo uma trajetória marcada pela sensibilidade artística, pela valorização da cultura e pela observação dos sentimentos humanos. Sua produção literária apresenta influências de duas importantes correntes da literatura brasileira: o Parnasianismo e o Simbolismo, movimentos que contribuíram para a construção de uma linguagem poética marcada pela musicalidade, pelo cuidado com as palavras, pela riqueza das imagens e pela profundidade de seus temas.",
      "Em seus poemas, Gustavo Teixeira explorou diferentes aspectos da experiência humana, abordando temas como a natureza, a religiosidade, a espiritualidade, a passagem do tempo e os sentimentos. Sua escrita revela uma atenção especial à beleza das pequenas coisas e à maneira como o ser humano se relaciona com o mundo ao seu redor. Entre suas principais obras estão <em>Ementário</em> e <em>Poemas Líricos</em>, títulos que integram sua contribuição ao patrimônio literário brasileiro.",
      "Além de sua atuação como poeta, Gustavo Teixeira também desempenhou funções no magistério e na administração pública municipal, participando da vida social e cultural de sua época. Sua trajetória ultrapassou os limites da produção literária, demonstrando seu envolvimento com o desenvolvimento da sociedade em que viveu.",
      "Em 1937, recebeu um importante reconhecimento por sua contribuição à literatura ao ser eleito para integrar a Academia Paulista de Letras. Entretanto, faleceu no mesmo ano, antes de realizar sua posse na instituição, deixando uma trajetória interrompida, mas uma contribuição que permanece registrada na história da literatura paulista e brasileira.",
      "Sua memória continua profundamente ligada à identidade cultural de São Pedro. Em reconhecimento à sua importância histórica, intelectual e literária, Gustavo Teixeira tornou-se patrono do Museu Municipal Gustavo Teixeira, instituição que leva seu nome e tem como missão preservar, valorizar e divulgar o patrimônio histórico e cultural do município.",
      "O museu representa, assim, uma homenagem permanente à sua trajetória e à sua contribuição para a cultura. Por meio da preservação de documentos, objetos, registros históricos e elementos relacionados à memória local, a instituição busca manter viva a história de São Pedro e aproximar as novas gerações de personalidades que ajudaram a construir sua identidade."
    ],
    highlight: "Mais do que dar nome a uma instituição, Gustavo Teixeira representa um legado cultural que atravessa gerações. Sua história permanece como parte da memória de São Pedro, reafirmando a importância da literatura, da educação e da preservação do patrimônio histórico para a construção da identidade de um povo."
};

const HISTORIA_MUSEU_PADRAO = {
    eyebrow: "Histórias",
    title: "História do Museu",
    image: "images/museu-predio.webp",
    imageAlt: "Prédio do Museu Municipal Gustavo Teixeira",
    caption: "O prédio do antigo Grupo Escolar, atual sede do Museu Municipal Gustavo Teixeira.",
    paragraphs: [
      "O Museu Municipal Gustavo Teixeira, localizado no município de São Pedro, no interior do estado de São Paulo, representa um importante espaço de preservação da memória, da identidade e do patrimônio histórico e cultural são-pedrense. Sua trajetória está diretamente ligada ao compromisso de conservar os registros da formação do município, valorizar personalidades que contribuíram para sua história e proporcionar à população o contato com diferentes aspectos de seu passado.",
      "Inaugurado em 2 de setembro de 1972, o museu recebeu o nome de Gustavo Teixeira, poeta nascido em São Pedro, em 1881, cuja produção literária alcançou reconhecimento no cenário cultural brasileiro. A escolha de seu nome representa uma homenagem à contribuição do escritor para a cultura e a literatura, além de estabelecer uma ligação permanente entre a instituição e uma das figuras mais importantes da história são-pedrense.",
      "Em seus primeiros anos de funcionamento, o museu ocupava um espaço próximo à Biblioteca Municipal. Desde sua criação, sua finalidade esteve relacionada à preservação de documentos, fotografias, objetos e outros elementos capazes de registrar acontecimentos, transformações e costumes que marcaram a trajetória de São Pedro. A instituição também passou a desempenhar um papel importante na valorização da história local, reunindo referências que ajudam a compreender como o município se desenvolveu ao longo das décadas.",
      "Com o passar dos anos, tornou-se necessária a busca por um espaço que oferecesse melhores condições para receber o acervo e proporcionar uma experiência mais adequada aos visitantes. Nesse contexto, em 2008, o Museu Municipal Gustavo Teixeira passou a funcionar no edifício do antigo Grupo Escolar de São Pedro, localizado na região central do município, na Rua Joaquim Teixeira de Toledo.",
      "A mudança representou um momento significativo para a história da instituição, pois o novo endereço também possui grande importância para a memória coletiva da população. O edifício, inaugurado em 3 de agosto de 1913, foi originalmente construído para abrigar atividades educacionais e, durante décadas, recebeu estudantes, professores e profissionais que fizeram parte da história da educação municipal. Suas salas e corredores testemunharam diferentes gerações, acompanhando transformações sociais, culturais e educacionais que marcaram o desenvolvimento de São Pedro.",
      "O antigo Grupo Escolar constitui, portanto, um patrimônio que ultrapassa sua importância arquitetônica. Sua história está relacionada às experiências de inúmeras famílias são-pedrenses, que encontraram naquele espaço um lugar de aprendizado, convivência e formação. A preservação do edifício representa também o reconhecimento da importância da educação na construção da identidade do município.",
      "Em 2010, o prédio recebeu o tombamento pelo Conselho de Defesa do Patrimônio Histórico, Arqueológico, Artístico e Turístico do Estado de São Paulo (CONDEPHAAT), reconhecimento que reforçou sua relevância histórica, arquitetônica e cultural. A proteção patrimonial contribuiu para valorizar a construção e destacar a necessidade de conservar suas características e sua ligação com a memória da cidade.",
      "Ao longo de sua trajetória, o Museu Municipal Gustavo Teixeira passou por diferentes momentos de transformação, adequação e melhorias. Essas iniciativas tiveram como objetivo proporcionar melhores condições de conservação do acervo, organização dos espaços e atendimento ao público, mantendo a instituição como uma referência cultural para o município.",
      "Mais do que um local destinado à exposição de objetos antigos, o museu constitui um espaço de conhecimento, pesquisa e valorização da história. Seu acervo reúne referências de diferentes períodos da trajetória de São Pedro, permitindo que os visitantes conheçam aspectos relacionados à formação urbana, às atividades econômicas, à educação, à cultura, às manifestações sociais e aos costumes que caracterizaram a vida da população.",
      "Cada fotografia, documento, peça ou registro preservado representa uma parte dessa história. São elementos que ajudam a reconstruir acontecimentos, reconhecer personagens e compreender as mudanças que transformaram o município ao longo do tempo. A preservação desses materiais é fundamental para que informações importantes não se percam e continuem disponíveis para consulta, estudo e conhecimento das próximas gerações.",
      "Nesse sentido, o museu também desempenha uma importante função educativa. Ao receber estudantes, pesquisadores, moradores e visitantes, a instituição aproxima diferentes gerações da história local, incentivando a curiosidade, a pesquisa e o reconhecimento do patrimônio cultural. O contato com os registros históricos permite compreender que a identidade de uma cidade é construída pelas experiências, pelo trabalho e pelas contribuições das pessoas que fizeram e continuam fazendo parte de sua trajetória.",
      "A homenagem a Gustavo Teixeira permanece como um dos elementos centrais da identidade da instituição. Nascido em São Pedro, o poeta deixou uma contribuição significativa para a literatura brasileira, com uma produção marcada por características do Parnasianismo e do Simbolismo. Sua relação com o município reforça a importância de preservar não apenas os registros materiais, mas também a memória intelectual, artística e cultural de seus habitantes.",
      "Atualmente, o Museu Municipal Gustavo Teixeira permanece como um importante símbolo da valorização da memória são-pedrense. Instalado em um edifício que também carrega sua própria história, o espaço reúne diferentes capítulos do passado municipal em um ambiente dedicado à preservação e à divulgação do patrimônio histórico e cultural.",
      "Preservar a história de São Pedro significa reconhecer a importância de cada geração, de cada transformação e de cada pessoa que contribuiu para a construção do município. É compreender que o passado não está distante da realidade presente, mas permanece nas construções, nos documentos, nas fotografias, nas tradições e nas lembranças que formam a identidade de uma comunidade.",
      "Assim, o Museu Municipal Gustavo Teixeira mantém viva essa ligação entre passado, presente e futuro. Sua existência representa o compromisso de proteger a memória coletiva, valorizar o patrimônio histórico e transmitir às novas gerações o conhecimento sobre as origens e a evolução de São Pedro."
    ],
    timeline: [
      { year: "1913", title: "Inauguração do Grupo Escolar", text: "O edifício que atualmente abriga o museu é inaugurado como Grupo Escolar de São Pedro." },
      { year: "1972", title: "Fundação do Museu", text: "Inauguração do Museu Gustavo Teixeira, inicialmente dedicado à memória do poeta." },
      { year: "2008", title: "Novo endereço", text: "O museu passa a funcionar no antigo prédio do Grupo Escolar." },
      { year: "2010", title: "Tombamento histórico", text: "O edifício recebe proteção oficial do patrimônio histórico estadual." },
      { year: "2023", title: "Reabertura após Reforma", text: "O espaço passa por modernização, com melhorias de acessibilidade e novas estruturas expositivas." }
    ]
};

const EXPOSICAO_LONGA_PADRAO = {
    eyebrow: "Exposições",
    title: "Exposição de Longa Duração",
    image: "images/museu-predio.webp",
    imageAlt: "Salas da exposição Percorrer São Pedro no Museu Municipal Gustavo Teixeira",
    carouselPhotos: ["images/longa-duracao-1.webp", "images/longa-duracao-2.webp", "images/longa-duracao-3.webp", "images/longa-duracao-4.webp"],
    caption: "“Percorrer São Pedro”, exposição de longa duração do Museu Municipal Gustavo Teixeira.",
    paragraphs: [
      "“Percorrer São Pedro” constitui o principal eixo curatorial do Museu Municipal Gustavo Teixeira. Organizada em sete núcleos temáticos, a exposição de longa duração apresenta diferentes aspectos da história do município, convidando o visitante a conhecer os processos que contribuíram para a formação territorial, urbana, social e cultural de São Pedro ao longo de mais de dois séculos.",
      "A exposição propõe uma leitura da cidade a partir de seu patrimônio histórico, arquitetônico, artístico e cultural, destacando as relações estabelecidas entre a população, o território e seus modos de vida. A paisagem natural, marcada pela Serra do Itaqueri, pelo ribeirão Samambaia e pelo córrego Pinheiros, também integra essa narrativa, contribuindo para a compreensão dos processos de ocupação e desenvolvimento do município.",
      "Por meio de objetos, fotografias, documentos e outros testemunhos materiais, os sete núcleos expositivos apresentam diferentes períodos e acontecimentos da história local, evidenciando as transformações, permanências e características que marcaram a trajetória da cidade. Os elementos reunidos permitem estabelecer conexões entre passado e presente, valorizando as memórias e experiências das diferentes gerações que contribuíram para a construção da identidade são-pedrense.",
      "Mais do que apresentar acontecimentos históricos, “Percorrer São Pedro” busca proporcionar uma experiência de conhecimento e reflexão sobre a cidade, seus habitantes e seu patrimônio. A exposição convida o público a reconhecer a importância da preservação da memória coletiva e a compreender como os aspectos históricos, naturais e culturais permanecem presentes na vida da comunidade.",
      "A proposta curatorial busca, assim, ampliar o conhecimento sobre São Pedro, valorizar suas referências culturais e fortalecer os vínculos entre a população, sua história e seu patrimônio, reafirmando o papel do Museu Municipal Gustavo Teixeira na preservação e difusão da memória local."
]
};

const HISTORIAS = {
  museu: { slug: "historia-do-museu", page: "historia-do-museu.html", label: "O Museu", padrao: HISTORIA_MUSEU_PADRAO },
  gustavo: { slug: "historia-do-gustavo-teixeira", page: "historia-gustavo-teixeira.html", label: "O Gustavo Teixeira", padrao: HISTORIA_GUSTAVO_PADRAO },
  longa: { slug: "exposicao-longa-duracao", page: "exposicoes/longa-duracao", label: "Exposição de Longa Duração", padrao: EXPOSICAO_LONGA_PADRAO }
};

// Mescla um registro editado (tipo "noticias", slug fixo) sobre o padrão.
function historiaFromItem(item, padrao) {
  if (!item) return null;
  let dados = {};
  try { dados = JSON.parse(item.description || "{}"); } catch { return null; }
  if (!dados || dados.historia !== true) return null;
  return {
    ...padrao,
    title: item.title || padrao.title,
    image: item.image_url || padrao.image,
    caption: typeof dados.caption === "string" ? dados.caption : padrao.caption,
    paragraphs: Array.isArray(dados.paragraphs) && dados.paragraphs.length ? dados.paragraphs : padrao.paragraphs,
    highlight: typeof dados.highlight === "string" ? dados.highlight : padrao.highlight,
    timeline: Array.isArray(dados.timeline) && dados.timeline.length ? dados.timeline : padrao.timeline,
    carouselPhotos: Array.isArray(item.photos) && item.photos.filter(Boolean).length ? item.photos.filter(Boolean)
      : (Array.isArray(dados.carouselPhotos) && dados.carouselPhotos.filter(Boolean).length ? dados.carouselPhotos.filter(Boolean) : padrao.carouselPhotos)
  };
}

function historiaItemFromCache(key) {
  const info = HISTORIAS[key];
  return initialItems("noticias").find((item) => item.slug === info.slug) || null;
}

async function renderHistoria(key) {
  const info = HISTORIAS[key];
  const cached = historiaFromItem(historiaItemFromCache(key), info.padrao);
  storyPage(cached || info.padrao);
  document.title = `${(cached || info.padrao).title} | Museu Gustavo Teixeira`;
  const items = await fetchItems("noticias");
  const edited = historiaFromItem(items.find((item) => item.slug === info.slug), info.padrao);
  if (edited && JSON.stringify(edited) !== JSON.stringify(cached || info.padrao)) {
    storyPage(edited);
    document.title = `${edited.title} | Museu Gustavo Teixeira`;
  }
}

function renderHistoriaMuseu() { renderHistoria("museu"); }
function renderHistoriaGustavo() { renderHistoria("gustavo"); }
function renderExposicaoLongaDuracao() { renderHistoria("longa"); }
