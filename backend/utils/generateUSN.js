const db = require('../config/db');

async function generateUSN() {
  const year = new Date().getFullYear();
  const prefix = `STU${year}`;

  const [rows] = await db.query(
    `SELECT usn FROM students WHERE usn LIKE ? ORDER BY id DESC LIMIT 1`,
    [`${prefix}%`]
  );

  let nextNum = 1;
  if (rows.length > 0) {
    const lastUsn = rows[0].usn;             // e.g. STU20260007
    const numPart = parseInt(lastUsn.slice(7), 10);
    nextNum = numPart + 1;
  }
  return `${prefix}${String(nextNum).padStart(4, '0')}`;
}

module.exports = generateUSN;