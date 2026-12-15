# Bangladesh Emission Factors (coTrack AI)

Last updated: 2026-12-15 · Researched by: Asma

These are the 13 factors the app uses (the same options as `FACTORS` in `client/src/api/mock.js`).
The app calculates **kg CO₂e = quantity × kg CO₂e per unit**. The same rows, in machine-readable form, are in `docs/data/emission_factors_bd.json`.

## The table

| category | subtype | kg CO₂e per unit | unit | source link | year | notes |
|---|---|---|---|---|---|---|
| transport | walk | 0 | km | – | – | Human-powered: no direct emissions. |
| transport | cycle | 0 | km | – | – | Human-powered: no direct emissions. |
| transport | rickshaw | 0 | km | – | – | Cycle-rickshaw, pedalled by the driver: no direct emissions. |
| transport | metro | 0.113 | km | [UK GHG conversion factors 2026](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) + [Ember via Our World in Data](https://ourworldindata.org/grapher/carbon-intensity-electricity?tab=chart&country=BGD) | 2026 | **ESTIMATE.** UK light rail factor scaled to the Bangladesh grid (see Conversion 2). Per passenger. |
| transport | bus | 0.102 | km | [UK GHG conversion factors 2026](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) | 2026 | UK "Average local bus" = 0.10151 kg CO₂e per passenger-km, used as a proxy. Per passenger. |
| transport | cng | 0.114 | km | [UK GHG conversion factors 2026](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) | 2026 | **ESTIMATE.** No Bangladesh per-km factor for CNG auto-rickshaws was found. The UK average motorbike value (0.11367 kg/km) is used as a proxy for a small-engine 3-wheeler. Per vehicle. |
| transport | motorbike | 0.114 | km | [UK GHG conversion factors 2026](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) | 2026 | UK "Motorbike, Average" = 0.11367 kg CO₂e per km. Per vehicle. |
| transport | car | 0.166 | km | [UK GHG conversion factors 2026](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) | 2026 | UK "Average car, unknown fuel" = 0.16591 kg CO₂e per km. Per vehicle. |
| electricity | grid | 0.696 | kWh | [Ember via Our World in Data](https://ourworldindata.org/grapher/carbon-intensity-electricity?tab=chart&country=BGD) | 2025 | Bangladesh = 696.13 g CO₂e per kWh generated (see Conversion 1). |
| food | veg | 0.588 | meal | [Poore & Nemecek via Our World in Data](https://ourworldindata.org/grapher/ghg-per-kg-poore) | 2018 | **ESTIMATE** (portion sizes assumed). Rice + dal + vegetables (see Conversion 3). |
| food | fish | 1.808 | meal | [Poore & Nemecek via Our World in Data](https://ourworldindata.org/grapher/ghg-per-kg-poore) | 2018 | **ESTIMATE** (portion sizes assumed). Rice + farmed fish (see Conversion 3). |
| food | chicken | 1.432 | meal | [Poore & Nemecek via Our World in Data](https://ourworldindata.org/grapher/ghg-per-kg-poore) | 2018 | **ESTIMATE** (portion sizes assumed). Rice + poultry meat (see Conversion 3). |
| food | beef | 10.393 | meal | [Poore & Nemecek via Our World in Data](https://ourworldindata.org/grapher/ghg-per-kg-poore) | 2018 | **ESTIMATE** (portion sizes assumed). Rice + beef from a beef herd (see Conversion 3). |

## Conversions

### 1. Electricity: grams to kilograms
Ember gives Bangladesh's 2025 grid as **696.13 g CO₂e per kWh**.
There are 1000 g in 1 kg, so 696.13 ÷ 1000 = **0.696 kg CO₂e per kWh**.
Example: 150 kWh in a month × 0.696 = 104.4 kg CO₂e.

### 2. Metro (ESTIMATE): UK light rail scaled to the Bangladesh grid
Dhaka's MRT runs on electricity. No published per-passenger-km figure for it was found, so we estimate one:
- UK "Light rail and tram" = 0.02121 kg CO₂e per passenger-km (UK 2026 factors). It runs on UK electricity.
- UK electricity = 0.13096 kg CO₂e per kWh (UK 2026 factors, "Electricity generated").
- Bangladesh electricity = 0.69613 kg CO₂e per kWh (Conversion 1). That is 0.69613 ÷ 0.13096 = **5.32 times dirtier** than UK electricity.
- So: 0.02121 × 5.32 = **0.113 kg CO₂e per passenger-km**.

This is probably **too high**. Dhaka metro trains are much fuller than UK trams, and more passengers share the same electricity. A Dhaka-specific figure should replace this when one is published.

### 3. Food: per kg of food to per meal
Our World in Data gives each food's emissions **per kg of food** (Poore & Nemecek 2018, global averages). One meal = a portion of each part, in kg, × its per-kg value.

| food (Our World in Data name) | kg CO₂e per kg |
|---|---|
| Rice | 4.45 |
| Other Pulses (dal) | 1.79 |
| Other Vegetables | 0.53 |
| Fish (farmed) | 13.63 |
| Poultry Meat | 9.87 |
| Beef (beef herd) | 99.48 |

**Assumed meal (ESTIMATE):** every meal has 100 g (0.1 kg) of uncooked rice, plus:

| meal | rice | plus | total kg CO₂e |
|---|---|---|---|
| veg | 0.1 × 4.45 = 0.445 | 50 g dal: 0.05 × 1.79 = 0.0895, and 100 g vegetables: 0.1 × 0.53 = 0.053 | **0.588** |
| fish | 0.445 | 100 g fish: 0.1 × 13.63 = 1.363 | **1.808** |
| chicken | 0.445 | 100 g chicken: 0.1 × 9.87 = 0.987 | **1.432** |
| beef | 0.445 | 100 g beef: 0.1 × 99.48 = 9.948 | **10.393** |

The per-kg values are from the source. The portion sizes are our assumption.

## Assumptions and limits
- **Walk, cycle and rickshaw are 0.** They have no engine, so they burn no fuel. We count only the fuel or electricity a trip uses, not the food the rider eats or the making of the vehicle.
- **Transport uses UK values as a proxy.** No official Bangladesh per-km factors were found. Bangladeshi buses usually carry more people than UK buses, so the real per-passenger value is probably lower.
- **Per passenger or per vehicle.** Bus and metro are **per passenger** (shared). CNG, motorbike and car are **per vehicle**: if 3 friends share a CNG, the trip's emissions are shared too, but the app counts the whole trip for the person who logs it.
- **Electricity** is per kWh **generated**. Some power is lost in the wires on the way to homes, so the true value per kWh used at home is a little higher.
- **Food values are global averages.** Bangladeshi beef, fish and rice may differ. Fish uses "farmed" because most fish eaten in Bangladesh is farmed.
- **The app's old placeholder values** (in `client/src/api/mock.js`) were different. They will be replaced with these when the server loads `docs/data/emission_factors_bd.json`.

## Link check (Asma)
Open each link and check you can see the number:
- [x] Ember / Our World in Data: Bangladesh, 2025, 696.13 g per kWh
- [x] UK 2026 factors: open the "flat file" spreadsheet, search for "Average local bus" (0.10151), "Motorbike" (0.11367), "Average car" + "Unknown" (0.16591), "Light rail and tram" (0.02121) and "Electricity: UK" (0.13096)
- [x] Poore & Nemecek / Our World in Data: Rice 4.45, Other Pulses 1.79, Other Vegetables 0.53, Fish (farmed) 13.63, Poultry Meat 9.87, Beef (beef herd) 99.48
