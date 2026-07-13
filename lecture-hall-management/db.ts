import { Pool } from "pg";
import { scrypt, randomBytes } from "crypto";

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://postgres:1234567890@localhost:5432/lhms";

export const pool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

export async function query<T = any>(
  text: string,
  params?: any[]
): Promise<{ rows: T[] }> {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    return res;
  } catch (err) {
    console.error("DB query error:", { text, params, duration: Date.now() - start });
    throw err;
  }
}

const hashAsync = (password: string, salt?: Buffer) => {
  return new Promise<{ hash: string; salt: string }>((resolve, reject) => {
    const s = salt || randomBytes(16);
    scrypt(password, s, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve({ hash: derivedKey.toString("hex"), salt: s.toString("hex") });
    });
  });
};

// Idempotent DDL (mirrors schema.sql). Embedded so it works in dev and prod bundles.
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id              VARCHAR(64) PRIMARY KEY,
  name            VARCHAR(255) NOT NULL,
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  password_salt   VARCHAR(255) NOT NULL,
  role            VARCHAR(32) NOT NULL,
  department      VARCHAR(255),
  phone           VARCHAR(64),
  student_id      VARCHAR(64),
  level           VARCHAR(32),
  program         VARCHAR(255),
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until    BIGINT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lecture_halls (
  id              VARCHAR(64) PRIMARY KEY,
  name            VARCHAR(255) NOT NULL,
  building        VARCHAR(255) NOT NULL,
  capacity        INTEGER NOT NULL,
  type            VARCHAR(64) NOT NULL,
  facilities      JSONB NOT NULL DEFAULT '[]',
  status          VARCHAR(32) NOT NULL,
  current_course  VARCHAR(255),
  current_lecturer VARCHAR(255),
  occupied_at     TIMESTAMPTZ,
  ends_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS schedules (
  id               VARCHAR(64) PRIMARY KEY,
  course_code      VARCHAR(64) NOT NULL,
  course_name      VARCHAR(255) NOT NULL,
  lecturer         VARCHAR(255) NOT NULL,
  expected_students INTEGER NOT NULL,
  day              VARCHAR(32) NOT NULL,
  time_slot        VARCHAR(32) NOT NULL,
  hall_id          VARCHAR(64) NOT NULL REFERENCES lecture_halls(id),
  status           VARCHAR(32) NOT NULL,
  confirmed_occupied BOOLEAN NOT NULL DEFAULT FALSE,
  reminded_at      TIMESTAMPTZ,
  created_by       VARCHAR(255),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pending_approvals (
  id            VARCHAR(64) PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  student_id    VARCHAR(64),
  department    VARCHAR(255),
  level         VARCHAR(32),
  program       VARCHAR(255),
  phone         VARCHAR(64),
  email         VARCHAR(255),
  password_hash VARCHAR(255),
  password_salt VARCHAR(255),
  status        VARCHAR(32) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id        VARCHAR(64) PRIMARY KEY,
  title     VARCHAR(255) NOT NULL,
  message   TEXT NOT NULL,
  time      VARCHAR(64) NOT NULL,
  type      VARCHAR(32) NOT NULL,
  sound     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sms_logs (
  id        VARCHAR(64) PRIMARY KEY,
  recipient VARCHAR(255) NOT NULL,
  message   TEXT NOT NULL,
  status    VARCHAR(32) NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id        VARCHAR(64) PRIMARY KEY,
  user_name VARCHAR(255) NOT NULL,
  action    TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_schedules_hall ON schedules(hall_id);
CREATE INDEX IF NOT EXISTS idx_pending_email ON pending_approvals(email);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
`;

// Idempotent column additions so databases created before these features
// (confirmed_occupied / reminded_at on schedules, sound on notifications) keep working.
const UPDATE_DDL = `
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS confirmed_occupied BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS reminded_at TIMESTAMPTZ;
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS created_by VARCHAR(255);
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS sound BOOLEAN NOT NULL DEFAULT FALSE;
`;

// Run the DDL (idempotent: uses IF NOT EXISTS).
async function runSchema() {
  await pool.query(SCHEMA_SQL);
  console.log("LHMS database schema ensured.");
}

async function seedIfEmpty() {
  const { rows } = await pool.query("SELECT COUNT(*)::int AS c FROM users");
  if (rows[0].c > 0) {
    console.log("LHMS seed skipped (data already present).");
    return;
  }

  await pool.query("BEGIN");

  const minutesAgo = (m: number) =>
    new Date(Date.now() - m * 60 * 1000).toISOString();

  // --- Users (with hashed credentials) ---
  const defaultUsers = [
    { id: "user-1", name: "Chief Registrar Appiah", email: "admin@ttu.edu", role: "Admin", password: "admin123" },
    { id: "user-2", name: "Dr. Mensah", email: "mensah@ttu.edu", role: "Lecturer", password: "lecturer123" },
    { id: "user-3", name: "Caleb Osei", email: "caleb.osei@student.ttu.edu", role: "Course Representative", password: "rep123", department: "Computer Science", phone: "+233 54 876 5432", studentId: "TTU-2024-8172", level: "400", program: "BSc. Computer Science" },
  ];
  for (let i = 0; i < defaultUsers.length; i++) {
    const u = defaultUsers[i];
    const { hash, salt } = await hashAsync(u.password);
    await pool.query(
      `INSERT INTO users (id, name, email, password_hash, password_salt, role, department, phone, student_id, level, program, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [u.id, u.name, u.email, hash, salt, u.role, (u as any).department, (u as any).phone, (u as any).studentId, (u as any).level, (u as any).program, minutesAgo(i)]
    );
  }

  // --- Lecture Halls ---
  const halls = [
    { id: "hall-1", name: "Engineering Block Auditorium (EBA-101)", building: "Engineering Block A", capacity: 350, type: "Lecture Hall", facilities: ["Projector", "Air Conditioner", "Audio System", "Internet Access", "Smart Board"], status: "available" },
    { id: "hall-2", name: "Advanced Computer Intelligence Lab (ACIL)", building: "ICT Building", capacity: 60, type: "Computer Lab", facilities: ["Projector", "Air Conditioner", "Computers", "Internet Access", "Smart Board"], status: "occupied", currentCourse: "CS 402 - Artificial Intelligence", currentLecturer: "Dr. Mensah", occupiedOffset: 30, endsOffset: -90 },
    { id: "hall-3", name: "Science Complex Main Hall", building: "Science Complex", capacity: 200, type: "Science Lab", facilities: ["Projector", "Air Conditioner", "Audio System", "Internet Access"], status: "available" },
    { id: "hall-4", name: "Executive Seminar Room (ESR-3)", building: "Business School", capacity: 45, type: "Seminar Room", facilities: ["Projector", "Air Conditioner", "Internet Access", "Smart Board"], status: "occupied", currentCourse: "MBA 612 - Corporate Finance", currentLecturer: "Prof. Boateng", occupiedOffset: 45, endsOffset: -15 },
    { id: "hall-5", name: "Social Sciences Block B Lecture Hall", building: "Social Sciences Block", capacity: 180, type: "Lecture Hall", facilities: ["Projector", "Internet Access"], status: "available" },
  ];
  for (let i = 0; i < halls.length; i++) {
    const h: any = halls[i];
    await pool.query(
      `INSERT INTO lecture_halls (id, name, building, capacity, type, facilities, status, current_course, current_lecturer, occupied_at, ends_at, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [h.id, h.name, h.building, h.capacity, h.type, JSON.stringify(h.facilities), h.status, h.currentCourse || null, h.currentLecturer || null, h.occupiedOffset != null ? minutesAgo(h.occupiedOffset) : null, h.endsOffset != null ? minutesAgo(h.endsOffset) : null, minutesAgo(i)]
    );
  }

  // --- Schedules ---
  const schedules = [
    { id: "sched-1", courseCode: "ENG 101", courseName: "Introduction to Civil Engineering", lecturer: "Dr. Mensah", expectedStudents: 320, day: "Monday", timeSlot: "9am-11am", hallId: "hall-1", status: "active", createdBy: "Dr. Mensah" },
    { id: "sched-2", courseCode: "CS 402", courseName: "Artificial Intelligence", lecturer: "Dr. Mensah", expectedStudents: 55, day: "Monday", timeSlot: "11am-1pm", hallId: "hall-2", status: "active", createdBy: "Caleb Osei" },
    { id: "sched-3", courseCode: "CHEM 201", courseName: "Organic Chemistry Laboratory", lecturer: "Dr. Arthur", expectedStudents: 150, day: "Tuesday", timeSlot: "1pm-3pm", hallId: "hall-3", status: "active", createdBy: "Caleb Osei" },
    { id: "sched-4", courseCode: "MKT 301", courseName: "Digital Marketing Strategy", lecturer: "Prof. Boateng", expectedStudents: 40, day: "Wednesday", timeSlot: "9am-11am", hallId: "hall-4", status: "active", createdBy: "Caleb Osei" },
    { id: "sched-5", courseCode: "SOC 102", courseName: "Introduction to Sociology", lecturer: "Mrs. Appiah", expectedStudents: 170, day: "Thursday", timeSlot: "11am-1pm", hallId: "hall-5", status: "cancelled", createdBy: "Mrs. Appiah" },
  ];
  for (let i = 0; i < schedules.length; i++) {
    const s: any = schedules[i];
    await pool.query(
      `INSERT INTO schedules (id, course_code, course_name, lecturer, expected_students, day, time_slot, hall_id, status, created_by, created_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [s.id, s.courseCode, s.courseName, s.lecturer, s.expectedStudents, s.day, s.timeSlot, s.hallId, s.status, s.createdBy, minutesAgo(i)]
    );
  }

  // --- Pending Approvals ---
  // Each request stores real (hashed) credentials so that approving it provisions a
  // working login account. (Caleb already exists as a real user, so he is intentionally
  // not duplicated here.)
  const approvals = [
    { id: "approval-1", name: "Kwasi Ankrah", studentId: "TTU-2024-5521", department: "Computer Science", level: "300", program: "BSc. Computer Science", phone: "+233 24 555 1010", email: "kwasi.ankrah@student.ttu.edu", status: "pending", password: "rep123" },
      { id: "approval-2", name: "Serwaa Koduah", studentId: "TTU-2024-9103", department: "Business School", level: "300", program: "BSc. Administration (Marketing)", phone: "+233 20 123 4567", email: "serwaa.koduah@student.ttu.edu", status: "pending", password: "rep123" },
          { id: "approval-3", name: "Isaac Appiah", studentId: "TTU-2023-3490", department: "Civil Engineering", level: "400", program: "BSc. Civil Engineering", phone: "+233 55 999 8888", email: "isaac.appiah@student.ttu.edu", status: "approved", password: "rep123" },
  ];
  for (let i = 0; i < approvals.length; i++) {
    const a: any = approvals[i];
    const { hash, salt } = await hashAsync(a.password);
    await pool.query(
      `INSERT INTO pending_approvals (id, name, student_id, department, level, program, phone, email, password_hash, password_salt, status, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [a.id, a.name, a.studentId, a.department, a.level, a.program, a.phone, a.email, hash, salt, a.status, minutesAgo(i)]
    );
  }

  // Isaac was seeded as "approved", so give him a matching login account.
  {
    const isaac = approvals.find((x: any) => x.id === "approval-3")!;
    const { hash, salt } = await hashAsync(isaac.password);
    await pool.query(
      `INSERT INTO users (id, name, email, password_hash, password_salt, role, department, phone, student_id, level, program, created_at)
       VALUES ($1,$2,$3,$4,$5,'Course Representative',$6,$7,$8,$9,$10,$11)
       ON CONFLICT (email) DO NOTHING`,
      ["user-isaac", isaac.name, isaac.email, hash, salt, isaac.department, isaac.phone, isaac.studentId, isaac.level, isaac.program, minutesAgo(0)]
    );
  }

  // --- Notifications (newest first) ---
  const notifications = [
    { id: "notif-1", title: "Class Cancelled", message: "Mrs. Appiah cancelled SOC 102 scheduled for Social Sciences Block B today.", time: "10 mins ago", type: "danger" },
    { id: "notif-2", title: "Lecture Room Released", message: "Dr. Mensah released Advanced Computer Intelligence Lab (ACIL).", time: "25 mins ago", type: "success" },
    { id: "notif-3", title: "Unresolved Class Notice", message: "No occupancy update received for ENG 101 scheduled 15 mins ago. SMS alert queued.", time: "35 mins ago", type: "warning" },
  ];
  for (let i = 0; i < notifications.length; i++) {
    const n: any = notifications[i];
    await pool.query(
      `INSERT INTO notifications (id, title, message, time, type, created_at) VALUES ($1,$2,$3,$4,$5,$6)`,
      [n.id, n.title, n.message, n.time, n.type, minutesAgo(i)]
    );
  }

  // --- SMS Logs (newest first) ---
  const smsLogs = [
    { id: "sms-1", recipient: "+233 54 876 5432 (Caleb Osei)", message: "LHMS ALERT: Your lecture ENG 101 has passed its start time. Please occupy or release Engineering Block Auditorium immediately.", status: "Delivered", ts: 5 },
    { id: "sms-2", recipient: "+233 20 123 4567 (Serwaa Koduah)", message: "LHMS INFO: Scheduled lecture MKT 301 is about to start in 10 mins. Lecture hall is ready.", status: "Delivered", ts: 40 },
    { id: "sms-3", recipient: "+233 55 999 8888 (Isaac Appiah)", message: "LHMS URGENT: CHEM 201 occupancy needs verification. No lecturer card swipe detected.", status: "Failed", ts: 120 },
  ];
  for (let i = 0; i < smsLogs.length; i++) {
    const s: any = smsLogs[i];
    await pool.query(
      `INSERT INTO sms_logs (id, recipient, message, status, timestamp, created_at) VALUES ($1,$2,$3,$4,$5,$6)`,
      [s.id, s.recipient, s.message, s.status, minutesAgo(s.ts), minutesAgo(i)]
    );
  }

  // --- Activity Logs (newest first) ---
  const activities = [
    { id: "act-3", user: "Mrs. Appiah", action: "Cancelled Lecture: SOC 102", ts: 10 },
    { id: "act-2", user: "Dr. Mensah", action: "Occupied Lab: Advanced Computer Intelligence Lab", ts: 30 },
    { id: "act-1", user: "Admin (TTU Main)", action: "Created Lecture Hall: Engineering Block Auditorium", ts: 180 },
  ];
  for (let i = 0; i < activities.length; i++) {
    const a: any = activities[i];
    await pool.query(
      `INSERT INTO activity_logs (id, user_name, action, timestamp, created_at) VALUES ($1,$2,$3,$4,$5)`,
      [a.id, a.user, a.action, minutesAgo(a.ts), minutesAgo(i)]
    );
  }

  await pool.query("COMMIT");
  console.log("LHMS seed data inserted.");
}

export async function initDatabase() {
  let client;
  try {
    client = await pool.connect();
    await client.query("SELECT 1");
    console.log("LHMS connected to PostgreSQL.");
  } catch (err) {
    console.error("Failed to connect to PostgreSQL:", err);
    throw err;
  } finally {
    if (client) client.release();
  }
  await runSchema();
  await query(UPDATE_DDL).catch((e) => console.error("LHMS schema update skipped:", e));
  await seedIfEmpty();
}
