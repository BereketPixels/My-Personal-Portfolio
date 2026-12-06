const { pool } = require("../config/database");
const { recordAuditLog } = require("../utils/audit");

function getClientIp(req) {
  return (
    req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    req.ip ||
    "unknown"
  );
}

async function getDashboardData(req, res, next) {
  try {
    const [[userCountRow]] = await pool.query("SELECT COUNT(*) AS totalUsers FROM users");
    const [[verifiedCountRow]] = await pool.query(
      "SELECT COUNT(*) AS verifiedUsers FROM users WHERE email_verified = TRUE"
    );
    const [[skillCountRow]] = await pool.query("SELECT COUNT(*) AS totalSkills FROM skills");

    const [skills] = await pool.query(
      "SELECT id, name, category, proficiency, icon_path, created_at FROM skills ORDER BY id DESC"
    );

    const [auditLogs] = await pool.query(
      `SELECT id, user_id, action, details, ip_address, created_at
       FROM audit_logs
       ORDER BY id DESC
       LIMIT 50`
    );

    return res.status(200).json({
      stats: {
        totalUsers: userCountRow.totalUsers,
        verifiedUsers: verifiedCountRow.verifiedUsers,
        totalSkills: skillCountRow.totalSkills
      },
      skills,
      auditLogs
    });
  } catch (err) {
    next(err);
  }
}

async function createSkill(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    const category = String(req.body?.category || "").trim() || null;
    const proficiency = String(req.body?.proficiency || "").trim() || null;
    const rawIconPath = String(req.body?.icon_path || req.body?.iconPath || "").trim() || null;

    if (!name) {
      return res.status(400).json({ error: "Skill name is required" });
    }

    // Allow relative frontend asset paths (e.g. assets/images/graphics-design.jpg)
    if (rawIconPath && (/^https?:\/\//i.test(rawIconPath) || rawIconPath.includes(".."))) {
      return res.status(400).json({ error: "Invalid icon path" });
    }

    const [result] = await pool.query(
      "INSERT INTO skills (name, category, proficiency, icon_path) VALUES (?, ?, ?, ?)",
      [name, category, proficiency, rawIconPath]
    );

    await recordAuditLog({
      userId: req.user.id,
      action: "CREATE_SKILL",
      details: `Added skill "${name}" (id=${result.insertId})`,
      ipAddress: getClientIp(req)
    });

    return res.status(201).json({
      message: "Skill created successfully",
      skill: {
        id: result.insertId,
        name,
        category,
        proficiency,
        icon_path: rawIconPath
      }
    });
  } catch (err) {
    next(err);
  }
}

async function deleteSkill(req, res, next) {
  try {
    const skillId = Number(req.params.id);
    if (!Number.isInteger(skillId) || skillId <= 0) {
      return res.status(400).json({ error: "Invalid skill ID" });
    }

    const [existing] = await pool.query("SELECT id, name FROM skills WHERE id = ? LIMIT 1", [skillId]);
    if (existing.length === 0) {
      return res.status(404).json({ error: "Skill not found" });
    }

    await pool.query("DELETE FROM skills WHERE id = ?", [skillId]);

    await recordAuditLog({
      userId: req.user.id,
      action: "DELETE_SKILL",
      details: `Deleted skill "${existing[0].name}" (id=${skillId})`,
      ipAddress: getClientIp(req)
    });

    return res.status(200).json({ message: "Skill deleted successfully" });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardData,
  createSkill,
  deleteSkill
};