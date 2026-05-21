const db = require('../config/db');

// GET /api/users/students
exports.getAllStudents = async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT s.id, s.user_id, s.usn, s.course_id, s.semester, s.joined_date,
             u.name, u.email, u.phone, u.profile_image,
             c.name AS course_name
      FROM students s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN courses c ON c.id = s.course_id
      ORDER BY s.id DESC
    `);
    res.json(rows);
  } catch (e) { next(e); }
};

// GET /api/users/teachers
exports.getAllTeachers = async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT t.id, t.user_id, t.employee_id, t.department, t.joined_date,
             u.name, u.email, u.phone, u.profile_image,
             (SELECT COUNT(*) FROM teacher_subjects ts WHERE ts.teacher_id = t.id) AS subject_count
      FROM teachers t
      JOIN users u ON u.id = t.user_id
      ORDER BY t.id DESC
    `);
    res.json(rows);
  } catch (e) { next(e); }
};

// POST /api/users/promote/:userId  -> student to teacher
exports.promoteToTeacher = async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const userId = req.params.userId;
    const [u] = await conn.query('SELECT * FROM users WHERE id = ?', [userId]);
    if (!u.length) return res.status(404).json({ message: 'User not found' });
    if (u[0].role === 'teacher') return res.status(400).json({ message: 'Already a teacher' });

    await conn.beginTransaction();

    // Update role
    await conn.query(`UPDATE users SET role = 'teacher' WHERE id = ?`, [userId]);

    // Remove from students
    await conn.query(`DELETE FROM students WHERE user_id = ?`, [userId]);

    // Generate employee_id
    const year = new Date().getFullYear();
    const [last] = await conn.query(
      `SELECT employee_id FROM teachers WHERE employee_id LIKE ? ORDER BY id DESC LIMIT 1`,
      [`EMP${year}%`]
    );
    let nextNum = 1;
    if (last.length) {
      nextNum = parseInt(last[0].employee_id.slice(7), 10) + 1;
    }
    const empId = `EMP${year}${String(nextNum).padStart(4, '0')}`;

    await conn.query(
      `INSERT INTO teachers (user_id, employee_id) VALUES (?, ?)`,
      [userId, empId]
    );

    await conn.commit();
    res.json({ message: 'Promoted', employee_id: empId });
  } catch (e) {
    await conn.rollback();
    next(e);
  } finally {
    conn.release();
  }
};

// PUT /api/users/students/:id/assign  body: { course_id, semester }
exports.assignStudent = async (req, res, next) => {
  try {
    const { course_id, semester } = req.body;
    await db.query(
      `UPDATE students SET course_id = ?, semester = ? WHERE id = ?`,
      [course_id || null, semester || 1, req.params.id]
    );
    res.json({ message: 'Assigned' });
  } catch (e) { next(e); }
};

// DELETE /api/users/:id
exports.deleteUser = async (req, res, next) => {
  try {
    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (e) { next(e); }
};

// GET /api/users/dashboard-stats (admin)
// GET /api/users/dashboard-stats (admin)
exports.getDashboardStats = async (req, res, next) => {
  try {
    const [[s]] = await db.query('SELECT COUNT(*) AS c FROM students');
    const [[t]] = await db.query('SELECT COUNT(*) AS c FROM teachers');
    const [[c]] = await db.query('SELECT COUNT(*) AS c FROM courses');
    const [[sub]] = await db.query('SELECT COUNT(*) AS c FROM subjects');

    // Weighted attendance aggregate
    const [[att]] = await db.query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status='late' THEN 1 ELSE 0 END) AS late,
        SUM(CASE
          WHEN status='present' THEN 1
          WHEN status='late' THEN 0.5
          ELSE 0
        END) AS weighted
      FROM attendance
    `);

    const avgAttendance = att.total > 0
      ? Number(((att.weighted / att.total) * 100).toFixed(1))
      : 0;

    // Fees aggregate (counts + amounts)
    const [[feesCount]] = await db.query(`
      SELECT
        SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) AS paid,
        SUM(CASE WHEN status='partial' THEN 1 ELSE 0 END) AS partial,
        SUM(CASE WHEN status='unpaid' THEN 1 ELSE 0 END) AS unpaid,
        COALESCE(SUM(total_amount), 0) AS totalAmount,
        COALESCE(SUM(paid_amount), 0) AS paidAmount
      FROM fees
    `);

    const [recentNotifications] = await db.query(`
      SELECT id, title, message, created_at FROM notifications
      ORDER BY created_at DESC LIMIT 5
    `);

    res.json({
      students: s.c,
      teachers: t.c,
      courses: c.c,
      subjects: sub.c,
      attendance: {
        total: Number(att.total) || 0,
        present: Number(att.present) || 0,
        absent: Number(att.absent) || 0,
        late: Number(att.late) || 0,
        averagePercentage: avgAttendance,
      },
      fees: {
        paid: Number(feesCount.paid) || 0,
        partial: Number(feesCount.partial) || 0,
        unpaid: Number(feesCount.unpaid) || 0,
        totalAmount: Number(feesCount.totalAmount) || 0,
        paidAmount: Number(feesCount.paidAmount) || 0,
        pendingAmount:
          Number(feesCount.totalAmount || 0) - Number(feesCount.paidAmount || 0),
      },
      recentNotifications,
    });
  } catch (e) { next(e); }
};