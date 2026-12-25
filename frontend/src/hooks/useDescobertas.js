import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

const BUSCA_VAZIA = { termo: "", resultados: [], proxima: null, situacao: "vazia", erro: "" };

export function useEmAlta(conectado) {
  const [emAlta, setEmAlta] = useState({ musicas: [], artistas: [], situacao: "carregando", erro: "" });
  const [tentativa, setTentativa] = useState(0);
  const pronta = emAlta.situacao === "pronta";

  useEffect(() => {
    if (!conectado || pronta) return;
    let ativo = true;
    Promise.all([api.musicasEmAlta(), api.artistasEmAlta()])
      .then(([musicas, artistas]) => ativo && setEmAlta({ musicas, artistas, situacao: "pronta", erro: "" }))
      .catch((erro) => ativo && setEmAlta((e) => ({ ...e, situacao: "erro", erro: erro.message })));
    return () => {
      ativo = false;
    };
  }, [conectado, pronta, tentativa]);

  const tentarDeNovo = () => {
    setEmAlta((e) => ({ ...e, situacao: "carregando" }));
    setTentativa((n) => n + 1);
  };

  return { ...emAlta, tentarDeNovo };
}

export function useBusca() {
  const [busca, setBusca] = useState(BUSCA_VAZIA);

  const buscar = useCallback(async (termo) => {
    setBusca({ ...BUSCA_VAZIA, termo, situacao: "carregando" });
    // Ignora a resposta se outra busca começou nesse meio-tempo.
    const seForAtual = (mudanca) => setBusca((b) => (b.termo === termo ? { ...b, ...mudanca } : b));
    try {
      const { dados, nextPageToken } = await api.buscar(termo);
      seForAtual({ resultados: dados, proxima: nextPageToken, situacao: "pronta" });
    } catch (erro) {
      seForAtual({ situacao: "erro", erro: erro.message });
    }
  }, []);

  const buscarMais = async () => {
    const { termo, proxima } = busca;
    setBusca((b) => ({ ...b, situacao: "carregando-mais" }));
    try {
      const { dados, nextPageToken } = await api.buscar(termo, proxima);
      setBusca((b) => {
        if (b.termo !== termo) return b;
        const conhecidos = new Set(b.resultados.map((m) => m.id));
        const novos = dados.filter((m) => !conhecidos.has(m.id));
        return { ...b, resultados: [...b.resultados, ...novos], proxima: nextPageToken, situacao: "pronta" };
      });
    } catch (erro) {
      setBusca((b) => (b.termo === termo ? { ...b, situacao: "pronta", erro: erro.message } : b));
    }
  };

  return { ...busca, buscar, buscarMais };
}
