import type { Option } from "./options";

// Only codes are kept here. JavaScript's built-in Intl knows each one's name in
// every language we might add.

/** ISO 3166 codes, plus XK for Kosovo. Leaves out places where nobody lives permanently. */
export const COUNTRY_CODES = `
  AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM
  BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX
  CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF
  GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IO IQ IR
  IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU
  LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA
  NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY
  QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY
  SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI
  VN VU WF WS XK YE YT ZA ZM ZW
`
  .trim()
  .split(/\s+/);

/** ISO 639 codes of living languages: two letters where one exists, otherwise three. */
export const LANGUAGE_CODES = `
  aa ab af ak am an ar as av ay az ba be bg bm bn bo br bs ca ce ch co cs cv cy
  da de dv dz ee el en es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi
  hr ht hu hy hz id ig ii ik is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku
  kv kw ky lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng
  nl nn nr nv ny oc oj om or os pa pl ps pt qu rm rn ro ru rw sc sd se sg si sk
  sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tn to tr ts tt ty ug uk ur
  uz ve vi wa wo xh yi yo za zh zu
  ace ase awa ban bem bho ceb ckb doi efi fil fon gaa hak haw hil hmn hsb ilo
  kab kam kok kri kru lus mad mag mai mak min mni mos nan nso pam pap pcm raj
  sat scn shi shn tet tiv tpi tum umb wuu yue zgh
`
  .trim()
  .split(/\s+/);

type NamedType = "region" | "language";

/**
 * A function that names codes in this language. It throws for a code without a
 * name, so a typo in the lists can't reach the page unnoticed.
 */
export function namesOf(
  type: NamedType,
  locale: string,
): (code: string) => string {
  const names = new Intl.DisplayNames(locale, { type, fallback: "none" });
  return (code) => {
    const name = names.of(code);
    if (!name) throw new Error(`No ${type} name for "${code}" in "${locale}"`);
    return name;
  };
}

/**
 * Every choice, sorted for this language. Call it on the server only: browsers
 * can word or sort names differently, which would break the page as it loads.
 */
export function namedOptions(type: NamedType, locale: string): Option[] {
  const codes = type === "region" ? COUNTRY_CODES : LANGUAGE_CODES;
  const nameOf = namesOf(type, locale);
  return sortByLabel(
    codes.map((value) => ({ value, label: nameOf(value) })),
    locale,
  );
}

export function sortByLabel(options: Option[], locale: string): Option[] {
  const { compare } = new Intl.Collator(locale);
  return options.toSorted((a, b) => compare(a.label, b.label));
}
