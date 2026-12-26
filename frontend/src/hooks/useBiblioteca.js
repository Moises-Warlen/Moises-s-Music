import { useCallback, useEffect, useMemo, useState } from "react";
import { api, apiNoMesmoEndereco } from "../lib/api";
import { guardarOffline, listarOffline, removerOffline } from "../lib/offline";

const CHAVE_USUARIO = "usuario";
const VAZIA = { musicas: [], favoritos: [], playlists: {} };

function usuarioGuardado() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_USUARIO));
  } catch {
    return null;
  }
}

const guardarUsuario = (usuario) =>
  usuario
    ? localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario))
    : localStorage.removeItem(CHAVE_USUARIO);

// Conta do usuário e tudo o que pertence a ela.
export function useBiblioteca({ avisar, conectado }) {
  const [usuario, setUsuario] = useState(usuarioGuardado);
  const [loginLigado, setLoginLigado] = useState(!apiNoMesmoEndereco);
  const [situacao, setSituacao] = useState("verificando");
  const [dados, setDados] = useState(VAZIA);
  const [carregada, setCarregada] = useState(false);
  const [offline, setOffline] = useState([]);
  const [baixando, setBaixando] = useState(() => new Set());

  const idsOffline = useMemo(() => new Set(offline.map((musica) => musica.id)), [offline]);
  const idsFavoritos = useMemo(() => new Set(dados.favoritos.map((musica) => musica.id)), [dados.favoritos]);
  const email = usuario?.email;

  const esquecerUsuario = useCallback(() => {
    guardarUsuario(null);
    setUsuario(null);
    setDados(VAZIA);
    setCarregada(false);
  }, []);

  useEffect(() => {
    if (!conectado) return;
    let ativo = true;
    api
      .conta()
      .then(({ user: conta, login = true }) => {
        if (!ativo) return;
        setLoginLigado(login);
        if (conta) {
          guardarUsuario(conta);
          setUsuario(conta);
        } else esquecerUsuario();
        setSituacao("pronta");
      })
      .catch(() => ativo && setSituacao("sem-resposta"));
    return () => {
      ativo = false;
    };
  }, [conectado, esquecerUsuario]);

  useEffect(() => {
    if (!email || !conectado || situacao !== "pronta") return;
    let ativo = true;
    Promise.all([api.musicas(), api.favoritos(), api.playlists()])
      .then(([musicas, favoritos, playlists]) => {
        if (!ativo) return;
        setDados({ musicas, favoritos, playlists });
        setCarregada(true);
      })
      .catch((erro) => ativo && avisar(erro.message));
    return () => {
      ativo = false;
    };
  }, [email, conectado, situacao, avisar]);

  useEffect(() => {
    let ativo = true;
    listarOffline(email)
      .then((itens) => ativo && setOffline(itens))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [email]);

  // Executa uma mudança no servidor e devolve se deu certo.
  const executar = async (acao, mensagem) => {
    if (!conectado) {
      avisar("Você está sem internet");
      return false;
    }
    try {
      await acao();
      if (mensagem) avisar(mensagem);
      return true;
    } catch (erro) {
      if (erro.status === 401) {
        esquecerUsuario();
        avisar("Seu login venceu. Entre de novo para continuar");
      } else avisar(erro.message);
      return false;
    }
  };

  const mudar = (parte) => setDados((anteriores) => ({ ...anteriores, ...parte(anteriores) }));
  const recarregarListas = async () => {
    const [favoritos, playlists] = await Promise.all([api.favoritos(), api.playlists()]);
    mudar(() => ({ favoritos, playlists }));
  };

  const retirarOffline = async (id) => {
    await removerOffline(id);
    setOffline(await listarOffline(email));
  };

  return {
    ...dados,
    usuario,
    comConta: loginLigado || Boolean(usuario),
    situacao,
    carregada,
    offline,
    idsOffline,
    idsFavoritos,
    baixando,

    sair: () =>
      executar(async () => {
        await api.sair();
        esquecerUsuario();
      }),

    alternarFavorito: (musica) =>
      executar(
        async () => {
          const favoritos = idsFavoritos.has(musica.id)
            ? await api.removerFavorito(musica.id)
            : await api.adicionarFavorito(musica);
          mudar(() => ({ favoritos }));
        },
        idsFavoritos.has(musica.id) ? "Removida dos favoritos" : "Adicionada aos favoritos"
      ),

    enviarMusica: (envio) =>
      executar(async () => {
        const { musica } = await api.enviarMusica(envio);
        mudar(({ musicas }) => ({ musicas: [musica, ...musicas] }));
      }, "Música enviada"),

    editarMusica: (id, novosDados) =>
      executar(async () => {
        const { musica } = await api.editarMusica(id, novosDados);
        mudar(({ musicas }) => ({ musicas: musicas.map((m) => (m.id === id ? musica : m)) }));
        await recarregarListas();
      }, "Música atualizada"),

    excluirMusica: (id) =>
      executar(async () => {
        await api.excluirMusica(id);
        mudar(({ musicas }) => ({ musicas: musicas.filter((m) => m.id !== id) }));
        await Promise.all([recarregarListas(), retirarOffline(id)]);
      }, "Música excluída"),

    criarPlaylist: (nome) =>
      executar(async () => {
        await api.criarPlaylist(nome);
        mudar(({ playlists }) => ({ playlists: { ...playlists, [nome]: playlists[nome] || [] } }));
      }, `Playlist "${nome}" criada`),

    excluirPlaylist: (nome) =>
      executar(async () => {
        await api.excluirPlaylist(nome);
        mudar(({ playlists }) => {
          const restantes = { ...playlists };
          delete restantes[nome];
          return { playlists: restantes };
        });
      }, "Playlist excluída"),

    adicionarNaPlaylist: (nome, musica) =>
      executar(async () => {
        await api.adicionarNaPlaylist(nome, musica);
        await recarregarListas();
      }, `Adicionada em "${nome}"`),

    removerDaPlaylist: (nome, id) =>
      executar(async () => {
        await api.removerDaPlaylist(nome, id);
        mudar(({ playlists }) => ({
          playlists: { ...playlists, [nome]: playlists[nome].filter((m) => m.id !== id) }
        }));
      }, "Removida da playlist"),

    async guardarOffline(musica) {
      setBaixando((ids) => new Set(ids).add(musica.id));
      try {
        await guardarOffline(musica, email);
        setOffline(await listarOffline(email));
        avisar("Disponível offline neste aparelho");
      } catch {
        avisar("Não foi possível guardar esta música");
      } finally {
        setBaixando((ids) => {
          const restantes = new Set(ids);
          restantes.delete(musica.id);
          return restantes;
        });
      }
    },

    async removerOffline(id) {
      await retirarOffline(id);
      avisar("Cópia offline removida");
    }
  };
}
