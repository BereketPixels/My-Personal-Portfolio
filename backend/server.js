require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

let pool;
try {
  pool = require('./db');
} catch (err) {
  const mysql = require('mysql2/promise');
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'portfolio_db',
    allowPublicKeyRetrieval: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

function resolveHtmlDir() {
  const candidates = [
    path.join(__dirname, '../frontend'),
    path.join(__dirname, '../frontend/css'),
    path.join(__dirname, '../public'),
    path.join(__dirname, '..'),
  ];

  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return path.join(__dirname, '../frontend/css');
}

const frontendRoot = path.join(__dirname, '../frontend');
const htmlDir = resolveHtmlDir();
console.log('Serving frontend root from:', frontendRoot);
console.log('Serving HTML files from:', htmlDir);

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, db: 'disconnected', error: err.message });
  }
});

try {
  const apiRoutes = require('./routes/api');
  app.use('/api', apiRoutes);
} catch (err) {
  app.get('/api/skills', async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM skills ORDER BY id ASC');
      res.json(rows);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/projects', async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM projects ORDER BY id DESC');
      res.json(rows);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
}

// Serve HTML files and frontend static assets
app.use(express.static(htmlDir));
app.use(express.static(frontendRoot));
app.use('/frontend', express.static(htmlDir));
app.use('/frontend', express.static(frontendRoot));
app.use('/css', express.static(path.join(frontendRoot, 'css')));
app.use('/js', express.static(path.join(frontendRoot, 'js')));
app.use('/assets', express.static(path.join(frontendRoot, 'assets')));

app.get('/', (req, res) => {
  const indexFile = path.join(htmlDir, 'index.html');
  if (fs.existsSync(indexFile)) {
    return res.sendFile(indexFile);
  }
  res.status(404).json({ error: 'index.html not found', searched: htmlDir });
});

app.use((req, res) => {
  res.status(404).json({ error: `Cannot ${req.method} ${req.originalUrl}` });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
