const mongoose = require("mongoose");
const session = require("express-session");
const request = require("supertest");
const { criarApp } = require("../src/app");
const { carregarConfig } = require("../src/config/env");
const { criarYoutube } = require("../src/services/youtube");

const BANCO = process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/player_teste";
const SITE = "http://localhost:5173";
const LOGIN = { MONGO_URI: BANCO, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "segredo" };

const conectar = async () => {
  await mongoose.connect(BANCO, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((modelo) => modelo.syncIndexes()));
};

const desconectar = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

function criarArmazenamentoFalso() {
  const arquivos = new Map();
  return {
    arquivos,
    async enviar(buffer) {
      const id = `audio_${arquivos.size + 1}`;
      arquivos.set(id, buffer);
      return { id, url: `https://res.cloudinary.com/teste/${id}.mp3` };
    },
    async excluir(id) {
      arquivos.delete(id);
    }
  };
}

function montarApp({ env = {}, buscar, armazenamento = criarArmazenamentoFalso() } = {}) {
  const config = carregarConfig({ ...LOGIN, SESSION_SECRET: "teste", ...env });
  const sessoes = new session.MemoryStore();
  const youtube = criarYoutube({ apiKey: "chave", buscar });
  const app = criarApp({ config, youtube, armazenamento, sessoes });
  return { app, armazenamento, sessoes, config };
}

// Cria uma sessão pronta, sem passar pelo Google, e devolve o cookie assinado.
async function entrarComo(sessoes, email) {
  const { sign } = require("cookie-signature");
  const id = `sessao-${email}`;
  const user = { id: email, email, nome: email, foto: "" };
  await new Promise((ok) => sessoes.set(id, { cookie: {}, passport: { user } }, ok));
  return `connect.sid=${encodeURIComponent(`s:${sign(id, "teste")}`)}`;
}

function cliente(app, cookie) {
  const chamar = (metodo) => (url) => {
    const pedido = request(app)[metodo](url).set("Origin", SITE);
    return cookie ? pedido.set("Cookie", cookie) : pedido;
  };
  return { get: chamar("get"), post: chamar("post"), put: chamar("put"), delete: chamar("delete") };
}

const MP3 = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(100)]);

module.exports = { conectar, desconectar, montarApp, entrarComo, cliente, MP3, SITE };
