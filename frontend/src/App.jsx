import { useCallback, useEffect, useRef, useState } from "react";
import { Download, DownloadCloud, Flame, Heart, Home, ListMusic, ListPlus, ListX, LogOut, Music, Pencil, Search, Trash2, WifiOff } from "lucide-react";
import { EditarMusica, EnviarMusica, EscolherPlaylist, Confirmar, NovaPlaylist } from "./components/Dialogos";
import { BotaoEntrar } from "./components/Estados";
import { AcoesDaLista } from "./components/contexto";
import Player, { Video } from "./components/Player";
import { irPara, useConexao, usePagina } from "./hooks/navegador";
import { useBiblioteca } from "./hooks/useBiblioteca";
import { useBusca, useEmAlta } from "./hooks/useDescobertas";
import { usePlayer } from "./hooks/usePlayer";
import { Busca, EmAlta, Inicio } from "./pages/Inicio";
import { Favoritos, MinhasMusicas, Offline, Playlist, Playlists } from "./pages/Biblioteca";

const PAGINAS = [
  { id: "inicio", nome: "Início", Icone: Home },
  { id: "em-alta", nome: "Em alta", Icone: Flame },
  { id: "musicas", nome: "Músicas", Icone: Music, daConta: true },
  { id: "favoritos", nome: "Favoritos", Icone: Heart, daConta: true },
  { id: "playlists", nome: "Playlists", Icone: ListMusic, daConta: true },
  { id: "offline", nome: "Offline", Icone: Download, daConta: true }
];

function decodificarNome(nome) {
  try {
    return decodeURIComponent(nome);
  } catch {
    return nome;
  }
}

function useAviso() {
  const [aviso, setAviso] = useState(null);
  const relogio = useRef(null);
  const avisar = useCallback((texto) => {
    clearTimeout(relogio.current);
    setAviso(texto);
    relogio.current = setTimeout(() => setAviso(null), 4000);
  }, []);
  return [aviso, avisar];
}

// Fica verdadeiro quando a espera passa de alguns segundos.
function useDemora(esperando) {
  const [demorando, setDemorando] = useState(false);
  useEffect(() => {
    if (!esperando) return;
    const relogio = setTimeout(() => setDemorando(true), 3000);
    return () => {
      clearTimeout(relogio);
      setDemorando(false);
    };
  }, [esperando]);
  return demorando;
}

