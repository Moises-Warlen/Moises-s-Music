const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { conectar, desconectar, montarApp, entrarComo, cliente, MP3 } = require("./ajuda");

before(conectar);
after(desconectar);

const video = {
  id: "yt_abcdefghijk",
  titulo: "Canção",
  artista: "Artista",
  videoId: "abcdefghijk",
  capa: "https://i.ytimg.com/vi/abcdefghijk/mqdefault.jpg",
  fonte: "youtube"
};

async function comLogin(email, opcoes) {
  const montado = montarApp(opcoes);
  const cookie = await entrarComo(montado.sessoes, email);
  return { ...montado, cookie, api: cliente(montado.app, cookie) };
}

describe("acesso", () => {
  test("exige login nas rotas pessoais", async () => {
    const api = cliente(montarApp().app);
    for (const rota of ["/api/musicas", "/api/playlists", "/api/favoritos"]) {
      assert.equal((await api.get(rota)).status, 401, rota);
    }
  });

  test("informa quem está conectado e encerra a sessão", async () => {
    const { api } = await comLogin("sair@teste.com");
    assert.equal((await api.get("/api/me")).body.user.email, "sair@teste.com");
    assert.equal((await api.post("/api/logout")).status, 200);
    assert.equal((await api.get("/api/me")).body.user, null);
  });

  test("recusa alterações vindas de outro site", async () => {
    const { app, cookie } = await comLogin("origem@teste.com");
    const resposta = await request(app)
      .post("/api/playlists/Invasora")
      .set("Cookie", cookie)
      .set("Origin", "https://outro-site.com");
    assert.equal(resposta.status, 403);
  });
});

describe("favoritos", () => {
  test("não repete a mesma música e ignora campos desconhecidos", async () => {
    const { api } = await comLogin("fav@teste.com");
    await api.post("/api/favoritos/add").send({ ...video, views: "10" });
    const { body } = await api.post("/api/favoritos/add").send({ ...video, views: "99" });
    assert.deepEqual(body, [video]);
    assert.deepEqual((await api.post("/api/favoritos/remove").send({ id: video.id })).body, []);
  });

  test("recusa dados inválidos", async () => {
    const { api } = await comLogin("invalido@teste.com");
    const casos = [
      {},
      { ...video, id: { $ne: null } },
      { ...video, videoId: "curto" },
      { ...video, capa: "javascript:alert(1)" }
    ];
    for (const caso of casos) {
      assert.equal((await api.post("/api/favoritos/add").send(caso)).status, 400);
    }
    assert.equal((await api.post("/api/favoritos/remove").send({ id: { $ne: null } })).status, 400);
  });
});

describe("playlists", () => {
  test("cria, preenche, esvazia e exclui, inclusive com símbolos no nome", async () => {
    const { api } = await comLogin("lista@teste.com");
    const nome = "Rock/Pop 100%";
    const rota = `/api/playlists/${encodeURIComponent(nome)}`;

    await api.post(rota);
    await api.post(rota);
    await api.post(`${rota}/add`).send(video);
    await api.post(`${rota}/add`).send(video);
    assert.deepEqual((await api.get("/api/playlists")).body, { [nome]: [video] });

    await api.post(`${rota}/remove`).send({ id: video.id });
    assert.deepEqual((await api.get("/api/playlists")).body, { [nome]: [] });

    await api.delete(rota);
    assert.deepEqual((await api.get("/api/playlists")).body, {});
  });

  test("uma conta não vê as playlists da outra", async () => {
    const ana = await comLogin("ana@teste.com");
    const bia = await comLogin("bia@teste.com");
    await ana.api.post("/api/playlists/Particular");
    assert.deepEqual((await bia.api.get("/api/playlists")).body, {});
  });
});

describe("músicas enviadas", () => {
  test("envia, edita em todas as listas e exclui de todas", async () => {
    const { api, armazenamento } = await comLogin("upload@teste.com");
    const envio = await api.post("/api/upload").attach("musica", MP3, "Canção de verão.mp3");
    assert.equal(envio.status, 201);
    const { musica } = envio.body;
    assert.equal(musica.titulo, "Canção de verão");

    await api.post("/api/favoritos/add").send(musica);
    await api.post("/api/playlists/Praia/add").send(musica);
    await api.put(`/api/musicas/${musica.id}`).send({ titulo: "Novo nome", artista: "Eu" });

    assert.equal((await api.get("/api/musicas")).body.dados[0].titulo, "Novo nome");
    assert.equal((await api.get("/api/favoritos")).body[0].artista, "Eu");
    assert.equal((await api.get("/api/playlists")).body.Praia[0].titulo, "Novo nome");

    assert.equal((await api.delete(`/api/musicas/${musica.id}`)).status, 200);
    assert.equal(armazenamento.arquivos.size, 0);
    assert.deepEqual((await api.get("/api/favoritos")).body, []);
    assert.deepEqual((await api.get("/api/playlists")).body.Praia, []);
  });

  test("recusa arquivo que só tem extensão de áudio", async () => {
    const { api, armazenamento } = await comLogin("falso@teste.com");
    const resposta = await api
      .post("/api/upload")
      .attach("musica", Buffer.from("<html>isto não é áudio</html>"), "falso.mp3");
    assert.equal(resposta.status, 400);
    assert.equal(armazenamento.arquivos.size, 0);
  });

  test("não deixa mexer na música de outra conta", async () => {
    const dono = await comLogin("dono@teste.com");
    const outro = await comLogin("outro@teste.com");
    const { id } = (await dono.api.post("/api/upload").attach("musica", MP3, "a.mp3")).body.musica;
    assert.equal((await outro.api.put(`/api/musicas/${id}`).send({ titulo: "x" })).status, 404);
    assert.equal((await outro.api.delete(`/api/musicas/${id}`)).status, 404);
    assert.equal((await dono.api.delete("/api/musicas/id-errado")).status, 404);
  });
});
