/*
 * Emission factor dataset v2 (Round 2) — DATA ONLY.
 *
 * This is the v2 dataset exactly as the Round 2 migration applied it to Atlas (18 Dec 2026); keep it unchanged,
 * because the Round 2 scripts verify the database against it. The app's library is src/data/emissionFactors.js,
 * which reuses these values and replaces only metro (Task 02).
 *
 * Field meanings
 *   value            used by the calculation engine (full precision; the Factors page shows 4 decimals)
 *   unit             existing enum: km | kWh | meal
 *   country          geographic origin of the DATA: Bangladesh | India | Global
 *   year             publication year of the source (the existing Factors page needs a number; for method rules
 *                    and the unsourced placeholder it is the v2 dataset year, 2026 — see publicationYear: null)
 *   source           human-readable text shown in the Factors page "Source" column (includes scope + status)
 *   scope            bangladesh | regional-proxy | global-average | method-rule | unsourced
 *   status           verified | provisional | unsourced
 *   gasBasis         CO2  = carbon dioxide only (CH4 and N2O are EXCLUDED, so results are slightly understated)
 *                    CO2e = all greenhouse gases as CO2-equivalent (GWP100)
 *                    The app labels every total "kg CO₂e" (approved UI text, unchanged) — Option A approved by Alfi.
 *   unitBasis        exact basis of the number (per vehicle-km vs per passenger-km, per meal, per kWh)
 *   publicationYear  year the source was published (null if none)
 *   dataYear         year/period the underlying data describes (null if none)
 *   sourceUrl        where the value was read (null if none)
 *   methodology      how the value was derived
 *   assumptions      assumptions made by coTrack AI, NOT taken from the source
 */

const DATASET = 'v2'
const CO2_ONLY = 'CO2 only; CH4/N2O excluded.'

const INDIA_GHG = {
  country: 'India',
  year: 2015,
  scope: 'regional-proxy',
  status: 'verified',
  gasBasis: 'CO2',
  publicationYear: 2015,
  dataYear: 2015,
  sourceUrl: 'https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf',
}
const indiaSource = (detail) =>
  `India GHG Program (2015), India Specific Road Transport Emission Factors v1.0 — ${detail}. Regional proxy (not Bangladesh-specific). ${CO2_ONLY}`

const METHOD_RULE = {
  country: 'Bangladesh',
  year: 2026,
  value: 0,
  scope: 'method-rule',
  status: 'verified',
  gasBasis: 'CO2',
  unitBasis: 'kg CO2 per km travelled',
  publicationYear: null,
  dataYear: null,
  sourceUrl: null,
  methodology: 'Calculation rule: human-powered travel burns no fuel, so direct (tailpipe) emissions are zero. Vehicle manufacture and food energy are outside the system boundary.',
  assumptions: [],
}

/* Meal model shared by the four food factors (Poore & Nemecek 2018 per-kg values × assumed portions). */
const POORE = {
  url: 'https://ourworldindata.org/grapher/ghg-per-kg-poore',
  perKg: { rice: 4.45, otherVegetables: 0.53, beefHerd: 99.48, poultry: 9.87, fishFarmed: 13.63, otherPulses: 1.79 },
}
const MEAL_ASSUMPTIONS = [
  'ASSUMPTION (coTrack AI, not an official Bangladesh meal standard): one meal = 3 servings rice (3 × 30 g uncooked = 90 g) + 1 serving vegetables (150 g uncooked) + the meal\'s protein item.',
  'Serving sizes are from National Dietary Guidelines for Bangladesh 2025 (National Nutrition Services, with WHO and FAO), Annex 5 food exchange list (uncooked portion sizes). The guideline gives DAILY ranges only; servings per meal are assumptions.',
  'Fish/meat/poultry serving = 80 g ("2 pieces", Annex 5). Annex 4 describes 80 g as COOKED fish while Annex 5 lists it under uncooked portion size — raw vs cooked is unresolved; 80 g is used as-is.',
  'Per-kg values are global means (Poore & Nemecek 2018, via Our World in Data; data year ~2010; GWP100; system boundary from inputs to retail). Not Bangladesh-specific.',
]
const MEAL_BASE = 0.09 * POORE.perKg.rice + 0.15 * POORE.perKg.otherVegetables // 0.4005 + 0.0795 = 0.48
const meal = (grams, perKg) => Math.round((MEAL_BASE + (grams / 1000) * perKg) * 10000) / 10000

const FOOD = {
  country: 'Global',
  year: 2018,
  scope: 'global-average',
  gasBasis: 'CO2e',
  unitBasis: 'kg CO2e per meal (assumed portions)',
  publicationYear: 2018,
  dataYear: 2010,
  sourceUrl: POORE.url,
}

