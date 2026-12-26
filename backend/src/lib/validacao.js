const { ErroHttp } = require("./erros");

function texto(valor, campo, { max = 200, obrigatorio = true } = {}) {
  if (valor === undefined || valor === null || valor === "") {
    if (!obrigatorio) return undefined;
    throw new ErroHttp(400, `${campo} é obrigatório`);
  }
  if (typeof valor !== "string") throw new ErroHttp(400, `${campo} inválido`);
  const limpo = valor.trim();
  if (!limpo && obrigatorio) throw new ErroHttp(400, `${campo} é obrigatório`);
  if (limpo.length > max) throw new ErroHttp(400, `${campo} deve ter até ${max} caracteres`);
  return limpo || undefined;
}

function urlHttps(valor, campo) {
  const url = texto(valor, campo, { max: 2000, obrigatorio: false });
  if (url && !url.startsWith("https://")) throw new ErroHttp(400, `${campo} inválido`);
  return url;
}

// Aceita só os campos conhecidos de uma música enviada pelo navegador.
function musicaRecebida(corpo) {
  const dados = corpo || {};
  const musica = {
    id: texto(dados.id, "ID da música", { max: 100 }),
    titulo: texto(dados.titulo, "Título", { max: 300 }),
    artista: texto(dados.artista, "Artista", { obrigatorio: false }),
    url: urlHttps(dados.url, "Endereço da música"),
    capa: urlHttps(dados.capa, "Capa"),
    fonte: dados.fonte === "youtube" ? "youtube" : "upload",
    videoId: undefined
  };

  if (musica.fonte === "youtube") {
    if (!/^[\w-]{11}$/.test(dados.videoId || "")) throw new ErroHttp(400, "Vídeo inválido");
    musica.videoId = dados.videoId;
  }

  return Object.fromEntries(Object.entries(musica).filter(([, valor]) => valor !== undefined));
}

module.exports = { texto, musicaRecebida };
