const db = require('../config/db');

exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file' });
    const url = `/uploads/${req.file.filename}`;
    await db.query('UPDATE users SET profile_image = ? WHERE id = ?', [url, req.user.id]);
    res.json({ profile_image: url });
  } catch (e) { next(e); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    await db.query('UPDATE users SET name = ?, phone = ? WHERE id = ?', [name, phone, req.user.id]);
    res.json({ message: 'Profile updated' });
  } catch (e) { next(e); }
};