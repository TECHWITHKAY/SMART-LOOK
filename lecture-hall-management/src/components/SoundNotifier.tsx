import { useEffect, useRef, useState } from "react";
import { AlertTriangle, X, BellRing } from "lucide-react";
import { Notification } from "../types";

function playBeep() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    // ignore audio failures (e.g. autoplay policy before user gesture)
  }
}

interface SoundNotifierProps {
  notifications: Notification[];
}

export default function SoundNotifier({ notifications }: SoundNotifierProps) {
  const [banner, setBanner] = useState<Notification | null>(null);
  const seenIds = useRef<Set<string>>(new Set());
  const lastSeenBoot = useRef(false);

  useEffect(() => {
    if (!lastSeenBoot.current) {
      // Seed already-loaded notifications as "seen" so we don't beep on first mount.
      notifications.forEach((n) => seenIds.current.add(n.id));
      lastSeenBoot.current = true;
      return;
    }

    const fresh = notifications.filter(
      (n) => !seenIds.current.has(n.id) && n.sound
    );
    fresh.forEach((n) => {
      seenIds.current.add(n.id);
      playBeep();
      setBanner(n);
    });
  }, [notifications]);

  // Auto-dismiss the banner after 8s
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 8000);
    return () => clearTimeout(t);
  }, [banner]);

  if (!banner) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] w-[92%] max-w-md">
      <div className="flex items-start gap-3 bg-white border-l-4 border-warning-amber shadow-2xl rounded-xl px-4 py-3 animate-pulse">
        <div className="p-2 rounded-lg bg-amber-50 text-warning-amber shrink-0">
          <BellRing className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-brand-secondary flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-warning-amber" />
            {banner.title}
          </p>
          <p className="text-[11px] text-text-slate mt-1 leading-relaxed">{banner.message}</p>
        </div>
        <button
          onClick={() => setBanner(null)}
          className="text-text-slate hover:text-brand-secondary transition shrink-0"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
