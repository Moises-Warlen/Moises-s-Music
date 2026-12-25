const { Router } = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const Music = require("../models/Music");
const Playlist = require("../models/Playlist");
const Favorite = require("../models/Favorite");
const { ErroHttp } = require("../lib/erros");
const { texto } = require("../lib/validacao");
const { extensaoAceita, pareceAudio } = require("../lib/audio");
const { limitar } = require("../middleware/seguranca");

const TAMANHO_MAXIMO = 50 * 1024 * 1024;

const paraResposta = (musica) => ({
  id: musica.id,
  titulo: musica.titulo,
  artista: musica.artista,
  url: musica.url,
  fonte: "upload"
});

module.exports = function rotasMusicas(armazenamento) {
  const rotas = Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: TAMANHO_MAXIMO, files: 1 },
    defParamCharset: "utf8"
  });

  rotas.param("id", (req, res, next, id) =>
    mongoose.isValidObjectId(id) ? next() : next(new ErroHttp(404, "Música não encontrada"))
  );

  rotas.get("/musicas", async (req, res) => {
    const musicas = await Music.find({ userEmail: req.user.email }).sort({ createdAt: -1 });
    res.json({ dados: musicas.map(paraResposta) });
  });

  rotas.post("/upload", limitar(30, 60), upload.single("musica"), async (req, res) => {
    if (!req.file) throw new ErroHttp(400, "Nenhum arquivo enviado");

    const { originalname, buffer } = req.file;
    if (!extensaoAceita(originalname) || !pareceAudio(buffer)) {
      throw new ErroHttp(400, "Formato não suportado. Use MP3, WAV, OGG ou M4A");
    }

    const titulo =
      texto(req.body.titulo, "Título", { obrigatorio: false }) ||
      originalname.replace(/\.[^/.]+$/, "").slice(0, 200) ||
      "Sem título";
    const artista = texto(req.body.artista, "Artista", { obrigatorio: false }) || "Artista desconhecido";

    const arquivo = await armazenamento.enviar(buffer);
    try {
      const musica = await Music.create({
        userEmail: req.user.email,
        titulo,
        artista,
        url: arquivo.url,
        cloudinaryId: arquivo.id,
        fonte: "upload"
      });
      res.status(201).json({ success: true, musica: paraResposta(musica) });
    } catch (erro) {
      // Não deixa um arquivo solto no Cloudinary se o banco falhar.
      await armazenamento.excluir(arquivo.id).catch(() => {});
      throw erro;
    }
  });

  rotas.put("/musicas/:id", async (req, res) => {
    const titulo = texto(req.body?.titulo, "Título", { obrigatorio: false });
    const artista = texto(req.body?.artista, "Artista", { obrigatorio: false });
    if (!titulo && !artista) throw new ErroHttp(400, "Informe o título ou o artista");

    const novosDados = { ...(titulo && { titulo }), ...(artista && { artista }) };
    const musica = await Music.findOneAndUpdate(
      { _id: req.params.id, userEmail: req.user.email },
      { $set: novosDados },
      { returnDocument: "after" }
    );
    if (!musica) throw new ErroHttp(404, "Música não encontrada");

    // Playlists e favoritos guardam uma cópia dos dados, então também mudam.
    const copia = Object.fromEntries(
      Object.entries(novosDados).map(([campo, valor]) => [`musicas.$[musica].${campo}`, valor])
    );
    const opcoes = { arrayFilters: [{ "musica.id": musica.id }] };
    const dono = { userEmail: req.user.email, "musicas.id": musica.id };
    await Promise.all([
      Playlist.updateMany(dono, { $set: copia }, opcoes),
      Favorite.updateMany(dono, { $set: copia }, opcoes)
    ]);

    res.json({ success: true, musica: paraResposta(musica) });
  });

  rotas.delete("/musicas/:id", async (req, res) => {
    const musica = await Music.findOne({ _id: req.params.id, userEmail: req.user.email });
    if (!musica) throw new ErroHttp(404, "Música não encontrada");

    if (musica.cloudinaryId) await armazenamento.excluir(musica.cloudinaryId);
    await Music.deleteOne({ _id: musica._id });

    const dono = { userEmail: req.user.email };
    const retirar = { $pull: { musicas: { id: musica.id } } };
    await Promise.all([Playlist.updateMany(dono, retirar), Favorite.updateMany(dono, retirar)]);

    res.json({ success: true });
  });

  return rotas;
};
