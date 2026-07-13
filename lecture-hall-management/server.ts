import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { scrypt, randomBytes } from "crypto";
import { LectureHall, Schedule, PendingApproval, Notification, SmsLog, ActivityLog } from "./src/types.js";
import { pool, query, initDatabase } from "./db.js";

const app = express();
app.use(express.json());

const hashAsync = (password: string, salt?: Buffer) => {
  return new Promise<{ hash: string; salt: string }>((resolve, reject) => {
    const s = salt || randomBytes(16);
    scrypt(password, s, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve({ hash: derivedKey.toString("hex"), salt: s.toString("hex") });
    });
  });
};

const verifyHash = (password: string, hashHex: string, saltHex: string) => {
  return hashAsync(password, Buffer.from(saltHex, "hex")).then(({ hash }) => hash === hashHex);
};

interface SecureUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: "Admin" | "Lecturer" | "Course Representative";
  department?: string;
  phone?: string;
  studentId?: string;
  level?: string;
  program?: string;
  lockedUntil?: number;
  failedAttempts: number;
}

function rowToSecureUser(row: any): SecureUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    role: row.role,
    department: row.department ?? undefined,
    phone: row.phone ?? undefined,
    studentId: row.student_id ?? undefined,
    level: row.level ?? undefined,
    program: row.program ?? undefined,
    lockedUntil: row.locked_until ?? undefined,
    failedAttempts: row.failed_attempts ?? 0,
  };
}

function rowToSafeUser(row: any) {
  const { password_hash, password_salt, failed_attempts, locked_until, created_at, ...rest } = row;
  return rest;
}

const rateLimitWindowMs = 5 * 60 * 1000;
const maxFailedAttempts = 3;
const lockoutDurationMs = 5 * 60 * 1000;

// --- SCHEDULE WATCHDOG HELPERS ---

const TIME_SLOT_START: Record<string, { h: number; m: number }> = {
  "7am-9am": { h: 7, m: 0 },
  "9am-11am": { h: 9, m: 0 },
  "11am-1pm": { h: 11, m: 0 },
  "1pm-3pm": { h: 13, m: 0 },
  "3pm-5pm": { h: 15, m: 0 },
  "5pm-7pm": { h: 17, m: 0 },
  "7pm-9pm": { h: 19, m: 0 },
};

const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Compute the actual datetime a scheduled class begins. Resolves within the
// current week: if the next occurrence of the weekday is more than 6 days away
// (i.e. it would land in a future week), we use the previous occurrence instead
// so a class booked for "today" can correctly become overdue.
function scheduleStartDateTime(day: string, timeSlot: string): Date {
  const now = new Date();
  const slot = TIME_SLOT_START[timeSlot] || { h: 9, m: 0 };
  const targetDay = DAY_ORDER.indexOf(day);
  const today = now.getDay(); // 0 = Sun
  let diff = targetDay - today;
  if (diff < 0) diff += 7;
  const start = new Date(now);
  start.setDate(now.getDate() + diff);
  start.setHours(slot.h, slot.m, 0, 0);
  // If that lands in a future week, fall back to the previous occurrence.
  if (start.getTime() - now.getTime() > 6 * 24 * 60 * 60 * 1000) {
    start.setDate(start.getDate() - 7);
  }
  return start;
}

// Returns schedules whose class start time is >=5 minutes in the past and whose
// hall is NOT yet occupied (i.e. nobody confirmed they entered). One reminder each.
async function getOverdueUnconfirmedSchedules() {
  const { rows } = await query(
    `SELECT s.id, s.course_code AS "courseCode", s.course_name AS "courseName",
            s.day, s.time_slot AS "timeSlot", s.hall_id AS "hallId", s.reminded_at AS "remindedAt"
     FROM schedules s
     JOIN lecture_halls h ON h.id = s.hall_id
     WHERE s.status = 'active' AND (s.confirmed_occupied IS NULL OR s.confirmed_occupied = FALSE)
       AND h.status <> 'occupied'`
  );

  const overdue: any[] = [];
  const now = Date.now();
  for (const s of rows) {
    if (s.remindedAt) continue; // already reminded once
    const start = scheduleStartDateTime(s.day, s.timeSlot).getTime();
    if (now - start >= 5 * 60 * 1000) {
      overdue.push(s);
    }
  }
  return overdue;
}

