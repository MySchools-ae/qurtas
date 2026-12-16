import type { Lang } from "./i18n";

/** ISO country → international dialling code, kept compact; names come from the browser's own locale data. */
const RAW =
  "AE:971,SA:966,QA:974,KW:965,BH:973,OM:968,EG:20,JO:962,IQ:964,SY:963,LB:961,PS:970,YE:967,LY:218,TN:216,DZ:213,MA:212,SD:249,MR:222,SO:252,DJ:253,KM:269," +
  "US:1,CA:1,AG:1,AI:1,AS:1,BB:1,BM:1,BS:1,DM:1,DO:1,GD:1,GU:1,JM:1,KN:1,KY:1,LC:1,MP:1,MS:1,PR:1,SX:1,TC:1,TT:1,VC:1,VG:1,VI:1,RU:7,KZ:7,ZA:27,GR:30,NL:31,BE:32,FR:33,ES:34,HU:36,IT:39,VA:39,RO:40,CH:41,AT:43,GB:44,GG:44,IM:44,JE:44,DK:45,SE:46,NO:47,PL:48,DE:49,PE:51,MX:52,CU:53,AR:54,BR:55,CL:56,CO:57,VE:58,MY:60,AU:61,ID:62,PH:63,NZ:64,SG:65,TH:66,JP:81,KR:82,VN:84,CN:86,TR:90,IN:91,PK:92,AF:93,LK:94,MM:95,IR:98,SS:211,GM:220,SN:221,ML:223,GN:224,CI:225,BF:226,NE:227,TG:228,BJ:229,MU:230,LR:231,SL:232,GH:233,NG:234,TD:235,CF:236,CM:237,CV:238,ST:239,GQ:240,GA:241,CG:242,CD:243,AO:244,GW:245,SC:248,RW:250,ET:251,KE:254,TZ:255,UG:256,BI:257,MZ:258,ZM:260,MG:261,RE:262,ZW:263,NA:264,MW:265,LS:266,BW:267,SZ:268,ER:291,AW:297,FO:298,GL:299,GI:350,PT:351,LU:352,IE:353,IS:354,AL:355,MT:356,CY:357,FI:358,BG:359,LT:370,LV:371,EE:372,MD:373,AM:374,BY:375,AD:376,MC:377,SM:378,UA:380,RS:381,ME:382,XK:383,HR:385,SI:386,BA:387,MK:389,CZ:420,SK:421,LI:423,FK:500,BZ:501,GT:502,SV:503,HN:504,NI:505,CR:506,PA:507,HT:509,GP:590,BO:591,GY:592,EC:593,GF:594,PY:595,MQ:596,SR:597,UY:598,CW:599,TL:670,BN:673,NR:674,PG:675,TO:676,SB:677,VU:678,FJ:679,PW:680,CK:682,WS:685,KI:686,NC:687,TV:688,PF:689,FM:691,MH:692,KP:850,HK:852,MO:853,KH:855,LA:856,BD:880,TW:886,MV:960,BT:975,MN:976,NP:977,TJ:992,TM:993,AZ:994,GE:995,KG:996,UZ:998";

export type DialCountry = { iso: string; dial: string; name: string };
export const DEFAULT_DIAL_ISO = "AE";

const PAIRS = RAW.split(",").map((pair) => {
  const [iso = "", dial = ""] = pair.split(":");
  return { iso, dial };
});

/** Countries with their names in the interface language, sorted by that name. */
export function dialCountries(lang: Lang): DialCountry[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([lang], { type: "region" });
  } catch {
    names = null;
  }
  return PAIRS.map(({ iso, dial }) => ({ iso, dial, name: names?.of(iso) ?? iso })).sort((a, b) =>
    a.name.localeCompare(b.name, lang),
  );
}

export function dialCodeFor(iso: string) {
  return PAIRS.find((pair) => pair.iso === iso)?.dial ?? "";
}

export const flagUrl = (iso: string) => `https://flagcdn.com/w40/${iso.toLowerCase()}.png`;

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
/** Keeps digits only and accepts Arabic-Indic numerals. */
export function phoneDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/\D/g, "");
}

/** Membership numbers start with three digits: a shorter country code is padded with zeros (20 → 200). */
export function memberNoPrefix(dial: string) {
  return phoneDigits(dial).padEnd(3, "0").slice(0, 3);
}

/**
 * Membership numbers to try in order; mirrors member_no_from_phone in the database.
 * The first is the country prefix plus the last four phone digits; each next one drops
 * the last digit and takes the four before it (digits 3–6 of a seven-digit phone).
 */
export function memberNoCandidates(dial: string, phone: string): string[] {
  const digits = phoneDigits(phone);
  const prefix = memberNoPrefix(dial);
  if (!phoneDigits(dial) || digits.length < 4 || digits.length > 15) return [];
  const out: string[] = [];
  for (let end = digits.length; end >= 4; end -= 1) out.push(prefix + digits.slice(end - 4, end));
  return out;
}

/** First candidate not already used by another member. */
export function memberNoFor(dial: string, phone: string, taken: ReadonlySet<string>) {
  return memberNoCandidates(dial, phone).find((no) => !taken.has(no)) ?? null;
}

/** Every member must have a phone number: at least four digits, whatever spacing or symbols surround them. */
export function hasPhone(value: string) {
  const n = phoneDigits(value).length;
  return n >= 4 && n <= 15;
}
