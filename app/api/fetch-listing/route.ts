import { NextResponse } from "next/server";
import * as cheerio from "cheerio";
import type { ApiError, ApiResponse, Listing } from "@/lib/types";
import { cleanImageUrl, cleanText, isAllowedHost, parseAdUrl, sourceOf } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 4;
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function fail(status: number, code: ApiError["code"], message: string) {
  const body: ApiResponse<never> = { ok: false, error: { code, message } };
  return NextResponse.json(body, { status });
}

class BlockedError extends Error {}

/** Fetch med manuell redirect-håndtering slik at vi aldri følger en lenke ut av finn.no/tise.com (SSRF-vern). */
async function safeFetch(start: URL, signal: AbortSignal): Promise<Response> {
  let url = new URL(start.toString());
  url.protocol = "https:";
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await fetch(url, {
      redirect: "manual",
      signal,
      cache: "no-store",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "nb-NO,nb;q=0.9,no;q=0.8,en;q=0.6",
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error("Redirect uten Location");
      const next = new URL(loc, url);
      if (!isAllowedHost(next.hostname)) throw new BlockedError("Redirect til ukjent domene");
      next.protocol = "https:";
      url = next;
      continue;
    }
    return res;
  }
  throw new Error("For mange redirects");
}

type Json = Record<string, unknown>;

function collectNodes(value: unknown, out: Json[], depth = 0) {
  if (depth > 6 || value == null) return;
  if (Array.isArray(value)) {
    value.slice(0, 50).forEach((v) => collectNodes(v, out, depth + 1));
  } else if (typeof value === "object") {
    const obj = value as Json;
    out.push(obj);
    if (obj["@graph"]) collectNodes(obj["@graph"], out, depth + 1);
  }
}

function typesOf(node: Json): string[] {
  const t = node["@type"];
  return (Array.isArray(t) ? t : [t]).filter((x): x is string => typeof x === "string");
}

function firstOffer(node: Json): Json | null {
  const o = node.offers;
  if (!o) return null;
  const first = Array.isArray(o) ? o[0] : o;
  return first && typeof first === "object" ? (first as Json) : null;
}

function formatPrice(amount: unknown, currency: unknown): string | undefined {
  const a = cleanText(amount, 30);
  if (!a) return undefined;
  const n = Number(a.replace(/\s/g, "").replace(",", "."));
  const shown = Number.isFinite(n) ? n.toLocaleString("nb-NO") : a;
  const c = cleanText(currency, 5);
  return `${shown} ${!c || c === "NOK" ? "kr" : c}`;
}

