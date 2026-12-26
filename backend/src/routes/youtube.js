const { Router } = require("express");
const { texto } = require("../lib/validacao");
const { limitar } = require("../middleware/seguranca");
const { ErroHttp } = require("../lib/erros");

function regiao(req) {
  const codigo = req.query.region ?? "BR";
  if (!/^[A-Z]{2}$/.test(codigo)) throw new ErroHttp(400, "Região inválida");
  return codigo;
}

module.exports = function rotasYoutube(youtube) {
  const rotas = Router();

  rotas.get("/buscar-youtube", limitar(30, 1), async (req, res) => {
    const termo = texto(req.query.q, "Termo de busca", { max: 100 });
    const pagina = req.query.pageToken || "";
    if (!/^[\w-]{0,100}$/.test(pagina)) throw new ErroHttp(400, "Página inválida");
    res.json(await youtube.buscar(termo, pagina));
  });

  const lista = (consulta) => async (req, res) => {
    const codigo = regiao(req);
    res.json({ success: true, dados: await youtube[consulta](codigo), regiao: codigo });
  };

  rotas.get("/trending-music", lista("musicasEmAlta"));
  rotas.get("/trending-artists", lista("artistasEmAlta"));
  // Mantida para a versão anterior do site.
  rotas.get("/top-youtube", lista("musicasEmAlta"));

  return rotas;
};
