import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Calendar, Plus, Clock, RefreshCw, Trash, X, CalendarCheck,
  CalendarX, Building2, LayoutGrid, Info, MapPin, AlertTriangle, Search
} from "lucide-react";
import { Schedule, LectureHall } from "../types";

interface CourseRepDashboardProps {
  user: { name: string; email: string; department?: string };
  halls: LectureHall[];
  schedules: Schedule[];
  onAddSchedule: (scheduleData: any) => Promise<boolean>;
  onCancelSchedule: (id: string) => Promise<void>;
  onMoveSchedule?: (id: string, newDay: string, newSlot: string) => Promise<void>;
  onConfirmOccupy?: (scheduleId: string) => void;
  onLogout: () => void;
}

export default function CourseRepDashboard({
  user,
  halls,
  schedules,
  onAddSchedule,
  onCancelSchedule,
  onMoveSchedule,
  onConfirmOccupy,
  onLogout
}: CourseRepDashboardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showMyClassesOnly, setShowMyClassesOnly] = useState(false);
  const [findHallMode, setFindHallMode] = useState(false);
  const [findHallSlot, setFindHallSlot] = useState<{ day: string; timeSlot: string } | null>(null);

  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [lecturer, setLecturer] = useState("");
  const [expectedStudents, setExpectedStudents] = useState("100");
  const [day, setDay] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday'>("Monday");
  const [timeSlot, setTimeSlot] = useState<'7am-9am' | '9am-11am' | '11am-1pm' | '1pm-3pm' | '3pm-5pm' | '5pm-7pm' | '7pm-9pm'>("9am-11am");
  const [hallId, setHallId] = useState("");

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [movingScheduleId, setMovingScheduleId] = useState<string | null>(null);

  const days: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday')[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const timeSlots: ('7am-9am' | '9am-11am' | '11am-1pm' | '1pm-3pm' | '3pm-5pm' | '5pm-7pm' | '7pm-9pm')[] = [
    "7am-9am", "9am-11am", "11am-1pm", "1pm-3pm", "3pm-5pm", "5pm-7pm", "7pm-9pm"
  ];

  const isOverdue = (s: Schedule): boolean => {
    const slotMap: Record<string, { h: number; m: number }> = {
      "7am-9am": { h: 7, m: 0 }, "9am-11am": { h: 9, m: 0 }, "11am-1pm": { h: 11, m: 0 },
      "1pm-3pm": { h: 13, m: 0 }, "3pm-5pm": { h: 15, m: 0 }, "5pm-7pm": { h: 17, m: 0 }, "7pm-9pm": { h: 19, m: 0 }
    };
    const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const now = new Date();
    const slot = slotMap[s.timeSlot] || { h: 9, m: 0 };
    let diff = dayOrder.indexOf(s.day) - now.getDay();
    if (diff < 0) diff += 7;
    const start = new Date(now);
    start.setDate(now.getDate() + diff);
    start.setHours(slot.h, slot.m, 0, 0);
    const hall = halls.find(h => h.id === s.hallId);
    return Date.now() - start.getTime() >= 5 * 60 * 1000 && hall?.status !== "occupied";
  };

  const isMyClass = (s: Schedule) => {
    return s.lecturer === user.name || s.createdBy === user.name;
  };

  const getAvailableHalls = (day: string, timeSlot: string): LectureHall[] => {
    const occupiedHallIds = new Set(
      schedules
        .filter(s => s.day === day && s.timeSlot === timeSlot && s.status === "active")
        .map(s => s.hallId)
    );
    return halls.filter(h => h.status === "available" && !occupiedHallIds.has(h.id));
  };

  const mySchedules = showMyClassesOnly ? schedules.filter(s => isMyClass(s)) : schedules;
  const activeCount = mySchedules.filter(s => s.status === "active").length;
  const cancelledCount = mySchedules.filter(s => s.status === "cancelled").length;
  const availableHallCount = halls.filter(h => h.status === "available").length;

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!courseCode || !courseName || !lecturer || !hallId) {
      setErrorMsg("All required fields must be completed.");
      return;
    }

    const success = await onAddSchedule({
      courseCode,
      courseName,
      lecturer,
      expectedStudents: parseInt(expectedStudents, 10),
      day,
      timeSlot,
      hallId
    });

    if (success) {
      setSuccessMsg("Class schedule saved and published successfully!");
      setCourseCode("");
      setCourseName("");
      setLecturer("");
      setTimeout(() => {
        setSuccessMsg("");
        setIsModalOpen(false);
      }, 1500);
    } else {
      setErrorMsg("Time-slot conflict detected: This lecture hall is already booked for another course during this exact slot.");
    }
  };

  const handleCellClick = (selectedDay: any, selectedSlot: any) => {
    if (movingScheduleId) {
      const targetOccupied = schedules.find(s => s.day === selectedDay && s.timeSlot === selectedSlot && s.status === "active" && s.id !== movingScheduleId);
      if (targetOccupied) {
        alert(`Cannot move class: ${targetOccupied.courseCode} (${targetOccupied.courseName}) is already scheduled here on ${selectedDay} at ${selectedSlot}.`);
        setMovingScheduleId(null);
        return;
      }
      if (onMoveSchedule) {
        onMoveSchedule(movingScheduleId, selectedDay, selectedSlot);
      }
      setMovingScheduleId(null);
    } else if (findHallMode) {
      setFindHallSlot({ day: selectedDay, timeSlot: selectedSlot });
    } else {
      setDay(selectedDay);
      setTimeSlot(selectedSlot);
      if (halls.length > 0) setHallId(halls[0].id);
      setIsModalOpen(true);
    }
  };

  const openNewSchedule = () => {
    if (halls.length > 0) setHallId(halls[0].id);
    setIsModalOpen(true);
  };

  const summaryCards = [
    {
      label: showMyClassesOnly ? "My Active Classes" : "Active Classes",
      value: activeCount,
      hint: showMyClassesOnly ? "Your assigned classes" : "Published & running",
      icon: <CalendarCheck className="w-4 h-4" />,
      accent: "text-brand-primary",
      ring: "bg-brand-soft border-brand-accent/40 text-brand-primary"
    },
    {
      label: showMyClassesOnly ? "My Cancelled" : "Cancelled",
      value: cancelledCount,
      hint: showMyClassesOnly ? "Your cancelled classes" : "Removed this week",
      icon: <CalendarX className="w-4 h-4" />,
      accent: "text-danger-crimson",
      ring: "bg-red-50 border-red-200 text-danger-crimson"
    },
    {
      label: "Available Halls",
      value: availableHallCount,
      hint: "Open for booking",
      icon: <Building2 className="w-4 h-4" />,
      accent: "text-brand-secondary",
      ring: "bg-bg-sage border-border-soft text-brand-secondary"
    },
    {
      label: "Total Bookings",
      value: schedules.length,
      hint: "Across the timetable",
      icon: <LayoutGrid className="w-4 h-4" />,
      accent: "text-text-slate",
      ring: "bg-bg-sage border-border-soft text-brand-secondary"
    }
  ];

  return (
    <div className="min-h-screen bg-bg-warm p-4 sm:p-6 md:p-8 font-sans text-text-deep">

      <header className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-brand-secondary font-bold bg-brand-soft/70 border border-brand-accent/40 px-2.5 py-1 rounded-full">
              <Calendar className="w-3 h-3" /> Representative Board
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-brand-secondary">
            Weekly Schedule Workspace
          </h2>
          <p className="text-xs text-text-slate mt-1">
            Managing timetables for <strong className="text-brand-secondary">{user.department || "Computer Science"}</strong> • Signed in as {user.name}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            onClick={() => setShowMyClassesOnly(!showMyClassesOnly)}
            className={`flex-1 md:flex-none justify-center px-4 py-2.5 text-xs font-bold rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition ${
              showMyClassesOnly
                ? "bg-brand-primary text-white"
                : "bg-card-white hover:bg-bg-sage border border-border-soft text-brand-secondary"
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" /> {showMyClassesOnly ? "Showing My Classes" : "My Assigned Classes"}
          </button>
          <button
            onClick={() => setFindHallMode(!findHallMode)}
            className={`flex-1 md:flex-none justify-center px-4 py-2.5 text-xs font-bold rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition ${
              findHallMode
                ? "bg-brand-primary text-white"
                : "bg-card-white hover:bg-bg-sage border border-border-soft text-brand-secondary"
            }`}
          >
            <Search className="w-3.5 h-3.5" /> {findHallMode ? "Finding Hall..." : "Find Available Hall"}
          </button>
          <button
            onClick={onLogout}
            className="flex-1 md:flex-none px-4 py-2.5 bg-card-white hover:bg-bg-sage border border-border-soft text-brand-secondary text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="bg-card-white p-4 rounded-2xl border border-border-soft shadow-sm hover:shadow-md transition-all"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-semibold text-text-slate uppercase tracking-wider">{card.label}</p>
                <p className="text-2xl font-bold mt-1 text-text-deep font-display">{card.value}</p>
              </div>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${card.ring}`}>
                {card.icon}
              </div>
            </div>
            <p className={`text-[10px] font-semibold mt-1 ${card.accent}`}>{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-brand-soft/50 text-brand-secondary text-xs rounded-xl border border-brand-accent/40 mb-6">
        <p className="font-medium flex items-start gap-2 leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-brand-primary" />
          <span>
            {findHallMode
              ? <><strong>Find Available Hall:</strong> click any day/time cell to see which halls are free at that slot.</>
              : <><strong>Reschedule your class:</strong> click the <RefreshCw className="w-3 h-3 inline mx-0.5 -mt-0.5" /> button on your assigned class, then pick an open cell to move it.</>}
          </span>
        </p>
        {(movingScheduleId || findHallMode) && (
          <button
            onClick={() => {
              setMovingScheduleId(null);
              setFindHallSlot(null);
            }}
            className="self-start sm:self-auto px-3 py-1.5 bg-card-white hover:bg-red-50 text-danger-crimson text-[10px] font-bold rounded-lg border border-red-200 shrink-0 transition"
          >
            Cancel
          </button>
        )}
      </div>

      {findHallSlot && (
        <div className="bg-card-white rounded-2xl border border-border-soft shadow-sm overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-border-soft">
            <h3 className="font-bold text-sm text-brand-secondary flex items-center gap-2">
              <Search className="w-4 h-4 text-brand-primary" /> Available Halls for {findHallSlot.day} at {findHallSlot.timeSlot}
            </h3>
          </div>
          <div className="p-5">
            {(() => {
              const available = getAvailableHalls(findHallSlot.day, findHallSlot.timeSlot);
              if (available.length === 0) {
                return (
                  <p className="text-xs text-text-slate">No halls are currently available for this time slot. Try a different day or time.</p>
                );
              }
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {available.map(h => (
                    <div key={h.id} className="p-3 bg-bg-sage/30 rounded-xl border border-border-soft">
                      <p className="text-xs font-bold text-brand-secondary">{h.name}</p>
                      <p className="text-[10px] text-text-slate">{h.building} • {h.capacity} seats • {h.type}</p>
                      <p className="text-[10px] text-text-slate mt-1">Facilities: {h.facilities.slice(0, 3).join(", ")}{h.facilities.length > 3 ? "..." : ""}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      <div className="bg-card-white rounded-2xl border border-border-soft shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-soft">
          <h3 className="font-bold text-sm text-brand-secondary flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-primary" /> Weekly Timetable Grid
            {showMyClassesOnly && <span className="text-[9px] font-mono uppercase tracking-wider bg-brand-soft text-brand-primary px-2 py-0.5 rounded-full border border-brand-accent/40">My Classes Only</span>}
          </h3>
          {movingScheduleId && (
            <span className="text-[10px] font-bold text-brand-primary bg-brand-soft border border-brand-accent/40 px-2.5 py-1 rounded-full animate-pulse">
              Select a destination cell…
            </span>
          )}
        </div>

        <div className="p-5 overflow-x-auto">
          <div className="min-w-[860px]">
            <div className="grid grid-cols-[80px_repeat(5,1fr)] gap-3 pb-3 text-center text-xs font-bold text-brand-secondary">
              <div className="text-left font-semibold text-text-slate flex items-center text-[10px] uppercase tracking-wider">
                Time
              </div>
              {days.map((d) => (
                <div key={d} className="bg-bg-sage py-2 rounded-lg border border-border-soft/60 uppercase tracking-wider text-[10px]">
                  {d}
                </div>
              ))}
            </div>

            <div className="space-y-3">
              {timeSlots.map((slot) => (
                <div key={slot} className="grid grid-cols-[80px_repeat(5,1fr)] gap-3">
                  <div className="flex items-center text-[10px] font-bold text-text-slate font-mono uppercase">
                    <Clock className="w-3 h-3 mr-1.5 text-brand-primary shrink-0" />
                    {slot}
                  </div>

                  {days.map((d) => {
                    const activeScheds = schedules.filter(s => s.day === d && s.timeSlot === slot && (!showMyClassesOnly || isMyClass(s)));

                    return (
                      <div
                        key={d}
                        onClick={() => handleCellClick(d, slot)}
                        className={`min-h-[118px] p-2 rounded-xl border transition-all duration-200 cursor-pointer text-xs relative flex flex-col gap-2 ${
                          movingScheduleId || findHallMode
                            ? "border-dashed border-brand-primary bg-brand-soft/20 hover:bg-brand-soft/50"
                            : "border-border-soft/60 bg-bg-warm/40 hover:bg-bg-sage/30 hover:border-brand-accent/40"
                        }`}
                      >
                        {activeScheds.length === 0 ? (
                          <div className="flex-1 flex flex-col items-center justify-center text-[9px] text-text-slate/50 font-medium select-none gap-1">
                            {findHallMode ? (
                              <>
                                <Search className="w-3.5 h-3.5 opacity-40" />
                                Click to find halls
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5 opacity-40" />
                                {showMyClassesOnly ? "No assigned class" : "Book slot"}
                              </>
                            )}
                          </div>
                        ) : (
                          activeScheds.map((sched) => {
                            const room = halls.find(h => h.id === sched.hallId);
                            const isCancelled = sched.status === "cancelled";
                            const isMine = isMyClass(sched);
                            return (
                              <div
                                key={sched.id}
                                onClick={(e) => e.stopPropagation()}
                                className={`p-2.5 rounded-lg border flex flex-col h-full gap-2 transition ${
                                  isCancelled
                                    ? "bg-red-50 text-danger-crimson border-red-200"
                                    : isMine
                                    ? "bg-brand-soft/80 text-brand-secondary border-brand-accent/60 shadow-sm"
                                    : "bg-brand-soft/40 text-text-slate border-border-soft/60"
                                }`}
                              >
                                <div>
                                  <div className="flex justify-between items-start gap-1">
                                    <span className="font-extrabold text-[11px] truncate">{sched.courseCode}</span>
                                    <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                                      isCancelled ? "bg-red-200 text-red-800" : sched.confirmedOccupied ? "bg-brand-soft text-brand-primary border border-brand-accent/40" : "bg-white text-brand-secondary border border-brand-accent/30"
                                    }`}>
                                      {isCancelled ? sched.status : sched.confirmedOccupied ? "Confirmed" : sched.status}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-text-slate truncate font-medium mt-0.5">{sched.courseName}</p>
                                  {isMine && !isCancelled && (
                                    <span className="text-[8px] font-bold text-brand-primary bg-brand-soft/50 px-1 py-0.5 rounded mt-1 inline-block">MY CLASS</span>
                                  )}
                                </div>

                                {!isCancelled && isOverdue(sched) && !sched.confirmedOccupied && (
                                  <div className="flex items-center justify-between gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2 py-1.5">
                                    <span className="text-[9px] font-bold text-amber-700 flex items-center gap-1 leading-tight">
                                      <AlertTriangle className="w-3 h-3 shrink-0" /> Occupancy unconfirmed
                                    </span>
                                    <button
                                      onClick={() => onConfirmOccupy?.(sched.id)}
                                      className="shrink-0 px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[9px] font-bold rounded-md transition cursor-pointer"
                                    >
                                      Mark Occupied
                                    </button>
                                  </div>
                                )}

                                <div className="text-[10px] space-y-1 text-text-slate mt-auto">
                                  <p className="font-semibold truncate flex items-center gap-1">
                                    {sched.lecturer}
                                  </p>
                                  <p className="font-mono font-bold text-brand-secondary truncate flex items-center gap-1">
                                    <MapPin className="w-2.5 h-2.5 shrink-0" /> {room ? room.name : "Unspecified"}
                                  </p>
                                </div>

                                {isMine && (
                                  <div className="flex justify-between items-center border-t border-border-soft/40 pt-1.5">
                                    <span className="text-[9px] font-mono font-bold text-text-slate">👤 {sched.expectedStudents}</span>
                                    <div className="flex gap-1">
                                      <button
                                        onClick={() => setMovingScheduleId(sched.id)}
                                        className="p-1.5 bg-card-white hover:bg-bg-sage rounded-md border border-border-soft text-brand-secondary transition"
                                        title="Move / reschedule slot"
                                      >
                                        <RefreshCw className="w-3 h-3" />
                                      </button>
                                      {sched.status !== "cancelled" && (
                                        <button
                                          onClick={() => onCancelSchedule(sched.id)}
                                          className="p-1.5 bg-card-white hover:bg-red-50 rounded-md border border-red-200 text-danger-crimson transition"
                                          title="Cancel class"
                                        >
                                          <Trash className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-[#0F3D2E]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-card-white rounded-2xl border border-border-soft shadow-xl p-5 md:p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-bg-sage pb-2">
              <h3 className="font-bold text-sm text-brand-secondary flex items-center gap-2">
                📅 Request Schedule Change
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-text-slate hover:text-brand-secondary transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2 bg-red-50 text-danger-crimson text-xs rounded-xl border border-red-200 font-semibold">
                ⚠️ {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-2 bg-brand-soft text-brand-primary text-xs rounded-xl border border-brand-accent font-semibold">
                ✓ {successMsg}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-text-slate mb-1">COURSE CODE *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS 402"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-brand-secondary font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-slate mb-1">EXPECTED STUDENTS *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 55"
                    value={expectedStudents}
                    onChange={(e) => setExpectedStudents(e.target.value)}
                    className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs font-mono font-semibold text-text-deep"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-text-slate mb-1">COURSE TITLE *</label>
                <input
                   type="text"
                   required
                   placeholder="e.g. Artificial Intelligence"
                   value={courseName}
                   onChange={(e) => setCourseName(e.target.value)}
                   className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-text-deep"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-text-slate mb-1">LECTURER / PROFESSOR *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Mensah"
                  value={lecturer}
                  onChange={(e) => setLecturer(e.target.value)}
                  className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-text-deep"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-text-slate mb-1">WEEK DAY</label>
                  <select
                    value={day}
                    onChange={(e) => setDay(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-text-deep"
                  >
                    {days.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-slate mb-1">TIME SLOT</label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs font-semibold text-text-deep"
                  >
                    {timeSlots.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-text-slate mb-1">PREFERRED LECTURE HALL *</label>
                <select
                  required
                  value={hallId}
                  onChange={(e) => setHallId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-brand-secondary font-bold"
                >
                  <option value="">-- Choose target hall --</option>
                  {halls.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} (Cap: {h.capacity})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:from-[#16A34A] text-white font-bold rounded-lg text-xs shadow-sm transition"
              >
                Save and Publish Schedule
              </button>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
}
