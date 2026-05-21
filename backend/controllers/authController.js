const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const generateUSN = require('../utils/generateUSN');

const signToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

// POST /api/auth/register  -> always creates a STUDENT
exports.register = async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: 'Missing fields' });

    const [exists] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.length) return res.status(409).json({ message: 'Email already used' });

    const hash = await bcrypt.hash(password, 10);

    await conn.beginTransaction();
    const [u] = await conn.query(
      `INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, 'student', ?)`,
      [name, email, hash, phone || null]
    );
    const userId = u.insertId;

    const usn = await generateUSN();
    await conn.query(
      `INSERT INTO students (user_id, usn) VALUES (?, ?)`,
      [userId, usn]
    );
    await conn.commit();

    const user = { id: userId, name, email, role: 'student' };
    const token = signToken(user);
    res.status(201).json({ token, user: { ...user, usn } });
  } catch (e) {
    await conn.rollback();
    next(e);
  } finally {
    conn.release();
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });

    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken(user);
    const safe = {
      id: user.id, name: user.name, email: user.email,
      role: user.role, profile_image: user.profile_image, phone: user.phone,
    };
    res.json({ token, user: safe });
  } catch (e) { next(e); }
};

// GET /api/auth/me
exports.me = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, email, role, profile_image, phone FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'User not found' });
    const user = rows[0];

    // Attach role-specific info
    if (user.role === 'student') {
      const [s] = await db.query(
        `SELECT usn, course_id, semester, joined_date FROM students WHERE user_id = ?`,
        [user.id]
      );
      if (s.length) Object.assign(user, s[0]);
    } else if (user.role === 'teacher') {
      const [t] = await db.query(
        `SELECT employee_id, department, joined_date FROM teachers WHERE user_id = ?`,
        [user.id]
      );
      if (t.length) Object.assign(user, t[0]);
    }
    res.json({ user });
  } catch (e) { next(e); }
};

// PUT /api/auth/change-password
exports.changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const [rows] = await db.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found' });

    const ok = await bcrypt.compare(oldPassword, rows[0].password);
    if (!ok) return res.status(401).json({ message: 'Current password is incorrect' });

    const hash = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'Password updated' });
  } catch (e) { next(e); }
};