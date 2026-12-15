import mongoose from 'mongoose'

export const CATEGORIES = ['transport', 'electricity', 'food']
export const TYPES = {
  transport: ['walk', 'rickshaw', 'cng', 'bus', 'metro', 'motorbike', 'car', 'cycle'],
  electricity: ['grid'],
  food: ['beef', 'chicken', 'fish', 'veg'],
}
export const UNITS = { transport: 'km', electricity: 'kWh', food: 'meal' }

/* Collection: activities — what the user recorded. */
const activitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, required: true, enum: CATEGORIES },
    type: { type: String, required: true }, // transport mode, "grid", or meal category
    date: { type: Date, required: true }, // calendar day (stored as UTC midnight)
    quantity: { type: Number, required: true, min: 0 }, // km per trip | kWh | meals
    unit: { type: String, required: true, enum: ['km', 'kWh', 'meal'] },
    trips: { type: Number, min: 1, max: 20, default: 1 }, // transport only
    electricity: {
      inputMode: { type: String, enum: ['kwh', 'bill', null], default: null },
      billAmount: { type: Number, min: 0, default: null },
      ratePerKwh: { type: Number, min: 0, default: null },
      acHours: { type: Number, min: 0, max: 24, default: null },
      fanHours: { type: Number, min: 0, max: 24, default: null },
    },
    emissionKg: { type: Number, required: true, min: 0 }, // result of the calculation engine
    emissionFactorId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmissionFactor', default: null },
  },
  { collection: 'activities', timestamps: true },
)

activitySchema.index({ userId: 1, date: -1, createdAt: -1 })
activitySchema.index({ userId: 1, category: 1, date: -1 })

export const Activity = mongoose.model('Activity', activitySchema)
