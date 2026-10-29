import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg'

import type { Kind } from '../exercises'

const INK = '#4A2E22'
const BODY = '#7BD88F'
const SHADE = '#5CC274'
const BAND = '#FF7A59'

export type Pose = Kind | 'idle' | 'rest' | 'cheer' | 'paused'

/** Movewell's bean buddy: jumps, squats, holds and sways along with each move */
export function MoveBuddy({ pose, size = 140 }: { pose: Pose; size?: number }) {
  const lift = useSharedValue(0)
  const squash = useSharedValue(0)
  const sway = useSharedValue(0)

  useEffect(() => {
    lift.value = 0
    squash.value = 0
    sway.value = 0
    const sin = Easing.inOut(Easing.sin)
    if (pose === 'cardio' || pose === 'cheer') {
      lift.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) }),
        ),
        -1,
      )
    } else if (pose === 'strength') {
      squash.value = withRepeat(withTiming(1, { duration: 900, easing: sin }), -1, true)
    } else if (pose === 'core') {
      sway.value = withRepeat(
        withSequence(withTiming(0.3, { duration: 70 }), withTiming(-0.3, { duration: 70 })),
        -1,
        true,
      )
    } else if (pose === 'stretch') {
      sway.value = withRepeat(withTiming(1, { duration: 1800, easing: sin }), -1, true)
    } else if (pose !== 'paused') {
      lift.value = withRepeat(
        withTiming(pose === 'rest' ? 0.25 : 0.35, { duration: 2000, easing: sin }),
        -1,
        true,
      )
    }
    return () => {
      cancelAnimation(lift)
      cancelAnimation(squash)
      cancelAnimation(sway)
    }
  }, [pose, lift, squash, sway])

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -size * 0.12 * lift.value + size * 0.06 * squash.value },
      { rotate: `${sway.value * 10}deg` },
      { scaleY: 1 - 0.12 * squash.value },
      { scaleX: 1 + 0.08 * squash.value },
    ],
  }))

  const tired = pose === 'rest' || pose === 'paused'
  const effort = pose === 'strength' || pose === 'core'

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={style}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Ellipse cx={50} cy={95} rx={22} ry={3} fill={INK} opacity={0.12} />
          <Rect x={36} y={80} width={9} height={14} rx={4.5} fill={SHADE} />
          <Rect x={55} y={80} width={9} height={14} rx={4.5} fill={SHADE} />
          <Rect x={22} y={14} width={56} height={72} rx={28} fill={BODY} />
          <Path d="M25 34 Q50 26 75 34 L75 41 Q50 33 25 41 Z" fill={BAND} />
          <Path d="M74 35 L86 30 L84 38 Z" fill={BAND} />
          <Path d="M74 37 L85 42 L80 46 Z" fill={BAND} />
          {tired ? (
            <>
              <Path
                d="M35 53 Q40 57 45 53"
                stroke={INK}
                strokeWidth={2.6}
                fill="none"
                strokeLinecap="round"
              />
              <Path
                d="M55 53 Q60 57 65 53"
                stroke={INK}
                strokeWidth={2.6}
                fill="none"
                strokeLinecap="round"
              />
              <Ellipse cx={50} cy={66} rx={4} ry={3} fill={INK} />
            </>
          ) : effort ? (
            <>
              <Path
                d="M35 52 L44 55 L35 58"
                stroke={INK}
                strokeWidth={2.6}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M65 52 L56 55 L65 58"
                stroke={INK}
                strokeWidth={2.6}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path d="M43 66 H57" stroke={INK} strokeWidth={3} strokeLinecap="round" />
            </>
          ) : (
            <>
              <Circle cx={40} cy={54} r={4.2} fill={INK} />
              <Circle cx={60} cy={54} r={4.2} fill={INK} />
              <Circle cx={41.4} cy={52.4} r={1.4} fill="#fff" />
              <Circle cx={61.4} cy={52.4} r={1.4} fill="#fff" />
              <Path
                d="M43 64 Q50 71 57 64"
                stroke={INK}
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
              />
            </>
          )}
          <Circle cx={32} cy={62} r={4} fill="#FFB3A7" />
          <Circle cx={68} cy={62} r={4} fill="#FFB3A7" />
          {effort && <Path d="M80 46 Q83 52 80 54 Q77 52 80 46 Z" fill="#7CC8F5" />}
          {pose === 'cheer' && (
            <>
              <Path d="M88 12 L90 17 L95 19 L90 21 L88 26 L86 21 L81 19 L86 17 Z" fill="#FFD54F" />
              <Path
                d="M12 30 L13.4 33.6 L17 35 L13.4 36.4 L12 40 L10.6 36.4 L7 35 L10.6 33.6 Z"
                fill="#FFD54F"
              />
            </>
          )}
        </Svg>
      </Animated.View>
    </View>
  )
}
