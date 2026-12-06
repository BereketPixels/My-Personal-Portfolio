const { pool } = require("../config/database");

async function recordAuditLog({ userId = null, action, details = null, ipAddress = "unknown" }) {
  try {
    await pool.query(
      "INSERT INTO audit_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)",
      [userId, action, details, ipAddress]
    );
  } catch (err) {
    console.error("Failed to record audit log:", err.message);
  }
}

module.exports = {
  recordAuditLog
};