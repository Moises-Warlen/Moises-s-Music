const { Router } = require("express");
const Favorite = require("../models/Favorite");
const { texto, musicaRecebida } = require("../lib/validacao");
const { adicionarMusica, semRepetidas } = require("../lib/colecao");

const rotas = Router();

async function favoritosDe(userEmail) {
  const favoritos = await Favorite.findOne({ userEmail });
  return semRepetidas(favoritos?.musicas || []);
}

rotas.get("/", async (req, res) => {
  res.json(await favoritosDe(req.user.email));
});

rotas.post("/add", async (req, res) => {
  await adicionarMusica(Favorite, { userEmail: req.user.email }, musicaRecebida(req.body));
  res.json(await favoritosDe(req.user.email));
});

rotas.post("/remove", async (req, res) => {
  const id = texto(req.body?.id, "ID da música", { max: 100 });
  await Favorite.updateOne({ userEmail: req.user.email }, { $pull: { musicas: { id } } });
  res.json(await favoritosDe(req.user.email));
});

module.exports = rotas;
