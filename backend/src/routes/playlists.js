const { Router } = require("express");
const Playlist = require("../models/Playlist");
const { texto, musicaRecebida } = require("../lib/validacao");
const { adicionarMusica, semRepetidas } = require("../lib/colecao");

const rotas = Router();
const filtro = (req) => ({ userEmail: req.user.email, nome: req.params.nome });

rotas.get("/", async (req, res) => {
  const playlists = await Playlist.find({ userEmail: req.user.email }).sort({ createdAt: 1 });
  res.json(Object.fromEntries(playlists.map((p) => [p.nome, semRepetidas(p.musicas)])));
});

rotas.post("/:nome", async (req, res) => {
  const nome = texto(req.params.nome, "Nome da playlist", { max: 60 });
  await Playlist.updateOne(
    { userEmail: req.user.email, nome },
    { $setOnInsert: { musicas: [] } },
    { upsert: true }
  );
  res.json({ success: true });
});

rotas.delete("/:nome", async (req, res) => {
  await Playlist.deleteOne(filtro(req));
  res.json({ success: true });
});

rotas.post("/:nome/add", async (req, res) => {
  texto(req.params.nome, "Nome da playlist", { max: 60 });
  await adicionarMusica(Playlist, filtro(req), musicaRecebida(req.body));
  res.json({ success: true });
});

rotas.post("/:nome/remove", async (req, res) => {
  const id = texto(req.body?.id, "ID da música", { max: 100 });
  await Playlist.updateOne(filtro(req), { $pull: { musicas: { id } } });
  res.json({ success: true });
});

module.exports = rotas;
