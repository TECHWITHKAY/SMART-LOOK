import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Moon, Sun, User, School, Sparkles, LogOut, BellRing, Menu, X } from "lucide-react";

import { LectureHall, Schedule, PendingApproval, Notification, SmsLog, ActivityLog } from "./types";
import LandingPage from "./components/LandingPage";
import LoginRegister from "./components/LoginRegister";
import AdminDashboard from "./components/AdminDashboard";
import LecturerDashboard from "./components/LecturerDashboard";
import CourseRepDashboard from "./components/CourseRepDashboard";
import LiveOccupancy from "./components/LiveOccupancy";
import SmsCenter from "./components/SmsCenter";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import AiRecommendation from "./components/AiRecommendation";
import SoundNotifier from "./components/SoundNotifier";

export default function App() {
  // Global States
  const [view, setView] = useState<'landing' | 'login' | 'dashboard'>('landing');
  const [user, setUser] = useState<{ name: string; email: string; role: 'Admin' | 'Lecturer' | 'Course Representative'; department?: string } | null>(() => {
    try {
      const stored = localStorage.getItem('lhms_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [adminTab, setAdminTab] = useState('dashboard');
  const [roleTab, setRoleTab] = useState<'main' | 'occupancy' | 'sms' | 'analytics' | 'ai'>('main');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const stored = localStorage.getItem('theme');
      if (stored === 'dark' || stored === 'light') return stored;
    } catch {}
    return 'light';
  });

  useEffect(() => {
    if (user) {
      setView('dashboard');
    }
  }, []);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('lhms_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('lhms_user');
      }
    } catch {}
  }, [user]);

  // Login flow preset
  const [loginRolePreset, setLoginRolePreset] = useState<'Admin' | 'Lecturer' | 'Course Representative'>('Lecturer');

  // Unified State from Server
  const [serverState, setServerState] = useState<{
    halls: LectureHall[];
    schedules: Schedule[];
    pendingApprovals: PendingApproval[];
    notifications: Notification[];
    smsLogs: SmsLog[];
    activityLogs: ActivityLog[];
  }>({
    halls: [],
    schedules: [],
    pendingApprovals: [],
    notifications: [],
    smsLogs: [],
    activityLogs: [],
  });

  const [loadingState, setLoadingState] = useState(true);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try { localStorage.setItem('theme', theme); } catch {}
  }, [theme]);

  // Poll / Fetch State from Express server
  const fetchState = async () => {
    try {
      const res = await fetch("/api/state");
      const data = await res.json();
      setServerState(data);
    } catch (e) {
      console.error("Failed to sync backend state: ", e);
    } finally {
      setLoadingState(false);
    }
  };

  // Watchdog: every 30s, ask the server to fire reminders for classes that
  // started >=5 min ago without an occupancy confirmation (SMS + in-app sound).
  const runWatchdog = async () => {
    try {
      await fetch("/api/watchdog-reminders");
      await fetchState(); // pull the freshly created sound notification
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    fetchState();
    if (user && (user.role === "Lecturer" || user.role === "Course Representative")) {
      runWatchdog();
      const wd = setInterval(runWatchdog, 30000);
      return () => clearInterval(wd);
    }
    return undefined;
  }, [user]);

  // --- HANDLERS ---

  // Handle Lecturer/Admin/Rep Occupy Hall API
  const handleOccupyHall = async (id: string, courseCode: string, courseName: string, durationMinutes: number) => {
    try {
      const res = await fetch(`/api/halls/${id}/occupancy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "occupied",
          currentCourse: courseCode,
          currentLecturer: user?.name || "Dr. Mensah",
          durationMinutes
        })
      });
      if (res.ok) {
        await fetchState();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to occupy hall.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Release Hall API
  const handleReleaseHall = async (id: string) => {
    try {
      const res = await fetch(`/api/halls/${id}/occupancy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "available",
          currentLecturer: user?.name || "Dr. Mensah"
        })
      });
      if (res.ok) {
        await fetchState();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to release hall.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle user approvals (approve/reject Course Rep)
  const handleApproveUser = async (id: string, action: 'approve' | 'reject') => {
    try {
      const res = await fetch(`/api/approvals/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Create Hall
  const handleCreateHall = async (hallData: any) => {
    try {
      const res = await fetch("/api/halls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(hallData)
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Add Schedule
  const handleAddSchedule = async (scheduleData: any): Promise<boolean> => {
    try {
      const res = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...scheduleData, createdBy: user?.name })
      });
      if (res.ok) {
        await fetchState();
        return true;
      } else {
        const data = await res.json().catch(() => ({}));
        if (data.conflict) {
          alert(`Cannot schedule: ${data.conflict.courseCode} (${data.conflict.courseName}) is already scheduled here by ${data.conflict.createdBy || data.conflict.lecturer} on ${data.conflict.day} at ${data.conflict.timeSlot}.`);
        } else {
          alert(data.error || "Failed to create schedule.");
        }
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };

  // Confirm a class as occupied (student/rep entered the hall). Fires the watchdog-proof path.
  const handleConfirmOccupy = async (scheduleId: string) => {
    try {
      const res = await fetch(`/api/schedules/${scheduleId}/confirm-occupy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lecturer: user?.name })
      });
      if (res.ok) {
        await fetchState();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Could not confirm occupancy.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Cancel Schedule
  const handleCancelSchedule = async (id: string) => {
    try {
      const res = await fetch(`/api/schedules/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled", createdBy: user?.name })
      });
      if (res.ok) {
        await fetchState();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to cancel schedule.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Interactive/Drag-Drop Schedule Move
  const handleMoveSchedule = async (id: string, newDay: string, newSlot: string) => {
    try {
      const res = await fetch(`/api/schedules/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day: newDay, timeSlot: newSlot, createdBy: user?.name })
      });
      if (res.ok) {
        await fetchState();
      } else {
        const data = await res.json().catch(() => ({}));
        if (data.conflict) {
          alert(`Cannot move schedule: ${data.conflict.courseCode} (${data.conflict.courseName}) is already scheduled here by ${data.conflict.createdBy || data.conflict.lecturer} on ${data.conflict.day} at ${data.conflict.timeSlot}.`);
        } else {
          alert(data.error || "Failed to move schedule.");
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Registration Request submission
  const handleRegisterSubmit = async (formData: any): Promise<boolean> => {
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        await fetchState();
        return true;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };

  // Trigger simulated watchdog alert
  const handleTriggerTimeline = async (courseCode: string, hallName: string) => {
    try {
      const res = await fetch("/api/sms/trigger-timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseCode,
          hallName,
          repPhone: user?.phone || "+233 54 876 5432",
          repName: user?.name || "Caleb Osei"
        })
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // --- SUB-RENDERERS ---

  const renderAnalytics = () => <AnalyticsDashboard />;
  
  const renderLiveOccupancy = () => (
    <LiveOccupancy
      halls={serverState.halls}
      schedules={serverState.schedules}
      onOccupyHall={handleOccupyHall}
      onReleaseHall={handleReleaseHall}
      onCancelSchedule={handleCancelSchedule}
    />
  );

  const renderSmsTimeline = () => (
    <SmsCenter
      smsLogs={serverState.smsLogs}
      onTriggerTimeline={handleTriggerTimeline}
    />
  );

  // --- THEME MUTATOR ---
  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === "light" ? "dark" : "light";
      try { localStorage.setItem('theme', next); } catch {}
      return next;
    });
  };

  if (loadingState) {
    return (
      <div className="min-h-screen bg-bg-warm flex flex-col items-center justify-center p-8 text-center text-brand-secondary font-sans">
        <span className="text-4xl animate-bounce mb-4">🌿</span>
        <h3 className="font-display font-bold text-lg">Lecture Hall Management System</h3>
        <p className="text-xs text-text-slate mt-1.5 animate-pulse">Synchronizing campus registers...</p>
      </div>
    );
  }

  // Calculate stats for Landing Page
  const appStats = {
    totalHalls: serverState.halls.length,
    occupiedHalls: serverState.halls.filter(h => h.status === "occupied").length,
    availableHalls: serverState.halls.filter(h => h.status === "available").length,
    activeLecturers: 14,
    activeReps: 8
  };

  // Role-specific navigation tabs. Course Reps get a limited, focused set.
  const roleTabs = user
    ? user.role === "Lecturer"
      ? [
          { id: "main", label: "Weekly Schedule Workspace" },
          { id: "occupancy", label: "Live Occupancy Matrix" },
          { id: "ai", label: "AI Hall Recommendation" }
        ]
      : [
          { id: "main", label: "Weekly Schedule Workspace" },
          { id: "occupancy", label: "Live Occupancy Matrix" },
          { id: "ai", label: "AI Hall Recommendation" }
        ]
    : [];

  return (
    <div className="min-h-screen bg-bg-warm text-text-deep">
      
      {/* 🌟 Floating Theme & Back-To-Landing controls */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        <button
          onClick={toggleTheme}
          className="p-3 bg-card-white hover:bg-bg-sage border border-border-soft text-brand-secondary rounded-full shadow-lg transition duration-200 cursor-pointer"
          title="Toggle Visual Theme"
        >
          {theme === "light" ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5 text-warning-amber" />}
        </button>
        {user && view !== 'landing' && (
          <button
            onClick={() => {
              setUser(null);
              setView('landing');
            }}
            className="p-3 bg-card-white hover:bg-red-50 border border-red-200 text-danger-crimson rounded-full shadow-lg transition duration-200 cursor-pointer"
            title="Return to Public Landing"
          >
            <LogOut className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* --- CONDITIONAL VIEWS --- */}

      {view === 'landing' && (
        <LandingPage
          onGetStarted={() => {
            setLoginRolePreset("Course Representative");
            setView('login');
          }}
          onLogin={(role) => {
            setLoginRolePreset(role);
            setView('login');
          }}
          stats={appStats}
        />
      )}

      {view === 'login' && (
        <LoginRegister
          initialRole={loginRolePreset}
          onLoginSuccess={(loggedUser) => {
            // Include optional representative parameters
            if (loggedUser.role === "Course Representative") {
              setUser({
                ...loggedUser,
                department: "Computer Science",
                phone: "+233 54 876 5432"
              });
            } else {
              setUser(loggedUser);
            }
            setRoleTab('main');
            setView('dashboard');
          }}
          onRegisterSubmit={handleRegisterSubmit}
          onBack={() => setView('landing')}
        />
      )}

      {view === 'dashboard' && user && (
        <div>
          {/* Admin Role rendering */}
          {user.role === "Admin" ? (
            <AdminDashboard
              state={serverState}
              onApproveUser={handleApproveUser}
              onCreateHall={handleCreateHall}
              onToggleTab={(t) => setAdminTab(t)}
              activeSidebarTab={adminTab}
              onLogout={() => {
                setUser(null);
                setView('landing');
              }}
              renderAnalytics={renderAnalytics}
              renderLiveOccupancy={renderLiveOccupancy}
              renderSmsTimeline={renderSmsTimeline}
            />
          ) : (
            /* Lecturer & Representative unified dashboard header for Page Switcher */
            <div className="min-h-screen flex flex-col">
              
              {/* Premium Nav Strip */}
              <header className="glass-panel sticky top-0 z-40 border-b border-border-soft px-6 py-4 flex flex-wrap justify-between items-center gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-secondary to-brand-primary flex items-center justify-center text-white text-lg shadow">
                    🌿
                  </div>
                  <div>
                    <h1 className="font-display font-bold text-sm text-brand-secondary leading-tight">LHMS</h1>
                    <p className="text-[9px] uppercase tracking-wider font-mono text-text-slate">Faculty & Rep Network</p>
                  </div>
                </div>

                {/* Hamburger toggle (mobile only) */}
                <button
                  onClick={() => setMobileNavOpen(o => !o)}
                  className="md:hidden ml-auto p-2 bg-bg-sage border border-border-soft rounded-lg text-brand-secondary cursor-pointer"
                  aria-label="Toggle navigation"
                >
                  {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>

                {/* Switcher Tabs */}
                <div className="hidden md:flex bg-bg-sage p-1 rounded-xl border border-border-soft text-xs font-semibold">
                  {roleTabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setRoleTab(tab.id as any)}
                      className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        roleTab === tab.id
                          ? "bg-white text-brand-secondary shadow-sm font-extrabold"
                          : "text-text-slate hover:text-brand-secondary"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Profile Widget */}
                <div className="hidden md:flex items-center gap-2">
                  <div className="text-right hidden md:block">
                    <p className="text-xs font-bold leading-none">{user.name}</p>
                    <p className="text-[10px] text-text-slate mt-0.5">{user.role}</p>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-bg-sage flex items-center justify-center text-brand-primary font-bold text-xs border border-border-soft">
                    {user.name.slice(0, 2).toUpperCase()}
                  </div>
                </div>

                {/* Mobile collapsible menu */}
                {mobileNavOpen && (
                  <div className="w-full md:hidden flex flex-col gap-3 pt-2">
                    <div className="flex flex-col bg-bg-sage p-1 rounded-xl border border-border-soft text-xs font-semibold">
                      {roleTabs.map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setRoleTab(tab.id as any);
                            setMobileNavOpen(false);
                          }}
                          className={`px-3.5 py-2.5 rounded-lg text-left transition-all cursor-pointer ${
                            roleTab === tab.id
                              ? "bg-white text-brand-secondary shadow-sm font-extrabold"
                              : "text-text-slate hover:text-brand-secondary"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 px-1">
                      <div className="w-8 h-8 rounded-lg bg-bg-sage flex items-center justify-center text-brand-primary font-bold text-xs border border-border-soft">
                        {user.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-bold leading-none">{user.name}</p>
                        <p className="text-[10px] text-text-slate mt-0.5">{user.role}</p>
                      </div>
                    </div>
                  </div>
                )}
              </header>

              {/* Central Viewport rendering */}
              <main className="flex-1">
                {roleTab === "main" && (
                  user.role === "Lecturer" ? (
                    <LecturerDashboard
                      user={user}
                      halls={serverState.halls}
                      schedules={serverState.schedules}
                      onOccupyHall={handleOccupyHall}
                      onReleaseHall={handleReleaseHall}
                      onConfirmOccupy={handleConfirmOccupy}
                      onLogout={() => {
                        setUser(null);
                        setView('landing');
                      }}
                    />
                  ) : (
                    <CourseRepDashboard
                      user={user}
                      halls={serverState.halls}
                      schedules={serverState.schedules}
                      onAddSchedule={handleAddSchedule}
                      onCancelSchedule={handleCancelSchedule}
                      onMoveSchedule={handleMoveSchedule}
                      onConfirmOccupy={handleConfirmOccupy}
                      onLogout={() => {
                        setUser(null);
                        setView('landing');
                      }}
                    />
                  )
                )}

                {roleTab === "occupancy" && (
                  <div className="p-4 sm:p-6 md:p-8">
                    <h3 className="font-display font-bold text-2xl text-brand-secondary mb-2">Live Space Allocation</h3>
                    <p className="text-xs text-text-slate mb-8">Audited snapshot of current room allocations across building blocks</p>
                    {renderLiveOccupancy()}
                  </div>
                )}

                {roleTab === "sms" && (
                  <div className="p-6 md:p-8">
                    <h3 className="font-display font-bold text-2xl text-brand-secondary mb-2">SMS Communication watchdogs</h3>
                    <p className="text-xs text-text-slate mb-8">History logs of automated prompts dispatched to active student reps</p>
                    {renderSmsTimeline()}
                  </div>
                )}

                {roleTab === "analytics" && (
                  <div className="p-6 md:p-8">
                    <h3 className="font-display font-bold text-2xl text-brand-secondary mb-2">TTU Classroom Statistics</h3>
                    <p className="text-xs text-text-slate mb-8">Performance metrics and space optimization analytics</p>
                    {renderAnalytics()}
                  </div>
                )}

                {roleTab === "ai" && (
                  <div className="p-4 sm:p-6 md:p-8">
                    <h3 className="font-display font-bold text-2xl text-brand-secondary mb-2">AI Hall Recommendation</h3>
                    <p className="text-xs text-text-slate mb-8">Describe your class and let the smart campus engine rank the best-fit lecture halls</p>
                    <AiRecommendation halls={serverState.halls} />
                  </div>
                )}
              </main>

              {/* Watchdog sound notifier (reminders for unconfirmed occupancy) */}
              <SoundNotifier notifications={serverState.notifications} />

              {/* Bottom footer bar */}
              <footer className="border-t border-border-soft/60 py-4 px-6 text-center text-[10px] text-text-slate bg-white">
                🌿 LHMS Smart Campus System. Audited Session • All updates logged to university registrars.
              </footer>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
