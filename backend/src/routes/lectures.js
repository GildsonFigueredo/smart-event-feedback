"use strict";

const { Router } = require("express");
const { listLectures, createLecture } = require("../controllers/lecturesController");

const router = Router();

router.get("/",   listLectures);
router.post("/",  createLecture);

module.exports = router;
