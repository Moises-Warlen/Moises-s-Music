import { ExternalLink } from "lucide-react";
import { BotaoEntrar, Cabecalho, Carregando, Vazio } from "../components/Estados";
import ListaMusicas from "../components/ListaMusicas";
import { formatarVisualizacoes } from "../lib/formato";

const naBuscaDoYoutube = (nome) => `https://www.youtube.com/results?search_query=${encodeURIComponent(nome)}`;

function EmAltaOuAviso({ emAlta, conectado, demorando, children }) {
  if (!conectado) return <Vazio titulo="Você está sem internet" texto="Músicas guardadas continuam na página Offline." />;
  if (emAlta.situacao === "carregando") {
    return <Carregando texto={demorando && "O servidor gratuito estava dormindo e está ligando. Pode levar até um minuto."} />;
  }
  if (emAlta.situacao === "erro") {
    return (
      <Vazio titulo="Não foi possível carregar as músicas em alta" texto={emAlta.erro}>
        <button className="botao" onClick={emAlta.tentarDeNovo}>Tentar de novo</button>
      </Vazio>
    );
  }
  return children;
}

export function Inicio({ emAlta, conectado, demorando, usuario, comConta, musicas, tocarTodas }) {
  return (
    <>
      {usuario ? (
        <Cabecalho titulo={`Olá, ${usuario.nome.split(" ")[0]}`} detalhe="O que vamos ouvir hoje?" />
      ) : (
        <section className="boas-vindas">
          <h1>{comConta ? "Suas músicas e as do YouTube em um player só" : "As músicas do YouTube em um player só"}</h1>
          <p>
            {comConta
              ? "Busque e ouça sem cadastro. Entre com o Google para criar playlists, favoritar e enviar seus áudios."
              : "Busque uma música ou veja o que está em alta no Brasil. Não precisa de cadastro."}
          </p>
          {comConta && <BotaoEntrar />}
        </section>
      )}

      {musicas.length > 0 && (
        <section>
          <div className="secao">
            <h2>Suas músicas</h2>
            <a href="#/musicas">Ver todas</a>
          </div>
          <ListaMusicas musicas={musicas.slice(0, 4)} />
        </section>
      )}

      <EmAltaOuAviso emAlta={emAlta} conectado={conectado} demorando={demorando}>
        <section>
          <div className="secao">
            <h2>Em alta no Brasil</h2>
            <div className="secao-acoes">
              <button className="botao" onClick={() => tocarTodas(emAlta.musicas)}>Tocar todas</button>
              <a href="#/em-alta">Ver todas</a>
            </div>
          </div>
          <ListaMusicas musicas={emAlta.musicas.slice(0, 6)} numerada />
        </section>
        <section>
          <div className="secao">
            <h2>Artistas em alta</h2>
          </div>
          <ul className="artistas">
            {emAlta.artistas.slice(0, 8).map((artista) => (
              <li key={artista.id}>
                <a href={naBuscaDoYoutube(artista.nome)} target="_blank" rel="noopener">
                  <img src={artista.foto} alt="" loading="lazy" />
                  <span>{artista.nome}</span>
                  <ExternalLink size={14} aria-label="abre no YouTube" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </EmAltaOuAviso>
    </>
  );
}

export function EmAlta({ emAlta, conectado, demorando, tocarTodas }) {
  return (
    <>
      <Cabecalho titulo="Em alta no Brasil" detalhe="As músicas mais populares do YouTube agora">
        {emAlta.musicas.length > 0 && (
          <button className="botao principal" onClick={() => tocarTodas(emAlta.musicas)}>Tocar todas</button>
        )}
      </Cabecalho>
      <EmAltaOuAviso emAlta={emAlta} conectado={conectado} demorando={demorando}>
        <ListaMusicas musicas={emAlta.musicas} numerada detalhe={(musica) => formatarVisualizacoes(musica.views)} />
      </EmAltaOuAviso>
    </>
  );
}

export function Busca({ busca }) {
  const { termo, resultados, proxima, situacao, erro } = busca;
  return (
    <>
      <Cabecalho titulo={termo ? `Resultados para "${termo}"` : "Busca"} />
      {situacao === "vazia" && <Vazio titulo="Digite o nome de uma música ou artista" texto="A busca fica no topo da página." />}
      {situacao === "carregando" && <Carregando />}
      {situacao === "erro" && (
        <Vazio titulo="A busca não funcionou" texto={erro}>
          <button className="botao" onClick={() => busca.buscar(termo)}>Tentar de novo</button>
        </Vazio>
      )}
      {situacao === "pronta" && !resultados.length && <Vazio titulo="Nada encontrado" texto="Tente outro nome ou menos palavras." />}
      {resultados.length > 0 && <ListaMusicas musicas={resultados} />}
      {resultados.length > 0 && erro && <p className="ajuda">{erro}</p>}
      {proxima && (
        <button className="botao largo" onClick={busca.buscarMais} disabled={situacao === "carregando-mais"}>
          {situacao === "carregando-mais" ? "Carregando..." : "Mostrar mais"}
        </button>
      )}
    </>
  );
}
