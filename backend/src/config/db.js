const mysql = require("mysql2/promise");
const fs = require("node:fs");

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || "localhost",
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "lodgeme_db",
  ...(process.env.DB_SSL_CA_FILE ? { ssl: { ca: fs.readFileSync(process.env.DB_SSL_CA_FILE), rejectUnauthorized: true } } : {}),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 100,
});

module.exports = pool;
