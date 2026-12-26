export const FILA_VAZIA = { original: [], lista: [], indice: -1 };
export const MODOS_REPETIR = ["nao", "todas", "uma"];

function embaralhar(lista, sortear = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(sortear() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const posicao = (lista, musica) => lista.findIndex((item) => item.id === musica.id);

// Com o modo aleatório ligado, a música escolhida toca primeiro e o resto é sorteado.
export function criarFila(musicas, escolhida, aleatorio, sortear) {
  if (!musicas.length) return FILA_VAZIA;
  if (!aleatorio) {
    return { original: musicas, lista: musicas, indice: escolhida ? Math.max(posicao(musicas, escolhida), 0) : 0 };
  }
  if (!escolhida) return { original: musicas, lista: embaralhar(musicas, sortear), indice: 0 };
  const resto = musicas.filter((item) => item.id !== escolhida.id);
  return { original: musicas, lista: [escolhida, ...embaralhar(resto, sortear)], indice: 0 };
}

export function mudarAleatorio(fila, aleatorio, sortear) {
  const atual = fila.lista[fila.indice];
  return atual ? criarFila(fila.original, atual, aleatorio, sortear) : fila;
}

// Devolve -1 quando a fila acabou.
export function proximoIndice({ lista, indice }, repetir) {
  if (indice + 1 < lista.length) return indice + 1;
  return repetir === "nao" || !lista.length ? -1 : 0;
}

export const proximoModo = (modo) => MODOS_REPETIR[(MODOS_REPETIR.indexOf(modo) + 1) % MODOS_REPETIR.length];
