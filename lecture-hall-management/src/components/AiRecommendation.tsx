import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Cpu, Sparkles, Users, Building2, CheckCircle2, Wand2 } from "lucide-react";
import { LectureHall } from "../types";

interface AiRecommendationProps {
  halls: LectureHall[];
}

const AVAILABLE_FACILITIES = [
  "Projector",
  "Air Conditioner",
  "Computers",
  "Smart Board",
  "Internet Access",
  "Audio System"
];

interface ScoredHall {
  hall: LectureHall;
  score: number; // 0 - 100 confidence
  reasons: string[];
}

export default function AiRecommendation({ halls }: AiRecommendationProps) {
  const [requiredCapacity, setRequiredCapacity] = useState("120");
  const [neededFacilities, setNeededFacilities] = useState<string[]>(["Projector", "Air Conditioner"]);
  const [preferredBuilding, setPreferredBuilding] = useState("Any");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);

  const buildings = useMemo(() => {
    const set = new Set(halls.map(h => h.building));
    return ["Any", ...Array.from(set)];
  }, [halls]);

  const toggleFacility = (facility: string) => {
    setNeededFacilities(prev =>
      prev.includes(facility) ? prev.filter(f => f !== facility) : [...prev, facility]
    );
  };

  const recommendations: ScoredHall[] = useMemo(() => {
    const cap = parseInt(requiredCapacity, 10) || 0;

    const pool = onlyAvailable ? halls.filter(h => h.status === "available") : halls;

    const scored: ScoredHall[] = pool.map((hall) => {
      const reasons: string[] = [];
      let score = 0;

      // Capacity fit (max 45 pts). Reward halls that fit without huge waste.
      if (cap <= 0) {
        score += 30;
      } else if (hall.capacity >= cap) {
        const overshoot = (hall.capacity - cap) / cap; // 0 = perfect
        const capScore = Math.max(20, 45 - overshoot * 40);
        score += capScore;
        reasons.push(
          overshoot < 0.25
            ? `Ideal capacity fit (${hall.capacity} seats)`
            : `Comfortably seats ${hall.capacity}`
        );
      } else {
        // Too small - heavy penalty but not zero
        const deficit = (cap - hall.capacity) / cap;
        score += Math.max(0, 20 - deficit * 40);
        reasons.push(`⚠ Below required size (${hall.capacity}/${cap})`);
      }

      // Facilities match (max 40 pts)
      if (neededFacilities.length === 0) {
        score += 25;
      } else {
        const matched = neededFacilities.filter(f => hall.facilities.includes(f));
        const ratio = matched.length / neededFacilities.length;
        score += ratio * 40;
        if (matched.length === neededFacilities.length) {
          reasons.push("All requested facilities present");
        } else if (matched.length > 0) {
          reasons.push(`Has ${matched.join(", ")}`);
        }
      }

      // Building preference (max 10 pts)
      if (preferredBuilding !== "Any" && hall.building === preferredBuilding) {
        score += 10;
        reasons.push(`In preferred ${hall.building}`);
      }

      // Availability bonus (max 5 pts)
      if (hall.status === "available") {
        score += 5;
        reasons.push("Currently available");
      }

      return {
        hall,
        score: Math.round(Math.min(100, score)),
        reasons
      };
    });

    return scored.sort((a, b) => b.score - a.score).slice(0, 3);
  }, [halls, requiredCapacity, neededFacilities, preferredBuilding, onlyAvailable]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Requirements Panel */}
      <div className="lg:col-span-1 bg-card-white rounded-2xl border border-border-soft p-5 shadow-sm space-y-5 h-fit">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-brand-soft rounded-lg border border-brand-accent/40">
            <Wand2 className="w-4 h-4 text-brand-primary" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-brand-secondary">Describe Your Class</h3>
            <p className="text-[10px] text-text-slate">The smart engine will rank the best halls</p>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-text-slate mb-1 uppercase tracking-wider">
            Expected Students
          </label>
          <div className="relative">
            <Users className="w-3.5 h-3.5 text-text-slate absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="number"
              value={requiredCapacity}
              onChange={(e) => setRequiredCapacity(e.target.value)}
              placeholder="e.g. 120"
              className="w-full pl-8 pr-3 py-2 bg-bg-warm border border-border-soft rounded-lg text-xs font-mono font-semibold text-text-deep focus:outline-none focus:border-brand-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-text-slate mb-1 uppercase tracking-wider">
            Preferred Building
          </label>
          <div className="relative">
            <Building2 className="w-3.5 h-3.5 text-text-slate absolute left-3 top-1/2 -translate-y-1/2" />
            <select
              value={preferredBuilding}
              onChange={(e) => setPreferredBuilding(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-bg-warm border border-border-soft rounded-lg text-xs text-text-deep focus:outline-none focus:border-brand-primary"
            >
              {buildings.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-text-slate mb-1.5 uppercase tracking-wider">
            Required Facilities
          </label>
          <div className="grid grid-cols-2 gap-2">
            {AVAILABLE_FACILITIES.map((fac) => (
              <label key={fac} className="flex items-center gap-2 text-[11px] text-text-slate cursor-pointer">
                <input
                  type="checkbox"
                  checked={neededFacilities.includes(fac)}
                  onChange={() => toggleFacility(fac)}
                  className="rounded text-brand-primary"
                />
                {fac}
              </label>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-[11px] font-semibold text-text-slate cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
            className="rounded text-brand-primary"
          />
          Only recommend currently available halls
        </label>

        <button
          onClick={() => setHasSearched(true)}
          className="w-full py-2.5 bg-gradient-to-r from-[#166534] to-[#22C55E] hover:opacity-95 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Generate Recommendations
        </button>
      </div>

      {/* Results Panel */}
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Cpu className="w-4 h-4 text-brand-primary" />
          <h3 className="font-bold text-sm text-brand-secondary">AI Ranked Suggestions</h3>
        </div>

        {recommendations.length === 0 ? (
          <div className="bg-card-white rounded-2xl border border-border-soft p-8 text-center shadow-sm">
            <p className="text-xs text-text-slate">
              No halls match your criteria. Try lowering the capacity or unchecking "only available".
            </p>
          </div>
        ) : (
          recommendations.map((rec, idx) => (
            <motion.div
              key={rec.hall.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              className={`rounded-2xl border p-5 shadow-sm ${
                idx === 0
                  ? "bg-gradient-to-br from-[#166534] to-[#22C55E] text-white border-transparent"
                  : "bg-card-white border-border-soft"
              }`}
            >
              <div className="flex justify-between items-start gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {idx === 0 && (
                      <span className="text-[9px] font-bold uppercase tracking-widest bg-white/20 px-2 py-0.5 rounded-full">
                        Top Pick
                      </span>
                    )}
                    <h4 className={`font-bold text-sm ${idx === 0 ? "text-white" : "text-brand-secondary"}`}>
                      {rec.hall.name}
                    </h4>
                  </div>
                  <p className={`text-[11px] mt-1 ${idx === 0 ? "text-[#DCFCE7]" : "text-text-slate"}`}>
                    {rec.hall.building} • {rec.hall.type} • Cap {rec.hall.capacity}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className={`text-[9px] uppercase font-bold tracking-widest ${idx === 0 ? "opacity-80" : "text-text-slate"}`}>
                    Confidence
                  </div>
                  <div className={`text-xl font-bold ${idx === 0 ? "text-white" : "text-brand-secondary"}`}>
                    {rec.score}%
                  </div>
                </div>
              </div>

              {/* Confidence bar */}
              <div className={`mt-3 h-1.5 rounded-full overflow-hidden ${idx === 0 ? "bg-white/20" : "bg-bg-sage"}`}>
                <div
                  className={`h-full rounded-full ${idx === 0 ? "bg-white" : "bg-brand-primary"}`}
                  style={{ width: `${rec.score}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {rec.reasons.map((reason, ri) => (
                  <span
                    key={ri}
                    className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md border ${
                      idx === 0
                        ? "bg-white/10 border-white/20 text-white"
                        : "bg-bg-sage/60 border-border-soft/60 text-text-slate"
                    }`}
                  >
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    {reason}
                  </span>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {rec.hall.facilities.map((fac, fi) => (
                  <span
                    key={fi}
                    className={`text-[9px] px-2 py-0.5 rounded ${
                      idx === 0 ? "bg-white/15 text-white" : "bg-bg-warm text-emerald-800 border border-border-soft/60"
                    }`}
                  >
                    {fac}
                  </span>
                ))}
              </div>
            </motion.div>
          ))
        )}

        {hasSearched && (
          <p className="text-[10px] text-text-slate text-center pt-1">
            🌿 Recommendations update live as you refine your requirements.
          </p>
        )}
      </div>
    </div>
  );
}
