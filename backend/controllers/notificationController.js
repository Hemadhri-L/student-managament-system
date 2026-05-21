const db = require('../config/db');

// Helper: get target user_ids by audience
async function resolveAudience(audience_type, audience_value) {
  let sql = '';
  let params = [];
  switch (audience_type) {
    case 'all':
      sql = `SELECT user_id FROM students`;
      break;
    case 'course':
      sql = `SELECT user_id FROM students WHERE course_id = ?`;
      params = [audience_value];
      break;
    case 'semester':
      sql = `SELECT user_id FROM students WHERE semester = ?`;
      params = [audience_value];
      break;
    case 'subject':
      sql = `
        SELECT s.user_id FROM students s
        JOIN subjects sub ON sub.course_id = s.course_id AND sub.semester = s.semester
        WHERE sub.id = ?`;
      params = [audience_value];
      break;
    case 'student':
      sql = `SELECT user_id FROM students WHERE id = ?`;
      params = [audience_value];
      break;
    default:
      return [];
  }
  const [rows] = await db.query(sql, params);
  return rows.map(r => r.user_id);
}

// POST /api/notifications
// body: { title, message, audience_type, audience_value }
exports.send = async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const { title, message, audience_type, audience_value } = req.body;
    if (!title || !message || !audience_type)
      return res.status(400).json({ message: 'Missing fields' });

    await conn.beginTransaction();

    const [r] = await conn.query(
      `INSERT INTO notifications (sender_id, title, message, audience_type, audience_value)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, title, message, audience_type, audience_value || null]
    );
    const notifId = r.insertId;

    const userIds = await resolveAudience(audience_type, audience_value);
    for (const uid of userIds) {
      await conn.query(
        `INSERT INTO notification_recipients (notification_id, user_id) VALUES (?, ?)`,
        [notifId, uid]
      );
    }

    await conn.commit();

    // Realtime push
    const io = req.app.get('io');
    const payload = { id: notifId, title, message, created_at: new Date(), sender: req.user.name };
    userIds.forEach(uid => io.to(`user_${uid}`).emit('notification:new', payload));

    res.status(201).json({ id: notifId, recipients: userIds.length });
  } catch (e) {
    await conn.rollback();
    next(e);
  } finally {
    conn.release();
  }
};

// GET /api/notifications/me  — current user's inbox
exports.myInbox = async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT n.id, n.title, n.message, n.created_at,
             u.name AS sender, nr.is_read
      FROM notification_recipients nr
      JOIN notifications n ON n.id = nr.notification_id
      JOIN users u ON u.id = n.sender_id
      WHERE nr.user_id = ?
      ORDER BY n.created_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (e) { next(e); }
};

// GET /api/notifications/me/unread-count
exports.unreadCount = async (req, res, next) => {
  try {
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS c FROM notification_recipients WHERE user_id = ? AND is_read = 0`,
      [req.user.id]
    );
    res.json({ count: row.c });
  } catch (e) { next(e); }
};

// PUT /api/notifications/:id/read
exports.markRead = async (req, res, next) => {
  try {
    await db.query(
      `UPDATE notification_recipients SET is_read = 1, read_at = NOW()
       WHERE notification_id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Marked read' });
  } catch (e) { next(e); }
};

// PUT /api/notifications/read-all
exports.markAllRead = async (req, res, next) => {
  try {
    await db.query(
      `UPDATE notification_recipients SET is_read = 1, read_at = NOW() WHERE user_id = ?`,
      [req.user.id]
    );
    res.json({ message: 'All marked read' });
  } catch (e) { next(e); }
};

// GET /api/notifications  (admin – list all sent)
exports.listAll = async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT n.*, u.name AS sender,
             (SELECT COUNT(*) FROM notification_recipients nr WHERE nr.notification_id = n.id) AS recipients
      FROM notifications n
      JOIN users u ON u.id = n.sender_id
      ORDER BY n.created_at DESC
    `);
    res.json(rows);
  } catch (e) { next(e); }
};