// --- API ENDPOINTS ---

// Login endpoint with secure password verification
app.post("/api/login", async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ error: "Missing email, password, or role." });
  }

  const key = email.toLowerCase().trim();

  try {
    const { rows } = await query("SELECT * FROM users WHERE LOWER(email) = $1", [key]);
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    // Lock check
    if (user.locked_until && Date.now() < user.locked_until) {
      const remaining = Math.max(0, Math.round((user.locked_until - Date.now()) / 1000));
      return res.status(423).json({ error: `Account temporarily locked. Try again in ${remaining} seconds.` });
    }

    const isValid = await verifyHash(password, user.password_hash, user.password_salt);
    if (!isValid) {
      const attempts = (user.failed_attempts || 0) + 1;
      if (attempts >= maxFailedAttempts) {
        const lockedUntil = Date.now() + lockoutDurationMs;
        await query("UPDATE users SET failed_attempts = $1, locked_until = $2 WHERE id = $3", [attempts, lockedUntil, user.id]);
        return res.status(423).json({ error: "Too many failed attempts. Account locked for 5 minutes." });
      }
      await query("UPDATE users SET failed_attempts = $1 WHERE id = $2", [attempts, user.id]);
      return res.status(401).json({ error: `Invalid email or password. ${maxFailedAttempts - attempts} attempts remaining.` });
    }

    // Success: reset lock state
    await query("UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = $1", [user.id]);

    return res.json({ success: true, user: rowToSafeUser(user) });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Authentication failed." });
  }
});

// GET state
app.get("/api/state", async (req, res) => {
  try {
    const [halls, schedules, approvals, notifications, smsLogs, activityLogs] = await Promise.all([
      query<LectureHall>(
        `SELECT id, name, building, capacity, type, facilities, status,
                current_course AS "currentCourse", current_lecturer AS "currentLecturer",
                occupied_at AS "occupiedAt", ends_at AS "endsAt"
         FROM lecture_halls ORDER BY created_at DESC`
      ),
      query<Schedule>(
        `SELECT id, course_code AS "courseCode", course_name AS "courseName", lecturer,
                expected_students AS "expectedStudents", day, time_slot AS "timeSlot",
                hall_id AS "hallId", status, confirmed_occupied AS "confirmedOccupied",
                reminded_at AS "remindedAt", created_by AS "createdBy"
         FROM schedules ORDER BY created_at DESC`
      ),
      query<any>(
        `SELECT id, name, student_id AS "studentId", department, level, program, phone, email, status
         FROM pending_approvals ORDER BY created_at DESC`
      ),
      query<Notification>(
        `SELECT id, title, message, time, type, sound FROM notifications ORDER BY created_at DESC`
      ),
      query<SmsLog>(
        `SELECT id, recipient, message, status, timestamp FROM sms_logs ORDER BY created_at DESC`
      ),
      query<ActivityLog>(
        `SELECT id, user_name AS "user", action, timestamp FROM activity_logs ORDER BY created_at DESC`
      ),
    ]);

    res.json({
      halls: halls.rows,
      schedules: schedules.rows,
      pendingApprovals: approvals.rows,
      notifications: notifications.rows,
      smsLogs: smsLogs.rows,
      activityLogs: activityLogs.rows,
    });
  } catch (err) {
    console.error("State fetch error:", err);
    res.status(500).json({ error: "Failed to load state." });
  }
});

