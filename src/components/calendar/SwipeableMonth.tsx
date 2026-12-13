import { useLayoutEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** Fraction of the width a drag must cover, or the speed (points/second), to turn the page. */
const DISTANCE_FRACTION = 0.3;
const VELOCITY = 600;
const DURATION = 220;

interface SwipeableMonthProps {
  /** Position of the displayed month on a line of months, e.g. year * 12 + month. */
  monthIndex: number;
  /** Called once per completed swipe: 1 for the next month, -1 for the previous. */
  onSwipe: (delta: 1 | -1) => void;
  previous: ReactNode;
  current: ReactNode;
  next: ReactNode;
}

/**
 * Pages the month horizontally, like Google Calendar. Every month has a fixed place on a long
 * strip, and the strip slides. A swipe ends with the strip already where the new month needs it,
 * so the new month rendering moves nothing and shows no flash of the month after it. The
 * displayed month changes only after the page has settled.
 */
export function SwipeableMonth({
  monthIndex,
  onSwipe,
  previous,
  current,
  next,
}: SwipeableMonthProps) {
  const [width, setWidth] = useState(0);
  // Months are placed relative to the first one shown, which keeps the numbers small.
  const [anchor] = useState(monthIndex);
  const offset = monthIndex - anchor;
  const widthValue = useSharedValue(0);
  const translateX = useSharedValue(0);
  // Where the strip rests for the displayed month.
  const rest = useSharedValue(0);
  // True from the moment a page turn is committed until the new month is rendered.
  const turning = useSharedValue(false);

  // After a swipe this changes nothing. It moves the strip when the month changed another way.
  useLayoutEffect(() => {
    rest.set(-offset * width);
    translateX.set(-offset * width);
    turning.set(false);
  }, [offset, width, rest, translateX, turning]);

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      'worklet';
      if (turning.value) return;
      const w = widthValue.value;
      translateX.set(rest.value + Math.max(-w, Math.min(w, event.translationX)));
    },
    onDeactivate: (event) => {
      'worklet';
      if (turning.value) return;
      const w = widthValue.value;
      const dx = translateX.value - rest.value;
      const fast = Math.abs(event.velocityX) > VELOCITY && event.velocityX * dx >= 0;
      const far = Math.abs(dx) > w * DISTANCE_FRACTION;
      const delta = dx !== 0 && (fast || far) ? (dx < 0 ? 1 : -1) : 0;
      if (delta === 0) {
        translateX.set(
          withTiming(rest.value, { duration: DURATION, easing: Easing.out(Easing.cubic) }),
        );
        return;
      }
      turning.set(true);
      translateX.set(
        withTiming(
          rest.value - delta * w,
          { duration: DURATION, easing: Easing.out(Easing.cubic) },
          (finished) => {
            'worklet';
            if (finished) scheduleOnRN(onSwipe, delta);
          },
        ),
      );
    },
  });

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

  function onLayout(event: LayoutChangeEvent) {
    const w = event.nativeEvent.layout.width;
    widthValue.set(w);
    setWidth(w);
  }

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.viewport} onLayout={onLayout}>
        <Animated.View style={slide}>
          {[previous, current, next].map((page, index) => {
            const left = (offset + index - 1) * width;
            const isCurrent = index === 1;
            return (
              <View
                key={monthIndex + index - 1}
                pointerEvents={isCurrent ? 'auto' : 'none'}
                accessibilityElementsHidden={!isCurrent}
                importantForAccessibility={isCurrent ? 'auto' : 'no-hide-descendants'}
                style={isCurrent || width === 0 ? { left } : [styles.side, { width, left }]}
              >
                {width > 0 || isCurrent ? page : null}
              </View>
            );
          })}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  // Rounds the grid's top corners, also while months slide.
  viewport: { overflow: 'hidden', borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  side: { position: 'absolute', top: 0 },
});
