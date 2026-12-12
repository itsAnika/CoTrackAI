import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { DIVISIONS, TRANSPORT_MODES, User } from '../models/User.js'
import { asyncHandler, badRequest, conflict } from '../utils/http.js'
import { email as vEmail, num, oneOf, str } from '../utils/validate.js'

const router = Router()
router.use(requireAuth)

/* GET /api/profile — the signed-in user's name, email and profile details (from MongoDB). */
router.get('/', (req, res) => {
  res.json({ user: req.user.toPublic() })
})

/* PUT /api/profile — update name/email and profile preferences. */
router.put('/', asyncHandler(async (req, res) => {
  const body = req.body || {}
  const name = str(body.name, 'name', { min: 2, max: 80 })
  const email = vEmail(body.email)
  const division = oneOf(body.division, 'division', DIVISIONS, { required: false })
  const householdSize = num(body.householdSize, 'householdSize', { min: 1, max: 20, integer: true, required: false })
  const modes = body.transportModes ?? []
  if (!Array.isArray(modes) || modes.some((m) => !TRANSPORT_MODES.includes(m))) {
    throw badRequest('VALIDATION', { field: 'transportModes', rule: 'oneOf' })
  }

  if (email !== req.user.email && (await User.exists({ email, _id: { $ne: req.user._id } }))) {
    throw conflict('EMAIL_TAKEN')
  }

  req.user.set({
    name,
    email,
    profile: { division, householdSize, transportModes: [...new Set(modes)] },
  })
  try {
    await req.user.save()
  } catch (err) {
    if (err?.code === 11000) throw conflict('EMAIL_TAKEN')
    throw err
  }
  res.json({ user: req.user.toPublic() })
}))

export default router
