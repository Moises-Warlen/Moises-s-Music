import { useSyncExternalStore } from "react";

const ouvir = (...eventos) => (avisar) => {
  eventos.forEach((evento) => window.addEventListener(evento, avisar));
  return () => eventos.forEach((evento) => window.removeEventListener(evento, avisar));
};

const ouvirConexao = ouvir("online", "offline");
export const useConexao = () => useSyncExternalStore(ouvirConexao, () => navigator.onLine);

// A página atual fica no endereço, para o botão voltar do navegador funcionar.
const ouvirEndereco = ouvir("hashchange");
export const usePagina = () =>
  useSyncExternalStore(ouvirEndereco, () => window.location.hash.replace(/^#\/?/, "") || "inicio");

export const irPara = (pagina) => {
  window.location.hash = `/${pagina}`;
};
