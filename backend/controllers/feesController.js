const db = require('../config/db');

function computeStatus(total, paid) {
  if (paid <= 0) return 'unpaid';
  if (paid >= total) return 'paid';
  return 'partial';
}

// POST /api/fees  body: { student_id, total_amount, paid_amount, due_date }
exports.createFee = async (req, res, next) => {
  try {
    const { student_id, total_amount, paid_amount = 0, due_date } = req.body;
    const status = computeStatus(total_amount, paid_amount);
    const [r] = await db.query(
      `INSERT INTO fees (student_id, total_amount, paid_amount, due_date, status)
       VALUES (?, ?, ?, ?, ?)`,
      [student_id, total_amount, paid_amount, due_date, status]
    );

    const io = req.app.get('io');
    const [u] = await db.query('SELECT user_id FROM students WHERE id = ?', [student_id]);
    if (u.length) io.to(`user_${u[0].user_id}`).emit('fees:updated');

    res.status(201).json({ id: r.insertId });
  } catch (e) { next(e); }
};

// PUT /api/fees/:id  body: { paid_amount }
exports.updateFee = async (req, res, next) => {
  try {
    const { paid_amount } = req.body;
    const [rows] = await db.query('SELECT * FROM fees WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    const fee = rows[0];
    const status = computeStatus(fee.total_amount, paid_amount);
    await db.query(
      'UPDATE fees SET paid_amount=?, status=? WHERE id=?',
      [paid_amount, status, req.params.id]
    );

    const io = req.app.get('io');
    const [u] = await db.query('SELECT user_id FROM students WHERE id = ?', [fee.student_id]);
    if (u.length) io.to(`user_${u[0].user_id}`).emit('fees:updated');

    res.json({ message: 'Updated' });
  } catch (e) { next(e); }
};

// GET /api/fees  (admin)
exports.getAllFees = async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT f.*, u.name AS student_name, s.usn
      FROM fees f
      JOIN students s ON s.id = f.student_id
      JOIN users u ON u.id = s.user_id
      ORDER BY f.due_date DESC
    `);
    res.json(rows);
  } catch (e) { next(e); }
};

// GET /api/fees/me  (student)
exports.getMyFees = async (req, res, next) => {
  try {
    const [s] = await db.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!s.length) return res.json([]);
    const [rows] = await db.query(
      'SELECT * FROM fees WHERE student_id = ? ORDER BY due_date DESC',
      [s[0].id]
    );
    res.json(rows);
  } catch (e) { next(e); }
};

exports.deleteFee = async (req, res, next) => {
  try {
    await db.query('DELETE FROM fees WHERE id = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (e) { next(e); }
};