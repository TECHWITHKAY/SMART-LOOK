import React, { useState } from "react";
import { motion } from "motion/react";
import { Check, ShieldCheck, Mail, Lock, User, Hash, Phone, Award, Layers } from "lucide-react";

interface LoginRegisterProps {
  onLoginSuccess: (user: { name: string; email: string; role: 'Admin' | 'Lecturer' | 'Course Representative' }) => void;
  onRegisterSubmit: (formData: any) => Promise<boolean>;
  initialRole?: 'Admin' | 'Lecturer' | 'Course Representative';
  onBack: () => void;
}

export default function LoginRegister({ onLoginSuccess, onRegisterSubmit, initialRole = "Lecturer", onBack }: LoginRegisterProps) {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'Admin' | 'Lecturer' | 'Course Representative'>(initialRole);
  
  // Login Fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  
  // Registration Fields (Course Rep)
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [department, setDepartment] = useState("Computer Science");
  const [level, setLevel] = useState("400");
  const [program, setProgram] = useState("BSc. Computer Science");
  const [phone, setPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // Statuses
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!loginEmail || !loginPassword) {
      setErrorMsg("Please fill in all credentials.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          role: selectedRole,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Login failed. Please try again.");
        setLoading(false);
        return;
      }

      onLoginSuccess({
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
      });
    } catch (err) {
      setErrorMsg("Network error. Please try again.");
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!fullName || !studentId || !phone || !regEmail || !regPassword) {
      setErrorMsg("All required fields must be completed.");
      return;
    }

    if (regPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    const success = await onRegisterSubmit({
      name: fullName,
      studentId,
      department,
      level,
      program,
      phone,
      email: regEmail,
      password: regPassword,
    });
    setLoading(false);

    if (success) {
      setIsSubmitted(true);
    } else {
      setErrorMsg("Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-bg-warm flex flex-col md:flex-row font-sans text-text-deep">
      {/* Brand Sidepanel (Left on desktop) */}
      <div className="w-full md:w-[42%] bg-gradient-to-br from-[#166534] via-[#0F3D2E] to-[#16A34A] text-white p-8 md:p-12 flex flex-col justify-between relative overflow-hidden shrink-0">
        {/* Background Accent Graphics */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(34,197,94,0.18),transparent_50%)]" />
        <div className="absolute top-20 right-0 w-64 h-64 bg-emerald-800/10 rounded-full blur-2xl" />

        <div className="relative z-10">
          <button 
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs text-brand-accent hover:text-white mb-8 transition font-mono uppercase tracking-wider cursor-pointer"
          >
            ← Back to Landing Page
          </button>

          <div className="flex items-center gap-2 mb-6">
            <span className="text-3xl">🌿</span>
            <span className="font-bold text-xl tracking-wide text-brand-accent">LHMS</span>
          </div>

          <h2 className="text-2xl md:text-3xl font-bold leading-tight mt-6">
            Optimizing Lecture Spaces, Empowering Course Success.
          </h2>
          <p className="text-emerald-200/80 text-xs md:text-sm mt-3 leading-relaxed">
            Welcome to the Lecture Hall Management System. Connect with administration, secure your slots, and recommend space dynamically.
          </p>
        </div>

        <div className="mt-12 md:mt-0 relative z-10 border-t border-emerald-900/40 pt-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-accent/20 flex items-center justify-center text-brand-accent text-sm">
              ✨
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider font-mono text-emerald-400">Smart Campus Core</p>
              <p className="text-xs text-emerald-100">Dynamic allocation based on actual attendance logs.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Authentication Card */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md bg-card-white rounded-2xl border border-border-soft p-8 md:p-10 shadow-sm relative">
          
          {/* Success state following representative registration */}
          {isSubmitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-6"
            >
              <div className="w-16 h-16 bg-bg-sage text-brand-primary rounded-full flex items-center justify-center mx-auto mb-6 border border-border-soft shadow-sm">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="font-bold text-xl text-brand-secondary">
                Registration Submitted!
              </h3>
              <p className="text-text-slate text-sm mt-3 leading-relaxed">
                Thank you for registering, <span className="font-semibold text-brand-secondary">{fullName}</span>. Your Representative credentials are now <span className="text-amber-600 font-semibold">Pending Admin Approval</span>.
              </p>
              
              <div className="mt-6 p-4 bg-bg-sage rounded-xl border border-border-soft text-left text-xs text-text-slate space-y-2">
                <p className="font-medium text-brand-secondary flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-brand-primary" /> Approved timeline:
                </p>
                <p>• Your Admin will review your Student ID and Program details.</p>
                <p>• Once approved, an SMS alert containing access permissions is delivered.</p>
              </div>

              <button
                onClick={() => {
                  setIsSubmitted(false);
                  setIsRegisterMode(false);
                  setSelectedRole("Course Representative");
                }}
                className="mt-6 w-full py-3 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:from-[#16A34A] text-white font-bold rounded-lg shadow-sm transition duration-200 cursor-pointer text-xs"
              >
                Return to Login Gate
              </button>
            </motion.div>
          ) : (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-xl text-brand-secondary">
                  {isRegisterMode ? "Student Portal" : "Campus Sign In"}
                </h3>
                <button
                  onClick={() => {
                    setIsRegisterMode(!isRegisterMode);
                    setErrorMsg("");
                  }}
                  className="text-xs font-semibold text-brand-primary hover:text-brand-secondary transition cursor-pointer"
                >
                  {isRegisterMode ? "Sign In Instead" : "Register as Course Rep"}
                </button>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 text-xs rounded-xl border border-red-200 font-medium">
                  ⚠️ {errorMsg}
                </div>
              )}

              {/* Login mode layout */}
              {!isRegisterMode ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {/* Role Selector Tabs */}
                  <div>
                    <label className="block text-[10px] font-bold text-text-slate mb-2 uppercase tracking-wider">
                      SELECT ACADEMIC PORTAL ROLE
                    </label>
                    <div className="grid grid-cols-3 gap-1 bg-bg-sage p-1 rounded-xl border border-border-soft">
                      {(["Lecturer", "Course Representative", "Admin"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setSelectedRole(r)}
                          className={`py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                            selectedRole === r
                              ? "bg-card-white text-brand-secondary shadow-sm"
                              : "text-text-slate hover:text-brand-secondary"
                          }`}
                        >
                          {r === "Course Representative" ? "Rep" : r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-text-slate mb-1 uppercase tracking-wider">
                      EMAIL ADDRESS
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 text-text-slate w-4 h-4" />
                      <input
                        type="email"
                        required
                          placeholder="e.g. name@ttu.edu"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none focus:border-brand-primary text-text-deep"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-[10px] font-bold text-text-slate uppercase tracking-wider">
                        PASSWORD
                      </label>
                      <button
                        type="button"
                        onClick={() => alert("Please contact university registrar support to reset password.")}
                        className="text-[10px] font-bold text-brand-primary hover:underline"
                      >
                        Forgot?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 text-text-slate w-4 h-4" />
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none focus:border-brand-primary text-text-deep"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <label className="flex items-center gap-2 text-xs text-text-slate cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={() => setRememberMe(!rememberMe)}
                        className="rounded border-border-soft text-brand-primary focus:ring-brand-primary w-3.5 h-3.5"
                      />
                      Remember Session
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:from-[#16A34A] text-white font-bold rounded-lg shadow-sm transition duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-xs"
                  >
                    {loading ? "Authenticating..." : `Enter ${selectedRole} Board`}
                  </button>

                  <div className="text-center pt-2">
                    <p className="text-[10px] font-mono text-text-slate uppercase tracking-wider font-semibold">
                      Secured by LHMS Campus Protocols
                    </p>
                  </div>
                </form>
              ) : (
                /* Registration Mode layout */
                <form onSubmit={handleRegisterSubmit} className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                  <div className="p-3 bg-bg-sage border border-border-soft rounded-xl flex items-start gap-2.5">
                    <Award className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                    <p className="text-[10px] text-text-slate leading-normal font-medium">
                      Registration is strictly for <span className="font-semibold text-brand-secondary">Course Representatives</span>. Administrators manually approve student credentials before grant.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-text-slate mb-1">
                      FULL NAME *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 text-text-slate w-3.5 h-3.5" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Caleb Osei"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full pl-9 pr-4 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none focus:border-brand-primary text-text-deep"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-text-slate mb-1">
                        STUDENT ID *
                      </label>
                      <div className="relative">
                        <Hash className="absolute left-2.5 top-2.5 text-text-slate w-3 h-3" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. TTU-2024-8172"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          className="w-full pl-8 pr-2 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none text-text-deep"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-text-slate mb-1">
                        PHONE NUMBER *
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-2.5 top-2.5 text-text-slate w-3 h-3" />
                        <input
                          type="text"
                          required
                          placeholder="+233..."
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full pl-8 pr-2 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none text-text-deep"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-text-slate mb-1">
                        DEPARTMENT
                      </label>
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full px-2 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none text-text-deep"
                      >
                        <option value="Computer Science">Computer Science</option>
                        <option value="Business School">Business School</option>
                        <option value="Civil Engineering">Civil Engineering</option>
                        <option value="Social Sciences">Social Sciences</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-text-slate mb-1">
                        LEVEL / YEAR
                      </label>
                      <select
                        value={level}
                        onChange={(e) => setLevel(e.target.value)}
                        className="w-full px-2 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none text-text-deep"
                      >
                        <option value="100">Level 100</option>
                        <option value="200">Level 200</option>
                        <option value="300">Level 300</option>
                        <option value="400">Level 400</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-text-slate mb-1">
                      ACADEMIC PROGRAM *
                    </label>
                    <div className="relative">
                      <Layers className="absolute left-2.5 top-2.5 text-text-slate w-3 h-3" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. BSc. Computer Science"
                        value={program}
                        onChange={(e) => setProgram(e.target.value)}
                        className="w-full pl-8 pr-4 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none text-text-deep"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-text-slate mb-1">
                      EMAIL ADDRESS *
                    </label>
                    <input
                      type="email"
                      required
                          placeholder="e.g. caleb@student.ttu.edu"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none text-text-deep"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-text-slate mb-1">
                        PASSWORD
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none text-text-deep"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-text-slate mb-1">
                        CONFIRM
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-3 py-1.5 bg-bg-warm border border-border-soft rounded-lg text-xs focus:outline-none text-text-deep"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 mt-4 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:from-[#16A34A] text-white font-bold rounded-lg text-xs shadow-sm transition duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loading ? "Submitting Registration..." : "Submit Registration Request"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
