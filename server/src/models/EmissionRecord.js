import mongoose from 'mongoose'

/* Collection: emission_records — one calculated kg CO2e result per activity (calculation engine output). */
const emissionRecordSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    activityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', required: true },
    category: { type: String, required: true, enum: ['transport', 'electricity', 'food'] },
    type: { type: String, required: true },
    date: { type: Date, required: true },
    activityAmount: { type: Number, required: true }, // total km | kWh | meals used in the calculation
    kgCO2e: { type: Number, required: true, min: 0 },
    factor: {
      key: String,
      value: Number,
      unit: String,
      version: String,
    },
    calculatedAt: { type: Date, default: Date.now },
  },
  { collection: 'emission_records', timestamps: true },
)

emissionRecordSchema.index({ activityId: 1 }, { unique: true })
emissionRecordSchema.index({ userId: 1, date: -1 })

export const EmissionRecord = mongoose.model('EmissionRecord', emissionRecordSchema)
