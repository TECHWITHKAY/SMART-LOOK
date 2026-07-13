export interface LectureHall {
  id: string;
  name: string;
  building: string;
  capacity: number;
  type: 'Lecture Hall' | 'Computer Lab' | 'Science Lab' | 'Seminar Room';
  facilities: string[];
  status: 'available' | 'occupied';
  currentCourse?: string;
  currentLecturer?: string;
  occupiedAt?: string; // ISO String
  endsAt?: string; // ISO String
}

export interface Schedule {
  id: string;
  courseCode: string;
  courseName: string;
  lecturer: string;
  expectedStudents: number;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  timeSlot: '7am-9am' | '9am-11am' | '11am-1pm' | '1pm-3pm' | '3pm-5pm' | '5pm-7pm' | '7pm-9pm';
  hallId: string;
  status: 'active' | 'cancelled';
  confirmedOccupied?: boolean;
  remindedAt?: string;
  createdBy?: string;
}

export interface PendingApproval {
  id: string;
  name: string;
  studentId: string;
  department: string;
  level: string;
  program: string;
  phone: string;
  email: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  sound?: boolean;
}

export interface SmsLog {
  id: string;
  recipient: string;
  message: string;
  status: 'Sent' | 'Delivered' | 'Failed';
  timestamp: string;
}

export interface ActivityLog {
  id: string;
  user: string;
  action: string;
  timestamp: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Lecturer' | 'Course Representative';
  department?: string;
  phone?: string;
  studentId?: string;
  level?: string;
  program?: string;
}
