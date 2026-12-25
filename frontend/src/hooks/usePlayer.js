import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { FILA_VAZIA, criarFila, mudarAleatorio, proximoIndice, proximoModo } from "../lib/fila";
import { buscarOffline } from "../lib/offline";

const YOUTUBE = { terminou: 0, tocando: 1, pausado: 2, carregando: 3 };
const FALHAS_SEGUIDAS = 3;

const lerVolume = () => {
  const guardado = Number(localStorage.getItem("volume") ?? 70);
  return guardado >= 0 && guardado <= 100 ? guardado : 70;
};

export function usePlayer({ avisar, idsOffline, conectado }) {
  const [fila, setFila] = useState(FILA_VAZIA);
  const [execucao, setExecucao] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [tempo, setTempo] = useState(0);
  const [duracao, setDuracao] = useState(0);
  const [volume, setVolume] = useState(lerVolume);
  const [repetir, setRepetir] = useState("nao");
  const [aleatorio, setAleatorio] = useState(false);

  const audio = useRef(null);
  const youtube = useRef(null);
  const falhas = useRef(0);

  const atual = fila.lista[fila.indice] || null;
  const ehYoutube = atual?.fonte === "youtube";

  const iniciar = (novaFila) => {
    setFila(novaFila);
    // Muda a cada pedido, para recomeçar mesmo quando a música é a mesma.
    setExecucao((numero) => numero + 1);
    setTempo(0);
    setDuracao(0);
    setTocando(false);
    setCarregando(novaFila.indice >= 0);
  };

  const parar = () => {
    falhas.current = 0;
    iniciar(FILA_VAZIA);
  };

  const tocar = (musicas, escolhida) => {
    if (!musicas.length) return;
    falhas.current = 0;
    iniciar(criarFila(musicas, escolhida, aleatorio));
  };

  const irParaIndice = (indice) => iniciar({ ...fila, indice });

  const avancar = () => {
    const indice = proximoIndice(fila, repetir);
    if (indice >= 0) return irParaIndice(indice);
    setTocando(false);
    setCarregando(false);
    avisar("Fim da fila");
  };

  const posicionar = (segundos) => {
    setTempo(segundos);
    if (ehYoutube) youtube.current?.seekTo(segundos, true);
    else audio.current.currentTime = segundos;
  };

  const voltar = () => {
    // Como nos players comuns, voltar no meio da música recomeça a mesma.
    if (tempo > 3 || fila.indice === 0) return posicionar(0);
    irParaIndice(fila.indice - 1);
  };

  const alternar = () => {
    if (!atual) return;
    if (ehYoutube) {
      if (tocando) youtube.current?.pauseVideo();
      else youtube.current?.playVideo();
    } else if (tocando) audio.current.pause();
    else audio.current.play().catch(() => avisar("Não foi possível tocar esta música"));
  };

  const terminar = () => {
    setTocando(false);
    if (repetir !== "uma") return avancar();
    posicionar(0);
    if (ehYoutube) youtube.current?.playVideo();
    else audio.current.play().catch(() => {});
  };

  const comecou = () => {
    falhas.current = 0;
    setTocando(true);
    setCarregando(false);
  };

  // Pula a música com problema, mas para depois de algumas falhas seguidas.
  const falhar = (motivo) => {
    falhas.current += 1;
    const temProxima = proximoIndice(fila, "nao") >= 0;
    if (temProxima && falhas.current < FALHAS_SEGUIDAS) {
      avisar(`${motivo}. Passando para a próxima`);
      return avancar();
    }
    setCarregando(false);
    setTocando(false);
    avisar(motivo);
  };

  const aoTerminar = useEffectEvent(terminar);
  const aoComecar = useEffectEvent(comecou);
  const aoFalhar = useEffectEvent(falhar);

  useEffect(() => {
    const elemento = audio.current;
    const ouvintes = {
      ended: () => aoTerminar(),
      playing: () => aoComecar(),
      pause: () => setTocando(false),
      waiting: () => setCarregando(true),
      timeupdate: () => setTempo(elemento.currentTime),
      durationchange: () => setDuracao(Number.isFinite(elemento.duration) ? elemento.duration : 0),
      error: () => elemento.getAttribute("src") && aoFalhar("Não foi possível tocar esta música")
    };
    Object.entries(ouvintes).forEach(([evento, funcao]) => elemento.addEventListener(evento, funcao));
    return () => {
      Object.entries(ouvintes).forEach(([evento, funcao]) => elemento.removeEventListener(evento, funcao));
      elemento.pause();
    };
  }, []);

  const carregarAudio = useEffectEvent((musica, controle) => {
    const comecar = (endereco) => {
      if (controle.cancelado) return;
      audio.current.src = endereco;
      audio.current.play().catch((erro) => {
        // O navegador pode exigir um toque do usuário antes do primeiro som.
        if (!controle.cancelado && erro.name === "NotAllowedError") setCarregando(false);
      });
    };

    if (!idsOffline.has(musica.id)) {
      if (conectado && musica.url) comecar(musica.url);
      else aoFalhar("Esta música não está disponível offline");
      return;
    }

    buscarOffline(musica.id)
      .then((blob) => {
        if (controle.cancelado) return;
        controle.endereco = blob ? URL.createObjectURL(blob) : musica.url;
        comecar(controle.endereco);
      })
      .catch(() => !controle.cancelado && aoFalhar("Não foi possível abrir a cópia offline"));
  });

  useEffect(() => {
    if (!atual || ehYoutube) return;
    const elemento = audio.current;
    const controle = { cancelado: false };
    carregarAudio(atual, controle);
    return () => {
      controle.cancelado = true;
      elemento.pause();
      elemento.removeAttribute("src");
      elemento.load();
      if (controle.endereco?.startsWith("blob:")) URL.revokeObjectURL(controle.endereco);
    };
  }, [atual, ehYoutube, execucao]);

  useEffect(() => {
    audio.current.volume = volume / 100;
    youtube.current?.setVolume(volume);
    localStorage.setItem("volume", String(volume));
  }, [volume]);

  // O player do YouTube não avisa o progresso, então ele é consultado.
  useEffect(() => {
    if (!ehYoutube || !tocando) return;
    const relogio = setInterval(() => {
      setTempo(youtube.current?.getCurrentTime?.() || 0);
      setDuracao(youtube.current?.getDuration?.() || 0);
    }, 500);
    return () => clearInterval(relogio);
  }, [ehYoutube, tocando]);

  const comando = useEffectEvent((nome) => ({ alternar, avancar, voltar })[nome]());

  // Botões do fone de ouvido e da tela bloqueada.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !atual) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: atual.titulo,
      artist: atual.artista,
      artwork: atual.capa ? [{ src: atual.capa }] : []
    });
    const acoes = { play: "alternar", pause: "alternar", nexttrack: "avancar", previoustrack: "voltar" };
    Object.entries(acoes).forEach(([acao, nome]) =>
      navigator.mediaSession.setActionHandler(acao, () => comando(nome))
    );
  }, [atual]);

  const registrarAudio = useCallback((elemento) => {
    audio.current = elemento;
  }, []);

  const registrarYoutube = useCallback((instancia) => {
    youtube.current = instancia;
  }, []);

  const eventosYoutube = {
    onReady: ({ target }) => {
      registrarYoutube(target);
      target.setVolume(volume);
      target.playVideo();
      setCarregando(false);
    },
    onStateChange: ({ data }) => {
      if (data === YOUTUBE.tocando) comecou();
      else if (data === YOUTUBE.pausado) setTocando(false);
      else if (data === YOUTUBE.carregando) setCarregando(true);
      else if (data === YOUTUBE.terminou) terminar();
    },
    onError: () => falhar("Este vídeo não pode tocar fora do YouTube")
  };

  return {
    atual,
    execucao,
    ehYoutube,
    tocando,
    carregando,
    tempo,
    duracao,
    volume,
    repetir,
    aleatorio,
    eventosYoutube,
    registrarAudio,
    registrarYoutube,
    tocar,
    parar,
    alternar,
    avancar,
    voltar,
    posicionar,
    setVolume,
    mudarRepetir: () => setRepetir(proximoModo(repetir)),
    mudarAleatorio: () => {
      setAleatorio(!aleatorio);
      setFila(mudarAleatorio(fila, !aleatorio));
    }
  };
}
