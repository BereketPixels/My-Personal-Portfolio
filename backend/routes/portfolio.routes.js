const express = require("express");
const router = express.Router();
const { pool } = require("../config/database");

router.get("/health", (req, res) => {
  return res.status(200).json({
    status: "ok",
    message: "Portfolio API is running"
  });
});

router.get("/skills", async (req, res, next) => {
  try {
    const [skills] = await pool.query(
      "SELECT id, name, category, proficiency, icon_path FROM skills ORDER BY id DESC"
    );
    return res.status(200).json({
      skills
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;router.get("/projects", async (req, res, next) => {
  try {
    const [projects] = await pool.query(
      "SELECT id, title, category, description, image_path FROM projects ORDER BY id DESC"
    );
    return res.status(200).json({ projects });
  } catch (err) {
    return next(err);
  }
});