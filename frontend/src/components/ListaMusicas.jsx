import { useContext } from "react";
import { Heart, Pause, Play } from "lucide-react";
import Capa from "./Capa";
import Opcoes from "./Opcoes";
import { AcoesDaLista } from "./contexto";

function Linha({ musica, numero, ativa, tocando, detalhe, favorita, aoTocar, aoFavoritar, opcoes }) {
  return (
    <li className={ativa ? "linha ativa" : "linha"}>
      <button className="linha-tocar" onClick={aoTocar} aria-label={`${ativa && tocando ? "Pausar" : "Tocar"} ${musica.titulo}`}>
        {numero && <span className="linha-numero">{numero}</span>}
        <span className="linha-capa">
          <Capa musica={musica} />
          <span className="linha-simbolo">{ativa && tocando ? <Pause size={18} /> : <Play size={18} />}</span>
        </span>
        <span className="linha-texto">
          <strong title={musica.titulo}>{musica.titulo}</strong>
          <span>{musica.artista}</span>
        </span>
        {detalhe && <span className="linha-detalhe">{detalhe}</span>}
      </button>
      {aoFavoritar && (
        <button
          className={favorita ? "icone marcado" : "icone"}
          aria-pressed={favorita}
          aria-label={`Favoritar ${musica.titulo}`}
          onClick={aoFavoritar}
        >
          <Heart size={18} fill={favorita ? "currentColor" : "none"} />
        </button>
      )}
      {opcoes && <Opcoes titulo={musica.titulo} itens={opcoes} />}
    </li>
  );
}

export default function ListaMusicas({ musicas, detalhe, numerada, playlist }) {
  const { player, idsFavoritos, favoritar, opcoesDe, comConta } = useContext(AcoesDaLista);
  return (
    <ul className="lista">
      {musicas.map((musica, indice) => {
        const ativa = player.atual?.id === musica.id;
        return (
          <Linha
            key={musica.id}
            musica={musica}
            numero={numerada && indice + 1}
            ativa={ativa}
            tocando={player.tocando}
            detalhe={detalhe?.(musica)}
            favorita={idsFavoritos.has(musica.id)}
            aoTocar={() => (ativa ? player.alternar() : player.tocar(musicas, musica))}
            aoFavoritar={comConta && (() => favoritar(musica))}
            opcoes={comConta && opcoesDe(musica, playlist)}
          />
        );
      })}
    </ul>
  );
}
