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
  },
  { collection: 'emission_factors', timestamps: true },
)

emissionFactorSchema.index({ key: 1, version: 1 }, { unique: true })

export const EmissionFactor = mongoose.model('EmissionFactor', emissionFactorSchema)
