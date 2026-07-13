import { motion } from "motion/react";
import { TrendingUp, BarChart2, Calendar, Percent, BookOpen, Ban } from "lucide-react";

export default function AnalyticsDashboard() {
  
  // Custom interactive mock data for natural green SVGs
  const utilizationRate = 78.5; // percent
  
  const mostUsedHalls = [
    { name: "Engineering Block Auditorium", count: 48, pct: 90 },
    { name: "Advanced Computer Lab (ACIL)", count: 42, pct: 78 },
    { name: "Science Complex Main Hall", count: 35, pct: 65 },
    { name: "Executive Seminar Room (ESR-3)", count: 28, pct: 52 },
    { name: "Social Sciences Block B", count: 18, pct: 33 },
  ];

  const peakHours = [
    { label: "7am-9am", value: 30 },
    { label: "9am-11am", value: 85 },
    { label: "11am-1pm", value: 95 },
    { label: "1pm-3pm", value: 60 },
    { label: "3pm-5pm", value: 75 },
    { label: "5pm-7pm", value: 45 },
    { label: "7pm-9pm", value: 15 },
  ];

  const dailyTrend = [
    { day: "Mon", val: 82 },
    { day: "Tue", val: 78 },
    { day: "Wed", val: 88 },
    { day: "Thu", val: 74 },
    { day: "Fri", val: 62 },
  ];

  return (
    <div className="space-y-6">
      
      {/* Top statistics overview block */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Avg Space Utilization", value: "78.5%", icon: <Percent className="w-4 h-4 text-brand-secondary" />, trend: "+4.2% from last week", bg: "bg-card-white" },
          { label: "Total Booked Classes", value: "171 hrs", icon: <BookOpen className="w-4 h-4 text-brand-secondary" />, trend: "Weekly classroom usage", bg: "bg-card-white" },
          { label: "Peak Load Hours", value: "11am - 1pm", icon: <TrendingUp className="w-4 h-4 text-brand-secondary" />, trend: "95% Space saturation", bg: "bg-card-white" },
          { label: "Cancellation Rate", value: "3.4%", icon: <Ban className="w-4 h-4 text-danger-crimson" />, trend: "Lower than avg", bg: "bg-card-white" },
        ].map((item, idx) => (
          <div key={idx} className="p-4 bg-card-white rounded-xl border border-border-soft shadow-xs flex items-start justify-between gap-4">
            <div>
              <p className="text-[9px] font-extrabold text-text-slate uppercase tracking-wider">{item.label}</p>
              <h4 className="font-extrabold text-xl text-brand-secondary mt-1.5">{item.value}</h4>
              <p className="text-[9px] text-text-slate mt-1 font-bold">{item.trend}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-bg-sage flex items-center justify-center border border-border-soft/60">
              {item.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Grid: SVG Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Peak Lecture Hours Bar Chart */}
        <div className="lg:col-span-2 bg-card-white rounded-2xl border border-border-soft p-5 shadow-xs">
          <h3 className="font-bold text-sm text-brand-secondary mb-1 flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-brand-primary" /> Peak Lecture Hours & Saturation
          </h3>
          <p className="text-[10px] text-text-slate mb-4 font-medium">Percentage of classrooms occupied during standard daily slots.</p>

          {/* SVG Peak Hours Chart */}
          <div className="w-full h-60 pt-2 relative">
            <svg viewBox="0 0 600 220" className="w-full h-full overflow-visible">
              {/* Gridlines */}
              <line x1="40" y1="20" x2="580" y2="20" stroke="#F1F8F4" strokeWidth="1" />
              <line x1="40" y1="70" x2="580" y2="70" stroke="#F1F8F4" strokeWidth="1" />
              <line x1="40" y1="120" x2="580" y2="120" stroke="#F1F8F4" strokeWidth="1" />
              <line x1="40" y1="170" x2="580" y2="170" stroke="#F1F8F4" strokeWidth="1" />
              <line x1="40" y1="180" x2="580" y2="180" stroke="#D1E7D7" strokeWidth="1.5" />

              {/* Y Axis ticks */}
              <text x="30" y="24" textAnchor="end" className="text-[9px] fill-[#4B6355] font-mono font-bold">100%</text>
              <text x="30" y="74" textAnchor="end" className="text-[9px] fill-[#4B6355] font-mono font-bold">75%</text>
              <text x="30" y="124" textAnchor="end" className="text-[9px] fill-[#4B6355] font-mono font-bold">50%</text>
              <text x="30" y="174" textAnchor="end" className="text-[9px] fill-[#4B6355] font-mono font-bold">25%</text>

              {/* Peak Columns */}
              {peakHours.map((item, idx) => {
                const colWidth = 32;
                const spacing = 75;
                const x = 55 + idx * spacing;
                const height = (item.value / 100) * 160;
                const y = 180 - height;
                
                return (
                  <g key={idx} className="group cursor-pointer">
                    {/* Animated Column */}
                    <rect
                      x={x}
                      y={y}
                      width={colWidth}
                      height={height}
                      rx="4"
                      fill="url(#columnGradient)"
                      className="hover:opacity-90 transition-all duration-300"
                    />
                    
                    {/* Label */}
                    <text
                      x={x + colWidth / 2}
                      y="196"
                      textAnchor="middle"
                      className="text-[9px] fill-[#166534] font-bold"
                    >
                      {item.label}
                    </text>

                    {/* Value Badge on top */}
                    <text
                      x={x + colWidth / 2}
                      y={y - 6}
                      textAnchor="middle"
                      className="text-[9px] font-mono font-bold fill-[#166534] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    >
                      {item.value}%
                    </text>
                  </g>
                );
              })}

              {/* Gradients */}
              <defs>
                <linearGradient id="columnGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22C55E" />
                  <stop offset="100%" stopColor="#166534" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Space Utilization gauge */}
        <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-brand-secondary mb-1 flex items-center gap-1.5">
              🌿 Space Saturation Gauge
            </h3>
            <p className="text-[10px] text-text-slate mb-4 font-medium">Total active capacity footprint</p>
          </div>

          <div className="flex justify-center items-center py-4">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {/* Track circle */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#E8F5EC"
                  strokeWidth="8"
                />
                {/* Animated active path */}
                <motion.circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#166534"
                  strokeWidth="8"
                  strokeDasharray="251.2"
                  initial={{ strokeDashoffset: 251.2 }}
                  animate={{ strokeDashoffset: 251.2 - (251.2 * utilizationRate) / 100 }}
                  transition={{ duration: 1, ease: "easeOut" }}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-black text-brand-secondary">{utilizationRate}%</span>
                <span className="text-[9px] text-text-slate font-mono uppercase font-bold mt-0.5">Saturated</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-bg-sage rounded-xl border border-border-soft text-center text-[9px] text-text-slate font-bold">
            TTU Main Campus is operating on sustainable green levels.
          </div>
        </div>

        {/* Left column: Most Used Lecture halls list */}
        <div className="bg-card-white rounded-2xl border border-border-soft p-5 shadow-xs">
          <h3 className="font-bold text-sm text-brand-secondary mb-1 flex items-center gap-1.5">
            📈 Most Used Lecture Halls
          </h3>
          <p className="text-[10px] text-text-slate mb-4 font-medium">Aggregate hours scheduled weekly.</p>

          <div className="space-y-3.5">
            {mostUsedHalls.map((hall, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-bold text-brand-secondary truncate max-w-[190px]">{hall.name}</span>
                  <span className="font-mono font-bold text-text-slate">{hall.count} hrs</span>
                </div>
                {/* Visual horizontal loading bar */}
                <div className="w-full h-2 bg-bg-sage rounded-full overflow-hidden border border-border-soft/40">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${hall.pct}%` }}
                    transition={{ duration: 0.8, delay: idx * 0.05 }}
                    className="h-full bg-gradient-to-r from-[#166534] to-[#22C55E] rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: Weekly Occupancy Trend */}
        <div className="lg:col-span-2 bg-card-white rounded-2xl border border-border-soft p-5 shadow-xs">
          <h3 className="font-bold text-sm text-brand-secondary mb-1 flex items-center gap-1.5">
            📈 Daily Occupancy Trends
          </h3>
          <p className="text-[10px] text-text-slate mb-4 font-medium">Aggregated active slots across weekdays (Monday - Friday).</p>

          {/* SVG Trend Line Chart */}
          <div className="w-full h-52 pt-2 relative">
            <svg viewBox="0 0 500 180" className="w-full h-full overflow-visible">
              {/* Gridlines */}
              <line x1="30" y1="10" x2="480" y2="10" stroke="#F1F8F4" strokeWidth="1" />
              <line x1="30" y1="50" x2="480" y2="50" stroke="#F1F8F4" strokeWidth="1" />
              <line x1="30" y1="90" x2="480" y2="90" stroke="#F1F8F4" strokeWidth="1" />
              <line x1="30" y1="130" x2="480" y2="130" stroke="#F1F8F4" strokeWidth="1" />
              <line x1="30" y1="140" x2="480" y2="140" stroke="#D1E7D7" strokeWidth="1.5" />

              {/* Path line */}
              <motion.path
                d="M 40 41.6 L 140 46.4 L 240 34.4 L 340 51.2 L 440 65.6"
                fill="none"
                stroke="#166534"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.2 }}
              />

              {/* Data points */}
              {[
                { x: 40, y: 41.6, val: "82%" },
                { x: 140, y: 46.4, val: "78%" },
                { x: 240, y: 34.4, val: "88%" },
                { x: 340, y: 51.2, val: "74%" },
                { x: 440, y: 65.6, val: "62%" },
              ].map((pt, idx) => (
                <g key={idx} className="group cursor-pointer">
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    fill="#166534"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className="hover:r-6 transition-all"
                  />
                  {/* Tooltip value */}
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    className="text-[9px] font-bold font-mono fill-[#166534]"
                  >
                    {pt.val}
                  </text>
                  {/* Axis labels */}
                  <text
                    x={pt.x}
                    y="156"
                    textAnchor="middle"
                    className="text-[9px] fill-[#4B6355] font-bold uppercase"
                  >
                    {dailyTrend[idx].day}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

      </div>
    </div>
  );
}
