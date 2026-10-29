import { View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'

/** A round progress track; `progress` runs from 0 to 1 */
export function ProgressRing({
  progress,
  size = 220,
  stroke = 14,
  color,
  track,
  children,
}: {
  progress: number
  size?: number
  stroke?: number
  color: string
  track: string
  children?: React.ReactNode
}) {
  const radius = (size - stroke) / 2
  const length = 2 * Math.PI * radius
  const clamped = Math.min(1, Math.max(0, progress))
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={track}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${length} ${length}`}
          strokeDashoffset={length * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  )
}
