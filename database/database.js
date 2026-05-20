const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'unicorncrm.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDatabase() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT CHECK(role IN ('admin','mentor','student')) NOT NULL DEFAULT 'student',
      avatar TEXT DEFAULT '/images/default-avatar.png',
      phone TEXT,
      status TEXT CHECK(status IN ('active','pending','blocked')) DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      university TEXT,
      skills TEXT DEFAULT '[]',
      technologies TEXT DEFAULT '[]',
      github TEXT,
      portfolio TEXT,
      certificates TEXT DEFAULT '[]',
      bio TEXT,
      group_name TEXT,
      level TEXT DEFAULT 'beginner',
      total_score INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS mentors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      specialization TEXT,
      experience_years INTEGER DEFAULT 0,
      bio TEXT,
      rating REAL DEFAULT 0,
      total_students INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT CHECK(status IN ('present','absent','late','excused')) NOT NULL DEFAULT 'present',
      check_in_time TEXT,
      check_out_time TEXT,
      method TEXT CHECK(method IN ('qr','manual')) DEFAULT 'manual',
      marked_by INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (marked_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      mentor_id INTEGER,
      category TEXT NOT NULL,
      score INTEGER NOT NULL CHECK(score >= 0 AND score <= 100),
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (mentor_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_user_id INTEGER NOT NULL,
      to_user_id INTEGER NOT NULL,
      type TEXT CHECK(type IN ('praise','improvement','general','task_review')) DEFAULT 'general',
      message TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      icon TEXT DEFAULT '🏆',
      points INTEGER DEFAULT 0,
      earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT CHECK(type IN ('info','success','warning','error')) DEFAULT 'info',
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      details TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      mentor_id INTEGER,
      duration TEXT,
      level TEXT DEFAULT 'beginner',
      max_students INTEGER DEFAULT 30,
      status TEXT CHECK(status IN ('active','draft','completed')) DEFAULT 'draft',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (mentor_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      course_id INTEGER,
      assigned_by INTEGER,
      deadline TEXT,
      max_score INTEGER DEFAULT 100,
      status TEXT CHECK(status IN ('active','closed')) DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES courses(id),
      FOREIGN KEY (assigned_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS task_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      file_url TEXT,
      comment TEXT,
      score INTEGER,
      feedback TEXT,
      status TEXT CHECK(status IN ('submitted','reviewed','resubmit')) DEFAULT 'submitted',
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      reviewed_at DATETIME,
      FOREIGN KEY (task_id) REFERENCES tasks(id),
      FOREIGN KEY (student_id) REFERENCES users(id)
    );
  `);

  // Seed default admin
  const adminExists = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  if (!adminExists) {
    const hashedPw = bcrypt.hashSync('admin123', 10);
    const adminInsert = db.prepare(`INSERT INTO users (username, email, password, full_name, role, status) VALUES (?, ?, ?, ?, ?, ?)`);
    adminInsert.run('admin', 'admin@unicorn.uz', hashedPw, 'Super Admin', 'admin', 'active');

    // Seed mentor
    const mentorPw = bcrypt.hashSync('mentor123', 10);
    const mentorRes = db.prepare(`INSERT INTO users (username, email, password, full_name, role, status) VALUES (?, ?, ?, ?, ?, ?)`).run('mentor1', 'mentor@unicorn.uz', mentorPw, 'Sardor Mentor', 'mentor', 'active');
    db.prepare(`INSERT INTO mentors (user_id, specialization, experience_years, bio) VALUES (?, ?, ?, ?)`).run(mentorRes.lastInsertRowid, 'Full Stack Development', 5, 'Senior Full Stack Developer');

    // Seed students
    const studentPw = bcrypt.hashSync('student123', 10);
    const names = ['Aziz Karimov', 'Malika Rashidova', 'Jasur Toshmatov', 'Nilufar Saidova', 'Bekzod Aliyev'];
    const universities = ['TATU', 'INHA', 'Westminster', 'MDIST', 'Amity'];
    const skillSets = [
      '["JavaScript","React","Node.js"]', '["Python","Django","ML"]', '["Java","Spring","Android"]',
      '["Flutter","Dart","Firebase"]', '["Go","Docker","K8s"]'
    ];
    for (let i = 0; i < names.length; i++) {
      const uname = names[i].toLowerCase().replace(' ', '.');
      const res = db.prepare(`INSERT INTO users (username, email, password, full_name, role, status) VALUES (?, ?, ?, ?, ?, ?)`)
        .run(uname, `${uname}@unicorn.uz`, studentPw, names[i], 'student', 'active');
      db.prepare(`INSERT INTO students (user_id, university, skills, technologies, github, level, total_score) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(res.lastInsertRowid, universities[i], skillSets[i], skillSets[i], `https://github.com/${uname}`, i < 2 ? 'intermediate' : 'beginner', Math.floor(Math.random() * 500) + 200);

      // Seed attendance
      for (let d = 1; d <= 15; d++) {
        const date = `2026-05-${String(d).padStart(2, '0')}`;
        const statuses = ['present', 'present', 'present', 'late', 'absent'];
        db.prepare(`INSERT INTO attendance (user_id, date, status, method, check_in_time) VALUES (?, ?, ?, ?, ?)`)
          .run(res.lastInsertRowid, date, statuses[Math.floor(Math.random() * statuses.length)], 'manual', '09:' + String(Math.floor(Math.random() * 30)).padStart(2, '0'));
      }

      // Seed ratings
      const cats = ['coding', 'teamwork', 'creativity', 'communication'];
      cats.forEach(cat => {
        db.prepare(`INSERT INTO ratings (student_id, mentor_id, category, score, comment) VALUES (?, ?, ?, ?, ?)`)
          .run(res.lastInsertRowid, mentorRes.lastInsertRowid, cat, Math.floor(Math.random() * 40) + 60, 'Good progress');
      });

      // Seed achievements
      if (i < 3) {
        db.prepare(`INSERT INTO achievements (user_id, title, description, icon, points) VALUES (?, ?, ?, ?, ?)`)
          .run(res.lastInsertRowid, 'First Login', 'Successfully logged in', '🚀', 10);
        db.prepare(`INSERT INTO achievements (user_id, title, description, icon, points) VALUES (?, ?, ?, ?, ?)`)
          .run(res.lastInsertRowid, 'Task Master', 'Completed 5 tasks', '⭐', 50);
      }
    }

    // Seed course
    db.prepare(`INSERT INTO courses (title, description, mentor_id, duration, level, status) VALUES (?, ?, ?, ?, ?, ?)`)
      .run('Full Stack Web Development', 'Complete web dev course from HTML to deployment', mentorRes.lastInsertRowid, '3 months', 'intermediate', 'active');
    db.prepare(`INSERT INTO courses (title, description, mentor_id, duration, level, status) VALUES (?, ?, ?, ?, ?, ?)`)
      .run('Python for Data Science', 'ML and AI fundamentals with Python', mentorRes.lastInsertRowid, '2 months', 'beginner', 'active');

    // Seed activity logs
    db.prepare(`INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)`).run(1, 'system_init', 'Platform initialized with seed data');

    console.log('✅ Database seeded with demo data');
  }

  console.log('✅ Database initialized successfully');
  return db;
}

module.exports = { getDb, initDatabase };
