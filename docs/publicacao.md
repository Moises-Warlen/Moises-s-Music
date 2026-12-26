# Publicação

O projeto pode ficar de duas formas no ar. As duas usam o mesmo banco e o mesmo Cloudinary.

| | Netlify + Render | Azure App Service (F1) |
|---|---|---|
| Site e API | Em endereços diferentes | No mesmo endereço |
| Login no Safari | Pode falhar, porque o cookie é de terceiros | Funciona como cookie próprio |
| Limite do plano grátis | 750 horas por mês no Render | 60 minutos de CPU por dia |
| Sem uso | A API dorme depois de 15 minutos | O site também dorme |

## Netlify + Render

1. **Render:** pasta `backend`, build `npm ci`, start `npm start`, com as variáveis de [`.env.example`](../backend/.env.example).
2. **Netlify:** rode `npm ci && npm run build` na pasta `frontend` e envie a pasta `dist`.

O site usa a API de `VITE_API_URL`. Sem essa variável, usa o endereço atual do Render.

## Azure

1. Crie um App Service **Linux**, **Node 24 LTS**, plano **F1**.
2. Em *Configuração > Comando de inicialização*, use `node backend/server.js`.
3. Em *Variáveis de ambiente*, cadastre as de `.env.example`, mais `NODE_ENV=production`, `SERVE_FRONTEND=true` e `SCM_DO_BUILD_DURING_DEPLOYMENT=false`. O endereço do site é detectado sozinho.
   Sem `MONGO_URI` ou sem as chaves do Google, o site funciona só com a busca e esconde o login. Ele volta quando as variáveis forem cadastradas.
4. Crie uma identidade gerenciada com credencial federada para este repositório (branch `main`) e dê a ela a função *Colaborador de Site* só neste App Service.
5. No GitHub, em *Settings > Secrets and variables > Actions > Variables*, cadastre `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` e `AZURE_WEBAPP_NAME`.
6. Na aba *Actions*, rode **Publicar no Azure**.

## Login com Google

No [Google Cloud](https://console.cloud.google.com/apis/credentials), cada endereço precisa estar em *URIs de redirecionamento autorizados*, no formato:

```
https://ENDERECO-DA-API/auth/google/callback
```

Não apague o endereço que já está lá, ou o site atual para de aceitar logins.
