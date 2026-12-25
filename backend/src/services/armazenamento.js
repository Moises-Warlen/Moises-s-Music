const { v2: cloudinary } = require("cloudinary");

// Guarda os áudios no Cloudinary, que classifica áudio como "video".
function criarArmazenamento(credenciais) {
  cloudinary.config(credenciais);

  return {
    enviar(buffer) {
      return new Promise((resolve, reject) => {
        const envio = cloudinary.uploader.upload_stream(
          { resource_type: "video", folder: "moises_music" },
          (erro, resultado) =>
            erro ? reject(erro) : resolve({ url: resultado.secure_url, id: resultado.public_id })
        );
        envio.end(buffer);
      });
    },
    async excluir(id) {
      await cloudinary.uploader.destroy(id, { resource_type: "video" });
    }
  };
}

module.exports = { criarArmazenamento };
