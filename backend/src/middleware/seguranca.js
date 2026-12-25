const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const mongoose = require("mongoose");
const { ErroHttp } = require("../lib/erros");

function exigirLogin(req, res, next) {
  if (!req.user?.email) return next(new ErroHttp(401, "Entre com sua conta para continuar"));
  next();
}

// O cookie de login vale entre domínios, então outro site poderia tentar usá-lo.
function conferirOrigem(origensPermitidas) {
  return (req, res, next) => {
    const soLeitura = ["GET", "HEAD", "OPTIONS"].includes(req.method);
    const { origin } = req.headers;
    if (soLeitura || !origin || origensPermitidas.has(origin)) return next();
    next(new ErroHttp(403, "Origem não permitida"));
  };
}

function exigirBanco(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  next(new ErroHttp(503, "O servidor ainda está iniciando. Tente de novo em instantes"));
}

// O Azure envia o IP junto com a porta, como "203.0.113.5:4321".
const semPorta = (ip = "") => ip.replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, "$1");

const limitar = (quantidade, janelaEmMinutos) =>
  rateLimit({
    windowMs: janelaEmMinutos * 60 * 1000,
    limit: quantidade,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.email || ipKeyGenerator(semPorta(req.ip)),
    message: { error: "Muitos pedidos seguidos. Espere um pouco e tente de novo", dados: [] }
  });

module.exports = { exigirLogin, conferirOrigem, exigirBanco, limitar, semPorta };
