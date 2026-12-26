import { expect, test } from "vitest";
import { FILA_VAZIA, criarFila, mudarAleatorio, proximoIndice, proximoModo } from "../src/lib/fila";
import { formatarTempo } from "../src/lib/formato";

const musicas = ["a", "b", "c", "d"].map((id) => ({ id }));
const ids = (fila) => fila.lista.map((m) => m.id).join("");

test("começa na música escolhida e mantém a ordem", () => {
  const fila = criarFila(musicas, musicas[2], false);
  expect(ids(fila)).toBe("abcd");
  expect(fila.indice).toBe(2);
});

test("no aleatório, a escolhida toca primeiro e nenhuma se perde", () => {
  const fila = criarFila(musicas, musicas[2], true, () => 0);
  expect(fila.lista[0].id).toBe("c");
  expect(ids(fila).split("").sort().join("")).toBe("abcd");
});

test("desligar o aleatório volta à ordem original sem trocar de música", () => {
  const misturada = criarFila(musicas, musicas[1], true, () => 0);
  const fila = mudarAleatorio(misturada, false);
  expect(ids(fila)).toBe("abcd");
  expect(fila.lista[fila.indice].id).toBe("b");
  expect(mudarAleatorio(FILA_VAZIA, true)).toBe(FILA_VAZIA);
});

test("fim da fila respeita o modo de repetição", () => {
  const ultima = criarFila(musicas, musicas[3], false);
  expect(proximoIndice(ultima, "nao")).toBe(-1);
  expect(proximoIndice(ultima, "todas")).toBe(0);
  expect(proximoIndice({ ...ultima, indice: 0 }, "nao")).toBe(1);
  expect(["nao", "todas", "uma"].map(proximoModo)).toEqual(["todas", "uma", "nao"]);
});

test("formata o tempo", () => {
  expect([0, 65.9, 3661, NaN, Infinity].map(formatarTempo)).toEqual(["0:00", "1:05", "1:01:01", "0:00", "0:00"]);
});
