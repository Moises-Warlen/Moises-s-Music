const path = require("node:path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const session = require("express-session");
const multer = require("multer");

const { configurarLogin } = require("./auth");
const { ErroHttp } = require("./lib/erros");
const { conferirOrigem, exigirBanco, exigirLogin } = require("./middleware/seguranca");
const rotasYoutube = require("./routes/youtube");
const rotasMusicas = require("./routes/musicas");
const rotasPlaylists = require("./routes/playlists");
const rotasFavoritos = require("./routes/favoritos");

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;
const PASTA_DO_SITE = path.join(__dirname, "../../frontend/dist");

function criarApp({ config, youtube, armazenamento, sessoes }) {
  const app = express();
  app.set("trust proxy", 1);

  // Fora de produção o site abre em http, e o script do YouTube segue o mesmo protocolo.
  const enderecosDoYoutube = ["https://www.youtube.com", ...(config.producao ? [] : ["http://www.youtube.com"])];
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", ...enderecosDoYoutube],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "https:"],
          mediaSrc: ["'self'", "blob:", "https://res.cloudinary.com"],
          connectSrc: ["'self'", "https://res.cloudinary.com"],
          frameSrc: enderecosDoYoutube,
          upgradeInsecureRequests: config.producao ? [] : null
        }
      },
      // O player do YouTube só toca se receber o endereço do site que o incorporou.
      referrerPolicy: { policy: "strict-origin-when-cross-origin" }
    })
  );
  app.use(cors({ origin: [...config.origensPermitidas], credentials: true }));
  app.use(conferirOrigem(config.origensPermitidas));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  if (config.servirFrontend) {
    app.use("/assets", express.static(path.join(PASTA_DO_SITE, "assets"), { immutable: true, maxAge: "1y" }));
    app.use(express.static(PASTA_DO_SITE));
  }

  // Rotas públicas, sem sessão e sem banco.
  app.use("/api", rotasYoutube(youtube));

  if (!config.loginLigado) {
    app.get("/api/me", (req, res) => res.json({ user: null, login: false }));
  }
  app.use("/auth", (req, res, next) => {
    if (config.loginLigado && mongoose.connection.readyState === 1) return next();
    res.redirect(`${config.frontendUrl}/?login=erro`);
  });

  const mesmoEndereco = config.frontendUrl === config.backendUrl;
  config.cookie = {
    path: "/",
    httpOnly: true,
    secure: config.producao,
    sameSite: config.producao && !mesmoEndereco ? "none" : "lax",
    maxAge: SETE_DIAS
  };
  const { passport, rotas: rotasLogin } = configurarLogin(config);

  app.use(
    ["/api", "/auth"],
    exigirBanco,
    session({
      secret: config.segredoSessao,
      store: sessoes,
      resave: false,
      saveUninitialized: false,
      proxy: true,
      cookie: config.cookie
    }),
    passport.initialize(),
    passport.session()
  );

  app.use(rotasLogin);
  app.use("/api", exigirLogin, express.json({ limit: "20kb" }));
  app.use("/api", rotasMusicas(armazenamento));
  app.use("/api/playlists", rotasPlaylists);
  app.use("/api/favoritos", rotasFavoritos);
  app.use("/api", (req, res, next) => next(new ErroHttp(404, "Rota não encontrada")));

  if (config.servirFrontend) {
    app.get("/{*caminho}", (req, res) => res.sendFile(path.join(PASTA_DO_SITE, "index.html")));
  }

  app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro);

    if (erro instanceof multer.MulterError) {
      const grande = erro.code === "LIMIT_FILE_SIZE";
      return res
        .status(grande ? 413 : 400)
        .json({ error: grande ? "O arquivo passa de 50 MB" : "Envio inválido" });
    }

    const status = erro.status || 500;
    if (status >= 500 && !(erro instanceof ErroHttp)) console.error("Erro inesperado:", erro);
    const mensagem =
      erro instanceof ErroHttp ? erro.message : status < 500 ? "Pedido inválido" : "Algo deu errado no servidor";
    res.status(status).json({ error: mensagem, success: false });
  });

  return app;
}

module.exports = { criarApp };
