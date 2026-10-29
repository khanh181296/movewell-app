import * as Speech from 'expo-speech'

import { i18n } from '@/lib/i18n'
import { bestVoice } from '@/lib/speech'

/** Speaks a short coaching line in the app language, cutting off the previous one */
export async function say(text: string) {
  const language = i18n.language
  const voice = await bestVoice(language)
  void Speech.stop()
  Speech.speak(text, { language, voice, rate: 1 })
}

export const hush = () => void Speech.stop()