// Create Lecture Hall
app.post("/api/halls", async (req, res) => {
  const { name, building, capacity, type, facilities } = req.body;
  if (!name || !building || !capacity || !type) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const id = `hall-${Date.now()}`;
  try {
    const { rows } = await query(
      `INSERT INTO lecture_halls (id, name, building, capacity, type, facilities, status)
       VALUES ($1,$2,$3,$4,$5,$6,'available') RETURNING
         id, name, building, capacity, type, facilities, status,
         current_course AS "currentCourse", current_lecturer AS "currentLecturer",
         occupied_at AS "occupiedAt", ends_at AS "endsAt"`,
      [id, name, building, parseInt(capacity, 10), type, JSON.stringify(facilities || [])]
    );

    await query(
      `INSERT INTO activity_logs (id, user_name, action, timestamp) VALUES ($1,'Admin (TTU Main)',$2,$3)`,
      [`act-${Date.now()}`, `Created Lecture Hall: ${name}`, new Date().toISOString()]
    );

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create hall." });
  }
});

// Update Lecture Hall Occupancy
app.post("/api/halls/:id/occupancy", async (req, res) => {
  const { id } = req.params;
  const { status, currentCourse, currentLecturer, durationMinutes } = req.body;

  const hallRes = await query("SELECT * FROM lecture_halls WHERE id = $1", [id]);
  const hall = hallRes.rows[0];
  if (!hall) {
    return res.status(404).json({ error: "Lecture hall not found" });
  }

  try {
    if (status === "occupied") {
      // Exclusive lock: a hall tied to an active scheduled class cannot be
      // separately occupied. Only released when the schedule is cancelled/moved.
      const schedConflict = await query(
        `SELECT 1 FROM schedules WHERE hall_id=$1 AND status='active'`,
        [id]
      );
      if (schedConflict.rows.length > 0) {
        return res.status(409).json({ error: "Hall is already reserved by a scheduled class. Release or cancel the schedule before occupying." });
      }

      const duration = parseInt(durationMinutes, 10) || 120;
      const occupiedAt = new Date().toISOString();
      const endsAt = new Date(Date.now() + duration * 60 * 1000).toISOString();
      await query(
        `UPDATE lecture_halls SET status=$1, current_course=$2, current_lecturer=$3, occupied_at=$4, ends_at=$5 WHERE id=$6`,
        [status, currentCourse || "Unspecified Lecture", currentLecturer || "Faculty Member", occupiedAt, endsAt, id]
      );
      // Marking the hall occupied confirms any class scheduled here (student entered).
      await query(
        `UPDATE schedules SET confirmed_occupied = TRUE WHERE hall_id=$1 AND status='active'`,
        [id]
      );
      await query(
        `INSERT INTO notifications (id, title, message, time, type) VALUES ($1,'Lecture Started',$2,'Just now','info')`,
        [`notif-${Date.now()}`, `${currentLecturer || "Faculty Member"} has occupied ${hall.name} for ${currentCourse || "Unspecified Lecture"}.`]
      );
    } else {
      await query(
        `UPDATE lecture_halls SET status=$1, current_course=NULL, current_lecturer=NULL, occupied_at=NULL, ends_at=NULL WHERE id=$2`,
        [status, id]
      );
      await query(
        `INSERT INTO notifications (id, title, message, time, type) VALUES ($1,'Lecture Hall Released',$2,'Just now','success')`,
        [`notif-${Date.now()}`, `${hall.name} has been released and is now available.`]
      );
    }

    await query(
      `INSERT INTO activity_logs (id, user_name, action, timestamp) VALUES ($1,$2,$3,$4)`,
      [`act-${Date.now()}`, currentLecturer || "User", `${status === "occupied" ? "Occupied" : "Released"} Hall: ${hall.name}`, new Date().toISOString()]
    );

    const updated = await query(
      `SELECT id, name, building, capacity, type, facilities, status,
              current_course AS "currentCourse", current_lecturer AS "currentLecturer",
              occupied_at AS "occupiedAt", ends_at AS "endsAt" FROM lecture_halls WHERE id=$1`,
      [id]
    );
    res.json(updated.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update occupancy." });
  }
});

// Confirm a class as occupied directly from the schedule (student/rep entered the hall).
app.post("/api/schedules/:id/confirm-occupy", async (req, res) => {
  const { id } = req.params;
  const { lecturer } = req.body;

  const schedRes = await query("SELECT * FROM schedules WHERE id=$1", [id]);
  const schedule = schedRes.rows[0];
  if (!schedule) {
    return res.status(404).json({ error: "Schedule not found" });
  }
  if (schedule.status !== "active") {
    return res.status(409).json({ error: "This class is not active." });
  }

  const hallRes = await query("SELECT * FROM lecture_halls WHERE id=$1", [schedule.hall_id]);
  const hall = hallRes.rows[0];
  if (!hall) {
    return res.status(404).json({ error: "Assigned hall not found" });
  }
  // If someone already occupied the hall through another path, just confirm the schedule.
  if (hall.status !== "occupied") {
    // Exclusive lock check: hall must not be reserved by a different active class.
    const conflict = await query(
      `SELECT 1 FROM schedules WHERE hall_id=$1 AND status='active' AND id <> $2`,
      [hall.id, id]
    );
    if (conflict.rows.length > 0) {
      return res.status(409).json({ error: "Hall is already reserved by another scheduled class." });
    }
    const duration = 120;
    const occupiedAt = new Date().toISOString();
    const endsAt = new Date(Date.now() + duration * 60 * 1000).toISOString();
    await query(
      `UPDATE lecture_halls SET status='occupied', current_course=$1, current_lecturer=$2, occupied_at=$3, ends_at=$4 WHERE id=$5`,
      [schedule.course_code, lecturer || schedule.lecturer, occupiedAt, endsAt, hall.id]
    );
  }

  await query(
    `UPDATE schedules SET confirmed_occupied = TRUE, reminded_at = NULL WHERE id=$1`,
    [id]
  );
  await query(
    `INSERT INTO notifications (id, title, message, time, type) VALUES ($1,'Occupancy Confirmed',$2,'Just now','success')`,
    [`notif-${Date.now()}`, `${schedule.course_code} in ${hall.name} confirmed as occupied by the representative.`]
  );

  res.json({ success: true });
});

// Watchdog: find classes that started >=5 min ago without anyone confirming occupancy,
// then fire a one-time in-app sound notification (no SMS).
app.get("/api/watchdog-reminders", async (req, res) => {
  try {
    const due = await getOverdueUnconfirmedSchedules();
    const fired: any[] = [];

    for (const s of due) {
      const hallRes = await query("SELECT name FROM lecture_halls WHERE id=$1", [s.hallId]);
      const hallName = hallRes.rows[0]?.name || "the assigned hall";

      // In-app notification with sound
      await query(
        `INSERT INTO notifications (id, title, message, time, type, sound) VALUES ($1,'Occupancy Not Confirmed',$2,'Just now','warning',TRUE)`,
        [`notif-${Date.now()}`, `⚠️ ${s.courseCode} (${hallName}) started 5+ minutes ago with no occupancy confirmation. Confirm now to avoid escalation.`]
      );

      await query(`UPDATE schedules SET reminded_at = $1 WHERE id = $2`, [new Date().toISOString(), s.id]);
      fired.push({ id: s.id, courseCode: s.courseCode, hallName });
    }

    res.json({ due: fired });
  } catch (err) {
    console.error("Watchdog error:", err);
    res.status(500).json({ error: "Failed to run watchdog." });
  }
});

// Create Schedule
app.post("/api/schedules", async (req, res) => {
  const { courseCode, courseName, lecturer, expectedStudents, day, timeSlot, hallId, createdBy } = req.body;
  if (!courseCode || !courseName || !lecturer || !day || !timeSlot || !hallId) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const conflictRes = await query(
    `SELECT id, course_code AS "courseCode", course_name AS "courseName", lecturer,
            expected_students AS "expectedStudents", day, time_slot AS "timeSlot",
            hall_id AS "hallId", status, confirmed_occupied AS "confirmedOccupied",
            reminded_at AS "remindedAt", created_by AS "createdBy"
     FROM schedules WHERE day=$1 AND time_slot=$2 AND hall_id=$3 AND status='active'`,
    [day, timeSlot, hallId]
  );
  if (conflictRes.rows.length > 0) {
    const conflict = conflictRes.rows[0];
    return res.status(409).json({
      error: "Time slot conflict: Hall is already scheduled for another course at this time.",
      conflict: {
        id: conflict.id,
        courseCode: conflict.courseCode,
        courseName: conflict.courseName,
        lecturer: conflict.lecturer,
        day: conflict.day,
        timeSlot: conflict.timeSlot,
        hallId: conflict.hallId,
        status: conflict.status,
        createdBy: conflict.createdBy
      }
    });
  }

  const hallState = await query(
    `SELECT status FROM lecture_halls WHERE id=$1`,
    [hallId]
  );
  if (hallState.rows[0]?.status === "occupied") {
    return res.status(409).json({ error: "Hall is currently occupied. It must be released before a new schedule can be booked." });
  }

  const id = `sched-${Date.now()}`;
  try {
    const { rows } = await query(
      `INSERT INTO schedules (id, course_code, course_name, lecturer, expected_students, day, time_slot, hall_id, status, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'active',$9) RETURNING
         id, course_code AS "courseCode", course_name AS "courseName", lecturer,
         expected_students AS "expectedStudents", day, time_slot AS "timeSlot",
         hall_id AS "hallId", status`,
      [id, courseCode, courseName, lecturer, parseInt(expectedStudents, 10) || 100, day, timeSlot, hallId, createdBy || lecturer]
    );

    await query(
      `INSERT INTO notifications (id, title, message, time, type) VALUES ($1,'New Lecture Scheduled',$2,'Just now','success')`,
      [`notif-${Date.now()}`, `${courseCode} (${courseName}) scheduled on ${day} at ${timeSlot}.`]
    );

    const hallRes = await query("SELECT name FROM lecture_halls WHERE id=$1", [hallId]);
    const hallName = hallRes.rows[0]?.name || "Unknown Hall";
    await query(
      `INSERT INTO activity_logs (id, user_name, action, timestamp) VALUES ($1,$2,$3,$4)`,
      [`act-${Date.now()}`, createdBy || "Course Representative", `Scheduled class: ${courseCode} in ${hallName}`, new Date().toISOString()]
    );

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create schedule." });
  }
});

// Edit Schedule Status (Cancel, Activate) or Drag-Drop Day/Slot Change
app.patch("/api/schedules/:id", async (req, res) => {
  const { id } = req.params;
  const { status, day, timeSlot, createdBy } = req.body;

  const schedRes = await query("SELECT * FROM schedules WHERE id=$1", [id]);
  const schedule = schedRes.rows[0];
  if (!schedule) {
    return res.status(404).json({ error: "Schedule not found" });
  }

  try {
    if (status !== undefined) {
      if (createdBy && createdBy !== schedule.created_by) {
        return res.status(403).json({ error: "You do not have permission to modify this schedule." });
      }
      await query("UPDATE schedules SET status=$1 WHERE id=$2", [status, id]);
      if (status === "cancelled") {
        await query(
          `INSERT INTO notifications (id, title, message, time, type) VALUES ($1,'Lecture Cancelled',$2,'Just now','danger')`,
          [`notif-${Date.now()}`, `${schedule.course_code} scheduled for ${schedule.day} has been officially cancelled.`]
        );

        const repRes = await query("SELECT name, phone FROM pending_approvals ORDER BY created_at ASC LIMIT 1");
        const rep = repRes.rows[0] || { name: "Rep", phone: "+233 54 876 5432" };
        await query(
          `INSERT INTO sms_logs (id, recipient, message, status, timestamp) VALUES ($1,$2,$3,'Delivered',$4)`,
          [`sms-${Date.now()}`, `${rep.phone} (${rep.name})`, `LHMS: Notice - Class ${schedule.course_code} has been cancelled by scheduling. Hall is marked free.`, new Date().toISOString()]
        );
      }
    }

    if (day !== undefined || timeSlot !== undefined) {
      const newDay = day || schedule.day;
      const newSlot = timeSlot || schedule.time_slot;
      const newHallId = schedule.hall_id;

      if (createdBy && createdBy !== schedule.created_by) {
        return res.status(403).json({ error: "You do not have permission to move this schedule." });
      }

      const conflictRes = await query(
        `SELECT id, course_code AS "courseCode", course_name AS "courseName", lecturer,
                expected_students AS "expectedStudents", day, time_slot AS "timeSlot",
                hall_id AS "hallId", status, confirmed_occupied AS "confirmedOccupied",
                reminded_at AS "remindedAt", created_by AS "createdBy"
         FROM schedules WHERE day=$1 AND time_slot=$2 AND hall_id=$3 AND status='active' AND id <> $4`,
        [newDay, newSlot, newHallId, id]
      );
      if (conflictRes.rows.length > 0) {
        const conflict = conflictRes.rows[0];
        return res.status(409).json({
          error: "Time slot conflict: Hall is already scheduled for another course at this time.",
          conflict: {
            id: conflict.id,
            courseCode: conflict.courseCode,
            courseName: conflict.courseName,
            lecturer: conflict.lecturer,
            day: conflict.day,
            timeSlot: conflict.timeSlot,
            hallId: conflict.hallId,
            status: conflict.status,
            createdBy: conflict.createdBy
          }
        });
      }

      const hallState = await query(
        `SELECT status FROM lecture_halls WHERE id=$1`,
        [newHallId]
      );
      if (hallState.rows[0]?.status === "occupied") {
        return res.status(409).json({ error: "Hall is currently occupied. It must be released before the schedule can be moved here." });
      }

      if (day !== undefined) await query("UPDATE schedules SET day=$1 WHERE id=$2", [day, id]);
      if (timeSlot !== undefined) await query("UPDATE schedules SET time_slot=$1 WHERE id=$2", [timeSlot, id]);
    }

    await query(
      `INSERT INTO activity_logs (id, user_name, action, timestamp) VALUES ($1,$2,$3,$4)`,
      [`act-${Date.now()}`, createdBy || "Scheduling Coordinator", `Updated schedule ${schedule.course_code}: status=${status || schedule.status}, day=${day || schedule.day}, slot=${timeSlot || schedule.time_slot}`, new Date().toISOString()]
    );

    const updated = await query(
      `SELECT id, course_code AS "courseCode", course_name AS "courseName", lecturer,
              expected_students AS "expectedStudents", day, time_slot AS "timeSlot",
              hall_id AS "hallId", status, created_by AS "createdBy"
       FROM schedules WHERE id=$1`,
      [id]
    );
    res.json(updated.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update schedule." });
  }
});

// User Approval (Approve / Reject)
app.post("/api/approvals/:id", async (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'approve' | 'reject'

  const approvalRes = await query("SELECT * FROM pending_approvals WHERE id=$1", [id]);
  const approval = approvalRes.rows[0];
  if (!approval) {
    return res.status(404).json({ error: "Registration request not found" });
  }

  try {
    if (action === "approve") {
      await query("UPDATE pending_approvals SET status='approved' WHERE id=$1", [id]);

      // Provision a real login account from the approved registration.
      // Always make the approved credentials authoritative: insert a new user when the
      // email is brand new, or update the existing account (matching case-insensitively)
      // when one already exists — otherwise the new password would be silently dropped
      // (e.g. when reusing a seeded/demo email) and login would keep failing.
      const targetEmail = (approval.email || "").toLowerCase();
      const existsRes = await query("SELECT 1 FROM users WHERE LOWER(email)=$1", [targetEmail]);

      if (existsRes.rows.length > 0) {
        if (approval.password_hash) {
          await query(
            `UPDATE users
             SET password_hash=$1, password_salt=$2, role='Course Representative',
                 name=$3, department=$4, phone=$5, student_id=$6, level=$7, program=$8,
                 failed_attempts=0, locked_until=NULL
             WHERE LOWER(email)=$9`,
            [approval.password_hash, approval.password_salt, approval.name, approval.department,
             approval.phone, approval.student_id, approval.level, approval.program, targetEmail]
          );
        }
      } else if (approval.password_hash) {
        await query(
          `INSERT INTO users (id, name, email, password_hash, password_salt, role, department, phone, student_id, level, program)
           VALUES ($1,$2,$3,$4,$5,'Course Representative',$6,$7,$8,$9,$10)`,
          [`user-${Date.now()}`, approval.name, approval.email, approval.password_hash, approval.password_salt,
           approval.department, approval.phone, approval.student_id, approval.level, approval.program]
        );
      }

      await query(
        `INSERT INTO notifications (id, title, message, time, type) VALUES ($1,'Rep Approved',$2,'Just now','success')`,
        [`notif-${Date.now()}`, `Course Rep ${approval.name} registration approved for ${approval.department}.`]
      );
    } else {
      await query("UPDATE pending_approvals SET status='rejected' WHERE id=$1", [id]);
    }

    await query(
      `INSERT INTO activity_logs (id, user_name, action, timestamp) VALUES ($1,'Admin',$2,$3)`,
      [`act-${Date.now()}`, `${action === "approve" ? "Approved" : "Rejected"} registration for ${approval.name}`, new Date().toISOString()]
    );

    const updated = await query(
      `SELECT id, name, student_id AS "studentId", department, level, program, phone, email, status FROM pending_approvals WHERE id=$1`,
      [id]
    );
    res.json(updated.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to process approval." });
  }
});

// Submit Course Representative Registration
app.post("/api/register", async (req, res) => {
  const { name, studentId, department, level, program, phone, email, password } = req.body;

  if (!name || !studentId || !department || !email) {
    return res.status(400).json({ error: "Required fields are missing." });
  }

  try {
    let passwordHash: string | null = null;
    let passwordSalt: string | null = null;
    if (password) {
      const { hash, salt } = await hashAsync(password);
      passwordHash = hash;
      passwordSalt = salt;
    }

    const id = `approval-${Date.now()}`;
    await query(
      `INSERT INTO pending_approvals (id, name, student_id, department, level, program, phone, email, password_hash, password_salt, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending')`,
      [id, name, studentId, department, level || "100", program || "General", phone || "Not Provided", email, passwordHash, passwordSalt]
    );

    await query(
      `INSERT INTO notifications (id, title, message, time, type) VALUES ($1,'New Registration',$2,'Just now','info')`,
      [`notif-${Date.now()}`, `Course Rep registration submitted by ${name} (${department}).`]
    );

    res.json({ success: true, request: { id, name, studentId, department, level: level || "100", program: program || "General", phone: phone || "Not Provided", email, status: "pending" } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to submit registration." });
  }
});

// Trigger a mock SMS workflow
app.post("/api/sms/trigger-timeline", async (req, res) => {
  const { courseCode, hallName, repPhone, repName } = req.body;

  try {
    const id = `sms-${Date.now()}`;
    const newSms = {
      id,
      recipient: `${repPhone || "+233 54 876 5432"} (${repName || "Caleb Osei"})`,
      message: `LHMS URGENT: Scheduled class ${courseCode || "ENG 101"} in ${hallName || "Engineering Auditorium"} has started but occupancy is unverified. Please update status.`,
      status: "Delivered",
      timestamp: new Date().toISOString(),
    };

    await query(
      `INSERT INTO sms_logs (id, recipient, message, status, timestamp) VALUES ($1,$2,$3,$4,$5)`,
      [newSms.id, newSms.recipient, newSms.message, newSms.status, newSms.timestamp]
    );

    await query(
      `INSERT INTO notifications (id, title, message, time, type) VALUES ($1,'Automated SMS Alert Sent',$2,'Just now','warning')`,
      [`notif-${Date.now()}`, `Timeline trigger: occupancy prompt sent to representative for ${courseCode || "ENG 101"}.`]
    );

    res.json({ success: true, sms: newSms });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to trigger SMS." });
  }
});

// --- AI RECOMMENDATION ENGINE (GEMINI API COUPLING) ---
app.post("/api/ai-recommend", async (req, res) => {
  const { capacity, type, preferredBuilding } = req.body;

  const targetCapacity = parseInt(capacity, 10) || 50;
  const targetType = type || "Lecture Hall";
  const building = preferredBuilding || "Any Building";

  // Check if GEMINI_API_KEY is available
  const apiKey = process.env.GEMINI_API_KEY;

  let halls: LectureHall[] = [];
  try {
    const { rows } = await query<LectureHall>(
      `SELECT id, name, building, capacity, type, facilities, status,
              current_course AS "currentCourse", current_lecturer AS "currentLecturer",
              occupied_at AS "occupiedAt", ends_at AS "endsAt" FROM lecture_halls`
    );
    halls = rows;
  } catch (e) {
    return res.status(500).json({ error: "Failed to read halls." });
  }

  if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
    try {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const hallsString = JSON.stringify(halls, null, 2);
      const prompt = `
        You are the AI Smart Campus Scheduler for a premium University.
        You need to recommend the single best lecture hall from the following available campus database:
        ${hallsString}

        Requirements of the user:
        - Required Student Capacity: ${targetCapacity}
        - Required Hall Type: ${targetType} (can be "Lecture Hall", "Computer Lab", "Science Lab", "Seminar Room")
        - Preferred Building: ${building}

        Instructions:
        1. Look through the halls database. Find halls of the matching type or close matching type.
        2. Evaluate capacity. The hall capacity should ideally be equal to or larger than the required capacity, but not excessively oversized (sustainable usage!).
        3. Prioritize "available" halls. If no available hall fits well, recommend an occupied hall whose endsAt is earliest, or offer a smart compromise.
        4. Provide:
           - "hallName": The exact Name of the recommended hall.
           - "confidenceScore": A confidence score out of 100 representing how well it matches requirements.
           - "reasoning": A beautifully written explanation (max 3 sentences) using academic enterprise tone, explaining why this hall was selected, its facilities, building match, and capacity matching.

        Respond with valid JSON inside a codeblock or directly. Your output MUST strictly match this JSON schema:
        {
          "hallName": "Name of Hall",
          "confidenceScore": 85,
          "reasoning": "The hall was chosen because..."
        }
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const responseText = response.text || "";
      const cleaned = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      const result = JSON.parse(cleaned);
      return res.json(result);

    } catch (e: any) {
      console.error("Gemini API call failed, running smart local fallback: ", e);
      // Fallback below
    }
  }

  // Smart local heuristic-based recommendation fallback
  const matches = halls.filter(h => {
    const capacityOk = h.capacity >= targetCapacity;
    const typeOk = h.type.toLowerCase() === targetType.toLowerCase();
    const buildingOk = building.toLowerCase() === "any building" || h.building.toLowerCase().includes(building.toLowerCase());
    return typeOk && capacityOk;
  });

  const bestHall = matches.find(h => h.status === "available") || matches[0] || halls[0];

  let confidence = 95;
  if (bestHall.capacity < targetCapacity) confidence -= 20;
  if (bestHall.type.toLowerCase() !== targetType.toLowerCase()) confidence -= 15;
  if (building.toLowerCase() !== "any building" && !bestHall.building.toLowerCase().includes(building.toLowerCase())) confidence -= 15;
  if (bestHall.status === "occupied") confidence -= 30;

  confidence = Math.max(confidence, 40);

  const reasoning = `Recommended ${bestHall.name} as the prime fit. It comfortably hosts ${bestHall.capacity} students (matching your target of ${targetCapacity}) and offers standard facilities including ${bestHall.facilities.slice(0, 3).join(", ")}. It is located in ${bestHall.building} and currently is ${bestHall.status}.`;

  return res.json({
    hallName: bestHall.name,
    confidenceScore: confidence,
    reasoning: reasoning
  });
});

// --- PLATFORM DEV / PROD HOOKS ---

async function startServer() {
  const PORT = 3000;

  await initDatabase();

  // Serve static assets and frontend bundle in production, or mount Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LHMS backend running on http://localhost:${PORT}`);
  });
}

startServer();
