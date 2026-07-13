import React, { useState } from "react";
import { motion } from "motion/react";
import { Clock, LogIn, LogOut, CheckCircle2, XCircle, Users, MapPin, AlertTriangle, LayoutGrid } from "lucide-react";
import { LectureHall, Schedule } from "../types";

interface LiveOccupancyProps {
  halls: LectureHall[];
  schedules: Schedule[];
  onOccupyHall: (id: string, courseCode: string, courseName: string, durationMinutes: number) => Promise<void>;
  onReleaseHall: (id: string) => Promise<void>;
  onCancelSchedule: (id: string) => Promise<void>;
}

type Filter = "all" | "available" | "occupied";

export default function LiveOccupancy({
  halls,
  schedules,
  onOccupyHall,
  onReleaseHall,
  onCancelSchedule
}: LiveOccupancyProps) {
  const [filter, setFilter] = useState<Filter>("all");

  const availableHalls = halls.filter(h => h.status === "available");
  const occupiedHalls = halls.filter(h => h.status === "occupied");
  const cancelledClasses = schedules.filter(s => s.status === "cancelled");

  const counts = { all: halls.length, available: availableHalls.length, occupied: occupiedHalls.length };
  const visibleHalls = filter === "available" ? availableHalls : filter === "occupied" ? occupiedHalls : halls;

  // Helper to calculate remaining time
  const getRemainingTime = (endsAtStr?: string) => {
    if (!endsAtStr) return "N/A";
    const endsAt = new Date(endsAtStr).getTime();
    const now = new Date().getTime();
    const diff = endsAt - now;
    if (diff <= 0) return "Ending soon";

    const mins = Math.floor(diff / 60000);
    const hrs = Math.floor(mins / 60);
    const remainingMins = mins % 60;

    if (hrs > 0) {
      return `${hrs}h ${remainingMins}m remaining`;
    }
    return `${remainingMins} mins remaining`;
  };

  const filters: { id: Filter; label: string; icon: React.ReactElement; count: number }[] = [
    { id: "all", label: "All Halls", icon: <LayoutGrid className="w-3.5 h-3.5" />, count: counts.all },
    { id: "available", label: "Available", icon: <CheckCircle2 className="w-3.5 h-3.5" />, count: counts.available },
    { id: "occupied", label: "Occupied", icon: <XCircle className="w-3.5 h-3.5" />, count: counts.occupied }
  ];

  return (
    <div className="space-y-5">

      {/* Overview + filter toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-card-white p-4 rounded-2xl border border-border-soft shadow-sm">
        <div>
          <h4 className="font-bold text-sm text-brand-secondary flex items-center gap-1.5">🌿 Real-Time Hall Occupancy Center</h4>
          <p className="text-[10px] text-text-slate mt-0.5 font-medium">Instant live update matrix syncing across all connected roles.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5 p-1 rounded-xl bg-bg-sage border border-border-soft">
            {filters.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  filter === f.id
                    ? "bg-white text-brand-secondary shadow-sm"
                    : "text-text-slate hover:text-brand-secondary"
                }`}
              >
                {f.icon}
                {f.label}
                <span className={`text-[10px] font-extrabold px-1.5 rounded-full ${
                  filter === f.id ? "bg-brand-soft text-brand-primary" : "bg-card-white text-text-slate border border-border-soft"
                }`}>
                  {f.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hall grid */}
      {visibleHalls.length === 0 ? (
        <div className="p-10 bg-card-white rounded-2xl border border-dashed border-border-soft text-center text-xs text-text-slate italic">
          No {filter !== "all" ? filter : ""} halls to display right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleHalls.map((h) => {
            const isOccupied = h.status === "occupied";
            return (
              <motion.div
                key={h.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-card-white rounded-2xl border shadow-sm hover:shadow-md transition-all relative overflow-hidden flex flex-col ${
                  isOccupied ? "border-red-100" : "border-border-soft"
                }`}
              >
                <div className={`h-1 w-full ${isOccupied ? "bg-danger-crimson" : "bg-brand-primary"}`} />

                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h5 className="font-bold text-sm text-brand-secondary truncate">{h.name}</h5>
                      <p className="text-[11px] text-text-slate mt-0.5 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0" /> {h.building}
                      </p>
                    </div>
                    <span className={`shrink-0 text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${
                      isOccupied
                        ? "bg-[#FEE2E2] text-danger-crimson border border-red-200"
                        : "bg-brand-soft text-brand-primary border border-brand-accent/40"
                    }`}>
                      {isOccupied ? "Occupied" : "Available"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-3 text-[11px] text-text-slate">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Users className="w-3 h-3 text-brand-primary" /> {h.capacity} seats
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono uppercase text-[10px]">
                      {h.type}
                    </span>
                  </div>

                  {h.facilities.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {h.facilities.map((fac, i) => (
                        <span key={i} className="text-[9px] bg-bg-sage/70 text-emerald-800 px-1.5 py-0.5 rounded border border-border-soft/60">
                          {fac}
                        </span>
                      ))}
                    </div>
                  )}

                  {isOccupied && (
                    <div className="mt-3 p-3 bg-red-50/60 rounded-xl border border-red-100 space-y-1.5">
                      <p className="font-extrabold text-danger-crimson truncate text-xs">{h.currentCourse}</p>
                      <p className="text-[10px] text-text-slate font-semibold">By {h.currentLecturer}</p>
                      <div className="flex items-center gap-1.5 text-[10px] text-danger-crimson font-mono font-bold border-t border-red-100 pt-1.5">
                        <Clock className="w-3 h-3" />
                        {getRemainingTime(h.endsAt)}
                      </div>
                    </div>
                  )}

                  {!isOccupied && (
                    <div className="mt-3 text-[10px] font-bold text-brand-secondary bg-brand-soft/50 border border-brand-accent/30 rounded-lg px-2.5 py-1.5 inline-flex items-center gap-1.5 w-fit">
                      <CheckCircle2 className="w-3 h-3 text-brand-primary" /> Ready for allocation
                    </div>
                  )}

                  <div className="mt-auto pt-3">
                    {isOccupied ? (
                      <button
                        onClick={() => onReleaseHall(h.id)}
                        className="w-full py-2 bg-red-50 hover:bg-red-100 text-danger-crimson border border-red-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        <LogOut className="w-3 h-3" /> Release Hall
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          const code = prompt("Enter Course Code to occupy hall:", "CS 402");
                          const title = prompt("Enter Course Title to occupy hall:", "Artificial Intelligence");
                          if (code && title) {
                            onOccupyHall(h.id, code, title, 120);
                          }
                        }}
                        className="w-full py-2 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:opacity-90 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        <LogIn className="w-3 h-3" /> Occupy Hall
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Cancelled classes section */}
      {cancelledClasses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-3.5 py-2.5 bg-amber-50 rounded-xl border border-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h4 className="font-bold text-[11px] text-amber-700 uppercase tracking-wider">Cancelled Classes</h4>
            <span className="ml-auto text-[10px] font-bold text-amber-700 bg-card-white px-2 py-0.5 rounded-full border border-amber-200">
              {cancelledClasses.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cancelledClasses.map((s) => {
              const room = halls.find(h => h.id === s.hallId);
              return (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-card-white rounded-2xl border border-amber-100 shadow-sm relative overflow-hidden"
                >
                  <div className="h-1 w-full bg-amber-500" />
                  <div className="p-4">
                    <span className="text-[8px] uppercase font-mono font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                      Class Cancelled
                    </span>
                    <h5 className="font-bold text-sm text-brand-secondary mt-1.5 truncate">{s.courseCode}</h5>
                    <p className="text-[11px] text-text-slate truncate font-medium">{s.courseName}</p>

                    <div className="mt-2.5 p-2.5 bg-amber-50/50 rounded-lg text-[10px] space-y-1 text-text-slate">
                      <p className="font-semibold truncate">🧑‍🏫 {s.lecturer}</p>
                      <p className="font-bold flex items-center gap-1 truncate">
                        <MapPin className="w-2.5 h-2.5 shrink-0" /> {room ? room.name : "Unknown Hall"}
                      </p>
                      <p className="font-mono">🕒 {s.day} • {s.timeSlot}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
