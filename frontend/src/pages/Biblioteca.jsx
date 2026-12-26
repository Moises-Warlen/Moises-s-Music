import { ListMusic, Play, Plus, Trash2, Upload } from "lucide-react";
import { Cabecalho, Carregando, PrecisaEntrar, Vazio } from "../components/Estados";
import ListaMusicas from "../components/ListaMusicas";
import { contar } from "../lib/formato";

const quantidade = (musicas) => contar(musicas.length, "música", "músicas");

const TocarTodas = ({ musicas, tocarTodas }) =>
  musicas.length > 0 && (
    <button className="botao principal" onClick={() => tocarTodas(musicas)}>
      <Play size={16} fill="currentColor" aria-hidden="true" /> Tocar todas
    </button>
  );

export function MinhasMusicas({ biblioteca, tocarTodas, abrirEnvio }) {
  const { usuario, carregada, musicas, idsOffline } = biblioteca;
  if (!usuario) return <PrecisaEntrar texto="Envie seus áudios e ouça em qualquer aparelho." />;

  const enviar = (
    <button className="botao" onClick={abrirEnvio}>
      <Upload size={16} aria-hidden="true" /> Enviar música
    </button>
  );
  return (
    <>
      <Cabecalho titulo="Minhas músicas" detalhe={carregada && quantidade(musicas)}>
        {enviar}
        <TocarTodas musicas={musicas} tocarTodas={tocarTodas} />
      </Cabecalho>
      {!carregada && <Carregando />}
      {carregada && !musicas.length && <Vazio titulo="Você ainda não enviou músicas" texto="Aceita MP3, WAV, OGG e M4A." />}
      <ListaMusicas musicas={musicas} detalhe={(musica) => idsOffline.has(musica.id) && "Offline"} />
    </>
  );
}

export function Favoritos({ biblioteca, tocarTodas }) {
  const { usuario, carregada, favoritos } = biblioteca;
  if (!usuario) return <PrecisaEntrar texto="Marque músicas com o coração e encontre todas aqui." />;
  return (
    <>
      <Cabecalho titulo="Favoritos" detalhe={carregada && quantidade(favoritos)}>
        <TocarTodas musicas={favoritos} tocarTodas={tocarTodas} />
      </Cabecalho>
      {!carregada && <Carregando />}
      {carregada && !favoritos.length && <Vazio titulo="Nenhum favorito ainda" texto="Toque no coração de uma música para guardar aqui." />}
      <ListaMusicas musicas={favoritos} />
    </>
  );
}

export function Playlists({ biblioteca, abrirNova }) {
  const { usuario, carregada, playlists } = biblioteca;
  if (!usuario) return <PrecisaEntrar texto="Monte listas com músicas suas e do YouTube." />;
  const nomes = Object.keys(playlists);
  return (
    <>
      <Cabecalho titulo="Playlists" detalhe={carregada && contar(nomes.length, "playlist", "playlists")}>
        <button className="botao principal" onClick={abrirNova}>
          <Plus size={16} aria-hidden="true" /> Nova playlist
        </button>
      </Cabecalho>
      {!carregada && <Carregando linhas={3} />}
      {carregada && !nomes.length && <Vazio titulo="Nenhuma playlist ainda" texto="Crie a primeira e adicione músicas pelo menu de cada uma." />}
      <ul className="playlists">
        {nomes.map((nome) => (
          <li key={nome}>
            <a href={`#/playlists/${encodeURIComponent(nome)}`}>
              <span className="capa"><ListMusic size={22} aria-hidden="true" /></span>
              <span className="linha-texto">
                <strong>{nome}</strong>
                <span>{quantidade(playlists[nome])}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Playlist({ nome, biblioteca, tocarTodas, aoExcluir }) {
  const { usuario, carregada, playlists } = biblioteca;
  if (!usuario) return <PrecisaEntrar texto="Monte listas com músicas suas e do YouTube." />;
  if (!carregada) return <Carregando />;
  const musicas = playlists[nome];
  if (!musicas) return <Vazio titulo="Esta playlist não existe mais"><a className="botao" href="#/playlists">Ver playlists</a></Vazio>;
  return (
    <>
      <a className="voltar" href="#/playlists">Playlists</a>
      <Cabecalho titulo={nome} detalhe={quantidade(musicas)}>
        <button className="botao" onClick={() => aoExcluir(nome)}>
          <Trash2 size={16} aria-hidden="true" /> Excluir
        </button>
        <TocarTodas musicas={musicas} tocarTodas={tocarTodas} />
      </Cabecalho>
      {!musicas.length && <Vazio titulo="Playlist vazia" texto="Abra as opções de uma música e escolha Adicionar à playlist." />}
      <ListaMusicas musicas={musicas} playlist={nome} />
    </>
  );
}

export function Offline({ biblioteca, tocarTodas }) {
  const { offline } = biblioteca;
  return (
    <>
      <Cabecalho titulo="Offline" detalhe="Músicas guardadas neste navegador">
        <TocarTodas musicas={offline} tocarTodas={tocarTodas} />
      </Cabecalho>
      {!offline.length && (
        <Vazio titulo="Nada guardado ainda" texto="Em Minhas músicas, abra as opções e escolha Guardar offline. Vídeos do YouTube só tocam com internet." />
      )}
      <ListaMusicas musicas={offline} />
    </>
  );
}
