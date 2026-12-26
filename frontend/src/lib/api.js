const API_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "http://localhost:3333" : "https://moises-s-music.onrender.com");

// Quando a API também entrega o site, ela pode estar rodando sem login.
export const apiNoMesmoEndereco = API_URL === "";

export const enderecoLogin = `${API_URL}/auth/google`;

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function pedir(caminho, { metodo = "GET", dados, arquivo, publico = false } = {}) {
  let resposta;
  try {
    resposta = await fetch(`${API_URL}/api${caminho}`, {
      method: metodo,
      credentials: publico ? "same-origin" : "include",
      headers: dados ? { "Content-Type": "application/json" } : undefined,
      body: dados ? JSON.stringify(dados) : arquivo
    });
  } catch {
    throw Object.assign(new Error("Sem resposta do servidor. Confira sua internet"), { status: 0 });
  }

  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw Object.assign(new Error(corpo.error || "Algo deu errado. Tente de novo"), { status: resposta.status });
  }
  return corpo;
}

// A hospedagem gratuita dorme sem uso e pode levar cerca de um minuto para voltar.
async function pedirComEspera(caminho, opcoes) {
  const limite = Date.now() + 75_000;
  for (let pausa = 1500; ; pausa = Math.min(pausa * 2, 10_000)) {
    try {
      return await pedir(caminho, opcoes);
    } catch (erro) {
      const acordando = [0, 502, 503, 504].includes(erro.status);
      if (!acordando || !navigator.onLine || Date.now() + pausa > limite) throw erro;
      await esperar(pausa);
    }
  }
}

const naPlaylist = (nome, acao = "") => `/playlists/${encodeURIComponent(nome)}${acao}`;

export const api = {
  conta: () => pedirComEspera("/me"),
  sair: () => pedir("/logout", { metodo: "POST" }),

  musicas: () => pedir("/musicas").then((r) => r.dados),
  enviarMusica({ arquivo, titulo, artista }) {
    const formulario = new FormData();
    if (titulo) formulario.append("titulo", titulo);
    if (artista) formulario.append("artista", artista);
    formulario.append("musica", arquivo);
    return pedir("/upload", { metodo: "POST", arquivo: formulario });
  },
  editarMusica: (id, dados) => pedir(`/musicas/${id}`, { metodo: "PUT", dados }),
  excluirMusica: (id) => pedir(`/musicas/${id}`, { metodo: "DELETE" }),

  favoritos: () => pedir("/favoritos"),
  adicionarFavorito: (musica) => pedir("/favoritos/add", { metodo: "POST", dados: musica }),
  removerFavorito: (id) => pedir("/favoritos/remove", { metodo: "POST", dados: { id } }),

  playlists: () => pedir("/playlists"),
  criarPlaylist: (nome) => pedir(naPlaylist(nome), { metodo: "POST" }),
  excluirPlaylist: (nome) => pedir(naPlaylist(nome), { metodo: "DELETE" }),
  adicionarNaPlaylist: (nome, musica) => pedir(naPlaylist(nome, "/add"), { metodo: "POST", dados: musica }),
  removerDaPlaylist: (nome, id) => pedir(naPlaylist(nome, "/remove"), { metodo: "POST", dados: { id } }),

  musicasEmAlta: () => pedirComEspera("/trending-music", { publico: true }).then((r) => r.dados),
  artistasEmAlta: () => pedirComEspera("/trending-artists", { publico: true }).then((r) => r.dados),
  buscar: (termo, pagina = "") =>
    pedir(`/buscar-youtube?${new URLSearchParams({ q: termo, pageToken: pagina })}`, { publico: true })
};
