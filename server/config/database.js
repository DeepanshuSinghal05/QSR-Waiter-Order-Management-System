import mysql from 'mysql2'

// Create connection pool
export const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  port: 3306,
  database: 'TASK',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
})

// Promisify for async/await
export const pool = db.promise()



