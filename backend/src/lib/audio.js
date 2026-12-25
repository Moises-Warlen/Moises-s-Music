const EXTENSOES = [".mp3", ".wav", ".ogg", ".m4a"];

const extensaoAceita = (nome) => EXTENSOES.some((extensao) => nome.toLowerCase().endsWith(extensao));

// Confere os primeiros bytes, porque a extensão sozinha não prova que é áudio.
function pareceAudio(buffer) {
  if (buffer.length < 12) return false;
  const trecho = (inicio, fim) => buffer.toString("latin1", inicio, fim);

  return (
    trecho(0, 3) === "ID3" ||
    (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) ||
    (trecho(0, 4) === "RIFF" && trecho(8, 12) === "WAVE") ||
    trecho(0, 4) === "OggS" ||
    trecho(4, 8) === "ftyp"
  );
}

module.exports = { extensaoAceita, pareceAudio };
