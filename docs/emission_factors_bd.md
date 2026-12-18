# Bangladesh Emission Factors (coTrack AI)

Last updated: 2026-12-19 · First research: Asma (15 Dec 2026) · v2 research and Task 02 reconciliation: Alfi

These are the 13 factors the app uses. The app calculates **kg = quantity × factor** (transport: km per trip × trips × factor).

**One source of truth:** `server/src/data/emissionFactors.js`. Two copies are generated from it and checked by
`node scripts/task02/factorData.js --check` (run in `server/`):
- `docs/data/emission_factors_bd.json`: the same rows for people and for `ml-service/` (keeps the original columns `subtype`, `kg_co2e_per_unit`, `unit`, `source`, `year`, `estimate`, plus the source details);
- `client/src/api/mock.js`: the fake API shows the same numbers and sources as the real server.

## The final table

| category | subtype | value | unit basis | status | gas | data from | source | version |
|---|---|---|---|---|---|---|---|---|
| transport | walk | 0 | per km | verified | CO2 | method rule | no fuel burned | v2 |
| transport | cycle | 0 | per km | verified | CO2 | method rule | no fuel burned | v2 |
| transport | rickshaw | 0 | per km | verified | CO2 | method rule | pedal rickshaw, no fuel burned | v2 |
| transport | metro | 0.1003 | per passenger-km | **provisional** (estimate) | CO2 | UK, scaled to Bangladesh grid | [UK GHG conversion factors 2026](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) + Bangladesh DoE grid | **v2.1** |
| transport | bus | 0.015161 | per passenger-km | verified | CO2 | India (regional proxy) | [India GHG Program 2015](https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf) | v2 |
| transport | cng | 0.10768 | per vehicle-km | verified | CO2 | India (regional proxy) | India GHG Program 2015 | v2 |
| transport | motorbike | 0.0319 | per vehicle-km | verified | CO2 | India (regional proxy) | India GHG Program 2015 | v2 |
| transport | car | 0.153 | per vehicle-km | verified | CO2 | India (regional proxy) | India GHG Program 2015 | v2 |
| electricity | grid | 0.62 | per kWh | verified | CO2 | **Bangladesh** | [Bangladesh Dept. of Environment grid emission factor letter, 2025](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-doe/2024/12/ea2411221c1f4ff49805bb7ac39c66fa.pdf) | v2 |
| food | veg | 0.5337 | per meal | **provisional** | CO2e | global average | [Poore & Nemecek 2018 via Our World in Data](https://ourworldindata.org/grapher/ghg-per-kg-poore) | v2 |
| food | fish | 1.5704 | per meal | **provisional** | CO2e | global average | Poore & Nemecek 2018 | v2 |
| food | chicken | 1.2696 | per meal | **provisional** | CO2e | global average | Poore & Nemecek 2018 | v2 |
| food | beef | 8.4384 | per meal | **provisional** | CO2e | global average | Poore & Nemecek 2018 | v2 |

**Count:** 8 verified, 5 provisional, 0 unsourced.

**What the status means:**
- **verified:** the number was read in the original source document, or it is a calculation rule (no fuel burned means 0).
  "Verified" is about the number, not about Bangladesh: the "data from" column says how well it fits Bangladesh.
- **provisional:** the inputs are real, but the factor also depends on our own assumptions (portion sizes, or a
  scaling method). The API returns `estimate: true` for these.
- **unsourced:** no source at all. None are left: metro's old placeholder (0.02) was the only one.

## How the two datasets were reconciled

There were two researched datasets:
- **Asma's** (15 Dec 2026): UK government 2026 factors, Ember via Our World in Data, Poore & Nemecek.
- **Alfi's v2** (18 Dec 2026): Bangladesh Department of Environment, India GHG Program, Poore & Nemecek with Bangladesh dietary-guideline portions. v2 is already live in the shared Atlas database.

Rule used: keep the existing (v2) value unless the research gives clearly better evidence for Bangladesh.

| factor | v2 | Asma | final | why |
|---|---|---|---|---|
| walk, cycle, rickshaw | 0 | 0 | **0** | Both agree. |
| bus | 0.015161 | 0.102 (UK average local bus) | **0.015161** | Both numbers are right in their own sources. The India value comes from South Asian city-bus fleets and occupancy. UK local buses carry far fewer passengers per km, which is why they are 6.7× higher; Asma's notes also say the Bangladesh value is "probably lower". |
| cng | 0.10768 | 0.114 (UK *motorbike* as a stand-in) | **0.10768** | The India value is for the actual vehicle, a CNG three-wheeler. |
| motorbike | 0.0319 | 0.114 (UK average motorbike) | **0.0319** | The India value is for motorcycles under 125 cc, typical of Bangladesh commuting. The UK average includes much larger bikes. |
| car | 0.153 | 0.166 (UK average car) | **0.153** | Close. Keeping India means all motor transport comes from one regional source with one method. |
| metro | 0.02 (**unsourced**) | 0.113 (estimate) | **0.1003** (estimate) | Asma's method replaces an unsourced placeholder; it is the only change of value. Recalculated so both sides use the same measure: see Conversion 2. |
| grid | 0.62 (Bangladesh DoE, CO2) | 0.696 (Ember 2025, lifecycle CO2e) | **0.62** | Both are real. They measure different things (next section). 0.62 is the official Bangladesh government factor and uses the same measure as the transport factors. Ember's 0.696 is the documented alternative. |
| veg, fish, chicken, beef | 0.5337 / 1.5704 / 1.2696 / 8.4384 | 0.588 / 1.808 / 1.432 / 10.393 | **v2 values** | Both use the **same** six per-kg numbers. Only the assumed portions differ. v2's portions come from the National Dietary Guidelines for Bangladesh 2025. Asma's meat and fish meals had no vegetables, while her veg meal did. All four stay provisional. |

## Source checks (who checked what)

| source | what was checked | result |
|---|---|---|
| UK DESNZ GHG conversion factors 2026, flat file v1.2 (published 11 Jun 2026, revised 31 Jul 2026) | The spreadsheet rows themselves: "Average local bus" (ID 25_314_3145_11_1), "Motorbike, Average" (4_302_3080_4_1), "Average car, Unknown" (4_301_3074_4_1), "Light rail and tram" (25_315_3149_11_1), "Electricity: UK, generated" (7_400_4000_5_1) | All 5 of Asma's numbers are exact: 0.10151, 0.11367, 0.16591, 0.02121, 0.13096 kg CO2e. They are direct emissions (well-to-tank is listed separately), and the publication says they are for **UK** activities. |
| Ember via Our World in Data | The chart's data file for Bangladesh, and Ember's methodology (v1.6) | Bangladesh 2025 = 696.13 (2024: 695.7; 2022: 676.48). Ember: "full lifecycle emissions including upstream methane, supply chain and manufacturing emissions … CO2 equivalent over a 100-year timescale", per kWh generated. |
| Bangladesh Department of Environment, grid emission factor letter (23 Jan 2025) | Read in Round 2 | 0.62 tCO2/MWh for FY2021-22 = 0.62 kg CO2/kWh. |
| India GHG Program (2015), road transport paper | The tables, re-read for Task 02 | Bus 0.015161 per passenger-km; motorcycle <125 cc 0.0290 → **0.0319** with its 10% uplift; petrol sedan <1400/<1600 cc 0.142 → **0.153** with its **8%** uplift for cars; CNG three-wheeler 2.692 kg CO2/kg ÷ 25 km/kg = 0.10768. |
| Poore & Nemecek (2018), per kg via Our World in Data | Read in Round 2; Asma lists the same numbers | Rice 4.45, other vegetables 0.53, other pulses 1.79, poultry 9.87, farmed fish 13.63, beef (beef herd) 99.48 kg CO2e per kg. |
| Dhaka MRT (DMTCL) energy use per passenger-km | Searched for Task 02 | **Not published** (and one candidate study could not be opened). This is why metro stays an estimate. |

## Conversions

### 1. Electricity
0.62 tonnes CO2 per MWh = 0.62 kg CO2 per kWh (1 t = 1000 kg, 1 MWh = 1000 kWh).
Example: 150 kWh × 0.62 = 93 kg.

### 2. Metro (ESTIMATE)
Dhaka MRT runs on grid electricity, and no Dhaka figure per passenger-km is published. So the UK light-rail factor is scaled by how much dirtier the Bangladesh grid is than the UK grid. To compare like with like, both sides are **CO2 only** and both grids are per kWh generated:
- UK light rail and tram: 0.02093 kg CO2 per passenger-km (the CO2 part of 0.02121 kg CO2e)
- UK grid: 0.12943 kg CO2 per kWh (the CO2 part of 0.13096)
- Bangladesh grid: 0.62 kg CO2 per kWh (the app's grid factor)
- Calculation: 0.02093 × (0.62 ÷ 0.12943) = 0.02093 × 4.790 = **0.1003 kg CO2 per passenger-km**

Asma's 0.113 used the same method, but divided Ember's *lifecycle* Bangladesh value by the UK's *direct* value. That mixes two measures and makes the ratio too big.
Both estimates are probably **too high**: Dhaka trains are usually much fuller than UK trams, so the same electricity is shared by more passengers.

### 3. Food: per kg of food → per meal
Our World in Data gives each food per **kg of food** (Poore & Nemecek 2018, global averages). A meal is the sum of its parts.

**Assumed meal (not an official standard):** the portions are from the National Dietary Guidelines for Bangladesh 2025, Annex 5 (uncooked portion sizes). The guideline gives daily servings only, so the number of servings per meal is our assumption.
- every meal: rice 90 g (3 servings) = 0.09 × 4.45 = 0.4005, plus vegetables 150 g = 0.15 × 0.53 = 0.0795, giving a **base of 0.48**
- plus the meal's protein: 80 g fish, chicken or beef (one serving, "2 pieces"), or 30 g pulses (dal) for a veg meal

| meal | base | plus | total kg CO2e |
|---|---|---|---|
| veg | 0.48 | 30 g dal: 0.03 × 1.79 = 0.0537 | **0.5337** |
| fish | 0.48 | 80 g farmed fish: 0.08 × 13.63 = 1.0904 | **1.5704** |
| chicken | 0.48 | 80 g chicken: 0.08 × 9.87 = 0.7896 | **1.2696** |
| beef | 0.48 | 80 g beef (beef herd): 0.08 × 99.48 = 7.9584 | **8.4384** |

Beef uses the beef-herd value. With dairy-herd beef (33.30 kg CO2e per kg) the beef meal would be 3.144. The beef-herd value is kept, as approved, and the factor stays provisional.

## CO2 or CO2e?
- **CO2 only** (CH4 and N2O are left out, so results are slightly low): grid, all transport. The sources give CO2. For UK light rail the CO2 part is 99% of the total.
- **CO2e** (all greenhouse gases): the four meals. For food, methane is a large part, so CO2e is the right measure.

Each factor stores `gasBasis`. The app adds the categories together, and every total keeps its "kg CO₂e" label.
For a fully lifecycle-based app, *every* factor would have to change to lifecycle values together (grid to Ember's 0.696, and transport fuels including their production). Changing only one of them would mix measures.

## Assumptions and limits
- **Transport uses Indian values as the closest regional proxy.** They are from 2015, and no official Bangladesh per-km factors were found.
- **Per passenger or per vehicle.** Bus and metro are per passenger (shared). CNG, motorbike and car are **per vehicle**: if 3 friends share a CNG, the app still counts the whole trip for the person who logs it.
- **Electricity** is the FY2021-22 national factor (the newest one the Department of Environment publishes). Losses in the wires are not included.
- **Food values are global averages** with assumed Bangladesh portions. Farmed fish is used because most fish eaten in Bangladesh is farmed.

## In the database (for whoever runs the server)
- Each factor has a `version`. A factor gets a new version only when its value changes, so this dataset is 12 × `v2` plus metro `v2.1`. Old versions are never deleted: they are marked `isActive: false` with `supersededBy`.
- **New database:** the server inserts all 13 factors when it starts, or run `npm run seed:factors` in `server/`.
- **Existing database with saved activities:** the server never switches a factor on its own; it prints a warning. `npm run seed:factors` switches a factor only if no saved result uses the older version. Otherwise, use the migration, which recalculates the saved results:
  1. `node scripts/round2/backup.js`
  2. `node scripts/task02/migrateFactors.js plan`
  3. `… apply --backup <folder> --plan <file>`
  4. `… verify --plan <file>`

  (`rollback` exists for a failed check.)
- **Shared Atlas database:**
  - v2 has been live since 18 Dec 2026.
  - On 19 Dec 2026 metro was migrated to v2.1, with approval: backup → plan → apply → 21/21 checks passed. 4 saved metro trips were recalculated, and their old results are kept in their history.
  - The v2 car document's note was also corrected from "10% uplift" to "8% uplift" (text only, value still 0.153; `scripts/task02/fixCarNote.js`).
  - The active library in Atlas is now exactly this table.
