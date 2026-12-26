const { test, before, after, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { OAuth2 } = require("oauth");
const User = require("../src/models/User");
const { conectar, desconectar, montarApp } = require("./ajuda");

before(conectar);
after(desconectar);
afterEach(() => mock.restoreAll());

function simularGoogle(perfil) {
  mock.method(OAuth2.prototype, "getOAuthAccessToken", (codigo, opcoes, fim) => fim(null, "token", null, {}));
  mock.method(OAuth2.prototype, "get", (url, token, fim) => fim(null, JSON.stringify(perfil)));
}

const perfil = { sub: "1", name: "Ana", email: "ana@gmail.com", email_verified: true, picture: "https://foto" };

test("completa o login com Google e mantém a sessão", async () => {
  simularGoogle(perfil);
  const navegador = request.agent(montarApp().app);

  const ida = await navegador.get("/auth/google");
  const destino = new URL(ida.headers.location);
  assert.equal(destino.hostname, "accounts.google.com");
  assert.equal(destino.searchParams.get("redirect_uri"), "http://localhost:3333/auth/google/callback");

  const volta = await navegador
    .get("/auth/google/callback")
    .query({ code: "codigo", state: destino.searchParams.get("state") });
  assert.equal(volta.headers.location, "http://localhost:5173");
  assert.equal((await navegador.get("/api/me")).body.user.nome, "Ana");
  assert.equal(await User.countDocuments({ email: perfil.email }), 1);
});

test("recusa um retorno que não começou neste navegador", async () => {
  simularGoogle(perfil);
  const navegador = request.agent(montarApp().app);
  const volta = await navegador.get("/auth/google/callback").query({ code: "codigo", state: "inventado" });
  assert.equal(volta.headers.location, "http://localhost:5173/?login=erro");
  assert.equal((await navegador.get("/api/me")).body.user, null);
});

test("em produção, o cookie funciona entre o site e a API", async () => {
  const { app } = montarApp({ env: { NODE_ENV: "production" } });
  const ida = await request(app).get("/auth/google").set("X-Forwarded-Proto", "https");
  assert.match(ida.headers["set-cookie"][0], /HttpOnly; Secure; SameSite=None/);
  assert.match(ida.headers.location, /moises-s-music\.onrender\.com%2Fauth%2Fgoogle%2Fcallback/);
});

test("no Azure, site e API usam o mesmo endereço", async () => {
  const { app, config } = montarApp({
    env: { NODE_ENV: "production", SERVE_FRONTEND: "true", WEBSITE_HOSTNAME: "x.azurewebsites.net" }
  });
  assert.equal(config.frontendUrl, "https://x.azurewebsites.net");
  const ida = await request(app).get("/auth/google").set("X-Forwarded-Proto", "https");
  assert.match(ida.headers["set-cookie"][0], /SameSite=Lax/);
});

test("sem banco configurado, o site avisa que o login está desligado", async () => {
  const { app } = montarApp({ env: { MONGO_URI: "" } });
  assert.deepEqual((await request(app).get("/api/me")).body, { user: null, login: false });
  const ida = await request(app).get("/auth/google");
  assert.equal(ida.headers.location, "http://localhost:5173/?login=erro");
});
