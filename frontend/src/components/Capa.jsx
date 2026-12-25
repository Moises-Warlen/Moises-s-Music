import { Music } from "lucide-react";

export default function Capa({ musica }) {
  return (
    <span className="capa">
      {musica.fonte === "youtube" && musica.capa ? (
        <img src={musica.capa} alt="" loading="lazy" />
      ) : (
        <Music size={20} aria-hidden="true" />
      )}
    </span>
  );
}