function mapCondition(value: unknown): string | undefined {
  const s = cleanText(value, 80);
  if (!s) return undefined;
  if (/NewCondition/i.test(s)) return "Ny";
  if (/UsedCondition/i.test(s)) return "Brukt";
  if (/RefurbishedCondition/i.test(s)) return "Renovert";
  if (/DamagedCondition/i.test(s)) return "Skadet";
  return s.replace(/^https?:\/\/schema\.org\//i, "");
}

function imagesFrom(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [value];
  return list
    .map((v) => (v && typeof v === "object" ? (v as Json).url : v))
    .map(cleanImageUrl)
    .filter((v): v is string => !!v);
}

function extract(html: string, url: URL): Listing | null {
  const $ = cheerio.load(html);

  // 1) JSON-LD
  const nodes: Json[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      collectNodes(JSON.parse($(el).contents().text()), nodes);
    } catch {
      /* ignorer ugyldig JSON-LD */
    }
  });
  const product =
    nodes.find((n) => typesOf(n).some((t) => /Product|Vehicle|Car|IndividualProduct/i.test(t))) ??
    nodes.find((n) => n.offers);
  const offer = product ? firstOffer(product) : null;

  // 2) Open Graph / meta
  const meta = (sel: string) => $(sel).first().attr("content") ?? "";
  const ogImages = $('meta[property="og:image"]')
    .map((_, el) => $(el).attr("content"))
    .get();

  const title =
    cleanText(product?.name, 200) ||
    cleanText(meta('meta[property="og:title"]'), 200) ||
    cleanText($("h1").first().text(), 200) ||
    cleanText($("title").first().text(), 200);

  const price =
    formatPrice(offer?.price, offer?.priceCurrency) ||
    formatPrice(meta('meta[property="product:price:amount"]'), meta('meta[property="product:price:currency"]'));

  // 3) Lesbar tekst som fallback
  $("script, style, noscript, svg, nav, footer, header, iframe, form").remove();
  const bodyText = cleanText(($("main").length ? $("main") : $("body")).text(), 3500);

  let description =
    cleanText(product?.description, 4000) ||
    cleanText(meta('meta[property="og:description"]'), 4000) ||
    cleanText(meta('meta[name="description"]'), 4000);
  if (description.length < 200) description = `${description} ${bodyText}`.trim().slice(0, 4000);

  const address = (product?.availableAtOrFrom as Json | undefined)?.address as Json | undefined;
  const location =
    cleanText(address?.addressLocality, 80) ||
    cleanText(meta('meta[property="og:locality"]'), 80) ||
    cleanText(meta('meta[property="place:location:locality"]'), 80) ||
    undefined;

  let condition = mapCondition(offer?.itemCondition);
  if (!condition) {
    const m = bodyText.match(/Tilstand\s*:?\s*([A-ZÆØÅa-zæøå][A-Za-zÆØÅæøå \-]{2,30})/);
    if (m) condition = cleanText(m[1], 40);
  }

  const images = Array.from(
    new Set([...imagesFrom(product?.image), ...imagesFrom(ogImages)]),
  ).slice(0, 5);

  if (!title || (description.length < 40 && !price)) return null;

  return {
    source: sourceOf(url),
    url: url.toString(),
    title,
    price,
    description,
    condition: condition || undefined,
    location,
    images,
  };
}

const CAPTCHA_RE = /captcha|access denied|are you (a )?(human|robot)|cf-challenge|just a moment|unusual traffic|bot detection/i;

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return fail(400, "INVALID_INPUT", "Ugyldig forespørsel.");
  }
  const input = (raw as { url?: unknown })?.url;
  const url = typeof input === "string" ? parseAdUrl(input) : null;
  if (!url) return fail(400, "INVALID_URL", "Kun lenker fra finn.no og tise.com støttes.");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await safeFetch(url, controller.signal);

    if ([401, 403, 429].includes(res.status) || res.status === 503) {
      return fail(422, "BLOCKED", "Annonsesiden blokkerte den automatiske hentingen.");
    }
    if (!res.ok) {
      return fail(502, "FETCH_FAILED", `Kunne ikke hente annonsen (status ${res.status}).`);
    }
    const length = Number(res.headers.get("content-length") ?? 0);
    if (length > MAX_BYTES) return fail(502, "FETCH_FAILED", "Siden var for stor til å analysere.");

    const html = (await res.text()).slice(0, MAX_BYTES);
    if (!html.trim()) return fail(422, "BLOCKED", "Siden returnerte tomt innhold.");

    const listing = extract(html, url);
    if (!listing) {
      const looksBlocked = CAPTCHA_RE.test(html.slice(0, 6000));
      return fail(
        422,
        looksBlocked ? "BLOCKED" : "INSUFFICIENT_CONTENT",
        looksBlocked
          ? "Annonsesiden krever verifisering og ga oss ikke innholdet."
          : "Fant ikke nok informasjon i annonsen.",
      );
    }
    if (CAPTCHA_RE.test(listing.title)) {
      return fail(422, "BLOCKED", "Annonsesiden krever verifisering og ga oss ikke innholdet.");
    }

    const body: ApiResponse<Listing> = { ok: true, data: listing };
    return NextResponse.json(body);
  } catch (err) {
    if (err instanceof BlockedError) return fail(422, "BLOCKED", "Annonsen omdirigerte til en side vi ikke kan hente.");
    if (err instanceof Error && err.name === "AbortError") {
      return fail(504, "TIMEOUT", "Annonsesiden brukte for lang tid på å svare.");
    }
    return fail(502, "FETCH_FAILED", "Kunne ikke hente annonsen akkurat nå.");
  } finally {
    clearTimeout(timer);
  }
}
