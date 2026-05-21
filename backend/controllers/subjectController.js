const db = require('../config/db');

exports.getAll = async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, c.name AS course_name
      FROM subjects s
      JOIN courses c ON c.id = s.course_id
      ORDER BY s.semester, s.name
    `);
    res.json(rows);
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const { name, code, course_id, semester, credits } = req.body;
    const [r] = await db.query(
      'INSERT INTO subjects (name, code, course_id, semester, credits) VALUES (?, ?, ?, ?, ?)',
      [name, code, course_id, semester, credits || 4]
    );
    res.status(201).json({ id: r.insertId });
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const { name, code, course_id, semester, credits } = req.body;
    await db.query(
      'UPDATE subjects SET name=?, code=?, course_id=?, semester=?, credits=? WHERE id=?',
      [name, code, course_id, semester, credits, req.params.id]
    );
    res.json({ message: 'Updated' });
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    await db.query('DELETE FROM subjects WHERE id=?', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (e) { next(e); }
};

// POST /api/subjects/assign-teacher  { teacher_id, subject_id }
exports.assignTeacher = async (req, res, next) => {
  try {
    const { teacher_id, subject_id } = req.body;
    await db.query(
      'INSERT IGNORE INTO teacher_subjects (teacher_id, subject_id) VALUES (?, ?)',
      [teacher_id, subject_id]
    );
    res.json({ message: 'Assigned' });
  } catch (e) { next(e); }
};

// DELETE /api/subjects/assign-teacher  { teacher_id, subject_id }
exports.unassignTeacher = async (req, res, next) => {
  try {
    const { teacher_id, subject_id } = req.body;
    await db.query(
      'DELETE FROM teacher_subjects WHERE teacher_id=? AND subject_id=?',
      [teacher_id, subject_id]
    );
    res.json({ message: 'Unassigned' });
  } catch (e) { next(e); }
};

// GET /api/subjects/my  (teacher's subjects)
exports.mySubjects = async (req, res, next) => {
  try {
    const [t] = await db.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!t.length) return res.json([]);
    const [rows] = await db.query(`
      SELECT s.*, c.name AS course_name
      FROM teacher_subjects ts
      JOIN subjects s ON s.id = ts.subject_id
      JOIN courses c ON c.id = s.course_id
      WHERE ts.teacher_id = ?
    `, [t[0].id]);
    res.json(rows);
  } catch (e) { next(e); }
};

// GET /api/subjects/student  (student's subjects based on course+semester)
exports.studentSubjects = async (req, res, next) => {
  try {
    const [s] = await db.query(
      'SELECT course_id, semester FROM students WHERE user_id = ?',
      [req.user.id]
    );
    if (!s.length || !s[0].course_id) return res.json([]);
    const [rows] = await db.query(
      'SELECT * FROM subjects WHERE course_id=? AND semester=?',
      [s[0].course_id, s[0].semester]
    );
    res.json(rows);
  } catch (e) { next(e); }
};