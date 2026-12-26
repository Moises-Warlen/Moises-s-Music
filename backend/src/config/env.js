const crypto = require("node:crypto");

const semBarra = (url) => url.replace(/\/+$/, "");

// Lê as variáveis de ambiente e define os endereços usados pela API.
function carregarConfig(env = process.env) {
  const producao = env.NODE_ENV === "production";
  const porta = Number(env.PORT) || 3333;

  // Azure e Render informam o próprio endereço público em variáveis diferentes.
  const enderecoDaHospedagem =
    env.RENDER_EXTERNAL_URL || (env.WEBSITE_HOSTNAME && `https://${env.WEBSITE_HOSTNAME}`);

  const backendUrl = semBarra(
    env.BACKEND_URL ||
      enderecoDaHospedagem ||
      (producao ? "https://moises-s-music.onrender.com" : `http://localhost:${porta}`)
  );

  // Com SERVE_FRONTEND=true, a mesma aplicação entrega o site e a API.
  const servirFrontend = env.SERVE_FRONTEND === "true";
  const frontendUrl = semBarra(
    env.FRONTEND_URL ||
      (servirFrontend && backendUrl) ||
      (producao ? "https://moises-music.netlify.app" : "http://localhost:5173")
  );

  const origensPermitidas = new Set([frontendUrl, backendUrl]);
  if (!producao) {
    origensPermitidas.add("http://localhost:5173");
    origensPermitidas.add("http://localhost:5174");
  }

  let segredoSessao = env.SESSION_SECRET;
  if (!segredoSessao) {
    // Sem segredo fixo, um valor aleatório é mais seguro que um valor conhecido.
    // O efeito colateral é encerrar os logins quando o servidor reinicia.
    segredoSessao = crypto.randomBytes(32).toString("hex");
    if (producao) console.warn("SESSION_SECRET não configurada: os logins caem a cada reinício.");
  }

  const google = { clientID: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET };

  return {
    producao,
    porta,
    backendUrl,
    frontendUrl,
    servirFrontend,
    origensPermitidas,
    segredoSessao,
    mongoUri: env.MONGO_URI,
    youtubeApiKey: env.YOUTUBE_API_KEY,
    google,
    // Sem banco ou sem as chaves do Google, o site funciona só para visitantes.
    loginLigado: Boolean(env.MONGO_URI && google.clientID && google.clientSecret),
    cloudinary: {
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET
    }
  };
}

module.exports = { carregarConfig };
