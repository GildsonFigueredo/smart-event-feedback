"use strict";

const { Router } = require("express");
const { createRating, getRanking, listRatings } = require("../controllers/ratingsController");

const router = Router();

router.post("/rating",   createRating);
router.get("/ranking",   getRanking);
router.get("/ratings",   listRatings);

module.exports = router;