export default function App() {
  const [aviso, avisar] = useAviso();
  const [dialogo, setDialogo] = useState(null);
  const conectado = useConexao();
  const pagina = usePagina();
  const biblioteca = useBiblioteca({ avisar, conectado });
  const emAlta = useEmAlta(conectado);
  const busca = useBusca();
  const { registrarAudio, ...player } = usePlayer({ avisar, conectado, idsOffline: biblioteca.idsOffline });
  const demorando = useDemora(conectado && emAlta.situacao === "carregando");

  const { usuario, comConta } = biblioteca;
  const visiveis = PAGINAS.filter(({ id, daConta }) => comConta || !daConta || (id === "offline" && biblioteca.offline.length > 0));

  // O login com Google volta para cá com ?login=erro quando não dá certo.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("login") !== "erro") return;
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    const relogio = setTimeout(() => avisar("O login com Google não foi concluído. Tente de novo"), 0);
    return () => clearTimeout(relogio);
  }, [avisar]);

  const fecharDialogo = () => setDialogo(null);
  const tocarTodas = (musicas) => player.tocar(musicas);

  const comLogin = (acao) => (usuario ? acao() : avisar("Entre com o Google para usar esta função"));
  const favoritar = (musica) => comLogin(() => biblioteca.alternarFavorito(musica));

  const opcoesDe = (musica, playlist) => {
    const enviada = biblioteca.musicas.find((m) => m.id === musica.id);
    const guardada = biblioteca.idsOffline.has(musica.id);
    return [
      { texto: "Adicionar à playlist", Icone: ListPlus, acao: () => comLogin(() => setDialogo({ tipo: "escolher", musica })) },
      playlist && { texto: "Remover da playlist", Icone: ListX, acao: () => biblioteca.removerDaPlaylist(playlist, musica.id) },
      enviada && !guardada && {
        texto: biblioteca.baixando.has(musica.id) ? "Guardando..." : "Guardar offline",
        Icone: DownloadCloud,
        acao: () => !biblioteca.baixando.has(musica.id) && biblioteca.guardarOffline(enviada)
      },
      guardada && { texto: "Remover cópia offline", Icone: ListX, acao: () => biblioteca.removerOffline(musica.id) },
      enviada && { texto: "Editar", Icone: Pencil, acao: () => setDialogo({ tipo: "editar", musica: enviada }) },
      enviada && { texto: "Excluir", Icone: Trash2, perigo: true, acao: () => setDialogo({ tipo: "excluir-musica", musica: enviada }) }
    ].filter(Boolean);
  };

  const [pedida, parametro] = pagina.split("/");
  const secao = pedida === "busca" || visiveis.some(({ id }) => id === pedida) ? pedida : "inicio";
  const paginas = {
    inicio: () => (
      <Inicio emAlta={emAlta} conectado={conectado} demorando={demorando} usuario={usuario} comConta={comConta} musicas={biblioteca.musicas} tocarTodas={tocarTodas} />
    ),
    "em-alta": () => <EmAlta emAlta={emAlta} conectado={conectado} demorando={demorando} tocarTodas={tocarTodas} />,
    busca: () => <Busca busca={busca} />,
    musicas: () => <MinhasMusicas biblioteca={biblioteca} tocarTodas={tocarTodas} abrirEnvio={() => setDialogo({ tipo: "enviar" })} />,
    favoritos: () => <Favoritos biblioteca={biblioteca} tocarTodas={tocarTodas} />,
    playlists: () =>
      parametro ? (
        <Playlist
          nome={decodificarNome(parametro)}
          biblioteca={biblioteca}
          tocarTodas={tocarTodas}
          aoExcluir={(nome) => setDialogo({ tipo: "excluir-playlist", nome })}
        />
      ) : (
        <Playlists biblioteca={biblioteca} abrirNova={() => setDialogo({ tipo: "nova-playlist" })} />
      ),
    offline: () => <Offline biblioteca={biblioteca} tocarTodas={tocarTodas} />
  };

  const pesquisar = (evento) => {
    evento.preventDefault();
    const termo = new FormData(evento.currentTarget).get("termo").trim();
    if (!termo) return;
    if (!conectado) return avisar("A busca precisa de internet");
    busca.buscar(termo);
    irPara("busca");
  };

  const excluirMusica = async ({ id }) => {
    const deuCerto = await biblioteca.excluirMusica(id);
    if (deuCerto && player.atual?.id === id) player.parar();
    return deuCerto;
  };

  const excluirPlaylist = async (nome) => {
    const deuCerto = await biblioteca.excluirPlaylist(nome);
    if (deuCerto) irPara("playlists");
    return deuCerto;
  };

  const sair = async () => {
    if (await biblioteca.sair()) player.parar();
  };

  const classes = ["app", player.atual && "com-player", player.ehYoutube && "com-video"].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      <nav className="menu" aria-label="Principal">
        <a className="marca" href="#/inicio">
          <img src="/favicon.svg" alt="" /> <span>Player de Música</span>
        </a>
        {visiveis.map(({ id, nome, Icone }) => (
          <a key={id} className="menu-item" href={`#/${id}`} aria-current={secao === id ? "page" : undefined}>
            <Icone size={20} aria-hidden="true" /> <span>{nome}</span>
          </a>
        ))}
      </nav>

      <div className="topo">
        <form className="busca" role="search" onSubmit={pesquisar}>
          <Search size={18} aria-hidden="true" />
          <input name="termo" type="search" aria-label="Buscar no YouTube" placeholder="Buscar música ou artista no YouTube" maxLength={100} />
          <button className="botao">Buscar</button>
        </form>
        {usuario ? (
          <div className="conta">
            {usuario.foto && <img src={usuario.foto} alt="" referrerPolicy="no-referrer" />}
            <span>{usuario.nome}</span>
            <button className="icone" aria-label="Sair da conta" onClick={sair}>
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          comConta && <BotaoEntrar curto />
        )}
      </div>

      <main>
        {!conectado && (
          <p className="faixa">
            <WifiOff size={16} aria-hidden="true" /> Sem internet. Só as músicas guardadas em Offline tocam agora.
          </p>
        )}
        <AcoesDaLista value={{ player, idsFavoritos: biblioteca.idsFavoritos, favoritar, opcoesDe, comConta }}>
          {paginas[secao]()}
        </AcoesDaLista>
      </main>

      <audio ref={registrarAudio} />
      <Video player={player} />
      <Player
        player={player}
        favorita={biblioteca.idsFavoritos.has(player.atual?.id)}
        aoFavoritar={comConta && (() => favoritar(player.atual))}
      />

      {dialogo?.tipo === "enviar" && <EnviarMusica aoFechar={fecharDialogo} aoEnviar={biblioteca.enviarMusica} />}
      {dialogo?.tipo === "editar" && (
        <EditarMusica
          musica={dialogo.musica}
          aoFechar={fecharDialogo}
          aoSalvar={(dados) => biblioteca.editarMusica(dialogo.musica.id, dados)}
        />
      )}
      {dialogo?.tipo === "nova-playlist" && (
        <NovaPlaylist
          aoFechar={fecharDialogo}
          aoCriar={async (nome) => {
            const criou = await biblioteca.criarPlaylist(nome);
            return criou && dialogo.musica ? biblioteca.adicionarNaPlaylist(nome, dialogo.musica) : criou;
          }}
        />
      )}
      {dialogo?.tipo === "escolher" && (
        <EscolherPlaylist
          musica={dialogo.musica}
          playlists={biblioteca.playlists}
          aoFechar={fecharDialogo}
          aoEscolher={(nome) => biblioteca.adicionarNaPlaylist(nome, dialogo.musica)}
          aoCriar={() => setDialogo({ tipo: "nova-playlist", musica: dialogo.musica })}
        />
      )}
      {dialogo?.tipo === "excluir-musica" && (
        <Confirmar
          titulo="Excluir música"
          texto={`"${dialogo.musica.titulo}" sai da sua conta, das playlists e dos favoritos. Isso não pode ser desfeito.`}
          confirmar="Excluir"
          aoFechar={fecharDialogo}
          aoConfirmar={() => excluirMusica(dialogo.musica)}
        />
      )}
      {dialogo?.tipo === "excluir-playlist" && (
        <Confirmar
          titulo="Excluir playlist"
          texto={`A playlist "${dialogo.nome}" será apagada. As músicas continuam na sua conta.`}
          confirmar="Excluir"
          aoFechar={fecharDialogo}
          aoConfirmar={() => excluirPlaylist(dialogo.nome)}
        />
      )}

      <div className="aviso" role="status">
        {aviso && <span>{aviso}</span>}
      </div>
    </div>
  );
}
