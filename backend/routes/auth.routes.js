const express = require("express");
const router = express.Router();

const {
  signup,
  verifyEmail,
  login,
  logout,
  forgotPassword,
  resetPassword
} = require("../controllers/auth.controller");

const {
  authRateLimiter,
  passwordResetRateLimiter
} = require("../middleware/rate-limit.middleware");

router.post("/signup", authRateLimiter, signup);
router.post("/verify-email", authRateLimiter, verifyEmail);
router.post("/login", authRateLimiter, login);
router.post("/logout", logout);
router.post("/forgot-password", passwordResetRateLimiter, forgotPassword);
router.post("/reset-password", passwordResetRateLimiter, resetPassword);

module.exports = router;