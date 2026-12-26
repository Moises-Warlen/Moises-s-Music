import { LogIn } from "lucide-react";
import { enderecoLogin } from "../lib/api";

export function BotaoEntrar({ curto }) {
  return (
    <a className="botao principal" href={enderecoLogin} aria-label="Entrar com Google">
      <LogIn size={16} aria-hidden="true" />
      <span>Entrar{curto ? <span className="so-largo"> com Google</span> : " com Google"}</span>
    </a>
  );
}

export function Vazio({ titulo, texto, children }) {
  return (
    <div className="vazio">
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  );
}

export const PrecisaEntrar = ({ texto }) => (
  <Vazio titulo="Entre para usar esta parte" texto={texto}>
    <BotaoEntrar />
  </Vazio>
);

export function Carregando({ linhas = 5, texto }) {
  return (
    <div role="status">
      {texto && <p className="ajuda">{texto}</p>}
      <span className="so-leitor">Carregando</span>
      <div className="lista" aria-hidden="true">
        {Array.from({ length: linhas }, (_, indice) => (
          <div key={indice} className="linha esqueleto" />
        ))}
      </div>
    </div>
  );
}

export function Cabecalho({ titulo, detalhe, children }) {
  return (
    <header className="cabecalho">
      <div>
        <h1>{titulo}</h1>
        {detalhe && <p>{detalhe}</p>}
      </div>
      {children && <div className="cabecalho-acoes">{children}</div>}
    </header>
  );
}
