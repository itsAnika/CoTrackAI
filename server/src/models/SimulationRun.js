import mongoose from 'mongoose'

/*
 * Collection: simulation_runs — one What-If comparison (Task 08).
 * "What if I had used <altType> instead of <fromType> for this activity?"
 *   beforeKg = the activity's saved kg CO2e
 *   afterKg  = the same amount × the alternative's emission factor
 *   savingKg = beforeKg − afterKg (negative when the alternative emits more)
 * The activity itself is never changed.
 */
const simulationRunSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    activityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', required: true },
    category: { type: String, required: true, enum: ['transport', 'electricity', 'food'] },
    fromType: { type: String, required: true }, // what the user did, e.g. "car"
    altType: { type: String, required: true }, // the alternative, e.g. "bus"
    amount: { type: Number, required: true, min: 0 }, // km (incl. trips) | kWh | meals
    unit: { type: String, required: true },
    beforeKg: { type: Number, required: true, min: 0 },
    afterKg: { type: Number, required: true, min: 0 },
    savingKg: { type: Number, required: true },
  },
  { collection: 'simulation_runs', timestamps: true },
)

simulationRunSchema.index({ user: 1, createdAt: -1 })

export const SimulationRun = mongoose.model('SimulationRun', simulationRunSchema)
