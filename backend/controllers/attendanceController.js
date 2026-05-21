const db = require('../config/db');

// ============================================================
// WEIGHTED ATTENDANCE FORMULA (used everywhere)
// present = 1.0, late = 0.5, absent = 0.0
// percentage = (weighted_sum / total_records) * 100
// ============================================================
const WEIGHTED_SQL = `
  SUM(CASE
    WHEN status='present' THEN 1
    WHEN status='late' THEN 0.5
    ELSE 0
  END)
`;

// Helper: round to 1 decimal
const toPercent = (weighted, total) =>
  total > 0 ? Number(((weighted / total) * 100).toFixed(1)) : 0;

// ============================================================
// POST /api/attendance/mark   (teacher)
// body: { subject_id, date, records: [{student_id, status}] }
// ============================================================
exports.markAttendance = async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const { subject_id, date, records } = req.body;
    if (!subject_id || !date || !Array.isArray(records))
      return res.status(400).json({ message: 'Invalid payload' });

    const [t] = await conn.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!t.length) return res.status(403).json({ message: 'Teacher profile missing' });
    const teacher_id = t[0].id;

    await conn.beginTransaction();
    for (const r of records) {
      await conn.query(
        `INSERT INTO attendance (student_id, subject_id, teacher_id, date, status)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), teacher_id = VALUES(teacher_id)`,
        [r.student_id, subject_id, teacher_id, date, r.status]
      );
    }
    await conn.commit();

    // Real-time push
    const io = req.app.get('io');
    // Notify each affected student
    for (const r of records) {
      const [u] = await db.query('SELECT user_id FROM students WHERE id = ?', [r.student_id]);
      if (u.length) {
        io.to(`user_${u[0].user_id}`).emit('attendance:updated', { subject_id, date });
      }
    }
    io.emit('dashboard:refresh');

    res.json({ message: 'Attendance saved' });
  } catch (e) {
    await conn.rollback();
    next(e);
  } finally {
    conn.release();
  }
};

// ============================================================
// GET /api/attendance/subject/:subjectId?date=YYYY-MM-DD   (teacher)
// ============================================================
exports.getSubjectAttendance = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const { date } = req.query;

    const [students] = await db.query(`
      SELECT s.id AS student_id, u.name, s.usn
      FROM students s
      JOIN users u ON u.id = s.user_id
      JOIN subjects sub ON sub.course_id = s.course_id AND sub.semester = s.semester
      WHERE sub.id = ?
      ORDER BY u.name
    `, [subjectId]);

    let attendanceMap = {};
    if (date) {
      const [att] = await db.query(
        'SELECT student_id, status FROM attendance WHERE subject_id = ? AND date = ?',
        [subjectId, date]
      );
      att.forEach(a => { attendanceMap[a.student_id] = a.status; });
    }

    res.json(students.map(s => ({ ...s, status: attendanceMap[s.student_id] || null })));
  } catch (e) { next(e); }
};

