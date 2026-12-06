DROP DATABASE IF EXISTS portfolio_db;
CREATE DATABASE portfolio_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE portfolio_db;

CREATE TABLE users (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE email_verification_tokens (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_evt_user_id (user_id),
  CONSTRAINT fk_verify_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE skills (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'General',
  level INT NOT NULL DEFAULT 80,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE projects (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Web Development',
  description TEXT NOT NULL,
  image_url LONGTEXT NULL,
  live_url VARCHAR(255) NULL,
  repo_url VARCHAR(255) NULL,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO users (full_name, email, password_hash, role, is_verified) VALUES
  ('Admin User', 'admin@portfolio.local', 'change_this_password_hash', 'admin', 1);

INSERT INTO skills (name, category, level) VALUES
  ('HTML5 & CSS3', 'Frontend', 90),
  ('JavaScript (ES6+)', 'Frontend', 85),
  ('Node.js & Express', 'Backend', 85),
  ('MySQL & SQL', 'Database', 80);

INSERT INTO projects (title, category, description, image_url, live_url, repo_url, featured) VALUES
  ('Viola Personal Portfolio', 'Full-Stack Web', 'Full-stack personal portfolio application built with Node.js, Express, HTML/JavaScript, and MySQL.', NULL, 'http://localhost:5000/frontend/index.html', NULL, 1);
