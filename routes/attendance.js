const express = require('express');
const { getDb } = require('../database/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Mark attendance (mentor/admin)
router.post('/', authMiddleware, roleMiddleware('admin', 'mentor'), (req, res) => {
  try {
    const { user_id, status = 'present', method = 'manual', notes } = req.body;
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const time = new Date().toTimeString().split(' ')[0].slice(0, 5);

    const existing = db.prepare('SELECT id FROM attendance WHERE user_id = ? AND date = ?').get(user_id, today);
    if (existing) {
      db.prepare('UPDATE attendance SET status = ?, check_out_time = ?, notes = ? WHERE id = ?').run(status, time, notes, existing.id);
    } else {
      db.prepare('INSERT INTO attendance (user_id, date, status, check_in_time, method, marked_by, notes) VALUES (?, ?, ?, ?, ?, ?, ?)').run(user_id, today, status, time, method, req.user.id, notes);
    }

    // Emit via socket
    const io = req.app.get('io');
    if (io) io.emit('attendance_update', { user_id, date: today, status });

    res.json({ message: 'Attendance marked' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Bulk attendance
router.post('/bulk', authMiddleware, roleMiddleware('admin', 'mentor'), (req, res) => {
  try {
    const { records } = req.body; // [{user_id, status}]
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const time = new Date().toTimeString().split(' ')[0].slice(0, 5);

    const insert = db.prepare('INSERT OR REPLACE INTO attendance (user_id, date, status, check_in_time, method, marked_by) VALUES (?, ?, ?, ?, ?, ?)');
    const tx = db.transaction((recs) => {
      for (const r of recs) {
        insert.run(r.user_id, today, r.status, time, 'manual', req.user.id);
      }
    });
    tx(records);

    const io = req.app.get('io');
    if (io) io.emit('attendance_bulk_update', { date: today, count: records.length });

    res.json({ message: `${records.length} attendance records saved` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get attendance
router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const { user_id, date, from_date, to_date, page = 1, limit = 50 } = req.query;
    let query = `SELECT a.*, u.full_name, u.avatar FROM attendance a JOIN users u ON a.user_id = u.id WHERE 1=1`;
    const params = [];

    if (req.user.role === 'student') { query += ' AND a.user_id = ?'; params.push(req.user.id); }
    else if (user_id) { query += ' AND a.user_id = ?'; params.push(user_id); }
    if (date) { query += ' AND a.date = ?'; params.push(date); }
    if (from_date) { query += ' AND a.date >= ?'; params.push(from_date); }
    if (to_date) { query += ' AND a.date <= ?'; params.push(to_date); }

    query += ' ORDER BY a.date DESC, a.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), (Number(page) - 1) * Number(limit));

    const records = db.prepare(query).all(...params);
    res.json({ records });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Attendance stats
router.get('/stats', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const userId = req.query.user_id || req.user.id;
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present,
        SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END) as absent,
        SUM(CASE WHEN status='late' THEN 1 ELSE 0 END) as late,
        SUM(CASE WHEN status='excused' THEN 1 ELSE 0 END) as excused
      FROM attendance WHERE user_id = ?
    `).get(userId);
    stats.rate = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;
    res.json(stats);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
