"use client";

import { useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { AlertCircle, Link2, FileText } from "lucide-react";
import LoadingSteps from "./LoadingSteps";
import ResultCard from "./ResultCard";
import { MOCK_LISTING, MOCK_RESULT } from "@/lib/mock";
import { parseAdUrl } from "@/lib/validate";
import type { AnalysisResult, ApiError, ApiResponse, Listing } from "@/lib/types";

type Phase = "idle" | "loading" | "result" | "error";

const MANUAL_ELIGIBLE: ApiError["code"][] = ["BLOCKED", "INSUFFICIENT_CONTENT", "FETCH_FAILED", "TIMEOUT"];
const FREE_SEARCH_KEY = "kjopsjekk_free_used";

async function postJson<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await res.json()) as ApiResponse<T>;
  } catch {
    return {
      ok: false,
      error: { code: "NETWORK", message: "Fikk ikke kontakt med serveren. Sjekk nettforbindelsen og prøv igjen." },
    };
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function AnalyzerApp() {
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<ApiError | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualText, setManualText] = useState("");
  const [listing, setListing] = useState<Listing | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const runId = useRef(0);

  const loading = phase === "loading";

  function applyFreeLimit(): boolean {
    if (typeof window === "undefined") return false;
    const alreadyUsed = window.localStorage.getItem(FREE_SEARCH_KEY) === "true";
    if (!alreadyUsed) {
      window.localStorage.setItem(FREE_SEARCH_KEY, "true");
      return false;
    }
    return true;
  }

  function handleUpgrade() {
    // Midlertidig i Fase 1 – erstattes med Stripe Checkout i Fase 4
    alert("Betaling med Stripe (50 kr/mnd) kobles på i Fase 4!");
  }

  function validateUrl(value: string): boolean {
    if (!value.trim()) {
      setUrlError("Lim inn en lenke til annonsen.");
      return false;
    }
    if (!parseAdUrl(value)) {
      setUrlError("Dette ser ikke ut som en lenke fra finn.no eller tise.com.");
      return false;
    }
    setUrlError(null);
    return true;
  }

  function start() {
    const id = ++runId.current;
    setPhase("loading");
    setError(null);
    setResult(null);
    setIsLocked(false);
    return id;
  }

  function fail(e: ApiError) {
    setError(e);
    setPhase("error");
    setManualOpen(MANUAL_ELIGIBLE.includes(e.code));
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (loading || !validateUrl(url)) return;
    const id = start();
    setListing(null);

    const fetched = await postJson<Listing>("/api/fetch-listing", { url });
    if (id !== runId.current) return;
    if (!fetched.ok) return fail(fetched.error);

    const analysed = await postJson<AnalysisResult>("/api/analyze", { listing: fetched.data });
    if (id !== runId.current) return;
    if (!analysed.ok) return fail(analysed.error);

    setListing(fetched.data);
    setResult(analysed.data);
    setIsLocked(applyFreeLimit());
    setPhase("result");
  }

  async function onManual(ev: React.FormEvent) {
    ev.preventDefault();
    if (loading) return;
    if (manualText.trim().length < 20) {
      setError({ code: "INVALID_INPUT", message: "Lim inn hele annonseteksten (minst et par setninger)." });
      return;
    }
    const id = start();
    setListing(null);
    const analysed = await postJson<AnalysisResult>("/api/analyze", { manualText });
    if (id !== runId.current) return;
    if (!analysed.ok) return fail(analysed.error);
    setResult(analysed.data);
    setIsLocked(applyFreeLimit());
    setPhase("result");
  }

  async function onExample() {
    if (loading) return;
    setUrl("finn.no/recommerce/forsale/item/000000000");
    setUrlError(null);
    setManualOpen(false);
    const id = start();
    await sleep(5400);
    if (id !== runId.current) return;
    setListing(MOCK_LISTING);
    setResult(MOCK_RESULT);
    setIsLocked(false);
    setPhase("result");
  }

  function reset() {
    runId.current++;
    setPhase("idle");
    setResult(null);
    setListing(null);
    setError(null);
    setManualOpen(false);
    setManualText("");
    setUrl("");
    setUrlError(null);
    setIsLocked(false);
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-5 pb-16 pt-14 sm:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-center"
        >
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Er annonsen verdt det?</h1>
          <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-muted">
            Lim inn en lenke fra finn.no eller tise.com og få en rolig vurdering før du kjøper.
          </p>
        </motion.div>

        <motion.form
          onSubmit={onSubmit}
          noValidate
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.12, ease: "easeOut" }}
          className="mt-9"
        >
          <label htmlFor="ad-url" className="sr-only">
            Lenke til annonsen
          </label>
          <div
            className={`flex items-center gap-3 rounded-2xl border bg-surface px-4 transition-colors focus-within:border-accent ${
              urlError ? "border-signal-red/60" : "border-line"
            }`}
          >
            <Link2 size={18} className="flex-none text-muted" aria-hidden />
            <input
              id="ad-url"
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (urlError) setUrlError(null);
              }}
              onBlur={() => url.trim() && validateUrl(url)}
              placeholder="finn.no/... eller tise.com/..."
              aria-invalid={!!urlError}
              aria-describedby={urlError ? "url-error" : undefined}
              className="w-full bg-transparent py-4 text-base outline-none placeholder:text-muted/70"
            />
          </div>

          <AnimatePresence>
            {urlError && (
              <motion.p
                id="url-error"
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden pt-2 text-sm text-signal-red"
              >
                {urlError}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.button
            type="submit"
            disabled={loading}
            whileHover={loading ? undefined : { y: -1 }}
            whileTap={loading ? undefined : { scale: 0.985 }}
            className="mt-4 w-full rounded-2xl bg-accent px-6 py-4 text-base font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Analyserer..." : "Analyser annonse"}
          </motion.button>

          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={onExample}
              disabled={loading}
              className="text-sm text-muted underline-offset-4 transition-colors hover:text-ink hover:underline disabled:opacity-50"
            >
              Prøv et eksempel
            </button>
          </div>
        </motion.form>

        <div className="mt-10">
          <AnimatePresence mode="wait">
            {loading && <LoadingSteps key="loading" />}

            {phase === "error" && error && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-3xl border border-line bg-surface p-5 sm:p-7"
              >
                <div className="flex gap-3">
                  <AlertCircle size={20} className="mt-0.5 flex-none text-signal-yellow" aria-hidden />
                  <div>
                    <h2 className="font-semibold">
                      {MANUAL_ELIGIBLE.includes(error.code)
                        ? "Vi fikk ikke hentet annonsen automatisk"
                        : "Noe gikk galt"}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{error.message}</p>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {manualOpen && (
                    <motion.form
                      onSubmit={onManual}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="pt-5">
                        <label htmlFor="manual" className="mb-2 flex items-center gap-2 text-sm font-medium">
                          <FileText size={15} aria-hidden /> Lim inn annonseteksten selv
                        </label>
                        <textarea
                          id="manual"
                          value={manualText}
                          onChange={(e) => setManualText(e.target.value)}
                          rows={7}
                          maxLength={8000}
                          placeholder="Kopier tittel, pris og beskrivelse fra annonsen og lim inn her."
                          className="w-full resize-y rounded-2xl border border-line bg-bg p-4 text-sm leading-relaxed outline-none transition-colors placeholder:text-muted/70 focus:border-accent"
                        />
                        <motion.button
                          type="submit"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.985 }}
                          className="mt-3 w-full rounded-2xl bg-accent px-5 py-3.5 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
                        >
                          Analyser teksten
                        </motion.button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {phase === "result" && result && (
              <motion.div key="result" exit={{ opacity: 0 }}>
                <ResultCard
                  result={result}
                  listing={listing}
                  isLocked={isLocked}
                  onUpgrade={handleUpgrade}
                />
                <div className="mt-5 text-center">
                  <button
                    type="button"
                    onClick={reset}
                    className="text-sm text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                  >
                    Analyser en ny annonse
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </MotionConfig>
  );
}