const bcrypt = require('bcryptjs');
const db = require('../config/db');

async function seedAdmin() {
  try {
    const hash = await bcrypt.hash('admin123', 10);
    await db.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ('System Admin', 'admin@erp.com', ?, 'admin')
       ON DUPLICATE KEY UPDATE password = VALUES(password)`,
      [hash]
    );
    console.log('✅ Admin seeded: admin@erp.com / admin123');
    process.exit(0);
  } catch (e) {
    console.error('Seed error:', e);
    process.exit(1);
  }
}

seedAdmin();