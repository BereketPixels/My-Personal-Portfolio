const crypto = require("crypto");

function parseCookies(req) {
  const header = req.headers.cookie || "";
  return header.split(";").reduce((acc, part) => {
    const idx = part.indexOf("=");
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      acc[key] = val;
    }
    return acc;
  }, {});
}

function signToken(payload, secret) {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  if (parsed.exp && Date.now() > parsed.exp) return null;
  return parsed;
}

function requireAuth(req, res, next) {
  const secret = process.env.JWT_SECRET || "dev_secret_change_me";
  const cookieName = process.env.COOKIE_NAME || "portfolio_token";
  const cookies = parseCookies(req);
  const user = verifyToken(cookies[cookieName], secret);

  if (!user) {
    return res.status(401).json({ error: "Authentication required" });
  }

  req.user = user;
  next();
}

module.exports = {
  signToken,
  verifyToken,
  requireAuth
};