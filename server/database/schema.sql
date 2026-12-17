-- CareerBridge schema (PostgreSQL). Re-running this wipes all data: DEV ONLY.
DROP TABLE IF EXISTS files,mock_answers, mock_attempts, mock_questions, audit_logs, notifications,
  internship_feedback, final_reports, evaluations, attendance_records, logbook_entries,
  internship_approval_history, internships, offers, interview_feedback, interviews,
  application_status_history, applications, saved_jobs, job_skills, job_postings, companies,
  student_skills, skills, education, student_profiles, departments, users CASCADE;

-- ===== USERS AND PROFILES =====
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('student','employer','coordinator','evaluator','admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE student_profiles (
  user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  department_id INT REFERENCES departments(id),
  roll_number VARCHAR(30) UNIQUE,
  phone VARCHAR(20),
  bio TEXT,
  portfolio_url VARCHAR(255),
  cv_path VARCHAR(255),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE education (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES student_profiles(user_id) ON DELETE CASCADE,
  institution VARCHAR(150) NOT NULL,
  degree VARCHAR(100) NOT NULL,
  field_of_study VARCHAR(100),
  start_year INT,
  end_year INT,
  cgpa NUMERIC(3,2) CHECK (cgpa BETWEEN 0 AND 4)
);

CREATE TABLE skills (
  id SERIAL PRIMARY KEY,
  name VARCHAR(60) UNIQUE NOT NULL
);

CREATE TABLE student_skills (
  student_id INT NOT NULL REFERENCES student_profiles(user_id) ON DELETE CASCADE,
  skill_id INT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (student_id, skill_id)
);

-- ===== COMPANIES AND JOBS =====
CREATE TABLE companies (
  id SERIAL PRIMARY KEY,
  owner_id INT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  industry VARCHAR(100),
  website VARCHAR(255),
  location VARCHAR(100),
  description TEXT,
  verification_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending','verified','rejected')),
  verified_by INT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE job_postings (
  id SERIAL PRIMARY KEY,
  company_id INT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  location VARCHAR(100),
  work_mode VARCHAR(10) NOT NULL DEFAULT 'onsite' CHECK (work_mode IN ('onsite','remote','hybrid')),
  duration_weeks INT CHECK (duration_weeks > 0),
  deadline DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','closed')),
  reviewed_by INT REFERENCES users(id),
  review_remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE job_skills (
  job_id INT NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  skill_id INT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, skill_id)
);

CREATE TABLE saved_jobs (
  student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INT NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (student_id, job_id)
);

-- ===== APPLICATIONS AND HIRING PIPELINE =====
CREATE TABLE applications (
  id SERIAL PRIMARY KEY,
  job_id INT NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cover_letter TEXT,
  cv_path VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'applied'
    CHECK (status IN ('applied','screening','shortlisted','interview','offered','hired','rejected','withdrawn')),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_application UNIQUE (job_id, student_id)
);

CREATE TABLE application_status_history (
  id SERIAL PRIMARY KEY,
  application_id INT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  old_status VARCHAR(20),
  new_status VARCHAR(20) NOT NULL,
  changed_by INT REFERENCES users(id),
  note TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE interviews (
  id SERIAL PRIMARY KEY,
  application_id INT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  mode VARCHAR(10) NOT NULL CHECK (mode IN ('online','onsite','phone')),
  location_or_link VARCHAR(255),
  status VARCHAR(15) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled')),
  created_by INT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE interview_feedback (
  id SERIAL PRIMARY KEY,
  interview_id INT UNIQUE NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comments TEXT,
  recommendation VARCHAR(10) CHECK (recommendation IN ('hire','hold','reject')),
  submitted_by INT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE offers (
  id SERIAL PRIMARY KEY,
  application_id INT UNIQUE NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  offer_letter_path VARCHAR(255) NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  responded_at TIMESTAMPTZ
);

-- ===== INTERNSHIP PHASE =====
CREATE TABLE internships (
  id SERIAL PRIMARY KEY,
  application_id INT UNIQUE NOT NULL REFERENCES applications(id),
  student_id INT NOT NULL REFERENCES users(id),
  company_id INT NOT NULL REFERENCES companies(id),
  start_date DATE,
  end_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending_approval'
    CHECK (status IN ('pending_approval','approved','ongoing','completed','rejected')),
  coordinator_id INT REFERENCES users(id),
  approval_remarks TEXT,
  company_supervisor_id INT REFERENCES users(id),
  faculty_evaluator_id INT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE internship_approval_history (
  id SERIAL PRIMARY KEY,
  internship_id INT NOT NULL REFERENCES internships(id) ON DELETE CASCADE,
  old_status VARCHAR(20),
  new_status VARCHAR(20) NOT NULL,
  changed_by INT REFERENCES users(id),
  remarks TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE logbook_entries (
  id SERIAL PRIMARY KEY,
  internship_id INT NOT NULL REFERENCES internships(id) ON DELETE CASCADE,
  week_number INT NOT NULL CHECK (week_number > 0),
  activities TEXT NOT NULL,
  hours_worked NUMERIC(4,1),
  status VARCHAR(20) NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted','approved','needs_revision')),
  supervisor_comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (internship_id, week_number)
);

CREATE TABLE attendance_records (
  id SERIAL PRIMARY KEY,
  internship_id INT NOT NULL REFERENCES internships(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  hours_worked NUMERIC(4,1) NOT NULL DEFAULT 0,
  status VARCHAR(10) NOT NULL DEFAULT 'present' CHECK (status IN ('present','absent','leave')),
  UNIQUE (internship_id, work_date)
);

CREATE TABLE evaluations (
  id SERIAL PRIMARY KEY,
  internship_id INT NOT NULL REFERENCES internships(id) ON DELETE CASCADE,
  evaluator_id INT NOT NULL REFERENCES users(id),
  evaluator_type VARCHAR(20) NOT NULL CHECK (evaluator_type IN ('company_supervisor','faculty')),
  score INT NOT NULL CHECK (score BETWEEN 0 AND 100),
  comments TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (internship_id, evaluator_type)
);

CREATE TABLE final_reports (
  id SERIAL PRIMARY KEY,
  internship_id INT UNIQUE NOT NULL REFERENCES internships(id) ON DELETE CASCADE,
  file_path VARCHAR(255) NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','approved','rejected')),
  reviewed_by INT REFERENCES users(id),
  remarks TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE internship_feedback (
  id SERIAL PRIMARY KEY,
  internship_id INT NOT NULL REFERENCES internships(id) ON DELETE CASCADE,
  given_by INT NOT NULL REFERENCES users(id),
  from_role VARCHAR(10) NOT NULL CHECK (from_role IN ('student','company')),
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comments TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (internship_id, given_by)
);

-- ===== SYSTEM TABLES =====
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL,
  message TEXT NOT NULL,
  link VARCHAR(255),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL,
  entity_type VARCHAR(30) NOT NULL,
  entity_id INT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===== MOCK INTERVIEW =====
CREATE TABLE mock_questions (
  id SERIAL PRIMARY KEY,
  category VARCHAR(50) NOT NULL,
  question TEXT NOT NULL,
  keywords TEXT NOT NULL,
  max_score INT NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE mock_attempts (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_score INT NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE mock_answers (
  id SERIAL PRIMARY KEY,
  attempt_id INT NOT NULL REFERENCES mock_attempts(id) ON DELETE CASCADE,
  question_id INT NOT NULL REFERENCES mock_questions(id),
  answer_text TEXT,
  score INT NOT NULL DEFAULT 0
);

CREATE TABLE files (
  id UUID PRIMARY KEY,
  original_name VARCHAR(255) NOT NULL,
  extension VARCHAR(10) NOT NULL,
  mime_type VARCHAR(100),
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===== INDEXES (make searches faster) =====
CREATE INDEX idx_jobs_status ON job_postings(status, deadline);
CREATE INDEX idx_jobs_company ON job_postings(company_id);
CREATE INDEX idx_applications_job ON applications(job_id);
CREATE INDEX idx_applications_student ON applications(student_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_logbook_internship ON logbook_entries(internship_id);

-- ===== STARTER DATA =====
INSERT INTO departments (name) VALUES
  ('Computer Science'), ('Software Engineering'), ('Electrical Engineering'), ('Business Administration');
INSERT INTO skills (name) VALUES
  ('JavaScript'), ('React'), ('Node.js'), ('PostgreSQL'), ('Python'),
  ('Java'), ('SQL'), ('Communication'), ('Figma'), ('Data Analysis');