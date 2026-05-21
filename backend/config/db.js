const mysql = require('mysql2');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

if (process.env.DB_SSL === 'true') {
  dbConfig.ssl = {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true,
  };
}

const pool = mysql.createPool(dbConfig);

// Promise wrapper so we can use async/await
const db = pool.promise();

// Test connection
db.query('SELECT 1')
  .then(() => console.log('✅ MySQL connected'))
  .catch((err) => console.error('❌ MySQL connection error:', err.message));

module.exports = db;