// O nome do banco é o da primeira versão, para não perder músicas já guardadas.
const BANCO = "MoisesMusicOffline";
const TABELA = "musicas";

let conexao;

function abrir() {
  conexao ??= new Promise((resolve, reject) => {
    const pedido = indexedDB.open(BANCO, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(TABELA, { keyPath: "id" });
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => {
      conexao = undefined;
      reject(pedido.error);
    };
  });
  return conexao;
}

async function executar(modo, acao) {
  const banco = await abrir();
  return new Promise((resolve, reject) => {
    const transacao = banco.transaction(TABELA, modo);
    const pedido = acao(transacao.objectStore(TABELA));
    transacao.oncomplete = () => resolve(pedido.result);
    transacao.onerror = () => reject(transacao.error);
    transacao.onabort = () => reject(transacao.error);
  });
}

export async function listarOffline(dono) {
  const itens = await executar("readonly", (tabela) => tabela.getAll());
  return itens
    .filter((item) => !item.dono || item.dono === dono)
    .map(({ id, titulo, artista }) => ({ id, titulo, artista, fonte: "upload" }));
}

export async function guardarOffline(musica, dono) {
  const resposta = await fetch(musica.url);
  if (!resposta.ok) throw new Error("O arquivo não pôde ser baixado");
  const blob = await resposta.blob();
  const { id, titulo, artista } = musica;
  await executar("readwrite", (tabela) => tabela.put({ id, titulo, artista, blob, dono, data: Date.now() }));
}

export const buscarOffline = async (id) => (await executar("readonly", (tabela) => tabela.get(id)))?.blob;
export const removerOffline = (id) => executar("readwrite", (tabela) => tabela.delete(id));
