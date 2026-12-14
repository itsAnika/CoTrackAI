import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { appTranslations } from '../i18n/app'
import { translations } from '../i18n/translations'

/*
 * Theme (light / dark) and language (en / bn) preferences.
 * Saved in localStorage so they survive navigation and reloads, and mirrored on
 * <html data-theme lang> so CSS variables and Bangla typography switch globally.
 */
const THEME_KEY = 'cotrack.theme'
const LANG_KEY = 'cotrack.lang'

const PreferencesContext = createContext(null)

function readStored(key, allowed, fallback) {
  try {
    const value = localStorage.getItem(key)
    return allowed.includes(value) ? value : fallback
  } catch {
    return fallback
  }
}

function store(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage unavailable (private mode) — preference still applies for this visit */
  }
}

export function PreferencesProvider({ children }) {
  const [theme, setTheme] = useState(() => readStored(THEME_KEY, ['light', 'dark'], 'light'))
  const [lang, setLang] = useState(() => readStored(LANG_KEY, ['en', 'bn'], 'en'))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    store(THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
    store(LANG_KEY, lang)
  }, [lang])

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])

  const value = useMemo(
    () => ({ theme, lang, toggleTheme, setTheme, setLang, t: { ...translations[lang], app: appTranslations[lang] } }),
    [theme, lang, toggleTheme],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePreferences() {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences must be used inside <PreferencesProvider>')
  return ctx
}
