/*
 * Subtle UI click sound for buttons inside the app (Web Audio API, no audio files).
 * - One document-level listener: a click plays at most once, even when nested handlers fire
 *   or a <label> forwards its click to an inner input (deduped by time).
 * - The AudioContext is created only after a real user click, as browsers require.
 * - Silent for typing: Enter in a text field (which "clicks" the submit button) and clicks on
 *   inputs, selects and text areas never play; neither does a click that ends a text selection.
 */
const TARGETS = 'button, [role="button"], [role="tab"], a[href], label:has(> input[type="radio"]), label:has(> input[type="checkbox"])'
const TEXT_ENTRY = 'input, textarea, select, [contenteditable="true"]'
const VOLUME = 0.035 // very soft peak gain
const DEDUPE_MS = 90

let ctx = null
let lastPlayed = 0

function play() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume()
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1500, t)
  osc.frequency.exponentialRampToValueAtTime(820, t + 0.045)
  filter.type = 'lowpass'
  filter.frequency.value = 2600
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(VOLUME, t + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
  osc.connect(filter).connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + 0.07)
}

function onClick(e) {
  const target = e.target instanceof Element ? e.target : null
  if (!target) return
  if (target.closest(TEXT_ENTRY) && !target.closest('label')) return // clicking into a field
  const el = target.closest(TARGETS)
  if (!el || el.matches(':disabled, [aria-disabled="true"]')) return
  // Keyboard-generated click (Enter in a text field submits the form) → no sound while typing
  if (e.detail === 0 && document.activeElement?.matches?.(TEXT_ENTRY) && !document.activeElement.matches('[type="radio"], [type="checkbox"]')) return
  const sel = window.getSelection?.()
  if (sel && !sel.isCollapsed && sel.containsNode(el, true)) return // finishing a text selection
  const now = performance.now()
  if (now - lastPlayed < DEDUPE_MS) return
  lastPlayed = now
  try { play() } catch { /* audio unavailable — stay silent */ }
}

/** Installs the click sound; returns a cleanup function. */
export function installClickSound() {
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
