require("dotenv").config();

const mongoose = require("mongoose");
const { MongoStore } = require("connect-mongo");
const { carregarConfig } = require("./src/config/env");
const { criarApp } = require("./src/app");
const { criarYoutube } = require("./src/services/youtube");
const { criarArmazenamento } = require("./src/services/armazenamento");

const config = carregarConfig();

async function conectarBanco() {
  if (!config.mongoUri) {
    console.error("MONGO_URI não configurada: login, playlists e favoritos ficam indisponíveis.");
    return;
  }
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
    console.log("MongoDB conectado");
  } catch (erro) {
    console.error("MongoDB indisponível, nova tentativa em 5 segundos:", erro.message);
    setTimeout(conectarBanco, 5000);
  }
}

// As sessões ficam no banco para o login continuar valendo depois que o servidor dorme.
const clientPromise = new Promise((resolve) => {
  mongoose.connection.once("connected", () => resolve(mongoose.connection.getClient()));
});

const app = criarApp({
  config,
  youtube: criarYoutube({ apiKey: config.youtubeApiKey }),
  armazenamento: criarArmazenamento(config.cloudinary),
  sessoes: MongoStore.create({ clientPromise, collectionName: "sessions", touchAfter: 24 * 60 * 60 })
});

conectarBanco();
app.listen(config.porta, () => {
  console.log(`API na porta ${config.porta} | site: ${config.frontendUrl} | API: ${config.backendUrl}`);
});
