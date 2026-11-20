"use strict";

const { z }     = require("zod");
const Rating    = require("../models/Rating");
const { sequelize } = require("../config/database");
const { QueryTypes } = require("sequelize");
const logger    = require("../config/logger");

/* ── Schema de validação ── */
const ratingSchema = z.object({
  participant: z.string().min(1).max(80),
  lecture:     z.string().min(1).max(120),
  score:       z.number().int().min(1).max(5),
  comment:     z.string().max(500).optional().nullable()
});

/* ── POST /rating ── */
async function createRating(req, res, next) {
  try {
    const parsed = ratingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        error:  "Dados inválidos",
        issues: parsed.error.flatten().fieldErrors
      });
    }

    const rating = await Rating.create(parsed.data);
    logger.info(`Nova avaliação: palestra="${rating.lecture}" nota=${rating.score}`);
    return res.status(201).json(rating);

  } catch (err) {
    next(err);
  }
}

/* ── GET /ranking ── */
async function getRanking(req, res, next) {
  try {
    const rows = await sequelize.query(`
      SELECT
        lecture,
        ROUND(AVG(score)::numeric, 2)   AS average_score,
        COUNT(*)::int                   AS total_votes
      FROM ratings
      GROUP BY lecture
      ORDER BY average_score DESC, total_votes DESC
      LIMIT 20
    `, { type: QueryTypes.SELECT });

    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

/* ── GET /ratings ── */
async function listRatings(req, res, next) {
  try {
    const page  = Math.max(1, parseInt(req.query.page  || "1"));
    const limit = Math.min(100, parseInt(req.query.limit || "20"));
    const offset = (page - 1) * limit;

    const { count, rows } = await Rating.findAndCountAll({
      order:  [["created_at", "DESC"]],
      limit,
      offset
    });

    return res.json({ total: count, page, limit, data: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { createRating, getRanking, listRatings };
