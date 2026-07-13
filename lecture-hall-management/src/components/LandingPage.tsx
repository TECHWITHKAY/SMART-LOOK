import { motion } from "motion/react";
import { School, CheckCircle, ShieldAlert, Sparkles, MessageSquare, Shield, Users, ArrowRight } from "lucide-react";

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: (role: 'Admin' | 'Lecturer' | 'Course Representative') => void;
  stats: {
    totalHalls: number;
    occupiedHalls: number;
    availableHalls: number;
    activeLecturers: number;
    activeReps: number;
  };
}

export default function LandingPage({ onGetStarted, onLogin, stats }: LandingPageProps) {
  const features = [
    {
      icon: <CheckCircle className="w-5 h-5 text-brand-secondary" />,
      title: "Real-Time Hall Tracking",
      desc: "Instantly check which lecture halls are available or occupied. Zero scheduling conflicts."
    },
    {
      icon: <School className="w-5 h-5 text-brand-secondary" />,
      title: "Weekly Scheduling",
      desc: "Interactive, grid-based calendars for scheduling courses without manual coordination overhead."
    },
    {
      icon: <MessageSquare className="w-5 h-5 text-brand-secondary" />,
      title: "SMS Notifications",
      desc: "Automated reminders sent to course representatives if lecture hall occupancy isn't updated in time."
    },
    {
      icon: <Sparkles className="w-5 h-5 text-brand-secondary" />,
      title: "AI Hall Recommendations",
      desc: "Instant recommendations from the smart campus engine based on capacity, facilities, and preferred locations."
    },
    {
      icon: <ShieldAlert className="w-5 h-5 text-brand-secondary" />,
      title: "Occupancy Monitoring",
      desc: "One-click actions to occupy, release, or cancel classes instantly syncing across all users."
    },
    {
      icon: <Shield className="w-5 h-5 text-brand-secondary" />,
      title: "Administrative Control",
      desc: "Approve representative registration, monitor campus audits, and manage facility logs from a single panel."
    }
  ];

  return (
    <div className="min-h-screen bg-bg-warm font-sans text-text-deep selection:bg-brand-soft">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xs border-b border-border-soft px-6 py-3 flex justify-between items-center shadow-xs">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#166534] to-[#22C55E] flex items-center justify-center text-white font-bold text-sm shadow-sm">
            🌿
          </div>
          <div>
            <h1 className="font-bold text-sm leading-tight tracking-tight text-brand-secondary">
              LHMS
            </h1>
            <p className="text-[9px] uppercase tracking-widest font-mono text-text-slate font-bold">
              Smart Campus Initiative
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => onLogin("Lecturer")}
            className="text-xs font-bold text-text-slate hover:text-brand-secondary transition cursor-pointer"
          >
            Faculty Portal
          </button>
          <button
            onClick={onGetStarted}
            className="px-3.5 py-1.5 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:opacity-90 text-white text-xs font-bold rounded-lg shadow-xs transition cursor-pointer"
          >
            Access Console
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 pt-16 pb-12 md:pt-24 md:pb-20 bg-gradient-to-b from-[#F1F8F4] to-[#F8FAF8]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(34,197,94,0.1),transparent_40%)]" />
        
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-soft border border-brand-accent/40 text-brand-secondary text-[10px] font-bold mb-6 shadow-xs"
          >
            <Sparkles className="w-3 h-3 text-brand-primary" />
            Empowering Higher Education in the Digital Age
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-3xl md:text-5xl font-extrabold tracking-tight text-brand-secondary max-w-3xl mx-auto leading-tight"
          >
            Find Available Lecture Halls <span className="text-brand-accent">Instantly</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-4 text-xs md:text-sm text-text-slate max-w-xl mx-auto font-sans leading-relaxed"
          >
            Real-time lecture hall availability, smart scheduling, automated SMS reminders, and advanced AI-powered hall recommendations designed for active university campuses.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-8 flex flex-wrap justify-center gap-3"
          >
            <button
              onClick={onGetStarted}
              className="px-5 py-2.5 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:opacity-95 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-2 group cursor-pointer"
            >
              Get Started Now
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
            <button
              onClick={() => onLogin("Lecturer")}
              className="px-5 py-2.5 bg-card-white hover:bg-bg-sage text-brand-secondary border border-border-soft text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
            >
              Sign In as Lecturer
            </button>
          </motion.div>
        </div>
      </section>

      {/* Live Campus Statistics Dashboard Mockup */}
      <section className="px-6 py-6 max-w-4xl mx-auto -mt-6 relative z-20">
        <div className="bg-card-white rounded-2xl p-6 shadow-sm border border-border-soft">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 border-b border-bg-sage pb-4 gap-4">
            <div>
              <h3 className="font-bold text-sm text-brand-secondary flex items-center gap-1.5">
                <span>🌿</span> Smart Campus Pulse
              </h3>
              <p className="text-[10px] text-text-slate mt-0.5 font-medium">Live university lecture activity monitoring board</p>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono bg-bg-sage text-brand-secondary px-2.5 py-1 rounded-lg border border-border-soft">
              <span className="w-2 h-2 bg-brand-accent rounded-full animate-ping" />
              STATUS: SECURE
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
            <div className="p-3 bg-bg-sage/40 rounded-xl border border-border-soft/30">
              <div className="text-xl md:text-2xl font-bold text-brand-secondary">{stats.totalHalls}</div>
              <div className="text-[9px] uppercase tracking-wider text-text-slate mt-1 font-bold">Lecture Halls</div>
            </div>
            <div className="p-3 bg-brand-soft/70 rounded-xl border border-brand-accent/30 text-brand-secondary">
              <div className="text-xl md:text-2xl font-bold">{stats.availableHalls}</div>
              <div className="text-[9px] uppercase tracking-wider mt-1 font-bold">Available</div>
            </div>
            <div className="p-3 bg-red-50 rounded-xl border border-red-100 text-danger-crimson">
              <div className="text-xl md:text-2xl font-bold">{stats.occupiedHalls}</div>
              <div className="text-[9px] uppercase tracking-wider mt-1 font-bold">Occupied</div>
            </div>
            <div className="p-3 bg-bg-sage/40 rounded-xl border border-border-soft/30">
              <div className="text-xl md:text-2xl font-bold text-brand-secondary">{stats.activeLecturers}</div>
              <div className="text-[9px] uppercase tracking-wider text-text-slate mt-1 font-bold">Lecturers</div>
            </div>
            <div className="p-3 bg-bg-sage/40 rounded-xl border border-border-soft/30 col-span-2 md:col-span-1">
              <div className="text-xl md:text-2xl font-bold text-brand-secondary">{stats.activeReps}</div>
              <div className="text-[9px] uppercase tracking-wider text-text-slate mt-1 font-bold">Reps</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="px-6 py-12 max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-brand-secondary tracking-tight">
            Designed for Campus Sustainability & Efficiency
          </h2>
          <p className="text-text-slate mt-1.5 max-w-md mx-auto text-xs font-medium">
            Streamlining communication between university administration, lecturers, and representatives.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((f, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="p-5 bg-card-white rounded-xl border border-border-soft shadow-xs hover:shadow-sm transition-all duration-300"
            >
              <div className="w-10 h-10 rounded-lg bg-bg-sage flex items-center justify-center mb-3.5 border border-border-soft/60">
                {f.icon}
              </div>
              <h3 className="font-bold text-sm text-brand-secondary">{f.title}</h3>
              <p className="text-text-slate text-xs mt-1.5 leading-relaxed font-medium">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Sustainable Campus Callout */}
      <section className="px-6 py-12 bg-gradient-to-r from-[#166534] to-[#0F3D2E] text-white">
        <div className="max-w-3xl mx-auto text-center">
          <span className="text-[10px] uppercase tracking-widest font-mono text-emerald-300 font-bold">Sustainable Technology</span>
          <h2 className="text-xl md:text-3xl font-bold mt-2 mb-3">
            Over 25,000 Hours of Energy Saved Annually
          </h2>
          <p className="text-emerald-100/90 max-w-2xl mx-auto text-xs leading-relaxed">
            By optimizing lecture hall occupancy, automatically turning off lighting/HVAC in unused rooms, and minimizing scheduling conflicts, LHMS helps campuses drastically cut carbon footprints.
          </p>
          <div className="mt-6 flex justify-center gap-3 flex-wrap">
            <button
              onClick={() => onLogin("Admin")}
              className="px-4 py-2 bg-card-white text-brand-secondary font-bold rounded-lg text-xs shadow-xs hover:bg-bg-sage transition cursor-pointer"
            >
              Admin Gateway
            </button>
            <button
              onClick={() => onLogin("Course Representative")}
              className="px-4 py-2 bg-transparent border border-emerald-400 text-white font-bold rounded-lg text-xs hover:bg-white/10 transition cursor-pointer"
            >
              Representative Portal
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0F3D2E] text-emerald-100 px-6 py-10 border-t border-[#166534]">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">🌿</span>
              <h3 className="font-bold text-md text-white">LHMS University</h3>
            </div>
            <p className="text-xs text-emerald-200/80 max-w-sm leading-relaxed">
              The premier SaaS Lecture Hall Management System for smart campus networks. Enhancing lecture delivery, space optimization, and academic accountability worldwide.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-xs text-white mb-3">Navigation</h4>
            <ul className="space-y-1.5 text-xs text-emerald-200/75">
              <li><button onClick={() => onLogin("Lecturer")} className="hover:text-white transition cursor-pointer">Lecturer Console</button></li>
              <li><button onClick={() => onLogin("Course Representative")} className="hover:text-white transition cursor-pointer">Representative Access</button></li>
              <li><button onClick={() => onLogin("Admin")} className="hover:text-white transition cursor-pointer">Administrative Command</button></li>
              <li><button onClick={onGetStarted} className="hover:text-white transition cursor-pointer">Student Portal Registration</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-xs text-white mb-3">Support & Help</h4>
            <ul className="space-y-1.5 text-xs text-emerald-200/75">
              <li><span className="hover:text-white cursor-pointer">Security Protocol</span></li>
              <li><span className="hover:text-white cursor-pointer">API Integration Docs</span></li>
              <li><span className="hover:text-white cursor-pointer">Help Center Desk</span></li>
              <li><span className="hover:text-white cursor-pointer">Contact Administration</span></li>
            </ul>
          </div>
        </div>
        <div className="max-w-4xl mx-auto border-t border-emerald-900/40 mt-6 pt-5 flex flex-col md:flex-row justify-between items-center text-[10px] text-emerald-200/60 gap-4">
          <p>© 2026 LHMS Campus Infrastructure. Built under Smart Sustainable Campus Charter.</p>
          <div className="flex gap-4">
            <span className="hover:text-white cursor-pointer">Privacy Policy</span>
            <span>•</span>
            <span className="hover:text-white cursor-pointer">Terms of Service</span>
            <span>•</span>
            <span className="hover:text-white cursor-pointer">Audit Logs</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
