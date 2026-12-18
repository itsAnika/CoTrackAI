import mongoose from 'mongoose'

/* Collection: emission_factors — the source-referenced factor library used by the calculation engine. */
const emissionFactorSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true }, // e.g. "transport.bus"
    category: { type: String, required: true, enum: ['transport', 'electricity', 'food'] },
    activity: { type: String, required: true, trim: true }, // e.g. "bus", "grid", "beef"
    value: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, enum: ['km', 'kWh', 'meal'] }, // kg CO2e per <unit>
    country: { type: String, default: 'Bangladesh' },
    year: { type: Number, default: 2026 },
    source: { type: String, default: null }, // null = "Source to add"
    version: { type: String, default: 'v1-draft' },
    isActive: { type: Boolean, default: true },

    // Source metadata (Task 02). All optional: older documents without them keep working.
    estimate: { type: Boolean }, // true = not a verified source value (see status)
    status: { type: String, enum: ['verified', 'provisional', 'unsourced'] },
    scope: { type: String }, // bangladesh | regional-proxy | global-average | derived-estimate | method-rule | unsourced
    gasBasis: { type: String, enum: ['CO2', 'CO2e'] }, // CO2 = carbon dioxide only (CH4/N2O excluded)
    unitBasis: { type: String }, // e.g. "kg CO2 per passenger-km"
    publicationYear: { type: Number, default: undefined },
    dataYear: { type: Number, default: undefined },
    sourceUrl: { type: String, default: undefined },
    methodology: { type: String },
    assumptions: { type: [String], default: undefined },
    supersededBy: { type: String }, // set when a newer version of the same factor becomes active
    deactivatedAt: { type: Date },
  },
  { collection: 'emission_factors', timestamps: true },
)

emissionFactorSchema.index({ key: 1, version: 1 }, { unique: true })

export const EmissionFactor = mongoose.model('EmissionFactor', emissionFactorSchema)
