"use strict";

const { Sequelize } = require("sequelize");
const logger        = require("./logger");

const dialect  = process.env.DB_DIALECT || "postgres";
const isCloud  = !!process.env.CLOUD_SQL_INSTANCE;

let sequelize;

if (isCloud) {
  /* ── Cloud SQL via Unix socket (Cloud Run) ── */
  const socketPath = `/cloudsql/${process.env.CLOUD_SQL_INSTANCE}`;
  sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      dialect,
      dialectOptions: {
        socketPath,          // para MySQL
        host: socketPath,    // para PostgreSQL
      },
      logging: (msg) => logger.debug(msg),
      pool: { max: 5, min: 0, acquire: 30000, idle: 10000 }
    }
  );
} else {
  /* ── Conexão TCP local / desenvolvimento ── */
  sequelize = new Sequelize(
    process.env.DB_NAME     || "feedback_db",
    process.env.DB_USER     || "postgres",
    process.env.DB_PASSWORD || "postgres",
    {
      dialect,
      host:    process.env.DB_HOST || "127.0.0.1",
      port:    parseInt(process.env.DB_PORT || (dialect === "mysql" ? "3306" : "5432")),
      logging: (msg) => logger.debug(msg),
      pool: { max: 5, min: 0, acquire: 30000, idle: 10000 }
    }
  );
}

module.exports = { sequelize };
