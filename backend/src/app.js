"use strict";

require("dotenv").config();

const express    = require("express");
const helmet     = require("helmet");
const cors       = require("cors");
const rateLimit  = require("express-rate-limit");

const { sequelize } = require("./config/database");
const logger        = require("./config/logger");
const ratingsRouter = require("./routes/ratings");
const lecturesRouter= require("./routes/lectures");
const healthRouter  = require("./routes/health");

const app = express();

/* ── Segurança ── */
app.set("trust proxy", 1);
app.use(helmet());

/* ── CORS ── */
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "*").split(",");
app.use(cors({
  origin: allowedOrigins.includes("*")
    ? "*"
    : (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
        cb(new Error("CORS bloqueado: " + origin));
      }
}));

/* ── Rate Limit ── */
app.use(rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000"),
  max:      parseInt(process.env.RATE_LIMIT_MAX       || "60"),
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: "Muitas requisições. Tente novamente em instantes." }
}));

/* ── Body Parser ── */
app.use(express.json({ limit: "10kb" }));

/* ── Request Logger ── */
app.use((req, _res, next) => {
  logger.info({ method: req.method, path: req.path, ip: req.ip });
  next();
});

/* ── Rotas ── */
app.use("/health",   healthRouter);
app.use("/lectures", lecturesRouter);
app.use("/",         ratingsRouter);   // POST /rating  GET /ranking

/* ── 404 ── */
app.use((_req, res) => res.status(404).json({ error: "Rota não encontrada" }));

/* ── Erro global ── */
app.use((err, _req, res, _next) => {
  logger.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || "Erro interno do servidor" });
});

/* ── Conexão com o banco ── */
sequelize
  .authenticate()
  .then(() => {
    logger.info("✅ Banco de dados conectado");
    return sequelize.sync({ alter: process.env.NODE_ENV !== "production" });
  })
  .then(() => logger.info("✅ Modelos sincronizados"))
  .catch(err => {
    logger.error("❌ Falha na conexão com o banco:", err.message);
    process.exit(1);
  });

module.exports = app;