// ============================================================
// GET /api/attendance/student/me   (student dashboard summary)
// Returns weighted overall + per-subject percentages
// ============================================================
exports.getMyAttendance = async (req, res, next) => {
  try {
    const [s] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!s.length) {
      return res.json({ overall: 0, totals: { total: 0, present: 0, absent: 0, late: 0 }, subjects: [] });
    }
    const studentId = s[0].id;

    // Overall totals + weighted
    const [[overall]] = await db.query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status='late' THEN 1 ELSE 0 END) AS late,
        ${WEIGHTED_SQL} AS weighted
      FROM attendance WHERE student_id = ?
    `, [studentId]);

    const overallPerc = toPercent(overall.weighted, overall.total);

    // Per-subject summary (weighted)
    const [subjects] = await db.query(`
      SELECT
        sub.id AS subject_id,
        sub.name AS subject_name,
        sub.code AS subject_code,
        COUNT(a.id) AS total,
        SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN a.status='absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN a.status='late' THEN 1 ELSE 0 END) AS late,
        ${WEIGHTED_SQL.replace(/status/g, 'a.status')} AS weighted
      FROM attendance a
      JOIN subjects sub ON sub.id = a.subject_id
      WHERE a.student_id = ?
      GROUP BY sub.id, sub.name, sub.code
      ORDER BY sub.name
    `, [studentId]);

    const subjectStats = subjects.map(s => ({
      subject_id: s.subject_id,
      subject_name: s.subject_name,
      subject_code: s.subject_code,
      percentage: toPercent(s.weighted, s.total),
      totals: {
        total: Number(s.total),
        present: Number(s.present),
        absent: Number(s.absent),
        late: Number(s.late),
      },
    }));

    res.json({
      overall: overallPerc,
      totals: {
        total: Number(overall.total) || 0,
        present: Number(overall.present) || 0,
        absent: Number(overall.absent) || 0,
        late: Number(overall.late) || 0,
      },
      subjects: subjectStats,
    });
  } catch (e) { next(e); }
};

// ============================================================
// GET /api/attendance/student/me/full
// Returns complete data per subject: calendar records + monthly trend
// Structure used by the new MyAttendance page
// ============================================================
exports.getMyFullAttendance = async (req, res, next) => {
  try {
    const [s] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!s.length) return res.json({ overall: 0, totals: {}, subjects: [] });
    const studentId = s[0].id;

    // 1) Overall
    const [[overall]] = await db.query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status='late' THEN 1 ELSE 0 END) AS late,
        ${WEIGHTED_SQL} AS weighted
      FROM attendance WHERE student_id = ?
    `, [studentId]);

    // 2) Per-subject aggregates
    const [subjects] = await db.query(`
      SELECT
        sub.id AS subject_id,
        sub.name AS subject_name,
        sub.code AS subject_code,
        COUNT(a.id) AS total,
        SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN a.status='absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN a.status='late' THEN 1 ELSE 0 END) AS late,
        ${WEIGHTED_SQL.replace(/status/g, 'a.status')} AS weighted
      FROM attendance a
      JOIN subjects sub ON sub.id = a.subject_id
      WHERE a.student_id = ?
      GROUP BY sub.id, sub.name, sub.code
      ORDER BY sub.name
    `, [studentId]);

    // 3) Calendar records per subject
    const [calRows] = await db.query(`
      SELECT subject_id, DATE_FORMAT(date, '%Y-%m-%d') AS date, status
      FROM attendance
      WHERE student_id = ?
      ORDER BY date ASC
    `, [studentId]);

    // 4) Monthly trend per subject (weighted)
    const [trendRows] = await db.query(`
      SELECT
        subject_id,
        DATE_FORMAT(date, '%Y-%m') AS month,
        COUNT(*) AS total,
        ${WEIGHTED_SQL} AS weighted
      FROM attendance
      WHERE student_id = ?
      GROUP BY subject_id, month
      ORDER BY month ASC
    `, [studentId]);

    // Group calendar + trends by subject_id
    const calBySubject = {};
    calRows.forEach(r => {
      if (!calBySubject[r.subject_id]) calBySubject[r.subject_id] = [];
      calBySubject[r.subject_id].push({ date: r.date, status: r.status });
    });

    const trendBySubject = {};
    trendRows.forEach(r => {
      if (!trendBySubject[r.subject_id]) trendBySubject[r.subject_id] = [];
      trendBySubject[r.subject_id].push({
        month: r.month,
        percentage: toPercent(r.weighted, r.total),
      });
    });

    const subjectData = subjects.map(s => ({
      subject_id: s.subject_id,
      subject_name: s.subject_name,
      subject_code: s.subject_code,
      percentage: toPercent(s.weighted, s.total),
      totals: {
        total: Number(s.total),
        present: Number(s.present),
        absent: Number(s.absent),
        late: Number(s.late),
      },
      calendarRecords: calBySubject[s.subject_id] || [],
      monthlyTrend: trendBySubject[s.subject_id] || [],
    }));

    res.json({
      overall: toPercent(overall.weighted, overall.total),
      totals: {
        total: Number(overall.total) || 0,
        present: Number(overall.present) || 0,
        absent: Number(overall.absent) || 0,
        late: Number(overall.late) || 0,
      },
      subjects: subjectData,
    });
  } catch (e) { next(e); }
};

// ============================================================
// GET /api/attendance/admin/overview
// Aggregated attendance stats for admin dashboard
// ============================================================
exports.getAdminOverview = async (req, res, next) => {
  try {
    const [[totals]] = await db.query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status='late' THEN 1 ELSE 0 END) AS late,
        ${WEIGHTED_SQL} AS weighted
      FROM attendance
    `);

    // Monthly trend (last 12 months, weighted)
    const [monthly] = await db.query(`
      SELECT
        DATE_FORMAT(date, '%Y-%m') AS month,
        COUNT(*) AS total,
        ${WEIGHTED_SQL} AS weighted
      FROM attendance
      WHERE date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
      GROUP BY month
      ORDER BY month ASC
    `);

    res.json({
      totals: {
        total: Number(totals.total) || 0,
        present: Number(totals.present) || 0,
        absent: Number(totals.absent) || 0,
        late: Number(totals.late) || 0,
      },
      averagePercentage: toPercent(totals.weighted, totals.total),
      monthlyTrend: monthly.map(m => ({
        month: m.month,
        percentage: toPercent(m.weighted, m.total),
      })),
    });
  } catch (e) { next(e); }
};