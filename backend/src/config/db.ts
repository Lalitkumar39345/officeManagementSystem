import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'oms_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

export const testConnection = async (): Promise<void> => {
  try {
    const connection = await pool.getConnection();
    console.log(' Successfully connected to MySQL database:', process.env.DB_NAME || 'oms_db');
    connection.release();
  } catch (error: any) {
    console.error(' Database connection failed:', error.message);
    console.error('Please ensure MySQL service in XAMPP is running and oms_db database is imported.');
  }
};

export default pool;
