import mongoose from 'mongoose'

export const DIVISIONS = ['dhaka', 'chattogram', 'rajshahi', 'khulna', 'barishal', 'sylhet', 'rangpur', 'mymensingh']
export const TRANSPORT_MODES = ['walk', 'rickshaw', 'cng', 'bus', 'metro', 'motorbike', 'car']

/* Collection: users */
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    profile: {
      division: { type: String, enum: [...DIVISIONS, null], default: null },
      householdSize: { type: Number, min: 1, max: 20, default: null },
      transportModes: { type: [{ type: String, enum: TRANSPORT_MODES }], default: [] },
    },
    lastLoginAt: { type: Date, default: null },
  },
  { collection: 'users', timestamps: true },
)

userSchema.index({ email: 1 }, { unique: true })

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    profile: {
      division: this.profile?.division ?? null,
      householdSize: this.profile?.householdSize ?? null,
      transportModes: this.profile?.transportModes ?? [],
    },
    createdAt: this.createdAt,
  }
}

export const User = mongoose.model('User', userSchema)
