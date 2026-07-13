import React, { useState } from "react";
import { motion } from "motion/react";
import { Sparkles, School, Check, HelpCircle, RefreshCw, LogIn, LogOut, Search, Clock, Cpu, Calendar, MapPin, AlertTriangle } from "lucide-react";
import { LectureHall, Schedule } from "../types";

interface LecturerDashboardProps {
  user: { name: string; email: string };
  halls: LectureHall[];
  schedules: Schedule[];
  onOccupyHall: (id: string, courseCode: string, courseName: string, durationMinutes: number) => Promise<void>;
  onReleaseHall: (id: string) => Promise<void>;
  onConfirmOccupy?: (scheduleId: string) => void;
  onLogout: () => void;
}

export default function LecturerDashboard({
  user,
  halls,
  schedules,
  onOccupyHall,
  onReleaseHall,
  onConfirmOccupy,
  onLogout
}: LecturerDashboardProps) {
  const [reqCapacity, setReqCapacity] = useState("100");
  const [reqType, setReqType] = useState<'Lecture Hall' | 'Computer Lab' | 'Science Lab' | 'Seminar Room'>("Lecture Hall");
  const [preferredBuilding, setPreferredBuilding] = useState("Engineering Block A");
  const [aiResult, setAiResult] = useState<any | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [selectedHallId, setSelectedHallId] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [duration, setDuration] = useState("120");
  const [isOccupying, setIsOccupying] = useState(false);

  const [showMyClassesOnly, setShowMyClassesOnly] = useState(false);
  const [findHallMode, setFindHallMode] = useState(false);
  const [findHallSlot, setFindHallSlot] = useState<{ day: string; timeSlot: string } | null>(null);

  const days: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday')[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const timeSlots: ('7am-9am' | '9am-11am' | '11am-1pm' | '1pm-3pm' | '3pm-5pm' | '5pm-7pm' | '7pm-9pm')[] = [
    "7am-9am", "9am-11am", "11am-1pm", "1pm-3pm", "3pm-5pm", "5pm-7pm", "7pm-9pm"
  ];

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

  const handleAiRecommend = async () => {
    setAiLoading(true);
    setAiResult(null);

    try {
      const response = await fetch("/api/ai-recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          capacity: reqCapacity,
          type: reqType,
          preferredBuilding: preferredBuilding
        })
      });

      const data = await response.json();
      setAiResult(data);
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleOccupySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHallId || !courseCode || !courseName) {
      alert("Please complete the quick occupy details.");
      return;
    }

    await onOccupyHall(selectedHallId, courseCode, courseName, parseInt(duration, 10));
    setCourseCode("");
    setCourseName("");
    setSelectedHallId("");
    setIsOccupying(false);
  };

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

  return (
    <div className="min-h-screen bg-bg-warm p-6 md:p-8 font-sans text-text-deep">

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-border-soft mb-6 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">🌿</span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-brand-secondary font-bold">Faculty Portal Access</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-brand-secondary mt-1">
            Good Morning, {user.name}
          </h2>
          <p className="text-xs text-text-slate mt-1">View your assigned classes and find available halls when rescheduled.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowMyClassesOnly(!showMyClassesOnly)}
            className={`px-4 py-2 text-xs font-bold rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition ${
              showMyClassesOnly
                ? "bg-brand-primary text-white"
                : "bg-card-white hover:bg-bg-sage border border-border-soft text-brand-secondary"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> {showMyClassesOnly ? "My Classes" : "All Classes"}
          </button>
          <button
            onClick={() => setFindHallMode(!findHallMode)}
            className={`px-4 py-2 text-xs font-bold rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition ${
              findHallMode
                ? "bg-brand-primary text-white"
                : "bg-card-white hover:bg-bg-sage border border-border-soft text-brand-secondary"
            }`}
          >
            <Search className="w-3.5 h-3.5" /> {findHallMode ? "Finding Hall..." : "Find Available Hall"}
          </button>
          <button
            onClick={onLogout}
            className="px-4 py-2 bg-card-white hover:bg-bg-sage border border-border-soft text-brand-secondary text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div className="lg:col-span-2 space-y-6">

          <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-sm">
            <h3 className="font-bold text-sm text-text-deep mb-3">
              📊 Your Weekly Overview
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-bg-sage/40 rounded-xl border border-border-soft">
                <p className="text-[10px] text-text-slate uppercase font-bold">Active Classes</p>
                <p className="text-xl font-bold text-text-deep font-display">{activeCount}</p>
              </div>
              <div className="p-3 bg-bg-sage/40 rounded-xl border border-border-soft">
                <p className="text-[10px] text-text-slate uppercase font-bold">Cancelled</p>
                <p className="text-xl font-bold text-text-deep font-display">{cancelledCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-card-white rounded-2xl border border-border-soft shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border-soft">
              <h3 className="font-bold text-sm text-brand-secondary flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand-primary" /> Weekly Timetable
                {showMyClassesOnly && <span className="text-[9px] font-mono uppercase tracking-wider bg-brand-soft text-brand-primary px-2 py-0.5 rounded-full border border-brand-accent/40">My Classes</span>}
              </h3>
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
                            onClick={() => {
                              if (findHallMode) {
                                setFindHallSlot({ day: d, timeSlot: slot });
                              }
                            }}
                            className={`min-h-[118px] p-2 rounded-xl border transition-all duration-200 cursor-pointer text-xs relative flex flex-col gap-2 ${
                              findHallMode
                                ? "border-dashed border-brand-primary bg-brand-soft/20 hover:bg-brand-soft/50"
                                : "border-border-soft/60 bg-bg-warm/40"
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
                                  <span>No class</span>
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
                                          <AlertTriangle className="w-3 h-3 shrink-0" /> Unconfirmed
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
                                      <p className="font-semibold truncate">{sched.lecturer}</p>
                                      <p className="font-mono font-bold text-brand-secondary truncate flex items-center gap-1">
                                        <MapPin className="w-2.5 h-2.5 shrink-0" /> {room ? room.name : "Unspecified"}
                                      </p>
                                    </div>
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

          {findHallSlot && (
            <div className="bg-card-white rounded-2xl border border-border-soft shadow-sm overflow-hidden">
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

        </div>

        <div className="space-y-6">
          <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-sm">
            <h3 className="font-bold text-sm text-text-deep mb-3">
              ⚡ Quick Occupancy
            </h3>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => {
                  const firstAvail = halls.find(h => h.status === "available");
                  if (firstAvail) setSelectedHallId(firstAvail.id);
                  setIsOccupying(!isOccupying);
                }}
                className="px-4 py-2 bg-brand-primary hover:bg-[#166534] text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" /> Occupy Room
              </button>
              <button
                onClick={() => {
                  const firstOcc = halls.find(h => h.status === "occupied");
                  if (firstOcc) {
                    onReleaseHall(firstOcc.id);
                  } else {
                    alert("No lecture halls are currently occupied to release.");
                  }
                }}
                className="px-4 py-2 bg-card-white hover:bg-bg-sage border border-border-soft text-text-deep rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Release Room
              </button>
            </div>

            {isOccupying && (
              <form onSubmit={handleOccupySubmit} className="mt-4 p-4 bg-bg-sage/40 rounded-xl border border-border-soft space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-text-slate mb-1">SELECT LECTURE ROOM</label>
                    <select
                      value={selectedHallId}
                      onChange={(e) => setSelectedHallId(e.target.value)}
                      className="w-full px-3 py-2 bg-card-white border border-border-soft rounded-lg text-xs text-text-deep"
                    >
                      <option value="">-- Choose available room --</option>
                      {halls.map((h) => (
                        <option key={h.id} value={h.id} disabled={h.status === "occupied"}>
                          {h.name} {h.status === "occupied" ? "(Occupied)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-text-slate mb-1">COURSE CODE</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CS 402"
                      value={courseCode}
                      onChange={(e) => setCourseCode(e.target.value)}
                      className="w-full px-3 py-2 bg-card-white border border-border-soft rounded-lg text-xs text-text-deep focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-text-slate mb-1">COURSE FULL NAME</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Artificial Intelligence"
                      value={courseName}
                      onChange={(e) => setCourseName(e.target.value)}
                      className="w-full px-3 py-2 bg-card-white border border-border-soft rounded-lg text-xs text-text-deep focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#166534] hover:bg-brand-primary text-white rounded-lg text-xs font-bold cursor-pointer transition shadow-sm"
                  >
                    Confirm Occupy
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOccupying(false)}
                    className="px-4 py-2 bg-card-white border border-border-soft text-text-slate rounded-lg text-xs hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          <div id="ai-widget" className="space-y-6">
            <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-sm relative overflow-hidden bg-gradient-to-b from-white to-[#F1F8F4]/20">
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/5 rounded-full blur-2xl" />

              <div className="flex items-center gap-2 mb-2 relative z-10">
                <Sparkles className="w-4 h-4 text-brand-primary animate-pulse" />
                <h3 className="font-bold text-sm text-brand-secondary">AI Smart Room Finder</h3>
              </div>
              <p className="text-xs text-text-slate leading-relaxed mb-4 relative z-10">
                Need a room when your class is shifted? Let the AI engine find the best compatible room.
              </p>

              <div className="space-y-3 relative z-10">
                <div>
                  <label className="block text-[10px] font-bold text-text-slate mb-1 uppercase tracking-wide">REQUIRED CAPACITY</label>
                  <input
                    type="number"
                    placeholder="e.g. 120"
                    value={reqCapacity}
                    onChange={(e) => setReqCapacity(e.target.value)}
                    className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-text-deep"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-text-slate mb-1 uppercase tracking-wide">CLASSROOM TYPE</label>
                  <select
                    value={reqType}
                    onChange={(e) => setReqType(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-text-deep"
                  >
                    <option value="Lecture Hall">Lecture Hall</option>
                    <option value="Computer Lab">Computer Lab</option>
                    <option value="Science Lab">Science Lab</option>
                    <option value="Seminar Room">Seminar Room</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-text-slate mb-1 uppercase tracking-wide">PREFERRED BUILDING</label>
                  <select
                    value={preferredBuilding}
                    onChange={(e) => setPreferredBuilding(e.target.value)}
                    className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-brand-secondary font-semibold"
                  >
                    <option value="Engineering Block A">Engineering Block A</option>
                    <option value="ICT Building">ICT Building</option>
                    <option value="Science Complex">Science Complex</option>
                    <option value="Business School">Business School</option>
                    <option value="Social Sciences Block">Social Sciences Block</option>
                    <option value="Any Building">Any Building / Unrestricted</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAiRecommend}
                  disabled={aiLoading}
                  className="w-full py-2.5 mt-2 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:from-[#16A34A] text-white font-bold rounded-lg text-xs shadow-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                >
                  {aiLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Querying Campus AI Core...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#DCFCE7]" /> Recommend Compatible Hall
                    </>
                  )}
                </button>
              </div>

              {aiLoading && (
                <div className="mt-4 p-4 bg-bg-sage/40 border border-border-soft/60 rounded-xl animate-pulse space-y-2">
                  <div className="h-2.5 bg-brand-soft rounded w-1/3" />
                  <div className="h-3 bg-brand-soft rounded w-3/4" />
                  <div className="h-8 bg-brand-soft rounded w-full" />
                </div>
              )}

              {aiResult && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 bg-bg-sage/40 border border-border-soft rounded-xl space-y-3 relative"
                >
                  <div className="flex items-center gap-1 text-[9px] bg-brand-soft text-brand-secondary font-bold px-2 py-0.5 rounded-full w-fit">
                    <Cpu className="w-2.5 h-2.5" /> GEMINI AI RECOMMENDED
                  </div>

                  <div>
                    <p className="text-[9px] text-text-slate uppercase font-bold">RECOMMENDED ROOM</p>
                    <h4 className="font-bold text-xs text-brand-secondary mt-0.5">{aiResult.hallName}</h4>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full border-2 border-border-soft flex items-center justify-center text-[11px] font-bold text-brand-secondary font-mono bg-card-white">
                      {aiResult.confidenceScore}%
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-text-slate uppercase">Match Score</p>
                      <p className="text-[11px] text-text-deep font-semibold">Perfect suit rating</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-[9px] text-text-slate uppercase font-bold">AI MOTIVATION LOGIC</p>
                    <p className="text-[11px] text-text-deep leading-relaxed mt-1 font-medium italic">
                      "{aiResult.reasoning}"
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const matchRoom = halls.find(h => h.name.toLowerCase().includes(aiResult.hallName.toLowerCase()) || aiResult.hallName.toLowerCase().includes(h.name.toLowerCase()));
                      if (matchRoom) {
                        setSelectedHallId(matchRoom.id);
                        setIsOccupying(true);
                      } else {
                        alert(`Would you like to book ${aiResult.hallName}? Trigger Occupy now.`);
                      }
                    }}
                    className="w-full py-2 bg-card-white hover:bg-bg-sage text-brand-secondary text-xs font-bold rounded-lg border border-border-soft transition shadow-sm"
                  >
                    Select & Book Recommended Hall
                  </button>
                </motion.div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
