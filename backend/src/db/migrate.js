"use strict";

/**
 * Script de seed para popular o banco com dados iniciais.
 * Executar: node src/db/migrate.js
 */

require("dotenv").config();
const { sequelize } = require("../config/database");
const Lecture       = require("../models/Lecture");
const logger        = require("../config/logger");

const DEFAULT_LECTURES = [
  { name: "Google Cloud Fundamentals",   speaker: "Carlos Mendes"  },
  { name: "IA Generativa na Prática",    speaker: "Ana Lima"       },
  { name: "DevOps na Nuvem",             speaker: "Ricardo Torres" },
  { name: "Segurança no GCP",            speaker: "Fernanda Costa" },
  { name: "Kubernetes para Iniciantes",  speaker: "João Alves"     },
];

async function run() {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });
  logger.info("Tabelas sincronizadas");

  for (const l of DEFAULT_LECTURES) {
    const [, created] = await Lecture.findOrCreate({ where: { name: l.name }, defaults: l });
    logger.info(`${created ? "Criada" : "Já existe"}: ${l.name}`);
  }

  await sequelize.close();
  logger.info("Seed concluído ✅");
}

run().catch(err => { logger.error(err); process.exit(1); });
