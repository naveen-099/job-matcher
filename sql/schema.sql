CREATE DATABASE IF NOT EXISTS job_matcher;
USE job_matcher;

-- Store user resume profiles
CREATE TABLE IF NOT EXISTS profiles (
  id           INT NOT NULL AUTO_INCREMENT,
  email        VARCHAR(150) NOT NULL UNIQUE,
  name         VARCHAR(100),
  current_role VARCHAR(150),
  experience   INT DEFAULT 0,
  skills       JSON,
  target_roles JSON,
  location     VARCHAR(100) DEFAULT 'Bengaluru',
  resume_text  TEXT,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_email (email)
);

-- Store matched jobs
CREATE TABLE IF NOT EXISTS jobs (
  id           INT NOT NULL AUTO_INCREMENT,
  external_id  VARCHAR(255) UNIQUE,
  title        VARCHAR(255),
  company      VARCHAR(255),
  location     VARCHAR(255),
  salary       VARCHAR(255),
  description  TEXT,
  apply_url    VARCHAR(500),
  source       VARCHAR(50),
  posted_at    VARCHAR(100),
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_external (external_id)
);

-- Track applications per user
CREATE TABLE IF NOT EXISTS applications (
  id           INT NOT NULL AUTO_INCREMENT,
  profile_id   INT NOT NULL,
  job_id       INT NOT NULL,
  match_score  INT DEFAULT 0,
  match_reason TEXT,
  missing_skills JSON,
  status       ENUM('matched','viewed','applied','interview','rejected','offer') DEFAULT 'matched',
  applied_at   TIMESTAMP NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY unique_application (profile_id, job_id),
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

-- Track daily digest history
CREATE TABLE IF NOT EXISTS digests (
  id           INT NOT NULL AUTO_INCREMENT,
  profile_id   INT NOT NULL,
  jobs_found   INT DEFAULT 0,
  jobs_matched INT DEFAULT 0,
  sent_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (profile_id) REFERENCES profiles(id)
);
