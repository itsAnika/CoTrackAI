# ER diagram: coTrack AI (MongoDB, 10 collections)

Part of the [SRS](../SRS.md) (§6). GitHub draws the diagram below automatically; in VS Code open this file and press **Ctrl+Shift+V** to preview it.

The field names are the **real ones in the code** (`server/src/models/`), so they are camelCase (`userId`) rather than the playbook's snake_case (`user_id`). The four AI collections (`forecasts`, `anomalies`, `recommendations`, `simulation_runs`) already exist in Atlas but are still empty: their fields are the agreed design from Playbook §4 and will be confirmed when they are built (Weeks 4–6).

**How to read it**
- Each box is one **collection** (MongoDB's word for a table). Each line inside is a field: `type name key "note"`.
- **PK** = primary key: MongoDB gives every document a unique `_id`.
- **FK** = foreign key: a field that stores the `_id` of a document in another collection.
- **UK** = unique: no two documents may share this value (or this combination).
- The symbols at the ends of a line give the **cardinality**: `||` means exactly one, `o{` means zero or more. So `users ||--o{ activities` reads "one user has zero or more activities; each activity belongs to exactly one user".
- A **dashed** line means a looser link: no foreign key, the value is copied instead.

```mermaid
erDiagram
  users ||--o{ activities : "logs"
  users ||--o{ emission_records : "owns"
  users ||--o{ carbon_summaries : "has monthly totals"
  users ||--o{ monthly_goals : "sets"
  users ||--o{ forecasts : "receives"
  users ||--o{ anomalies : "receives"
  users ||--o{ recommendations : "receives"
  users ||--o{ simulation_runs : "runs"
  activities ||--|| emission_records : "is calculated into"
  emission_factors |o--o{ activities : "used for"
  emission_factors ||..o{ emission_records : "copied into"
  activities ||--o{ simulation_runs : "is compared in"

  users {
    ObjectId _id PK
    string name "2-80 characters"
    string email UK "lower-case"
    string passwordHash "bcrypt, never returned"
    object profile "division, householdSize, transportModes"
    date lastLoginAt
    date createdAt
    date updatedAt
  }

  emission_factors {
    ObjectId _id PK
    string key UK "e.g. transport.bus; unique with version"
    string version UK "e.g. v2"
    string category "transport, electricity, food"
    string activity "e.g. bus, grid, beef"
    number value "kg CO2e per unit"
    string unit "km, kWh, meal"
    string country
    number year
    string source
    string sourceUrl
    string status "verified, provisional, unsourced"
    string scope "e.g. regional-proxy"
    string gasBasis "CO2 or CO2e"
    bool isActive "the active version is used for new calculations"
  }

  activities {
    ObjectId _id PK
    ObjectId userId FK "to users"
    string category "transport, electricity, food"
    string type "mode, grid or meal"
    date date "calendar day"
    number quantity "km per trip, kWh or meals"
    string unit "km, kWh, meal"
    number trips "transport only, 1-20"
    object electricity "inputMode, billAmount, ratePerKwh, acHours, fanHours"
    number emissionKg "calculated result"
    ObjectId emissionFactorId FK "to emission_factors"
    date createdAt
    date updatedAt
  }

  emission_records {
    ObjectId _id PK
    ObjectId activityId FK,UK "to activities; one record per activity"
    ObjectId userId FK "to users"
    string category
    string type
    date date
    number activityAmount "km x trips, kWh or meals"
    number kgCO2e "activityAmount x factor value"
    object factor "copy: key, value, unit, version"
    date calculatedAt
  }

  carbon_summaries {
    ObjectId _id PK
    ObjectId userId FK,UK "to users; unique with period and periodKey"
    string period UK "month"
    string periodKey UK "e.g. 2026-12"
    date periodStart
    number totalKg
    object byCategory "transport, electricity, food kg"
    number activityCount
  }

  monthly_goals {
    ObjectId _id PK
    ObjectId user FK,UK "to users; unique with month"
    string month UK "YYYY-MM"
    string goalType "percent or kg_cap"
    number goalValue
    number baselineKg "last month's total"
  }

  forecasts {
    ObjectId _id PK
    ObjectId userId FK "to users"
    date targetWeekStart
    number predictedKg
    number baselineKg "next week = this week"
    string modelVersion
    date createdAt
  }

  anomalies {
    ObjectId _id PK
    ObjectId userId FK "to users"
    date weekStart
    string category
    number observedKg
    number expectedKg "mean + 2 x std rule"
    string explanation
    date createdAt
  }

  recommendations {
    ObjectId _id PK
    ObjectId userId FK "to users"
    string title
    string category
    number estSavingKg
    number rank
    string status "open or completed"
    date completedAt
  }

  simulation_runs {
    ObjectId _id PK
    ObjectId userId FK "to users"
    ObjectId activityId FK "to activities"
    string altType "the alternative, e.g. metro"
    number beforeKg
    number afterKg
    number savingKg
    date createdAt
  }
```

## The relationships in plain words

| Relationship | Cardinality | Field | What it means |
|---|---|---|---|
| users → activities | one-to-many | `activities.userId` | A user logs many activities; each activity belongs to one user. |
| users → emission_records | one-to-many | `emission_records.userId` | Stored again on the record so totals can be summed per user quickly. |
| users → carbon_summaries | one-to-many | `carbon_summaries.userId` | One summary per user per month (unique together). |
| users → monthly_goals | one-to-many | `monthly_goals.user` | One goal per user per month (unique together). Note: this collection names the field `user`, not `userId`. |
| users → forecasts, anomalies, recommendations, simulation_runs | one-to-many | `userId` | Each AI result belongs to one user. |
| activities → emission_records | **one-to-one** | `emission_records.activityId` (unique) | Every activity has exactly one calculated record. Editing the activity recalculates it; deleting the activity deletes it. |
| emission_factors → activities | one-to-many (optional) | `activities.emissionFactorId` | The factor version used when the activity was last calculated. |
| emission_factors → emission_records | copied, not linked | `emission_records.factor` | The record keeps a **copy** of the factor's key, value, unit and version, so an old result still shows exactly how it was calculated after a factor is updated. |
| activities → simulation_runs | one-to-many | `simulation_runs.activityId` | A what-if run compares one real activity with an alternative. The activity itself is never changed. |

## Why every collection has a `userId` (except one)
coTrack AI is a personal tracker: almost all data belongs to one person. Storing the owner's `_id` in every document lets the server add `userId = <signed-in user>` to **every** query, so one user can never read or change another user's data (SRS NFR-02). `emission_factors` is the only shared collection: the same factor library is used by everyone, so it has no owner.

## Differences from Playbook §4
| Playbook | Code (used here) |
|---|---|
| snake_case fields (`user_id`, `activity_date`, `subtype`, `kg_co2e`) | camelCase fields (`userId`, `date`, `type`, `kgCO2e`) |
| `emission_records.factor_id` | `activities.emissionFactorId` + a factor **copy** in the record |
| Weekly `carbon_summaries` (`week_start`) | **Monthly** summaries (`period`, `periodKey`) |
| `users.city`, `users.onboarded` | `users.profile.division`; no onboarded flag |
| `simulation_runs.alt_subtype` | `altType` (planned, to match `activities.type`) |
