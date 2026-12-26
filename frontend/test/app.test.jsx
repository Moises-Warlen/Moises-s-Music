import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import App from "../src/App";

const usuario = { nome: "Ana Lima", email: "ana@teste.com", foto: "" };
const musicas = ["Primeira", "Segunda", "Terceira"].map((titulo, i) => ({
  id: `m${i}`,
  titulo,
  artista: "Banda",
  url: `https://res.cloudinary.com/teste/${i}.mp3`,
  fonte: "upload"
}));

let servidor;
beforeEach(() => {
  servidor = {
    "GET /me": { user: usuario },
    "GET /musicas": { dados: musicas },
    "GET /favoritos": [],
    "GET /playlists": { "Rock/Pop": [musicas[0]] },
    "GET /trending-music": { dados: [] },
    "GET /trending-artists": { dados: [] }
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, { method = "GET" } = {}) => {
      const rota = `${method} ${new URL(url).pathname.replace("/api", "")}`;
      const corpo = servidor[rota];
      return new Response(JSON.stringify(corpo ?? { error: "Rota não simulada" }), { status: corpo ? 200 : 500 });
    })
  );
});

const abrir = (pagina) => {
  window.location.hash = `/${pagina}`;
  const { container } = render(<App />);
  return { audio: container.querySelector("audio"), tela: userEvent.setup() };
};
const tocandoAgora = () => within(screen.getByRole("region", { name: "Player" })).getByText(/Primeira|Segunda|Terceira/);

test("avança sozinho até o fim da fila e recomeça ao repetir uma música", async () => {
  const { audio, tela } = abrir("musicas");
  await tela.click(await screen.findByRole("button", { name: "Tocar Primeira" }));
  expect(audio.src).toMatch(/0\.mp3$/);

  act(() => void audio.dispatchEvent(new Event("ended")));
  expect(tocandoAgora().textContent).toBe("Segunda");
  act(() => void audio.dispatchEvent(new Event("ended")));
  expect(tocandoAgora().textContent).toBe("Terceira");
  expect(audio.src).toMatch(/2\.mp3$/);

  await tela.click(screen.getByRole("button", { name: "Repetição: desligada" }));
  await tela.click(screen.getByRole("button", { name: "Repetição: todas" }));
  audio.currentTime = 50;
  act(() => void audio.dispatchEvent(new Event("ended")));
  expect(tocandoAgora().textContent).toBe("Terceira");
  expect(audio.currentTime).toBe(0);
});

test("pula a música com erro", async () => {
  const { audio, tela } = abrir("musicas");
  await tela.click(await screen.findByRole("button", { name: "Tocar Primeira" }));
  act(() => void audio.dispatchEvent(new Event("error")));
  expect(tocandoAgora().textContent).toBe("Segunda");
  expect(screen.getByText(/Passando para a próxima/)).toBeTruthy();
});

test("visitante usa o site e recebe o convite para entrar", async () => {
  servidor["GET /me"] = { user: null };
  abrir("favoritos");
  expect(screen.getByText("Entre para usar esta parte")).toBeTruthy();
  const links = screen.getAllByRole("link", { name: "Entrar com Google" });
  expect(links[0].href).toBe("http://localhost:3333/auth/google");
});

test("com o login desligado, mostra só o que funciona sem conta", async () => {
  servidor["GET /me"] = { user: null, login: false };
  servidor["GET /trending-music"] = { dados: musicas };
  abrir("favoritos");
  await screen.findByRole("heading", { name: "As músicas do YouTube em um player só" });
  await screen.findByRole("button", { name: "Tocar Primeira" });
  expect(screen.queryByRole("link", { name: /Entrar|Favoritos|Playlists|Offline/ })).toBeNull();
  expect(screen.queryByRole("button", { name: /Favoritar|Opções/ })).toBeNull();
});

test("abre a playlist com barra no nome e remove a música certa", async () => {
  servidor[`POST /playlists/${encodeURIComponent("Rock/Pop")}/remove`] = { success: true };
  const { tela } = abrir(`playlists/${encodeURIComponent("Rock/Pop")}`);
  await screen.findByRole("heading", { name: "Rock/Pop" });
  await tela.click(screen.getByRole("button", { name: "Opções de Primeira" }));
  await tela.click(screen.getByRole("button", { name: "Remover da playlist" }));
  expect(await screen.findByText("Playlist vazia")).toBeTruthy();
});

test("guarda uma música e toca a cópia quando a internet cai", async () => {
  URL.createObjectURL = vi.fn(() => "blob:copia");
  URL.revokeObjectURL = vi.fn();
  const { audio, tela } = abrir("musicas");
  servidor["GET /teste/1.mp3"] = { audio: true };
  await tela.click(await screen.findByRole("button", { name: "Opções de Segunda" }));
  await tela.click(screen.getByRole("button", { name: "Guardar offline" }));
  await screen.findByText("Disponível offline neste aparelho");

  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  fireEvent(window, new Event("offline"));
  act(() => void (window.location.hash = "/offline"));
  await screen.findByRole("heading", { name: "Offline" });
  await tela.click(await screen.findByRole("button", { name: "Tocar Segunda" }));
  await waitFor(() => expect(audio.src).toBe("blob:copia"));
});

test("login vencido volta para o modo visitante com um aviso", async () => {
  const { tela } = abrir("musicas");
  await screen.findByRole("button", { name: "Tocar Primeira" });
  fetch.mockImplementationOnce(async () => new Response("{}", { status: 401 }));
  await tela.click(screen.getByRole("button", { name: "Favoritar Primeira" }));
  expect(await screen.findByText(/Seu login venceu/)).toBeTruthy();
  expect(screen.getByText("Entre para usar esta parte")).toBeTruthy();
});
