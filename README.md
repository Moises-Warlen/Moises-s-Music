# Player de Música Web

Player de música para o navegador, com busca no YouTube, playlists, favoritos e envio dos próprios áudios. O site é em React e a API em Node.js com MongoDB.

**[Abrir o projeto](https://player-musica-web.azurewebsites.net)** (hospedagem gratuita, pode levar até um minuto para ligar)

Na demonstração, a busca e o player funcionam sem cadastro. O login, as playlists, os favoritos e o envio de áudios estão no código, mas ficam desligados até o banco ser configurado.

![Página Minhas músicas com o player aberto](docs/minhas-musicas.png)

<img src="docs/celular.png" alt="Página Minhas músicas no celular" width="280">

## O que dá para fazer

- **Sem cadastro:** ver músicas e artistas em alta, buscar no YouTube e ouvir.
- **Com a conta Google:** favoritar, criar playlists e enviar arquivos MP3, WAV, OGG ou M4A.
- **Sem internet:** abrir o site e ouvir os áudios enviados que foram guardados no aparelho.
- **No player:** fila, ordem aleatória, repetição de uma ou de todas, progresso, volume e botões do fone de ouvido.

## Tecnologias

| Parte | Ferramentas |
|---|---|
| Site | React 19, Vite, CSS, IndexedDB, Service Worker |
| API | Node.js, Express 5, Passport (Google OAuth 2.0), Multer, Helmet |
| Dados | MongoDB com Mongoose, Cloudinary para os áudios |
| Testes | Node Test Runner, Supertest, Vitest, Testing Library |
| Publicação | Netlify, Render, Azure App Service, GitHub Actions |

## Decisões técnicas

- **Sessão no MongoDB.** O login continua valendo quando o servidor gratuito dorme e reinicia.
- **Cache das consultas ao YouTube.** Cada busca gasta 100 das 10.000 unidades diárias da API, então respostas repetidas saem da memória.
- **Vídeo sempre visível.** O YouTube toca no player oficial, com pelo menos 200 x 200 pixels, como pedem as [regras da API](https://developers.google.com/youtube/terms/required-minimum-functionality). Nenhum áudio do YouTube é baixado.
- **Proteção da API.** Confere a origem dos pedidos, valida os dados recebidos, limita buscas e envios e verifica o conteúdo dos arquivos, não só a extensão.
- **Site e API juntos ou separados.** Com `SERVE_FRONTEND=true`, a API também entrega o site, e tudo fica em um endereço só.

## Estrutura

```
backend/
  server.js           conexão com o banco e início da API
  src/app.js          segurança, sessão e rotas
  src/routes/         músicas, playlists, favoritos e YouTube
  src/services/       YouTube e Cloudinary
  test/
frontend/
  public/sw.js        abertura do site sem internet
  src/hooks/          player, biblioteca do usuário e buscas
  src/pages/
  src/components/
  test/
```

## Rodar no computador

Você precisa do Node.js 22.24 ou mais novo, um banco MongoDB e as chaves do [Google OAuth](https://console.cloud.google.com/apis/credentials), da YouTube Data API v3 e do [Cloudinary](https://cloudinary.com/).

```bash
git clone https://github.com/Moises-Warlen/Moises-s-Music.git
cd Moises-s-Music/backend
cp .env.example .env    # preencha as chaves
npm install
npm run dev
```

Em outro terminal:

```bash
cd Moises-s-Music/frontend
npm install
npm run dev
```

Abra `http://localhost:5173`. No Google, autorize o endereço `http://localhost:3333/auth/google/callback`.

## Testes

```bash
cd backend && npm test     # usa um MongoDB em localhost:27017 ou o de MONGO_TEST_URI
cd frontend && npm test
```

Os testes da API apagam o banco que usam. Nunca aponte `MONGO_TEST_URI` para o banco real.

## Publicação

O passo a passo está em [docs/publicacao.md](docs/publicacao.md).

## Direitos autorais

Projeto pessoal, sem fins comerciais. Envie só áudios seus ou com permissão de uso.

## Autor

**Moisés Warlen Dos Reis** · [LinkedIn](https://www.linkedin.com/in/moiseswalen) · [GitHub](https://github.com/Moises-Warlen)
