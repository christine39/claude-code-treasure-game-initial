const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/', requireAuth, (req, res) => {
  const { score } = req.body;
  if (score === undefined || score === null) {
    return res.status(400).json({ error: 'Score is required' });
  }

  const result = db.prepare('INSERT INTO scores (user_id, score) VALUES (?, ?)').run(req.user.id, score);
  const saved = db.prepare('SELECT id, score, played_at FROM scores WHERE id = ?').get(result.lastInsertRowid);
  res.json(saved);
});

router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare(
    'SELECT score, played_at FROM scores WHERE user_id = ? ORDER BY played_at DESC LIMIT 10'
  ).all(req.user.id);
  res.json(rows);
});

module.exports = router;
