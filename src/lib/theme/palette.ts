export const COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'muted',
  'muted-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'destructive',
  'destructive-foreground',
  'success',
  'warning',
  'border',
  'input',
  'ring',
  'overlay',
] as const

export type ColorToken = (typeof COLOR_TOKENS)[number]
export type ColorSchemeName = 'light' | 'dark'

/** RGB channels, mirrored as CSS variables in src/global.css */
export const palette: Record<ColorSchemeName, Record<ColorToken, string>> = {
  light: {
    background: '243 252 245',
    foreground: '24 57 33',
    card: '255 255 255',
    'card-foreground': '24 57 33',
    muted: '227 247 233',
    'muted-foreground': '92 132 103',
    primary: '47 168 79',
    'primary-foreground': '255 255 255',
    secondary: '216 248 224',
    'secondary-foreground': '34 119 57',
    destructive: '226 72 72',
    'destructive-foreground': '255 255 255',
    success: '48 168 112',
    warning: '236 156 40',
    border: '214 240 221',
    input: '198 231 207',
    ring: '47 168 79',
    overlay: '24 57 33',
  },
  dark: {
    background: '15 31 19',
    foreground: '237 247 240',
    card: '25 46 31',
    'card-foreground': '237 247 240',
    muted: '34 57 40',
    'muted-foreground': '163 194 171',
    primary: '78 181 105',
    'primary-foreground': '12 49 22',
    secondary: '39 73 48',
    'secondary-foreground': '194 244 208',
    destructive: '255 110 110',
    'destructive-foreground': '45 10 10',
    success: '88 204 146',
    warning: '250 186 80',
    border: '44 68 50',
    input: '55 83 62',
    ring: '78 181 105',
    overlay: '0 0 0',
  },
}

export function toRgb(channels: string, alpha = 1) {
  const [r, g, b] = channels.split(' ')
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function getColors(scheme: ColorSchemeName) {
  return Object.fromEntries(
    COLOR_TOKENS.map((token) => [token, toRgb(palette[scheme][token])]),
  ) as Record<ColorToken, string>
}
