import * as Speech from 'expo-speech'

import { i18n } from '@/lib/i18n'
import { bestVoice } from '@/lib/speech'

/** Counts each line, so one still waiting for its voice never talks over a newer one */
let current = 0

/** Speaks a short coaching line in the app language, cutting off the previous one */
export async function say(text: string) {
  const line = ++current
  const language = i18n.language
  const voice = await bestVoice(language)
  if (line !== current) return
  void Speech.stop()
  Speech.speak(text, {
    language,
    voice,
    rate: 1,
    // A voice whose data was never downloaded fails; the system default can still speak
    onError: () => {
      if (line === current && voice) Speech.speak(text, { language, rate: 1 })
    },
  })
}

export function hush() {
  current++
  void Speech.stop()
}
