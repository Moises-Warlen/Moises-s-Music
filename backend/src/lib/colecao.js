// Versões antigas podiam gravar a mesma música duas vezes na mesma lista.
function semRepetidas(musicas) {
  return [...new Map(musicas.map((musica) => [musica.id, musica])).values()];
}

// Cria a lista se ela não existir e adiciona a música só se ela ainda não estiver lá.
async function adicionarMusica(Modelo, filtro, musica) {
  await Modelo.updateOne(filtro, { $setOnInsert: { musicas: [] } }, { upsert: true });
  await Modelo.updateOne(
    { ...filtro, "musicas.id": { $ne: musica.id } },
    { $push: { musicas: musica } }
  );
}

module.exports = { adicionarMusica, semRepetidas };