export const FACTORS_V2 = [
  // ── Electricity ────────────────────────────────────────────────────────────────────────────────
  {
    key: 'electricity.grid', category: 'electricity', activity: 'grid', value: 0.62, unit: 'kWh',
    country: 'Bangladesh', year: 2025,
    source: `Bangladesh Department of Environment (Article 6 DNA), Grid Emission Factor letter Ref. 22.02.0000.063.61.009.23-37, 23 Jan 2025 — 0.62 tCO2/MWh for FY2021-22. ${CO2_ONLY}`,
    scope: 'bangladesh', status: 'verified', gasBasis: 'CO2', unitBasis: 'kg CO2 per kWh consumed',
    publicationYear: 2025, dataYear: 2022,
    sourceUrl: 'https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-doe/2024/12/ea2411221c1f4ff49805bb7ac39c66fa.pdf',
    methodology: 'Official national grid emission factor (methodology per Bangladesh First Biennial Update Report to the UNFCCC, 2023). 1 tCO2/MWh = 1 kg CO2/kWh. Latest period given (FY2021-22).',
    assumptions: [],
  },

  // ── Transport ──────────────────────────────────────────────────────────────────────────────────
  { key: 'transport.walk', category: 'transport', activity: 'walk', unit: 'km', ...METHOD_RULE,
    source: `Method rule: walking burns no fuel (zero direct emissions). ${CO2_ONLY}` },
  { key: 'transport.cycle', category: 'transport', activity: 'cycle', unit: 'km', ...METHOD_RULE,
    source: `Method rule: cycling burns no fuel (zero direct emissions). ${CO2_ONLY}` },
  { key: 'transport.rickshaw', category: 'transport', activity: 'rickshaw', unit: 'km', ...METHOD_RULE,
    source: `Method rule: pedal rickshaw burns no fuel (zero direct emissions; battery e-rickshaws are not this activity). ${CO2_ONLY}` },
  {
    key: 'transport.cng', category: 'transport', activity: 'cng', value: 0.10768, unit: 'km', ...INDIA_GHG,
    source: indiaSource('CNG three-wheeler, §5.2'),
    unitBasis: 'kg CO2 per vehicle-km (whole vehicle attributed to the rider)',
    methodology: 'Fuel emission factor ÷ fuel efficiency: 2.692 kg CO2/kg CNG ÷ 25 km/kg = 0.10768 kg CO2/km.',
    assumptions: ['The whole vehicle\'s emissions are attributed to the user (hired ride); shared rides are overstated.'],
  },
  {
    key: 'transport.bus', category: 'transport', activity: 'bus', value: 0.015161, unit: 'km', ...INDIA_GHG,
    source: indiaSource('intracity bus, 0.015161 kg CO2 per passenger-km'),
    unitBasis: 'kg CO2 per passenger-km',
    methodology: 'Per-passenger factor from Indian State Transport Undertaking fleet data (fuel use ÷ passenger-km). Source says it does not apply to BRT or intercity buses.',
    assumptions: ['Indian city-bus occupancy is assumed to be representative of Bangladesh city buses.'],
  },
  {
    key: 'transport.motorbike', category: 'transport', activity: 'motorbike', value: 0.0319, unit: 'km', ...INDIA_GHG,
    source: indiaSource('motorcycle <125 cc, incl. 10% real-world uplift'),
    unitBasis: 'kg CO2 per vehicle-km',
    methodology: 'Two-wheeler table, motorcycle <125 cc: 0.0290 kg CO2/km; with the paper\'s 10% uplift factor = 0.0319.',
    assumptions: ['A typical commuter motorcycle is <125 cc.', 'The whole vehicle\'s emissions are attributed to the user.'],
  },
  {
    key: 'transport.car', category: 'transport', activity: 'car', value: 0.153, unit: 'km', ...INDIA_GHG,
    source: indiaSource('petrol sedan <1400–1600 cc, incl. 10% real-world uplift'),
    unitBasis: 'kg CO2 per vehicle-km',
    methodology: 'Passenger car table, gasoline sedan <1400 CC and <1600 CC: 0.142 kg CO2/km; with uplift = 0.153.',
    assumptions: ['A typical private car is a petrol sedan of 1400–1600 cc (CNG-converted cars are lower).', 'The whole vehicle\'s emissions are attributed to the user.'],
  },
  {
    key: 'transport.metro', category: 'transport', activity: 'metro', value: 0.02, unit: 'km',
    country: 'Bangladesh', year: 2026,
    source: 'UNSOURCED — provisional placeholder carried over from v1-draft. Not verified; replace when a Dhaka MRT per-passenger-km source is available.',
    scope: 'unsourced', status: 'unsourced', gasBasis: 'CO2e', unitBasis: 'kg per passenger-km (unverified)',
    publicationYear: null, dataYear: null, sourceUrl: null,
    methodology: 'None. Value copied unchanged from the v1-draft design placeholder so metro logging keeps working.',
    assumptions: ['UNSOURCED placeholder; gas basis unknown (recorded as CO2e only because the v1 library labelled it so).'],
  },

  // ── Food ───────────────────────────────────────────────────────────────────────────────────────
  {
    key: 'food.beef', category: 'food', activity: 'beef', value: meal(80, POORE.perKg.beefHerd), unit: 'meal', ...FOOD,
    source: 'PROVISIONAL — Poore & Nemecek (2018), Science 360:987, global average, beef (beef herd) 99.48 kg CO2e/kg; with ASSUMED Bangladesh meal portions (NDG Bangladesh 2025). Not Bangladesh-specific.',
    status: 'provisional',
    methodology: '0.4005 (rice 90 g × 4.45) + 0.0795 (vegetables 150 g × 0.53) + 7.9584 (beef 80 g × 99.48) = 8.4384 kg CO2e/meal.',
    assumptions: [
      ...MEAL_ASSUMPTIONS,
      'PROVISIONAL: Bangladeshi beef comes from fattened local or cross-bred dairy bulls (Mahbubul et al. 2025, Bangladesh J. Anim. Sci. 54(1):1-11, doi:10.3329/bjas.v54i1.80840); neither Poore category (beef herd / dairy herd) is a confirmed match. The higher beef-herd value is used as a conservative choice. Dairy-herd alternative: 3.144.',
      'Poore & Nemecek functional unit for meat (retail vs boneless weight) and herd definitions were not verified (supplementary material not accessible).',
    ],
  },
  {
    key: 'food.chicken', category: 'food', activity: 'chicken', value: meal(80, POORE.perKg.poultry), unit: 'meal', ...FOOD,
    source: 'PROVISIONAL — Poore & Nemecek (2018), global average, poultry meat 9.87 kg CO2e/kg; with ASSUMED Bangladesh meal portions (NDG Bangladesh 2025). Not Bangladesh-specific.',
    status: 'provisional',
    methodology: '0.48 (rice + vegetables) + 0.7896 (chicken 80 g × 9.87) = 1.2696 kg CO2e/meal.',
    assumptions: MEAL_ASSUMPTIONS,
  },
  {
    key: 'food.fish', category: 'food', activity: 'fish', value: meal(80, POORE.perKg.fishFarmed), unit: 'meal', ...FOOD,
    source: 'PROVISIONAL — Poore & Nemecek (2018), global average, fish (farmed) 13.63 kg CO2e/kg; with ASSUMED Bangladesh meal portions (NDG Bangladesh 2025). Not Bangladesh-specific.',
    status: 'provisional',
    methodology: '0.48 (rice + vegetables) + 1.0904 (farmed fish 80 g × 13.63) = 1.5704 kg CO2e/meal.',
    assumptions: [...MEAL_ASSUMPTIONS, 'Farmed fish is assumed (most fish eaten in Bangladesh is farmed).'],
  },
  {
    key: 'food.veg', category: 'food', activity: 'veg', value: meal(30, POORE.perKg.otherPulses), unit: 'meal', ...FOOD,
    source: 'PROVISIONAL — Poore & Nemecek (2018), global average, other pulses 1.79 kg CO2e/kg; with ASSUMED Bangladesh meal portions (NDG Bangladesh 2025). Not Bangladesh-specific.',
    status: 'provisional',
    methodology: '0.48 (rice + vegetables) + 0.0537 (pulses 30 g uncooked × 1.79) = 0.5337 kg CO2e/meal.',
    assumptions: [...MEAL_ASSUMPTIONS, 'A vegetarian meal\'s protein item is 1 serving of pulses (30 g uncooked, Annex 5).'],
  },
].map((f) => ({ ...f, version: DATASET }))

/* Values the meal methodology must produce (guards against an accidental edit of the per-kg inputs). */
export const EXPECTED_V2_VALUES = {
  'electricity.grid': 0.62,
  'transport.walk': 0, 'transport.cycle': 0, 'transport.rickshaw': 0,
  'transport.cng': 0.10768, 'transport.bus': 0.015161, 'transport.motorbike': 0.0319, 'transport.car': 0.153,
  'transport.metro': 0.02,
  'food.beef': 8.4384, 'food.chicken': 1.2696, 'food.fish': 1.5704, 'food.veg': 0.5337,
}
