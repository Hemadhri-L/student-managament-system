const db = require('../config/db');

// POST /api/marks/save  (teacher)
// body: { subject_id, records: [{student_id, internal_marks, external_marks}] }
exports.saveMarks = async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const { subject_id, records } = req.body;
    const [t] = await conn.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!t.length) return res.status(403).json({ message: 'Teacher profile missing' });
    const teacher_id = t[0].id;

    await conn.beginTransaction();
    for (const r of records) {
      await conn.query(`
        INSERT INTO marks (student_id, subject_id, teacher_id, internal_marks, external_marks)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          internal_marks = VALUES(internal_marks),
          external_marks = VALUES(external_marks),
          teacher_id = VALUES(teacher_id)
      `, [r.student_id, subject_id, teacher_id, r.internal_marks || 0, r.external_marks || 0]);
    }
    await conn.commit();

    const io = req.app.get('io');
    records.forEach(r => io.to(`user_${r.student_id}`).emit('marks:updated', { subject_id }));

    res.json({ message: 'Marks saved' });
  } catch (e) {
    await conn.rollback();
    next(e);
  } finally {
    conn.release();
  }
};

// PUT /api/marks/publish  body: { subject_id, published }
exports.togglePublish = async (req, res, next) => {
  try {
    const { subject_id, published } = req.body;
    await db.query(
      'UPDATE marks SET published = ? WHERE subject_id = ?',
      [published ? 1 : 0, subject_id]
    );
    const io = req.app.get('io');
    io.emit('marks:published', { subject_id, published });
    res.json({ message: 'Updated' });
  } catch (e) { next(e); }
};

// GET /api/marks/subject/:subjectId  (teacher)
exports.getSubjectMarks = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const [students] = await db.query(`
      SELECT s.id AS student_id, u.name, s.usn,
             COALESCE(m.internal_marks, 0) AS internal_marks,
             COALESCE(m.external_marks, 0) AS external_marks,
             COALESCE(m.published, 0) AS published
      FROM students s
      JOIN users u ON u.id = s.user_id
      JOIN subjects sub ON sub.course_id = s.course_id AND sub.semester = s.semester
      LEFT JOIN marks m ON m.student_id = s.id AND m.subject_id = sub.id
      WHERE sub.id = ?
      ORDER BY u.name
    `, [subjectId]);
    res.json(students);
  } catch (e) { next(e); }
};

// GET /api/marks/student/me
exports.getMyMarks = async (req, res, next) => {
  try {
    const [s] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!s.length) return res.json({ marks: [], gpa: 0 });

    const [marks] = await db.query(`
      SELECT m.*, sub.name AS subject_name, sub.code, sub.credits
      FROM marks m
      JOIN subjects sub ON sub.id = m.subject_id
      WHERE m.student_id = ? AND m.published = 1
    `, [s[0].id]);

    // Simple GPA: total% scaled to 10
    let totalPerc = 0, count = 0;
    marks.forEach(m => {
      const total = parseFloat(m.internal_marks) + parseFloat(m.external_marks);
      const max = parseFloat(m.max_internal) + parseFloat(m.max_external);
      if (max > 0) { totalPerc += (total / max) * 100; count++; }
    });
    const avgPerc = count ? totalPerc / count : 0;
    const gpa = +(avgPerc / 10).toFixed(2);

    res.json({ marks, gpa, averagePercentage: +avgPerc.toFixed(2) });
  } catch (e) { next(e); }
};