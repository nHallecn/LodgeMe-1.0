const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || "localhost",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  ssl: process.env.DB_TLS === "true"
    ? { rejectUnauthorized: true, ...(process.env.DB_TLS_CA ? { ca: process.env.DB_TLS_CA } : {}) }
    : undefined,
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "lodgeme_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 100,
});

module.exports = pool;
