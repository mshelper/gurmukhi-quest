export const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS teachers (
    id text PRIMARY KEY,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    display_name text NOT NULL,
    tz text NOT NULL DEFAULT 'UTC',
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS classes (
    id text PRIMARY KEY,
    teacher_id text NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    name text NOT NULL,
    code text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS classes_teacher_idx ON classes (teacher_id)`,
  `CREATE TABLE IF NOT EXISTS devices (
    id text PRIMARY KEY,
    class_id text NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE,
    tz text NOT NULL DEFAULT 'UTC',
    created_at timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS students (
    id text PRIMARY KEY,
    class_id text NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    display_name text NOT NULL,
    name_key text NOT NULL,
    companion text NOT NULL,
    companion_stage text NOT NULL DEFAULT 'egg',
    hair text NOT NULL,
    outfit text NOT NULL,
    skin text NOT NULL,
    coins integer NOT NULL DEFAULT 0,
    stars integer NOT NULL DEFAULT 0,
    streak integer NOT NULL DEFAULT 0,
    streak_shields integer NOT NULL DEFAULT 1,
    last_played_on text,
    last_played_at timestamptz,
    tz text NOT NULL DEFAULT 'UTC',
    highest_level integer NOT NULL DEFAULT 1,
    level1_segment integer NOT NULL DEFAULT 0,
    level1_passed boolean NOT NULL DEFAULT false,
    level1_stars integer NOT NULL DEFAULT 0,
    level1_best_percent integer NOT NULL DEFAULT 0,
    chest_opened boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (class_id, name_key)
  )`,
  `CREATE INDEX IF NOT EXISTS students_class_idx ON students (class_id)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id text PRIMARY KEY,
    token_hash text NOT NULL UNIQUE,
    kind text NOT NULL,
    teacher_id text REFERENCES teachers(id) ON DELETE CASCADE,
    student_id text REFERENCES students(id) ON DELETE CASCADE,
    class_id text,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS letter_stats (
    student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    letter_id text NOT NULL,
    correct integer NOT NULL DEFAULT 0,
    incorrect integer NOT NULL DEFAULT 0,
    correct_streak integer NOT NULL DEFAULT 0,
    last_correct boolean,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, letter_id)
  )`,
  `CREATE TABLE IF NOT EXISTS level_events (
    id text PRIMARY KEY,
    student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    segment_id text NOT NULL,
    correct integer NOT NULL DEFAULT 0,
    total integer NOT NULL DEFAULT 0,
    stars integer NOT NULL DEFAULT 0,
    coins integer NOT NULL DEFAULT 0,
    duration_ms integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS level_events_student_idx ON level_events (student_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS game_runs (
    id text PRIMARY KEY,
    student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    segment_id text NOT NULL,
    questions_json text NOT NULL,
    status text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    id text PRIMARY KEY,
    bucket text NOT NULL,
    key_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS rate_limits_lookup_idx ON rate_limits (bucket, key_hash, created_at)`,
];
