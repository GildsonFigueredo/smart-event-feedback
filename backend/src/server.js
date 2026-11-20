"use strict";

const app  = require("./app");
const logger = require("./config/logger");

const PORT = parseInt(process.env.PORT || "8080", 10);

app.listen(PORT, "0.0.0.0", () => {
  logger.info(`🚀 API rodando na porta ${PORT} [${process.env.NODE_ENV || "development"}]`);
});
