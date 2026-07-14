-- GitHub Profile Analyzer - Database Schema
-- Run this once to set up the database, or let the app auto-create it on startup.

CREATE DATABASE IF NOT EXISTS github_analyzer;
USE github_analyzer;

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

    -- Core insights
    public_repos        INT DEFAULT 0,
    public_gists        INT DEFAULT 0,
    followers           INT DEFAULT 0,
    following           INT DEFAULT 0,

    -- Derived / computed insights
    follower_following_ratio   DECIMAL(10,2) DEFAULT 0,
    account_age_days           INT DEFAULT 0,
    account_age_years          DECIMAL(5,2) DEFAULT 0,
    total_stars                INT DEFAULT 0,
    total_forks                INT DEFAULT 0,
    most_used_language         VARCHAR(100),
    top_languages               JSON,
    most_starred_repo          VARCHAR(255),
    most_starred_repo_stars    INT DEFAULT 0,
    activity_score              DECIMAL(10,2) DEFAULT 0,

    github_created_at  DATETIME,
    github_updated_at  DATETIME,
    analyzed_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_refreshed_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE INDEX idx_username ON profiles (username);
CREATE INDEX idx_followers ON profiles (followers);
