"use strict";

const { Router }    = require("express");
const { sequelize } = require("../config/database");

const router = Router();

router.get("/", async (_req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ status: "ok", db: "connected", ts: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: "error", db: "disconnected" });
  }
});

module.exports = router;
