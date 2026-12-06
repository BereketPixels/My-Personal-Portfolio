const express = require('express');
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const router = express.Router();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  ssl: process.env.DB_HOST && process.env.DB_HOST !== 'localhost' ? { rejectUnauthorized: false } : undefined,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'portfolio_db',
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const uploadDir = path.join(__dirname, '../../frontend/assets/images/uploads');

function saveBase64Image(imageData) {
  if (!imageData || typeof imageData !== 'string') return '';
  if (imageData.startsWith('/assets/') || imageData.startsWith('http://') || imageData.startsWith('https://')) {
    return imageData;
  }

  const match = imageData.match(/^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i);
  if (!match) return '';

  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const base64Data = match[2];
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const fileName = `project-${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  const fullPath = path.join(uploadDir, fileName);
  fs.writeFileSync(fullPath, Buffer.from(base64Data, 'base64'));
  return `/assets/images/uploads/${fileName}`;
}

router.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, db: 'disconnected', error: err.message });
  }
});

router.get('/skills', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM skills ORDER BY id ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/projects', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM projects ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/projects', async (req, res) => {
  try {
    const { title, description, tech_stack, project_url, image_data, image_url } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required.' });
    }

    const savedImagePath = saveBase64Image(image_data) || image_url || '';

    const [result] = await pool.query(
      'INSERT INTO projects (title, description, tech_stack, project_url, image_url) VALUES (?, ?, ?, ?, ?)',
      [title.trim(), description.trim(), (tech_stack || '').trim(), (project_url || '').trim(), savedImagePath]
    );

    const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, tech_stack, project_url, image_data, image_url } = req.body;

    const [existingRows] = await pool.query('SELECT * FROM projects WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const current = existingRows[0];
    const newUploadedImage = saveBase64Image(image_data);
    const finalImageUrl = newUploadedImage || (image_url !== undefined ? image_url : current.image_url);

    await pool.query(
      'UPDATE projects SET title = ?, description = ?, tech_stack = ?, project_url = ?, image_url = ? WHERE id = ?',
      [
        title !== undefined ? title.trim() : current.title,
        description !== undefined ? description.trim() : current.description,
        tech_stack !== undefined ? tech_stack.trim() : current.tech_stack,
        project_url !== undefined ? project_url.trim() : current.project_url,
        finalImageUrl,
        id,
      ]
    );

    const [updatedRows] = await pool.query('SELECT * FROM projects WHERE id = ?', [id]);
    res.json(updatedRows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM projects WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const project = existingRows[0];
    if (project.image_url && project.image_url.startsWith('/assets/images/uploads/')) {
      const fileOnDisk = path.join(__dirname, '../../frontend', project.image_url);
      if (fs.existsSync(fileOnDisk)) {
        fs.unlinkSync(fileOnDisk);
      }
    }

    await pool.query('DELETE FROM projects WHERE id = ?', [id]);
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

