import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { I18nContext, buildI18n, detectLang, saveLang } from './context'
import type { Lang } from './translations'

export default function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(
    () =>
      buildI18n(lang, (next) => {
        saveLang(next)
        setLangState(next)
      }),
    [lang],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
