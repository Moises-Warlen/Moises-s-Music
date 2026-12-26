import YouTube from "react-youtube";
import { useEffect } from "react";
import { Heart, Loader2, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import Capa from "./Capa";
import { formatarTempo } from "../lib/formato";

const NOMES_REPETIR = { nao: "desligada", todas: "todas", uma: "uma música" };

function VideoYoutube({ videoId, eventos, registrar }) {
  useEffect(() => () => registrar(null), [registrar]);
  return (
    <YouTube
      videoId={videoId}
      className="video-quadro"
      opts={{ width: "100%", height: "100%", playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: window.location.origin } }}
      {...eventos}
    />
  );
}

// As regras do YouTube pedem o vídeo visível, com pelo menos 200 x 200 pixels.
export function Video({ player }) {
  if (!player.ehYoutube) return null;
  return (
    <section className="video" aria-label="Vídeo do YouTube">
      <VideoYoutube
        key={`${player.atual.videoId}-${player.execucao}`}
        videoId={player.atual.videoId}
        eventos={player.eventosYoutube}
        registrar={player.registrarYoutube}
      />
    </section>
  );
}

export default function Player({ player, favorita, aoFavoritar }) {
  const { atual, tocando, carregando, tempo, duracao, volume, repetir, aleatorio } = player;
  if (!atual) return null;

  return (
    <section className="player" aria-label="Player">
      <div className="player-musica">
        <Capa musica={atual} />
        <div className="linha-texto">
          <strong title={atual.titulo}>{atual.titulo}</strong>
          <span>{atual.artista}</span>
        </div>
        {aoFavoritar && (
          <button className={favorita ? "icone marcado" : "icone"} aria-pressed={favorita} aria-label="Favoritar a música atual" onClick={aoFavoritar}>
            <Heart size={18} fill={favorita ? "currentColor" : "none"} />
          </button>
        )}
      </div>

      <div className="player-controles">
        <button className={aleatorio ? "icone marcado" : "icone"} aria-pressed={aleatorio} aria-label="Ordem aleatória" onClick={player.mudarAleatorio}>
          <Shuffle size={18} />
        </button>
        <button className="icone" aria-label="Anterior" onClick={player.voltar}>
          <SkipBack size={20} fill="currentColor" />
        </button>
        <button className="tocar" aria-label={tocando ? "Pausar" : "Tocar"} aria-busy={carregando} onClick={player.alternar}>
          {carregando ? <Loader2 className="girando" size={22} /> : tocando ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
        </button>
        <button className="icone" aria-label="Próxima" onClick={player.avancar}>
          <SkipForward size={20} fill="currentColor" />
        </button>
        <button className={repetir === "nao" ? "icone" : "icone marcado"} aria-label={`Repetição: ${NOMES_REPETIR[repetir]}`} title={`Repetição: ${NOMES_REPETIR[repetir]}`} onClick={player.mudarRepetir}>
          {repetir === "uma" ? <Repeat1 size={18} /> : <Repeat size={18} />}
        </button>
      </div>

      <div className="player-progresso">
        <span>{formatarTempo(tempo)}</span>
        <input
          type="range"
          aria-label="Posição da música"
          aria-valuetext={`${formatarTempo(tempo)} de ${formatarTempo(duracao)}`}
          min="0"
          max={duracao || 1}
          step="1"
          value={Math.min(tempo, duracao || 1)}
          disabled={!duracao}
          style={{ "--parte": `${duracao ? (tempo / duracao) * 100 : 0}%` }}
          onChange={(evento) => player.posicionar(Number(evento.target.value))}
        />
        <span>{formatarTempo(duracao)}</span>
      </div>

      <div className="player-volume">
        <button className="icone" aria-label={volume ? "Silenciar" : "Ligar o som"} onClick={() => player.setVolume(volume ? 0 : 70)}>
          {volume ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <input type="range" aria-label="Volume" min="0" max="100" value={volume} style={{ "--parte": `${volume}%` }} onChange={(evento) => player.setVolume(Number(evento.target.value))} />
        <button className="icone" aria-label="Fechar o player" onClick={player.parar}>
          <X size={18} />
        </button>
      </div>
    </section>
  );
}
