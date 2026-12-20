# Kjøpsjekk

Lim inn en lenke fra finn.no eller tise.com og få en AI-vurdering med verdikt (Løp og kjøp / Grei pris / Vær obs / Styr unna).

## Kom i gang

```bash
npm install
cp .env.local.example .env.local   # legg inn ANTHROPIC_API_KEY
npm run dev
```

Åpne http://localhost:3000. «Prøv et eksempel» fungerer uten API-nøkkel.

## Struktur

- `app/api/fetch-listing/route.ts` – henter og renser annonsen (cheerio, JSON-LD → OG → tekst, kun finn.no/tise.com, redirects kontrolleres, timeout)
- `app/api/analyze/route.ts` – kaller Claude Messages API server-side, validerer JSON-svaret
- `components/` – UI (Framer Motion, `prefers-reduced-motion` respekteres)
- `lib/` – typer, validering og mock-data

## Konfigurasjon

- `ANTHROPIC_API_KEY` – kun serverside, eksponeres aldri til klienten
- `ANTHROPIC_MODEL` – modell-ID (standard `claude-sonnet-4-5`)

## Før produksjon

Legg til rate limiting på `/api/*` (f.eks. Upstash Ratelimit eller en edge-middleware), siden `/api/analyze` bruker din API-nøkkel.
Sider kan endre struktur eller blokkere henting; derfor finnes manuell innliming som fallback.
