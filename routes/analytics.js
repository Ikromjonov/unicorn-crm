const express = require('express');
const { getDb } = require('../database/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const totalStudents = db.prepare("SELECT COUNT(*) as count FROM users WHERE role='student'").get().count;
    const totalMentors = db.prepare("SELECT COUNT(*) as count FROM users WHERE role='mentor'").get().count;
    const totalCourses = db.prepare("SELECT COUNT(*) as count FROM courses").get().count;
    const pendingUsers = db.prepare("SELECT COUNT(*) as count FROM users WHERE status='pending'").get().count;
    const activeStudents = db.prepare("SELECT COUNT(*) as count FROM users WHERE role='student' AND status='active'").get().count;

    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE date = ? AND status='present'").get(today).count;

    const avgRating = db.prepare("SELECT ROUND(AVG(score),1) as avg FROM ratings").get().avg || 0;
    const totalAchievements = db.prepare("SELECT COUNT(*) as count FROM achievements").get().count;

    // Weekly attendance trend
    const weeklyAttendance = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en', { weekday: 'short' });
      const present = db.prepare("SELECT COUNT(*) as c FROM attendance WHERE date=? AND status='present'").get(dateStr).c;
      const absent = db.prepare("SELECT COUNT(*) as c FROM attendance WHERE date=? AND status='absent'").get(dateStr).c;
      const late = db.prepare("SELECT COUNT(*) as c FROM attendance WHERE date=? AND status='late'").get(dateStr).c;
      weeklyAttendance.push({ day: dayName, date: dateStr, present, absent, late });
    }

    // Recent activities
    const recentActivities = db.prepare(`SELECT al.*, u.full_name FROM activity_logs al LEFT JOIN users u ON al.user_id = u.id ORDER BY al.created_at DESC LIMIT 10`).all();

    // Top students
    const topStudents = db.prepare(`SELECT u.id, u.full_name, u.avatar, s.total_score, s.university FROM users u JOIN students s ON u.id = s.user_id WHERE u.role='student' AND u.status='active' ORDER BY s.total_score DESC LIMIT 5`).all();

    // Rating distribution
    const ratingDist = db.prepare(`SELECT category, ROUND(AVG(score),1) as avg_score, COUNT(*) as count FROM ratings GROUP BY category`).all();

    res.json({
      stats: { totalStudents, totalMentors, totalCourses, pendingUsers, activeStudents, todayAttendance, avgRating, totalAchievements },
      weeklyAttendance,
      recentActivities,
      topStudents,
      ratingDistribution: ratingDist
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
