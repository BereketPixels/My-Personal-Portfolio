const { pool } = require("../config/database");
const { hashPassword, verifyPassword } = require("../utils/password");
const { generateRawToken, hashToken } = require("../utils/token");
const { sendVerificationEmail, sendPasswordResetEmail } = require("../utils/email");
const { signToken } = require("../middleware/auth.middleware");

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isStrongPassword(password) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

async function signup(req, res, next) {
  try {
    const fullName = String(req.body?.fullName || req.body?.full_name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        error: "Password must be at least 8 chars with uppercase, lowercase, and a number"
      });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await hashPassword(password);
    const [result] = await pool.query(
      "INSERT INTO users (full_name, email, password_hash, role, email_verified) VALUES (?, ?, ?, 'USER', FALSE)",
      [fullName || null, email, passwordHash]
    );

    const rawToken = generateRawToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await pool.query(
      "INSERT INTO email_verification_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
      [result.insertId, tokenHash, expiresAt]
    );

    await sendVerificationEmail(email, rawToken);

    return res.status(201).json({
      message: "Account created. Please check your email/console for the verification token."
    });
  } catch (err) {
    next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const rawToken = String(req.body?.token || req.query?.token || "").trim();
    if (!rawToken) {
      return res.status(400).json({ error: "Verification token is required" });
    }

    const tokenHash = hashToken(rawToken);
    const [rows] = await pool.query(
      `SELECT id, user_id, expires_at, used_at
       FROM email_verification_tokens
       WHERE token_hash = ?
       LIMIT 1`,
      [tokenHash]
    );

    if (rows.length === 0) {
      return res.status(400).json({ error: "Invalid verification token" });
    }

    const record = rows[0];
    if (record.used_at) {
      return res.status(400).json({ error: "This verification token has already been used" });
    }
    if (new Date(record.expires_at) < new Date()) {
      return res.status(400).json({ error: "This verification token has expired" });
    }

    await pool.query("UPDATE users SET email_verified = TRUE WHERE id = ?", [record.user_id]);
    await pool.query("UPDATE email_verification_tokens SET used_at = NOW() WHERE id = ?", [record.id]);

    return res.status(200).json({ message: "Email verified successfully. You can now log in." });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const [rows] = await pool.query(
      "SELECT id, full_name, email, password_hash, role, email_verified FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = rows[0];
    const ok = await verifyPassword(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    if (!user.email_verified) {
      return res.status(403).json({ error: "Please verify your email before logging in" });
    }

    const secret = process.env.JWT_SECRET || "dev_secret_change_me";
    const cookieName = process.env.COOKIE_NAME || "portfolio_token";
    const token = signToken(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        exp: Date.now() + 24 * 60 * 60 * 1000
      },
      secret
    );

    res.cookie(cookieName, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res) {
  const cookieName = process.env.COOKIE_NAME || "portfolio_token";
  res.clearCookie(cookieName, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
  });
  return res.status(200).json({ message: "Logged out successfully" });
}

async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }

    const [rows] = await pool.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);

    if (rows.length > 0) {
      const userId = rows[0].id;
      const rawToken = generateRawToken();
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await pool.query(
        "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
        [userId, tokenHash, expiresAt]
      );

      await sendPasswordResetEmail(email, rawToken);
    }

    return res.status(200).json({
      message: "If an account with that email exists, a password reset link/token has been sent."
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const rawToken = String(req.body?.token || "").trim();
    const newPassword = String(req.body?.newPassword || req.body?.password || "");

    if (!rawToken) {
      return res.status(400).json({ error: "Reset token is required" });
    }
    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        error: "Password must be at least 8 chars with uppercase, lowercase, and a number"
      });
    }

    const tokenHash = hashToken(rawToken);
    const [rows] = await pool.query(
      `SELECT id, user_id, expires_at, used_at
       FROM password_reset_tokens
       WHERE token_hash = ?
       LIMIT 1`,
      [tokenHash]
    );

    if (rows.length === 0) {
      return res.status(400).json({ error: "Invalid reset token" });
    }

    const record = rows[0];
    if (record.used_at) {
      return res.status(400).json({ error: "This reset token has already been used" });
    }
    if (new Date(record.expires_at) < new Date()) {
      return res.status(400).json({ error: "This reset token has expired" });
    }

    const passwordHash = await hashPassword(newPassword);

    await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, record.user_id]);
    await pool.query("UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?", [record.id]);

    return res.status(200).json({
      message: "Password reset successful. You can now log in with your new password."
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  signup,
  verifyEmail,
  login,
  logout,
  forgotPassword,
  resetPassword
};