import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const DB_HOST = process.env.DB_HOST;
const DB_PORT = process.env.DB_PORT;
const DB_USER = process.env.DB_USER;
const DB_PASSWORD = process.env.DB_PASSWORD;
const DB_NAME = process.env.DB_NAME;

// Connection pool (no database selected yet, so we can CREATE DATABASE IF NOT EXISTS)
const rootPool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  waitForConnections: true,
  connectionLimit: 5,
});

// Main pool scoped to the app database
const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

/**
 * Ensures the database and the `profiles` table exist.
 * Safe to call every time the server starts.
 */
 const initDatabase = async () => {
  // 1. Create database if it doesn't exist
  await rootPool.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);

  // 2. Create table if it doesn't exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS profiles (
      id                  INT AUTO_INCREMENT PRIMARY KEY,
      github_id           BIGINT NOT NULL UNIQUE,
      username            VARCHAR(255) NOT NULL UNIQUE,
      name                VARCHAR(255),
      avatar_url          VARCHAR(500),
      bio                 TEXT,
      company             VARCHAR(255),
      location            VARCHAR(255),
      blog                VARCHAR(500),
      email               VARCHAR(255),
      twitter_username    VARCHAR(255),
      html_url            VARCHAR(500),

      public_repos        INT DEFAULT 0,
      public_gists        INT DEFAULT 0,
      followers            INT DEFAULT 0,
      following            INT DEFAULT 0,

      follower_following_ratio   DECIMAL(10,2) DEFAULT 0,
      account_age_days           INT DEFAULT 0,
      account_age_years          DECIMAL(5,2) DEFAULT 0,
      total_stars                 INT DEFAULT 0,
      total_forks                 INT DEFAULT 0,
      most_used_language          VARCHAR(100),
      top_languages                JSON,
      most_starred_repo           VARCHAR(255),
      most_starred_repo_stars     INT DEFAULT 0,
      activity_score               DECIMAL(10,2) DEFAULT 0,

      github_created_at   DATETIME,
      github_updated_at   DATETIME,
      analyzed_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      last_refreshed_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  console.log(`✅ Database "${DB_NAME}" and table "profiles" are ready.`);
}

export { pool, initDatabase };
