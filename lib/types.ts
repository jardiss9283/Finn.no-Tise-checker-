export const VERDICTS = ["Løp og kjøp", "Grei pris", "Vær obs", "Styr unna"] as const;
export type Verdict = (typeof VERDICTS)[number];

export interface Listing {
  source: "finn" | "tise" | "manual" | "example";
  url?: string;
  title: string;
  price?: string;
  description: string;
  condition?: string;
  location?: string;
  images: string[];
}

export interface AnalysisResult {
  summary: string;
  verdict: Verdict;
  pros: string[];
  cons_or_red_flags: string[];
  reasoning: string;
}

export type ApiErrorCode =
  | "INVALID_URL"
  | "INVALID_INPUT"
  | "BLOCKED"
  | "INSUFFICIENT_CONTENT"
  | "TIMEOUT"
  | "FETCH_FAILED"
  | "NO_API_KEY"
  | "API_AUTH"
  | "RATE_LIMITED"
  | "API_ERROR"
  | "BAD_OUTPUT"
  | "NETWORK"
  | "INTERNAL";

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: ApiError };
