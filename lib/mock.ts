import type { AnalysisResult, Listing } from "./types";

export const MOCK_LISTING: Listing = {
  source: "example",
  url: "https://www.finn.no/recommerce/forsale/item/000000000",
  title: "iPhone 14 Pro 256 GB – Space Black",
  price: "7 900 kr",
  condition: "Pent brukt",
  location: "Oslo",
  description:
    "Selger min iPhone 14 Pro 256 GB. Brukt i 14 måneder med deksel og skjermbeskytter hele tiden. Batterihelse 91 %. Ingen riper på skjerm, små slitasjemerker på rammen. Åpen for alle operatører, aldri reparert. Original eske og kvittering følger med. Lader medfølger ikke. Kan sendes med Bring eller hentes på Grünerløkka.",
  images: [],
};

export const MOCK_RESULT: AnalysisResult = {
  summary: "iPhone 14 Pro 256 GB til 7 900 kr. Pent brukt, 91 % batterihelse, original eske og kvittering følger med.",
  verdict: "Grei pris",
  pros: [
    "Kvittering og original eske følger med",
    "Skjermbeskytter og deksel fra dag én – lite slitasje",
    "Batterihelse på 91 % er bra etter 14 måneder",
    "Aldri reparert, åpen for alle operatører",
  ],
  cons_or_red_flags: [
    "Lader følger ikke med",
    "Prisen ligger omtrent på markedsnivå – ingen reell kupp",
    "Bilder er ikke vurdert; be om flere bilder av rammen før du bestemmer deg",
  ],
  reasoning:
    "Prisen er rimelig for modellen og tilstanden, og beskrivelsen er konkret og ærlig. Her er det ingen tydelige varsellamper, men heller ingen stor rabatt. Be om å få sjekke IMEI mot sperrelister og bruk trygg betaling.",
};
