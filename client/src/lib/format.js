/*
 * Number and date formatting in English and Bangla, matching the design's -bn boards
 * (Bengali digits, "শুক্র ২৭ নভে", "২৭ নভে, ২০২৬", "নভেম্বর ২০২৬").
 */
const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
export const toBnDigits = (s) => String(s).replace(/\d/g, (d) => BN_DIGITS[d])
export const localize = (s, lang) => (lang === 'bn' ? toBnDigits(s) : String(s))

/* Round to at most `max` decimals, trimming trailing zeros: 0.720 → "0.72", 1.40 → "1.4". */
export function num(n, lang, max = 2) {
  const v = Number.isFinite(n) ? n : 0
  const s = String(Math.round(v * 10 ** max) / 10 ** max)
  return localize(s, lang)
}

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const EN_MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const BN_MONTHS = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলাই', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']
const BN_MONTHS_LONG = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']
const BN_DAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি']

const parts = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return { y, m: m - 1, d, dow: date.getUTCDay() }
}

/* "Fri 27 Nov" / "শুক্র ২৭ নভে" */
export function dayShort(iso, lang) {
  const p = parts(iso)
  return lang === 'bn' ? `${BN_DAYS[p.dow]} ${toBnDigits(p.d)} ${BN_MONTHS[p.m]}` : `${EN_DAYS[p.dow]} ${p.d} ${EN_MONTHS[p.m]}`
}

/* "27 Nov 2026" / "২৭ নভে, ২০২৬" */
export function dayLong(iso, lang) {
  const p = parts(iso)
  return lang === 'bn' ? `${toBnDigits(p.d)} ${BN_MONTHS[p.m]}, ${toBnDigits(p.y)}` : `${p.d} ${EN_MONTHS[p.m]} ${p.y}`
}

/* "27 Nov" / "২৭ নভে" (chart axis) */
export function dayAxis(iso, lang) {
  const p = parts(iso)
  return lang === 'bn' ? `${toBnDigits(p.d)} ${BN_MONTHS[p.m]}` : `${p.d} ${EN_MONTHS[p.m]}`
}

/* "2026-11" → "November 2026" / "নভেম্বর ২০২৬" */
export function monthLong(key, lang) {
  const [y, m] = key.split('-').map(Number)
  return lang === 'bn' ? `${BN_MONTHS_LONG[m - 1]} ${toBnDigits(y)}` : `${EN_MONTHS_LONG[m - 1]} ${y}`
}
