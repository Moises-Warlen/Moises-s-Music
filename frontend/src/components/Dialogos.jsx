import { useEffect, useRef, useState } from "react";
import { ListPlus, Plus } from "lucide-react";
import { contar } from "../lib/formato";

function Dialogo({ titulo, aoFechar, children }) {
  const caixa = useRef(null);

  useEffect(() => {
    const dialogo = caixa.current;
    if (!dialogo.open) dialogo.showModal();
  }, []);

  return (
    <dialog ref={caixa} aria-label={titulo} onClose={aoFechar} onClick={(evento) => evento.target === caixa.current && caixa.current.close()}>
      <div className="dialogo">
        <h2>{titulo}</h2>
        {children}
      </div>
    </dialog>
  );
}

function Formulario({ titulo, confirmar, enviando = "Salvando...", perigo, aoConfirmar, aoFechar, children }) {
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (evento) => {
    evento.preventDefault();
    const campos = Object.fromEntries(new FormData(evento.currentTarget));
    setOcupado(true);
    const deuCerto = await aoConfirmar(campos);
    if (deuCerto) aoFechar();
    else setOcupado(false);
  };

  return (
    <Dialogo titulo={titulo} aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        {children}
        <div className="dialogo-botoes">
          <button type="button" className="botao" onClick={aoFechar}>
            Cancelar
          </button>
          <button className={perigo ? "botao perigo" : "botao principal"} disabled={ocupado}>
            {ocupado ? enviando : confirmar}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}

export function EnviarMusica({ aoFechar, aoEnviar }) {
  return (
    <Formulario titulo="Enviar música" confirmar="Enviar" enviando="Enviando..." aoConfirmar={aoEnviar} aoFechar={aoFechar}>
      <label>
        Arquivo de áudio
        <input type="file" name="arquivo" accept=".mp3,.wav,.ogg,.m4a" required />
      </label>
      <label>
        Título
        <input name="titulo" maxLength={200} placeholder="Se ficar vazio, uso o nome do arquivo" />
      </label>
      <label>
        Artista
        <input name="artista" maxLength={200} />
      </label>
      <p className="ajuda">MP3, WAV, OGG ou M4A, até 50 MB. Envie só áudios seus ou com permissão de uso.</p>
    </Formulario>
  );
}

export function EditarMusica({ musica, aoFechar, aoSalvar }) {
  return (
    <Formulario titulo="Editar música" confirmar="Salvar" aoConfirmar={aoSalvar} aoFechar={aoFechar}>
      <label>
        Título
        <input name="titulo" defaultValue={musica.titulo} maxLength={200} required />
      </label>
      <label>
        Artista
        <input name="artista" defaultValue={musica.artista} maxLength={200} />
      </label>
    </Formulario>
  );
}

export function NovaPlaylist({ aoFechar, aoCriar }) {
  return (
    <Formulario titulo="Nova playlist" confirmar="Criar" enviando="Criando..." aoConfirmar={({ nome }) => aoCriar(nome.trim())} aoFechar={aoFechar}>
      <label>
        Nome
        <input name="nome" maxLength={60} pattern=".*\S.*" title="Digite um nome" required autoFocus />
      </label>
    </Formulario>
  );
}

export function Confirmar({ titulo, texto, confirmar, aoConfirmar, aoFechar }) {
  return (
    <Formulario titulo={titulo} confirmar={confirmar} enviando="Aguarde..." perigo aoConfirmar={aoConfirmar} aoFechar={aoFechar}>
      <p>{texto}</p>
    </Formulario>
  );
}

export function EscolherPlaylist({ musica, playlists, aoFechar, aoEscolher, aoCriar }) {
  return (
    <Dialogo titulo="Adicionar à playlist" aoFechar={aoFechar}>
      <p className="ajuda">{musica.titulo}</p>
      <ul className="escolhas">
        {Object.entries(playlists).map(([nome, musicas]) => {
          const jaTem = musicas.some((m) => m.id === musica.id);
          return (
            <li key={nome}>
              <button disabled={jaTem} onClick={async () => (await aoEscolher(nome)) && aoFechar()}>
                <ListPlus size={18} aria-hidden="true" />
                <span>{nome}</span>
                <small>{jaTem ? "Já está aqui" : contar(musicas.length, "música", "músicas")}</small>
              </button>
            </li>
          );
        })}
        <li>
          <button onClick={aoCriar}>
            <Plus size={18} aria-hidden="true" />
            <span>Criar nova playlist</span>
          </button>
        </li>
      </ul>
    </Dialogo>
  );
}
