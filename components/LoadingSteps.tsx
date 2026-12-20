"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const STEPS = ["Henter annonse...", "Leser detaljer...", "Vurderer pris..."];

export default function LoadingSteps() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((p) => Math.min(p + 1, STEPS.length - 1)), 1800);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="rounded-3xl border border-line bg-surface p-6 sm:p-8"
    >
      <div className="mb-7 flex items-center gap-3">
        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 w-6 rounded-full transition-colors duration-500 ${idx <= i ? "bg-accent" : "bg-line"}`}
            />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="text-sm font-medium text-muted"
          >
            {STEPS[i]}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="animate-pulse space-y-4" aria-hidden>
        <div className="h-5 w-2/3 rounded-lg bg-line" />
        <div className="h-4 w-full rounded-lg bg-line" />
        <div className="h-4 w-5/6 rounded-lg bg-line" />
        <div className="h-2 w-full rounded-full bg-line" />
        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          <div className="h-24 rounded-2xl bg-line" />
          <div className="h-24 rounded-2xl bg-line" />
        </div>
      </div>
    </motion.div>
  );
}
