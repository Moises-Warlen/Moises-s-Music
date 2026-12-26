const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { criarYoutube, decodificar } = require("../src/services/youtube");
const { semPorta } = require("../src/middleware/seguranca");
const { montarApp } = require("./ajuda");

const responder = (corpo) => {
  const buscar = async (url) => {
    buscar.enderecos.push(url);
    return { json: async () => corpo };
  };
  buscar.enderecos = [];
  return buscar;
};

const snippet = (title, channelTitle, channelId = channelTitle) => ({
  title,
  channelTitle,
  channelId,
  thumbnails: { medium: { url: "https://i.ytimg.com/m.jpg" } }
});

test("troca as entidades HTML dos títulos por caracteres", () => {
  assert.equal(decodificar("Rock &amp; Roll &#39;70s &quot;ao vivo&quot;"), `Rock & Roll '70s "ao vivo"`);
  assert.equal(decodificar("&desconhecida; &#99999999;"), "&desconhecida; &#99999999;");
});

test("busca sem login e repete a consulta só depois que o cache vence", async () => {
  const buscar = responder({
    items: [{ id: { videoId: "abcdefghijk" }, snippet: snippet("A &amp; B", "Banda - Topic") }],
    nextPageToken: "PROXIMA"
  });
  let hora = 0;
  const youtube = criarYoutube({ apiKey: "chave", buscar, agora: () => hora });

  const resultado = await youtube.buscar("rock");
  await youtube.buscar("rock");
  assert.equal(buscar.enderecos.length, 1);
  assert.equal(resultado.nextPageToken, "PROXIMA");
  assert.equal(resultado.dados[0].titulo, "A & B");
  assert.equal(resultado.dados[0].artista, "Banda");

  hora = 7 * 60 * 60 * 1000;
  await youtube.buscar("rock");
  assert.equal(buscar.enderecos.length, 2);
});

test("soma as visualizações de cada artista", async () => {
  const buscar = responder({
    items: [
      { id: "1", snippet: snippet("a", "Ana"), statistics: { viewCount: "5" } },
      { id: "2", snippet: snippet("b", "Bia"), statistics: { viewCount: "8" } },
      { id: "3", snippet: snippet("c", "Ana"), statistics: { viewCount: "7" } }
    ]
  });
  const artistas = await criarYoutube({ apiKey: "chave", buscar }).artistasEmAlta("BR");
  assert.deepEqual(artistas.map((a) => [a.nome, a.totalViews, a.rank]), [["Ana", 12, 1], ["Bia", 8, 2]]);
});

test("explica quando a cota do YouTube acaba, sem mostrar a chave", async () => {
  const buscar = responder({ error: { code: 403, errors: [{ reason: "quotaExceeded" }] } });
  const resposta = await request(montarApp({ buscar }).app).get("/api/buscar-youtube?q=rock");
  assert.equal(resposta.status, 503);
  assert.match(resposta.body.error, /limite diário/);
  assert.doesNotMatch(resposta.text, /chave/);
});

test("valida os parâmetros da busca", async () => {
  const { app } = montarApp({ buscar: responder({ items: [] }) });
  assert.equal((await request(app).get("/api/buscar-youtube")).status, 400);
  assert.equal((await request(app).get("/api/buscar-youtube?q=a&pageToken=x%26key%3D1")).status, 400);
  assert.equal((await request(app).get("/api/trending-music?region=brasil")).status, 400);
});

test("limita buscas seguidas e aceita o formato de IP do Azure", async () => {
  assert.equal(semPorta("203.0.113.5:4321"), "203.0.113.5");
  const { app } = montarApp({ buscar: responder({ items: [] }) });
  const pedir = () =>
    request(app).get("/api/buscar-youtube?q=rock").set("X-Forwarded-For", "203.0.113.5:4321");
  for (let i = 0; i < 30; i++) assert.equal((await pedir()).status, 200);
  assert.equal((await pedir()).status, 429);
});
