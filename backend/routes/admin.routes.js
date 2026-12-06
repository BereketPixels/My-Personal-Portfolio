const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/admin.middleware");
const {
  getDashboardData,
  createSkill,
  deleteSkill
} = require("../controllers/admin.controller");

router.use(requireAuth, requireAdmin);

router.get("/dashboard", getDashboardData);
router.post("/skills", createSkill);
router.delete("/skills/:id", deleteSkill);

module.exports = router;