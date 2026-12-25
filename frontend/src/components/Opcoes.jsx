import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

export default function Opcoes({ titulo, itens }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);

  useEffect(() => {
    if (!aberto) return;
    const clicarFora = (evento) => !caixa.current?.contains(evento.target) && setAberto(false);
    const apertarEsc = (evento) => {
      if (evento.key !== "Escape") return;
      setAberto(false);
      caixa.current?.querySelector("button").focus();
    };
    document.addEventListener("pointerdown", clicarFora);
    document.addEventListener("keydown", apertarEsc);
    return () => {
      document.removeEventListener("pointerdown", clicarFora);
      document.removeEventListener("keydown", apertarEsc);
    };
  }, [aberto]);

  return (
    <div className="opcoes" ref={caixa}>
      <button className="icone" aria-label={`Opções de ${titulo}`} aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <MoreHorizontal size={18} />
      </button>
      {aberto && (
        <ul className="opcoes-lista">
          {itens.map(({ texto, Icone, acao, perigo }) => (
            <li key={texto}>
              <button
                className={perigo ? "perigo" : undefined}
                onClick={() => {
                  setAberto(false);
                  acao();
                }}
              >
                <Icone size={16} aria-hidden="true" /> {texto}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
