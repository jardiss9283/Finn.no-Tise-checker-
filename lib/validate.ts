const ALLOWED_DOMAINS = ["finn.no", "tise.com"];

export function isAllowedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return ALLOWED_DOMAINS.some((d) => h === d || h.endsWith("." + d));
}

/** Parser en brukerinput til en URL, eller null hvis den ikke er en gyldig finn.no/tise.com-lenke. */
export function parseAdUrl(input: string): URL | null {
  let value = input.trim();
  if (!value || value.length > 2000) return null;
  if (!/^https?:\/\//i.test(value)) value = "https://" + value;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    if (url.port && url.port !== "443" && url.port !== "80") return null;
    if (!isAllowedHost(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

export function sourceOf(url: URL): "finn" | "tise" {
  return url.hostname.toLowerCase().endsWith("tise.com") ? "tise" : "finn";
}

/** Fjerner HTML, normaliserer whitespace og kutter lengden. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function cleanImageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const u = new URL(value.trim());
    if (u.protocol !== "https:") return null;
    return u.toString().slice(0, 600);
  } catch {
    return null;
  }
}
