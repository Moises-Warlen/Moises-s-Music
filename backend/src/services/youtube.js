const { ErroHttp } = require("../lib/erros");

const MINUTO = 60 * 1000;
const LIMITE_DO_CACHE = 200;
const ENTIDADES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

// A busca do YouTube devolve títulos com entidades HTML, como "Rock &amp; Roll".
function decodificar(texto = "") {
  return texto.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (original, decimal, hexa, nome) => {
    if (nome) return ENTIDADES[nome.toLowerCase()] ?? original;
    const codigo = decimal ? Number(decimal) : parseInt(hexa, 16);
    return codigo <= 0x10ffff ? String.fromCodePoint(codigo) : original;
  });
}

const nomeDoCanal = (canal) => decodificar(canal).replace(/ - Topic$/, "");

function capa(miniaturas = {}, preferida = "medium") {
  return (miniaturas[preferida] || miniaturas.medium || miniaturas.default)?.url || "";
}

function paraMusica(videoId, snippet) {
  return {
    id: `yt_${videoId}`,
    titulo: decodificar(snippet.title),
    artista: nomeDoCanal(snippet.channelTitle),
    videoId,
    capa: capa(snippet.thumbnails),
    fonte: "youtube"
  };
}

function criarYoutube({ apiKey, buscar = fetch, agora = Date.now }) {
  // O cache economiza a cota diária: cada busca consome 100 das 10.000 unidades.
  const cache = new Map();

  async function consultar(recurso, parametros, validade) {
    if (!apiKey) throw new ErroHttp(503, "A busca do YouTube não está configurada");

    const consulta = new URLSearchParams(parametros).toString();
    const chave = `${recurso}?${consulta}`;
    const guardado = cache.get(chave);
    if (guardado && guardado.expira > agora()) return guardado.dados;

    let dados;
    try {
      const resposta = await buscar(
        `https://www.googleapis.com/youtube/v3/${chave}&key=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(10_000) }
      );
      dados = await resposta.json();
    } catch (erro) {
      console.error("YouTube sem resposta:", erro.name);
      throw new ErroHttp(502, "O YouTube não respondeu. Tente de novo em instantes");
    }

    if (dados.error) {
      const motivo = dados.error.errors?.[0]?.reason;
      console.error("Erro da API do YouTube:", dados.error.code, motivo);
      if (motivo === "quotaExceeded") {
        throw new ErroHttp(503, "O limite diário de buscas no YouTube acabou. Volte amanhã");
      }
      throw new ErroHttp(502, "O YouTube recusou a consulta");
    }

    if (cache.size >= LIMITE_DO_CACHE) cache.delete(cache.keys().next().value);
    cache.set(chave, { dados, expira: agora() + validade });
    return dados;
  }

  const maisTocados = (regiao) =>
    consultar(
      "videos",
      {
        part: "snippet,statistics",
        chart: "mostPopular",
        regionCode: regiao,
        videoCategoryId: "10",
        maxResults: "50"
      },
      30 * MINUTO
    );

  return {
    async buscar(termo, pagina = "") {
      const parametros = {
        part: "snippet",
        type: "video",
        videoEmbeddable: "true",
        maxResults: "20",
        q: `${termo} music`
      };
      if (pagina) parametros.pageToken = pagina;

      const dados = await consultar("search", parametros, 6 * 60 * MINUTO);
      return {
        dados: (dados.items || [])
          .filter((item) => item.id?.videoId)
          .map((item) => paraMusica(item.id.videoId, item.snippet)),
        nextPageToken: dados.nextPageToken || null
      };
    },

    async musicasEmAlta(regiao) {
      const { items = [] } = await maisTocados(regiao);
      return items.slice(0, 20).map((video, indice) => ({
        ...paraMusica(video.id, video.snippet),
        views: video.statistics?.viewCount || "0",
        rank: indice + 1
      }));
    },

    async artistasEmAlta(regiao) {
      const { items = [] } = await maisTocados(regiao);
      const artistas = new Map();

      for (const { snippet, statistics } of items) {
        const artista = artistas.get(snippet.channelId) || {
          id: snippet.channelId,
          nome: nomeDoCanal(snippet.channelTitle),
          foto: capa(snippet.thumbnails, "high"),
          totalViews: 0,
          videosCount: 0
        };
        artista.totalViews += Number(statistics?.viewCount) || 0;
        artista.videosCount += 1;
        artistas.set(snippet.channelId, artista);
      }

      return [...artistas.values()]
        .sort((a, b) => b.totalViews - a.totalViews)
        .slice(0, 10)
        .map((artista, indice) => ({ ...artista, rank: indice + 1 }));
    }
  };
}

module.exports = { criarYoutube, decodificar };
