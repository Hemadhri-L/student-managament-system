const db = require('../config/db');

exports.getAll = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM courses ORDER BY id DESC');
    res.json(rows);
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const { name, code, duration_years } = req.body;
    const [r] = await db.query(
      'INSERT INTO courses (name, code, duration_years) VALUES (?, ?, ?)',
      [name, code, duration_years || 4]
    );
    res.status(201).json({ id: r.insertId, name, code, duration_years });
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const { name, code, duration_years } = req.body;
    await db.query(
      'UPDATE courses SET name=?, code=?, duration_years=? WHERE id=?',
      [name, code, duration_years, req.params.id]
    );
    res.json({ message: 'Updated' });
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    await db.query('DELETE FROM courses WHERE id=?', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (e) { next(e); }
};