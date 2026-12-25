const { Router } = require("express");
const { Passport } = require("passport");
const { Strategy: GoogleStrategy } = require("passport-google-oauth20");
const User = require("./models/User");

async function buscarOuCriarUsuario(profile) {
  const conta = profile.emails?.[0];
  if (!conta?.value || conta.verified === false) return null;

  const dados = { nome: profile.displayName || conta.value, foto: profile.photos?.[0]?.value || "" };
  const usuario = await User.findOneAndUpdate(
    { email: conta.value },
    { $set: dados, $setOnInsert: { googleId: profile.id } },
    { upsert: true, returnDocument: "after" }
  );

  return { id: usuario.id, email: usuario.email, nome: usuario.nome, foto: usuario.foto };
}

function configurarLogin(config) {
  const passport = new Passport();
  const configurado = Boolean(config.google.clientID && config.google.clientSecret);

  passport.serializeUser((usuario, done) => done(null, usuario));
  passport.deserializeUser((usuario, done) => done(null, usuario));

  if (configurado) {
    passport.use(
      new GoogleStrategy(
        {
          ...config.google,
          callbackURL: `${config.backendUrl}/auth/google/callback`,
          state: true
        },
        (accessToken, refreshToken, profile, done) =>
          buscarOuCriarUsuario(profile).then((usuario) => done(null, usuario || false), done)
      )
    );
  }

  const rotas = Router();
  const falhou = `${config.frontendUrl}/?login=erro`;

  rotas.get("/auth/google", (req, res, next) => {
    if (!configurado) return res.redirect(falhou);
    passport.authenticate("google", { scope: ["profile", "email"] })(req, res, next);
  });

  rotas.get("/auth/google/callback", (req, res, next) => {
    if (!configurado) return res.redirect(falhou);
    passport.authenticate("google", (erro, usuario) => {
      if (erro) console.error("Erro no login com Google:", erro.message);
      if (erro || !usuario) return res.redirect(falhou);
      req.login(usuario, (erroDeSessao) =>
        erroDeSessao ? next(erroDeSessao) : res.redirect(config.frontendUrl)
      );
    })(req, res, next);
  });

  rotas.get("/api/me", (req, res) => res.json({ user: req.user || null }));

  const sair = (req, res, next) => {
    req.session.destroy((erro) => {
      if (erro) return next(erro);
      const { secure, sameSite, httpOnly, path } = config.cookie;
      res.clearCookie("connect.sid", { secure, sameSite, httpOnly, path });
      res.json({ ok: true });
    });
  };
  rotas.post("/api/logout", sair);
  // Mantida para a versão anterior do site, que sai por GET.
  rotas.get("/api/logout", sair);

  return { passport, rotas };
}

module.exports = { configurarLogin };
