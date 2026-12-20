"use client";

import { motion, type Variants } from "framer-motion";
import { Check, AlertTriangle, MapPin, ExternalLink } from "lucide-react";
import { VERDICTS, type AnalysisResult, type Listing, type Verdict } from "@/lib/types";
import { isAllowedHost } from "@/lib/validate";

const STYLE: Record<Verdict, { badge: string; seg: string }> = {
  "Løp og kjøp": { badge: "border-signal-green/40 bg-signal-green/15 text-signal-green", seg: "bg-signal-green" },
  "Grei pris": { badge: "border-signal-green/40 bg-signal-green/15 text-signal-green", seg: "bg-signal-green/70" },
  "Vær obs": { badge: "border-signal-yellow/50 bg-signal-yellow/15 text-signal-yellow", seg: "bg-signal-yellow" },
  "Styr unna": { badge: "border-signal-red/40 bg-signal-red/15 text-signal-red", seg: "bg-signal-red" },
};

const container: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut", staggerChildren: 0.09 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

function safeSourceLink(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && isAllowedHost(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}

export default function ResultCard({ result, listing }: { result: AnalysisResult; listing: Listing | null }) {
  const style = STYLE[result.verdict];
  const activeIndex = VERDICTS.indexOf(result.verdict);
  const link = listing?.source === "example" ? null : safeSourceLink(listing?.url);

  return (
    <motion.article
      variants={container}
      initial="hidden"
      animate="show"
      className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      {listing && (
        <motion.header variants={item} className="flex gap-4 border-b border-line p-5 sm:p-6">
          {listing.images[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={listing.images[0]}
              alt=""
              referrerPolicy="no-referrer"
              loading="lazy"
              className="h-20 w-20 flex-none rounded-2xl object-cover sm:h-24 sm:w-24"
            />
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-snug sm:text-xl">{listing.title}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {listing.price && <span className="font-medium text-ink">{listing.price}</span>}
              {listing.condition && <span>{listing.condition}</span>}
              {listing.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} aria-hidden /> {listing.location}
                </span>
              )}
            </p>
            {link && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm text-accent transition-opacity hover:opacity-80"
              >
                Åpne annonsen <ExternalLink size={13} aria-hidden />
              </a>
            )}
          </div>
        </motion.header>
      )}

      <div className="space-y-7 p-5 sm:p-7">
        <motion.section variants={item}>
          <h3 className="mb-2 text-sm font-semibold text-muted">Oppsummering</h3>
          <p className="text-base leading-relaxed">{result.summary}</p>
        </motion.section>

        <motion.section variants={item} aria-label="Verdikt">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-muted">Vurdering</h3>
            <span className={`rounded-full border px-3.5 py-1 text-sm font-semibold ${style.badge}`}>
              {result.verdict}
            </span>
          </div>
          <div className="flex gap-1.5" role="img" aria-label={`Verdikt: ${result.verdict}`}>
            {VERDICTS.map((v, idx) => (
              <motion.div
                key={v}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.35 + idx * 0.08, duration: 0.45, ease: "easeOut" }}
                style={{ originX: 0 }}
                className={`h-2 flex-1 rounded-full ${STYLE[v].seg} ${idx === activeIndex ? "opacity-100" : "opacity-20"}`}
              />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-muted" aria-hidden>
            <span>Løp og kjøp</span>
            <span>Styr unna</span>
          </div>
        </motion.section>

        <motion.div variants={item} className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-2xl border border-line p-4">
            <h3 className="mb-3 text-sm font-semibold">Positivt</h3>
            {result.pros.length ? (
              <ul className="space-y-2.5">
                {result.pros.map((p, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
                    <Check size={16} className="mt-0.5 flex-none text-signal-green" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Ingenting spesielt å trekke frem.</p>
            )}
          </section>
          <section className="rounded-2xl border border-line p-4">
            <h3 className="mb-3 text-sm font-semibold">Ulemper og varsellamper</h3>
            {result.cons_or_red_flags.length ? (
              <ul className="space-y-2.5">
                {result.cons_or_red_flags.map((c, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
                    <AlertTriangle size={16} className="mt-0.5 flex-none text-signal-yellow" aria-hidden />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Ingen tydelige varsellamper funnet.</p>
            )}
          </section>
        </motion.div>

        <motion.section variants={item}>
          <h3 className="mb-2 text-sm font-semibold text-muted">Begrunnelse</h3>
          <p className="max-w-prose text-base leading-relaxed">{result.reasoning}</p>
        </motion.section>

        <motion.p variants={item} className="border-t border-line pt-4 text-xs text-muted">
          AI-vurdering basert på annonseteksten. Sjekk alltid varen selv, og bruk trygg betaling.
        </motion.p>
      </div>
    </motion.article>
  );
}
