import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  LayoutDashboard, Users, School, Calendar, FileText, Bell, BarChart3, Settings, 
  Plus, Search, Check, X, ShieldAlert, Sparkles, Building2, Layers, Cpu, Radio, Globe, Tv, Sliders, Menu
} from "lucide-react";
import { LectureHall, Schedule, PendingApproval, Notification, SmsLog, ActivityLog } from "../types";

interface AdminDashboardProps {
  state: {
    halls: LectureHall[];
    schedules: Schedule[];
    pendingApprovals: PendingApproval[];
    notifications: Notification[];
    smsLogs: SmsLog[];
    activityLogs: ActivityLog[];
  };
  onApproveUser: (id: string, action: 'approve' | 'reject') => Promise<void>;
  onCreateHall: (hallData: any) => Promise<void>;
  onToggleTab: (tab: string) => void;
  activeSidebarTab: string;
  onLogout: () => void;
  renderAnalytics: () => React.ReactNode;
  renderLiveOccupancy: () => React.ReactNode;
  renderSmsTimeline: () => React.ReactNode;
}

export default function AdminDashboard({
  state,
  onApproveUser,
  onCreateHall,
  onToggleTab,
  activeSidebarTab,
  onLogout,
  renderAnalytics,
  renderLiveOccupancy,
  renderSmsTimeline
}: AdminDashboardProps) {
  // Sidebar Tabs state is managed by parent or here. Let's let parent manage or locally fallback.
  const [localTab, setLocalTab] = useState("dashboard");
  const activeTab = activeSidebarTab || localTab;

  // Mobile sidebar drawer toggle
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const setActiveTab = (tab: string) => {
    setLocalTab(tab);
    onToggleTab(tab);
    setMobileNavOpen(false);
  };

  // Hall Creation states
  const [hallName, setHallName] = useState("");
  const [building, setBuilding] = useState("Engineering Block A");
  const [capacity, setCapacity] = useState("");
  const [type, setType] = useState<'Lecture Hall' | 'Computer Lab' | 'Science Lab' | 'Seminar Room'>("Lecture Hall");
  const [facilities, setFacilities] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [notifText, setNotifText] = useState("");

  const availableFacilities = [
    "Projector",
    "Air Conditioner",
    "Computers",
    "Smart Board",
    "Internet Access",
    "Audio System"
  ];

  const handleFacilityToggle = (facility: string) => {
    if (facilities.includes(facility)) {
      setFacilities(facilities.filter(f => f !== facility));
    } else {
      setFacilities([...facilities, facility]);
    }
  };

  const handleCreateHallSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hallName || !capacity) {
      alert("Please fill in all required fields.");
      return;
    }

    await onCreateHall({
      name: hallName,
      building,
      capacity,
      type,
      facilities
    });

    setHallName("");
    setCapacity("");
    setFacilities([]);
    setIsCreating(false);
    setNotifText("Lecture Hall successfully provisioned!");
    setTimeout(() => setNotifText(""), 3000);
  };

  const pendingCount = state.pendingApprovals.filter(a => a.status === "pending").length;

  return (
    <div className="min-h-screen bg-bg-warm flex font-sans text-text-deep">

      {/* Mobile backdrop overlay */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          aria-hidden="true"
        />
      )}

      {/* 🌿 Sidebar Navigation */}
      <aside
        className={`w-64 bg-[#166534] text-white flex flex-col justify-between shrink-0 shadow-lg fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 md:static md:translate-x-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Logo Brand */}
          <div className="p-6 flex items-center gap-3 border-b border-[#1B4332]">
            <div className="w-8 h-8 bg-brand-accent rounded-lg flex items-center justify-center shrink-0 shadow-[0_0_8px_#22C55E]">
              <div className="w-4 h-4 bg-card-white rounded-sm"></div>
            </div>
            <div>
              <h1 className="font-bold text-white text-base tracking-tight block">LHMS Admin</h1>
              <p className="text-[9px] text-[#D1E7D7] uppercase tracking-widest font-mono">TTU Gateway v1.0</p>
            </div>
            {/* Close button (mobile only) */}
            <button
              onClick={() => setMobileNavOpen(false)}
              className="ml-auto md:hidden text-[#D1E7D7] hover:text-white p-1 rounded-lg hover:bg-[#1B4332] transition"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {[
              { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
              { id: "approvals", label: "User Approvals", icon: <Users className="w-3.5 h-3.5" />, badge: pendingCount > 0 ? pendingCount : undefined },
              { id: "halls", label: "Lecture Halls", icon: <School className="w-3.5 h-3.5" /> },
              { id: "schedules", label: "Schedules", icon: <Calendar className="w-3.5 h-3.5" /> },
              { id: "occupancy", label: "Occupancy Logs", icon: <FileText className="w-3.5 h-3.5" /> },
              { id: "sms", label: "SMS Notifications", icon: <Bell className="w-3.5 h-3.5" /> },
              { id: "analytics", label: "Analytics", icon: <BarChart3 className="w-3.5 h-3.5" /> },
              { id: "settings", label: "Settings", icon: <Settings className="w-3.5 h-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  activeTab === item.id
                    ? "bg-brand-primary text-white shadow-sm font-bold"
                    : "text-[#D1E7D7] hover:bg-[#1B4332] hover:text-white"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </div>
                {item.badge !== undefined && (
                  <span className="bg-warning-amber text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full animate-pulse">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* System Status & User Profile */}
        <div className="p-4 mt-auto space-y-4">
          <div className="bg-[#1B4332] rounded-2xl p-4 border border-[#166534]">
            <p className="text-[#DCFCE7] text-[10px] font-bold uppercase tracking-wider mb-2">System Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-brand-accent shadow-[0_0_8px_#22C55E]"></div>
              <span className="text-white text-xs font-medium">All Nodes Operational</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1B4332]">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-full bg-brand-soft border border-brand-primary flex items-center justify-center text-brand-secondary font-bold text-xs">
                AR
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold leading-none text-white truncate">Chief Admin</p>
                <p className="text-[9px] text-[#D1E7D7] font-mono mt-0.5 truncate">sethsefa18@gmail.com</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="w-full text-center py-2 bg-[#1B4332] hover:bg-red-900/40 hover:text-red-200 text-[#D1E7D7] text-xs font-bold rounded-lg transition"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-6 overflow-y-auto max-h-screen">
        {/* Mobile top bar with hamburger */}
        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-border-soft md:hidden">
          <button
            onClick={() => setMobileNavOpen(true)}
            className="p-2 bg-card-white border border-border-soft rounded-lg text-brand-secondary shadow-sm"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-brand-accent rounded-lg flex items-center justify-center shrink-0">
              <div className="w-3.5 h-3.5 bg-card-white rounded-sm"></div>
            </div>
            <span className="font-bold text-sm text-brand-secondary">LHMS Admin</span>
          </div>
        </div>

        {/* Header Block */}
        <header className="flex justify-between items-center pb-4 border-b border-border-soft mb-6">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-text-slate capitalize font-medium">{activeTab === "sms" ? "SMS Reminders" : activeTab.replace("-", " ")}</span>
            <span className="text-[#D1E7D7]">/</span>
            <span className="font-semibold text-text-deep">Overview</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-text-slate font-mono bg-card-white px-3 py-1.5 rounded-lg border border-border-soft">
              TTU Registrar: <strong className="text-brand-secondary">Active Hub</strong>
            </span>
          </div>
        </header>

        {notifText && (
          <div className="mb-6 p-3 bg-brand-soft text-success-green border border-border-soft text-xs font-semibold rounded-xl">
            ✓ {notifText}
          </div>
        )}

        {/* --- PAGE CONTENTS BY TAB --- */}

        {/* Tab 1: Dashboard overview */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* Top Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { label: "Total Lecture Halls", val: state.halls.length, desc: "Provisioned campus inventory", badge: "+4 newly added", badgeColor: "text-brand-primary" },
                { label: "Occupied Now", val: state.halls.filter(h => h.status === "occupied").length, desc: "Active lectures in progress", badge: `${((state.halls.filter(h => h.status === "occupied").length / (state.halls.length || 1)) * 100).toFixed(1)}% utilization`, badgeColor: "text-danger-crimson" },
                { label: "Available Rooms", val: state.halls.filter(h => h.status === "available").length, desc: "Open for allocation", badge: "Ready for occupancy", badgeColor: "text-brand-primary" },
                { label: "Pending Reps", val: pendingCount, desc: "Representative requests", badge: "Awaiting approval", badgeColor: "text-warning-amber" },
              ].map((card, i) => (
                <div key={i} className="bg-card-white p-4 rounded-2xl border border-border-soft shadow-sm hover:shadow-md transition-all">
                  <p className="text-[10px] font-semibold text-text-slate uppercase tracking-wider">{card.label}</p>
                  <p className="text-2xl font-bold mt-1 text-text-deep font-display">{card.val}</p>
                  <p className={`text-[10px] font-semibold mt-1 ${card.badgeColor}`}>{card.badge}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Live Occupancy Monitor & Quick Add */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-card-white rounded-2xl border border-border-soft shadow-sm flex flex-col">
                  <div className="p-4 border-b border-border-soft flex items-center justify-between">
                    <h3 className="font-bold text-sm text-text-deep">Live Occupancy Monitor</h3>
                    <button onClick={() => setActiveTab("occupancy")} className="text-xs font-semibold text-brand-primary hover:underline">
                      View All Logs
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-bg-sage text-text-slate font-bold uppercase">
                        <tr>
                          <th className="px-4 py-2.5">Hall Name</th>
                          <th className="px-4 py-2.5">Course</th>
                          <th className="px-4 py-2.5">Lecturer</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-soft">
                        {state.halls.slice(0, 5).map((h) => (
                          <tr key={h.id} className="hover:bg-bg-warm transition-colors">
                            <td className="px-4 py-3 font-semibold text-text-deep">{h.name}</td>
                            <td className="px-4 py-3 text-text-slate">{h.status === "occupied" ? h.currentCourse : "---"}</td>
                            <td className="px-4 py-3 text-text-slate">{h.status === "occupied" ? h.currentLecturer : "---"}</td>
                            <td className="px-4 py-3">
                              {h.status === "occupied" ? (
                                <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-danger-crimson text-[10px] font-bold uppercase tracking-wide">
                                  OCCUPIED
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-brand-soft text-brand-primary text-[10px] font-bold uppercase tracking-wide">
                                  AVAILABLE
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Quick Add Hall Mini Widget */}
                <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-sm text-text-deep">
                      🌿 Fast Provision Lecture Hall
                    </h3>
                    <button 
                      onClick={() => setIsCreating(!isCreating)}
                      className="px-3 py-1.5 bg-bg-sage hover:bg-brand-soft text-brand-primary text-xs font-bold rounded-lg border border-border-soft transition"
                    >
                      {isCreating ? "Cancel" : "Add Room"}
                    </button>
                  </div>

                  {isCreating && (
                    <form onSubmit={handleCreateHallSubmit} className="space-y-4 bg-bg-sage/40 p-4 rounded-xl border border-border-soft">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-text-slate mb-1">HALL NAME / CODE *</label>
                          <input 
                            type="text" 
                            required 
                            placeholder="e.g. Science Block C Auditorium"
                            value={hallName}
                            onChange={(e) => setHallName(e.target.value)}
                            className="w-full px-3 py-2 bg-card-white border border-border-soft rounded-lg text-xs text-text-deep focus:outline-none focus:border-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-text-slate mb-1">CAPACITY (STUDENTS) *</label>
                          <input 
                            type="number" 
                            required 
                            placeholder="e.g. 250"
                            value={capacity}
                            onChange={(e) => setCapacity(e.target.value)}
                            className="w-full px-3 py-2 bg-card-white border border-border-soft rounded-lg text-xs text-text-deep focus:outline-none focus:border-brand-primary"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-text-slate mb-1">BUILDING LOCATION</label>
                          <select 
                            value={building}
                            onChange={(e) => setBuilding(e.target.value)}
                            className="w-full px-3 py-2 bg-card-white border border-border-soft rounded-lg text-xs text-text-deep focus:outline-none"
                          >
                            <option value="Engineering Block A">Engineering Block A</option>
                            <option value="ICT Building">ICT Building</option>
                            <option value="Science Complex">Science Complex</option>
                            <option value="Business School">Business School</option>
                            <option value="Social Sciences Block">Social Sciences Block</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-text-slate mb-1">HALL CLASSIFICATION</label>
                          <select 
                            value={type}
                            onChange={(e) => setType(e.target.value as any)}
                            className="w-full px-3 py-2 bg-card-white border border-border-soft rounded-lg text-xs text-text-deep focus:outline-none"
                          >
                            <option value="Lecture Hall">Lecture Hall</option>
                            <option value="Computer Lab">Computer Lab</option>
                            <option value="Science Lab">Science Lab</option>
                            <option value="Seminar Room">Seminar Room</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-text-slate mb-1.5">FACILITIES PROVIDED</label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {availableFacilities.map((fac) => (
                            <label key={fac} className="flex items-center gap-2 text-xs text-text-slate cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={facilities.includes(fac)}
                                onChange={() => handleFacilityToggle(fac)}
                                className="rounded text-brand-primary"
                              />
                              {fac}
                            </label>
                          ))}
                        </div>
                      </div>

                      <button 
                        type="submit"
                        className="w-full py-2 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:from-[#16A34A] text-white font-bold rounded-lg text-xs transition shadow-sm"
                      >
                        Publish Lecture Hall
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Right Column: AI recommendation & system activity logs */}
              <div className="space-y-6">
                {/* AI Smart Recommendation block */}
                <div className="bg-gradient-to-br from-[#166534] to-[#22C55E] rounded-2xl p-5 text-white shadow-lg relative overflow-hidden">
                  <div className="absolute top-[-10%] right-[-10%] w-24 h-24 bg-card-white/10 rounded-full blur-2xl"></div>
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="p-1.5 bg-card-white/20 rounded-lg">
                        <Cpu className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="font-bold text-sm">AI Smart Recommendation</h3>
                    </div>
                    <p className="text-xs text-[#DCFCE7] mb-4">Based on current requests (250 capacity, Projector, AC):</p>
                    <div className="bg-card-white/10 border border-white/20 rounded-xl p-3 mb-4">
                      <p className="text-xs font-bold">Engineering Block Auditorium</p>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-[10px] uppercase font-bold tracking-widest opacity-80">Confidence Score</span>
                        <span className="text-lg font-bold">98%</span>
                      </div>
                    </div>
                    <button onClick={() => setActiveTab("halls")} className="w-full py-2 bg-card-white text-brand-secondary rounded-xl text-xs font-bold shadow-md hover:bg-slate-50 transition">
                      Assign Now
                    </button>
                  </div>
                </div>

                {/* System Activity */}
                <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-sm">
                  <h3 className="font-bold text-sm mb-4 text-text-deep">System Activity</h3>
                  <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                    {state.activityLogs.slice(0, 4).map((log) => {
                      let color = "bg-brand-primary";
                      if (log.action.toLowerCase().includes("cancelled") || log.action.toLowerCase().includes("deleted")) {
                        color = "bg-danger-crimson";
                      } else if (log.action.toLowerCase().includes("sms") || log.action.toLowerCase().includes("alert")) {
                        color = "bg-warning-amber";
                      } else if (log.action.toLowerCase().includes("register") || log.action.toLowerCase().includes("approval")) {
                        color = "bg-brand-accent";
                      }

                      return (
                        <div key={log.id} className="flex gap-3 text-xs">
                          <div className={`w-1 h-8 ${color} rounded-full shrink-0`}></div>
                          <div>
                            <p className="font-bold text-text-deep leading-snug">{log.action}</p>
                            <p className="text-[10px] text-text-slate mt-0.5">By {log.user} • {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: User Approvals List */}
        {activeTab === "approvals" && (
          <div className="bg-card-white rounded-2xl border border-border-soft p-6 shadow-sm space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-display font-bold text-lg text-brand-secondary">Course Representative Admissions</h3>
                <p className="text-xs text-text-slate mt-0.5">Authorize student logins to access schedule bookings</p>
              </div>
              <span className="bg-bg-sage text-brand-secondary px-3 py-1 text-xs font-mono rounded-lg border border-border-soft">
                Pending Approval Pool: <strong>{pendingCount}</strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-bg-sage/40 border-b border-border-soft text-text-slate font-semibold">
                    <th className="p-4">REPRESENTATIVE NAME</th>
                    <th className="p-4">STUDENT ID</th>
                    <th className="p-4">DEPARTMENT / PROGRAM</th>
                    <th className="p-4">EMAIL & PHONE</th>
                    <th className="p-4 text-center">STATUS</th>
                    <th className="p-4 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bg-sage">
                  {state.pendingApprovals.map((req) => (
                    <tr key={req.id} className="hover:bg-bg-sage/10 transition-colors">
                      <td className="p-4 font-bold text-brand-secondary">{req.name}</td>
                      <td className="p-4 font-mono font-semibold">{req.studentId}</td>
                      <td className="p-4">
                        <p className="font-medium">{req.program}</p>
                        <p className="text-[10px] text-text-slate uppercase font-mono mt-0.5">{req.department} (Level {req.level})</p>
                      </td>
                      <td className="p-4">
                        <p className="font-medium">{req.email}</p>
                        <p className="text-[10px] text-text-slate font-mono mt-0.5">{req.phone}</p>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          req.status === "approved" ? "bg-emerald-100 text-success-green" :
                          req.status === "rejected" ? "bg-red-100 text-danger-crimson" :
                          "bg-amber-100 text-warning-amber animate-pulse"
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        {req.status === "pending" ? (
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => onApproveUser(req.id, "approve")}
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-success-green border border-emerald-200 rounded-lg shadow-sm transition"
                              title="Approve Representative"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onApproveUser(req.id, "reject")}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-danger-crimson border border-red-200 rounded-lg shadow-sm transition"
                              title="Reject Admission"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-text-slate uppercase font-mono font-bold">Logged & Audited</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Lecture Halls Management and creation */}
        {activeTab === "halls" && (
          <div className="space-y-8">
            <div className="bg-card-white rounded-2xl border border-border-soft p-6 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-display font-bold text-lg text-brand-secondary">Provision New Lecture Hall</h3>
                  <p className="text-xs text-text-slate">Construct and broadcast new lecture spaces into the live database</p>
                </div>
              </div>

              <form onSubmit={handleCreateHallSubmit} className="space-y-4 max-w-2xl">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-text-slate mb-1">HALL NAME / DESIGNATION *</label>
                    <input 
                      type="text" 
                      required 
                      placeholder="e.g. Engineering Block Auditorium (EBA-101)"
                      value={hallName}
                      onChange={(e) => setHallName(e.target.value)}
                      className="w-full px-3 py-2.5 bg-bg-warm border border-border-soft rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-text-slate mb-1">BUILDING COMPLEX</label>
                    <select 
                      value={building}
                      onChange={(e) => setBuilding(e.target.value)}
                      className="w-full px-3 py-2.5 bg-bg-warm border border-border-soft rounded-xl text-xs"
                    >
                      <option value="Engineering Block A">Engineering Block A</option>
                      <option value="ICT Building">ICT Building</option>
                      <option value="Science Complex">Science Complex</option>
                      <option value="Business School">Business School</option>
                      <option value="Social Sciences Block">Social Sciences Block</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-text-slate mb-1">MAX CAPACITY (SEATS) *</label>
                    <input 
                      type="number" 
                      required 
                      placeholder="e.g. 350"
                      value={capacity}
                      onChange={(e) => setCapacity(e.target.value)}
                      className="w-full px-3 py-2.5 bg-bg-warm border border-border-soft rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-text-slate mb-1">CLASSIFIED TYPE</label>
                    <select 
                      value={type}
                      onChange={(e) => setType(e.target.value as any)}
                      className="w-full px-3 py-2.5 bg-bg-warm border border-border-soft rounded-xl text-xs"
                    >
                      <option value="Lecture Hall">Lecture Hall</option>
                      <option value="Computer Lab">Computer Lab</option>
                      <option value="Science Lab">Science Lab</option>
                      <option value="Seminar Room">Seminar Room</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-slate mb-2">FACILITIES & EQUIPMENT CHECKBOXES</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-bg-sage rounded-2xl border border-border-soft">
                    {availableFacilities.map((fac) => (
                      <label key={fac} className="flex items-center gap-2 text-xs text-brand-secondary cursor-pointer font-medium">
                        <input 
                          type="checkbox" 
                          checked={facilities.includes(fac)}
                          onChange={() => handleFacilityToggle(fac)}
                          className="rounded text-brand-primary"
                        />
                        {fac}
                      </label>
                    ))}
                  </div>
                </div>

                <button 
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-brand-secondary to-brand-primary hover:to-brand-accent text-white font-bold rounded-xl text-xs shadow-md transition"
                >
                  Publish and Save Lecture Hall
                </button>
              </form>
            </div>

            {/* Display list of current halls */}
            <div className="bg-card-white rounded-2xl border border-border-soft p-6 shadow-sm">
              <h3 className="font-display font-bold text-base text-brand-secondary mb-4">Provisioned Campus Halls List</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.halls.map((h) => (
                  <div key={h.id} className="p-4 bg-bg-sage/40 rounded-xl border border-border-soft flex justify-between items-start">
                    <div>
                      <p className="font-bold text-brand-secondary text-sm">{h.name}</p>
                      <p className="text-xs text-text-slate mt-0.5">{h.building} • Max Cap: {h.capacity}</p>
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {h.facilities.map((fac, idx) => (
                          <span key={idx} className="bg-card-white px-2 py-0.5 text-[9px] text-emerald-800 rounded-md border border-border-soft/60">
                            {fac}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                      h.status === "available" ? "bg-emerald-100 text-brand-secondary" : "bg-red-100 text-danger-crimson"
                    }`}>
                      {h.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Schedules Overview */}
        {activeTab === "schedules" && (
          <div className="bg-card-white rounded-2xl border border-border-soft p-6 shadow-sm space-y-6">
            <div>
              <h3 className="font-display font-bold text-lg text-brand-secondary">Weekly Academic Schedules</h3>
              <p className="text-xs text-text-slate mt-0.5">Review and override courses scheduled across campus complexes</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-bg-sage/40 border-b border-border-soft text-text-slate font-semibold">
                    <th className="p-4">COURSE DETAILS</th>
                    <th className="p-4">LECTURER</th>
                    <th className="p-4">DAY / SLOT</th>
                    <th className="p-4">DESIGNATED HALL</th>
                    <th className="p-4 text-center">EXPECTED STUDENTS</th>
                    <th className="p-4 text-center">SCHEDULING STATE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bg-sage">
                  {state.schedules.map((s) => {
                    const room = state.halls.find(h => h.id === s.hallId);
                    return (
                      <tr key={s.id} className="hover:bg-bg-sage/10 transition-colors">
                        <td className="p-4">
                          <p className="font-bold text-brand-secondary">{s.courseCode}</p>
                          <p className="text-xs text-text-slate font-medium mt-0.5">{s.courseName}</p>
                        </td>
                        <td className="p-4 font-semibold text-text-deep">{s.lecturer}</td>
                        <td className="p-4">
                          <p className="font-bold">{s.day}</p>
                          <p className="text-[10px] text-text-slate font-mono uppercase mt-0.5">{s.timeSlot}</p>
                        </td>
                        <td className="p-4 font-semibold text-brand-secondary">{room ? room.name : "Unknown Hall"}</td>
                        <td className="p-4 text-center font-mono font-bold text-text-slate">{s.expectedStudents}</td>
                        <td className="p-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            s.status === "active" ? "bg-emerald-100 text-success-green" : "bg-red-100 text-danger-crimson"
                          }`}>
                            {s.status === "active" ? "Active" : "Cancelled"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 5: Occupancy Logs */}
        {activeTab === "occupancy" && renderLiveOccupancy()}

        {/* Tab 6: SMS reminder timeline */}
        {activeTab === "sms" && renderSmsTimeline()}

        {/* Tab 7: Analytics */}
        {activeTab === "analytics" && renderAnalytics()}

        {/* Tab 8: Settings (Simple mock credentials & system configs) */}
        {activeTab === "settings" && (
          <div className="bg-card-white rounded-2xl border border-border-soft p-6 shadow-sm space-y-6 max-w-2xl">
            <div>
              <h3 className="font-display font-bold text-lg text-brand-secondary">LHMS System Configurations</h3>
              <p className="text-xs text-text-slate">Establish thresholds for automation alerts, API links, and SMS gateways</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-slate mb-1">GEMINI INTELLIGENCE API ACCESS KEY</label>
                <input 
                  type="password" 
                  readOnly 
                  value="••••••••••••••••••••••••••••" 
                  className="w-full px-3 py-2.5 bg-bg-sage border border-border-soft rounded-lg text-xs font-mono text-text-slate"
                />
                <p className="text-[10px] text-text-slate mt-1">Automatic ingestion from Secrets workspace is active.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-slate mb-1">SMS REMINDER THRESHOLD TIMELINE</label>
                <select className="w-full px-3 py-2.5 bg-bg-warm border border-border-soft rounded-lg text-xs text-brand-secondary font-semibold">
                  <option>10 Minutes passed start time (Standard)</option>
                  <option>15 Minutes passed start time</option>
                  <option>5 Minutes passed start time</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-slate mb-1">CAMPUS NETWORKS TELEMETRY API URL</label>
                <input 
                  type="text" 
                  readOnly 
                  value="https://api.campus.ttu.edu/lhms/v1" 
                  className="w-full px-3 py-2.5 bg-bg-sage border border-border-soft rounded-lg text-xs font-mono text-text-slate"
                />
              </div>

              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-start gap-3">
                <Sliders className="w-5 h-5 text-brand-primary mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-brand-secondary">🌿 Smart Auto-Release Policy</h4>
                  <p className="text-[11px] text-emerald-800 leading-normal mt-1">
                    When active, LHMS releases lecture halls if zero representative swiped in or manual occupy was received 30 minutes past schedule start. This recovers roughly 80 classroom hours weekly.
                  </p>
                </div>
              </div>

              <button 
                onClick={() => alert("Configurations successfully updated on campus registers!")}
                className="px-5 py-2.5 bg-gradient-to-r from-brand-secondary to-brand-primary hover:to-brand-accent text-white text-xs font-bold rounded-xl transition"
              >
                Save Configuration Logs
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
