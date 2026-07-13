import { useState } from "react";
import { motion } from "motion/react";
import { BellRing, Send, CheckCircle, RefreshCw, Smartphone, Clock, Mail, ShieldAlert } from "lucide-react";
import { SmsLog } from "../types";

interface SmsCenterProps {
  smsLogs: SmsLog[];
  onTriggerTimeline: (courseCode: string, hallName: string) => Promise<void>;
}

export default function SmsCenter({ smsLogs, onTriggerTimeline }: SmsCenterProps) {
  const [loading, setLoading] = useState(false);
  const [testCourse, setTestCourse] = useState("CS 402");
  const [testHall, setTestHall] = useState("Advanced Computer Intelligence Lab");

  const handleTrigger = async () => {
    setLoading(true);
    await onTriggerTimeline(testCourse, testHall);
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      
      {/* Workflow Visualizer Timeline */}
      <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-xs">
        <h3 className="font-bold text-sm text-brand-secondary mb-1 flex items-center gap-1.5">
          <span>📡</span> Auto-Trigger SMS Reminder Flow
        </h3>
        <p className="text-[10px] text-text-slate mb-6 font-medium">
          How LHMS handles unverified lecture rooms without requiring human administration.
        </p>

        {/* Horizontal Timeline Layout */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
          
          {[
            { step: "1", title: "Class Scheduled", desc: "Course Rep schedules class in active calendar grid.", icon: "📅", state: "completed" },
            { step: "2", title: "10 Mins Past", desc: "No check-in or manual occupy update detected.", icon: "🕒", state: "completed" },
            { step: "3", title: "Unresolved Audit", desc: "Room watchdog logs conflict and flags representative.", icon: "⚠️", state: "completed" },
            { step: "4", title: "SMS Sent", desc: "System auto-fires SMS prompt with check-in link.", icon: "📱", state: "active" },
            { step: "5", title: "Rep Updates Hall", desc: "Course Rep taps link, marks room vacant or occupied.", icon: "✓", state: "pending" },
          ].map((item, idx) => (
            <div key={idx} className="bg-bg-sage/50 p-3 rounded-xl border border-border-soft flex flex-col justify-between relative">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xl">{item.icon}</span>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold ${
                  item.state === "completed" ? "bg-[#166534] text-white" :
                  item.state === "active" ? "bg-amber-500 text-white animate-pulse" :
                  "bg-card-white border border-border-soft text-text-slate"
                }`}>
                  {item.step}
                </span>
              </div>
              <div>
                <h4 className="font-bold text-xs text-brand-secondary">{item.title}</h4>
                <p className="text-[9px] text-text-slate leading-relaxed mt-0.5 font-semibold">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grid: Trigger Tool & SMS logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Interactive SMS Trigger Test tool */}
        <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-xs h-fit">
          <h4 className="font-bold text-sm text-brand-secondary mb-1 flex items-center gap-1.5">
            ⚡ Simulate Timeline Alert
          </h4>
          <p className="text-[10px] text-text-slate mb-4 font-medium">
            Test the automated timeline watchdog by queuing a mock unresolved occupancy state.
          </p>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[9px] font-extrabold text-text-slate mb-1 uppercase tracking-wider">UNRESOLVED COURSE CODE</label>
              <input
                type="text"
                value={testCourse}
                onChange={(e) => setTestCourse(e.target.value)}
                className="w-full px-3 py-1.5 bg-bg-sage/30 border border-border-soft rounded-lg text-xs font-mono font-bold text-brand-secondary"
              />
            </div>

            <div>
              <label className="block text-[9px] font-extrabold text-text-slate mb-1 uppercase tracking-wider">TARGET LECTURE HALL</label>
              <input
                type="text"
                value={testHall}
                onChange={(e) => setTestHall(e.target.value)}
                className="w-full px-3 py-1.5 bg-bg-sage/30 border border-border-soft rounded-lg text-xs text-brand-secondary font-medium"
              />
            </div>

            <button
              onClick={handleTrigger}
              disabled={loading}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Sending Payload...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" /> Fire SMS Watchdog Prompt
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: SMS Log Streams */}
        <div className="lg:col-span-2 bg-card-white rounded-2xl border border-border-soft p-5 shadow-xs">
          <h4 className="font-bold text-sm text-brand-secondary mb-3 flex items-center gap-1.5">
            📱 Outgoing SMS Communications Log
          </h4>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-bg-sage/50 border-b border-border-soft text-text-slate font-bold text-[9px] uppercase tracking-wider">
                  <th className="p-3">RECIPIENT</th>
                  <th className="p-3">MESSAGE TEXT</th>
                  <th className="p-3 text-center">GATEWAY STATUS</th>
                  <th className="p-3 text-right">TIMESTAMP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bg-sage">
                {smsLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-bg-sage/20 transition-colors">
                    <td className="p-3 font-bold text-brand-secondary truncate max-w-[140px]">{log.recipient}</td>
                    <td className="p-3 text-text-deep leading-relaxed max-w-sm font-medium text-[11px]">{log.message}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                        log.status === "Delivered" ? "bg-brand-soft text-brand-secondary" :
                        log.status === "Failed" ? "bg-red-100 text-red-700" :
                        "bg-amber-100 text-amber-700"
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono text-[9px] text-text-slate whitespace-nowrap font-bold">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
