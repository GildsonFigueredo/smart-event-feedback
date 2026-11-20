"use strict";

const Lecture = require("../models/Lecture");
const logger  = require("../config/logger");

/* ── GET /lectures ── */
async function listLectures(req, res, next) {
  try {
    const lectures = await Lecture.findAll({
      where:  { active: true },
      order:  [["name", "ASC"]],
      attributes: ["id", "name", "speaker"]
    });
    return res.json(lectures);
  } catch (err) {
    next(err);
  }
}

/* ── POST /lectures  (admin) ── */
async function createLecture(req, res, next) {
  try {
    const { name, speaker } = req.body;
    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res.status(422).json({ error: "Nome da palestra inválido" });
    }
    const lecture = await Lecture.create({ name: name.trim(), speaker });
    logger.info(`Palestra criada: "${lecture.name}"`);
    return res.status(201).json(lecture);
  } catch (err) {
    if (err.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ error: "Palestra já cadastrada" });
    }
    next(err);
  }
}

module.exports = { listLectures, createLecture };
