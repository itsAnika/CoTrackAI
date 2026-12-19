/*
 * The emission factor library the app uses (Task 02: reconciled Bangladesh dataset).
 *
 * How it was built (full reasoning: docs/emission_factors_bd.md):
 *   - 12 factors are kept exactly as in dataset v2 (src/data/factorsV2.js), which is already live in Atlas.
 *     Asma's research (UK 2026 / Ember / Poore) was checked against the original sources and compared factor by
 *     factor; it did not give stronger evidence for Bangladesh than the v2 values for these 12.
 *   - 1 factor is updated: metro. v2 had an UNSOURCED placeholder (0.02). It is replaced by a derived ESTIMATE
 *     (version "v2.1") using the method from Asma's research, recalculated so both sides are CO2-only and the
 *     grid is the same official Bangladesh grid factor the app uses for electricity.
 *
 * Each factor keeps its own version: a factor is only re-versioned when its value changes.
 * The docs copy (docs/data/emission_factors_bd.json) and the fake API (client/src/api/mock.js) are generated
 * from / checked against this file: `node scripts/task02/factorData.js --check`.
 */
import { FACTORS_V2 } from './factorsV2.js'

/* Metro (v2.1) — every input below was read in the original source file. */
const UK_LIGHT_RAIL_CO2 = 0.02093 // kg CO2 per passenger-km: CO2 part of UK "Light rail and tram" (0.02121 kg CO2e), DESNZ 2026 flat file
const UK_GRID_CO2 = 0.12943 // kg CO2 per kWh: CO2 part of UK "Electricity generated" (0.13096 kg CO2e), DESNZ 2026 flat file
const BD_GRID_CO2 = 0.62 // kg CO2 per kWh: Bangladesh DoE grid emission factor (same value as electricity.grid)
const METRO_VALUE = Math.round(UK_LIGHT_RAIL_CO2 * (BD_GRID_CO2 / UK_GRID_CO2) * 10000) / 10000 // = 0.1003

const METRO_V21 = {
  key: 'transport.metro', category: 'transport', activity: 'metro', value: METRO_VALUE, unit: 'km',
  country: 'UK / Bangladesh', year: 2026,
  source: 'PROVISIONAL ESTIMATE — UK Government GHG Conversion Factors 2026 (DESNZ), light rail and tram, scaled from the UK grid to the Bangladesh grid (DoE 0.62). No Dhaka MRT per-passenger-km figure has been published. CO2 only; CH4/N2O excluded.',
  scope: 'derived-estimate', status: 'provisional', gasBasis: 'CO2', unitBasis: 'kg CO2 per passenger-km',
  publicationYear: 2026, dataYear: null,
  sourceUrl: 'https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026',
  methodology: `Dhaka MRT runs on grid electricity, so the UK light-rail factor is scaled by the ratio of the two grids: ${UK_LIGHT_RAIL_CO2} × (${BD_GRID_CO2} ÷ ${UK_GRID_CO2}) = ${METRO_VALUE} kg CO2 per passenger-km. Same method as Asma's estimate (0.113), but CO2 is used on both sides and the official Bangladesh grid factor replaces Ember's lifecycle value, so like is compared with like.`,
  assumptions: [
    'Dhaka MRT is assumed to use as much electricity per passenger-km as an average UK light-rail/tram system. Dhaka trains usually carry far more passengers, so the real value is probably LOWER.',
    'Both grid factors are per kWh generated; the UK inputs are the CO2 components of the DESNZ 2026 factors.',
    'Replace with a Dhaka-specific value when DMTCL energy use and passenger-km are published.',
  ],
  version: 'v2.1',
}

/*
 * Text correction (value unchanged): the India GHG Program paper applies an 8% uplift to cars (10% only to
 * two-wheelers). Its table gives sedan <1400/<1600 cc petrol: 0.142 → 0.153 kg CO2/km, so the value 0.153 is right
 * but the v2 note said "10%". The v2 car document in Atlas was corrected the same way on 19 Dec 2026 (text only;
 * the old text is kept in its task02TextFix field) — scripts/task02/fixCarNote.js.
 */
const CAR_SOURCE = 'India GHG Program (2015), India Specific Road Transport Emission Factors v1.0 — petrol sedan <1400–1600 cc, incl. 8% real-world uplift. Regional proxy (not Bangladesh-specific). CO2 only; CH4/N2O excluded.'

export const EMISSION_FACTORS = FACTORS_V2.map((f) => {
  if (f.key === 'transport.metro') return METRO_V21
  if (f.key === 'transport.car') return { ...f, source: CAR_SOURCE }
  return f
})

/* The value every factor must have (guards against an accidental edit). */
export const EXPECTED_VALUES = {
  'electricity.grid': 0.62,
  'transport.walk': 0, 'transport.cycle': 0, 'transport.rickshaw': 0,
  'transport.cng': 0.10768, 'transport.bus': 0.015161, 'transport.motorbike': 0.0319, 'transport.car': 0.153,
  'transport.metro': 0.1003,
  'food.beef': 8.4384, 'food.chicken': 1.2696, 'food.fish': 1.5704, 'food.veg': 0.5337,
}
