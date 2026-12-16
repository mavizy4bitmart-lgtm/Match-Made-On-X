/**
 * "My region" in the match preferences. These are areas of the United Nations'
 * M49 grouping, as Unicode applies it to places the UN doesn't list (TW, XK).
 * The keys are M49 codes, which `namesOf("region", …)` can name in any language.
 */
const COUNTRIES_BY_REGION = {
  // Northern Africa
  "015": "DZ EG EH LY MA SD TN",
  // Sub-Saharan Africa
  "202": `AO BF BI BJ BW CD CF CG CI CM CV DJ ER ET GA GH GM GN GQ GW IO KE KM LR
    LS MG ML MR MU MW MZ NA NE NG RE RW SC SH SL SN SO SS ST SZ TD TG TZ UG YT ZA
    ZM ZW`,
  // Northern America
  "021": "BM CA GL PM US",
  // Latin America and the Caribbean
  "419": `AG AI AR AW BB BL BO BQ BR BS BZ CL CO CR CU CW DM DO EC FK GD GF GP GT
    GY HN HT JM KN KY LC MF MQ MS MX NI PA PE PR PY SR SV SX TC TT UY VC VE VG VI`,
  // Central Asia
  "143": "KG KZ TJ TM UZ",
  // Eastern Asia
  "030": "CN HK JP KP KR MN MO TW",
  // South-eastern Asia
  "035": "BN ID KH LA MM MY PH SG TH TL VN",
  // Southern Asia
  "034": "AF BD BT IN IR LK MV NP PK",
  // Western Asia
  "145": "AE AM AZ BH CY GE IL IQ JO KW LB OM PS QA SA SY TR YE",
  // Europe
  "150": `AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE
    IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA
    VA XK`,
  // Oceania
  "009": `AS AU CC CK CX FJ FM GU KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV
    VU WF WS`,
};

export const REGIONS = Object.entries(COUNTRIES_BY_REGION).map(
  ([code, countries]) => ({ code, countries: countries.split(/\s+/) }),
);

const REGION_OF = new Map(
  REGIONS.flatMap(({ code, countries }) =>
    countries.map((country) => [country, code] as const),
  ),
);

export function regionOf(country: string): string {
  const region = REGION_OF.get(country);
  if (!region) throw new Error(`No region for country "${country}"`);
  return region;
}

/** Every country in the same region as this one, itself included. */
export function countriesNear(country: string): string[] {
  const code = regionOf(country);
  return REGIONS.find((region) => region.code === code)?.countries ?? [];
}
