/*
 * Real screenshots of the app (Task 10), shown on the Landing page's "Screens" grid.
 * Taken from the app running with the sample data, 640 × 400 px, in both themes:
 * `<screen>-day.jpg` and `<screen>-night.jpg`. Vite gives each file a URL.
 */
const files = import.meta.glob('./*.jpg', { query: '?url', import: 'default', eager: true })

export function getScreenshot(name, theme) {
  return files[`./${name}-${theme === 'dark' ? 'night' : 'day'}.jpg`] || ''
}
