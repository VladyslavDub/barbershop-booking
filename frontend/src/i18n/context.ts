import { createContext, useContext } from 'react'

import { DICTIONARIES, LANGUAGES, type Lang, type TranslationKey } from './translations'

const STORAGE_KEY = 'lang'
const TIME_ZONE = 'Europe/Kyiv'

export interface I18nValue {
  lang: Lang
  locale: string
  setLang: (lang: Lang) => void
  t: (key: TranslationKey, params?: Record<string, string | number>) => string
  formatPrice: (value: string | number) => string
  formatDate: (value: string | Date, options: Intl.DateTimeFormatOptions) => string
  weekdayName: (weekday: number) => string
}

export const I18nContext = createContext<I18nValue | null>(null)

function isLang(value: string | null | undefined): value is Lang {
  return !!value && value in LANGUAGES
}

/** Saved choice first, then the device languages, then English. */
export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLang(saved)) return saved
  } catch {
    // storage can be unavailable (private mode); fall through to device language
  }
  const preferred = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []
  for (const tag of preferred) {
    const base = tag?.toLowerCase().split('-')[0]
    if (isLang(base)) return base
  }
  return 'en'
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // ignore: the choice just won't persist
  }
}

export function buildI18n(lang: Lang, setLang: (lang: Lang) => void): I18nValue {
  const dict = DICTIONARIES[lang]
  const locale = LANGUAGES[lang].locale

  return {
    lang,
    locale,
    setLang,
    t: (key, params) => {
      let text = dict[key] ?? DICTIONARIES.en[key] ?? key
      if (params) {
        for (const [name, value] of Object.entries(params)) {
          text = text.replaceAll(`{${name}}`, String(value))
        }
      }
      return text
    },
    formatPrice: (value) => {
      const n = Number(value)
      if (!Number.isFinite(n)) return String(value)
      const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(n)
      return `${amount} Kč`
    },
    formatDate: (value, options) =>
      new Date(value).toLocaleString(locale, { timeZone: TIME_ZONE, ...options }),
    weekdayName: (weekday) => {
      // 2024-01-01 was a Monday; the backend uses 0 = Monday.
      const name = new Date(Date.UTC(2024, 0, 1 + weekday)).toLocaleDateString(locale, {
        weekday: 'long',
        timeZone: 'UTC',
      })
      return name.charAt(0).toUpperCase() + name.slice(1)
    },
  }
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
