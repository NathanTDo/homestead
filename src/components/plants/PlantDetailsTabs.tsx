import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { type Palette, useThemedStyles } from '@/theme';

export const DETAIL_TABS = ['Information', 'Plant Care', 'Features'] as const;
export type DetailTab = (typeof DETAIL_TABS)[number];

interface Props {
  value: DetailTab;
  onChange: (tab: DetailTab) => void;
}

/** Segmented control: the active tab is filled, the others are subtle. */
export function PlantDetailsTabs({ value, onChange }: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {DETAIL_TABS.map((tab) => {
        const selected = tab === value;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(tab)}
            style={[styles.tab, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{tab}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Fades its content in each time it mounts; give it a `key` that changes with the tab. */
export function FadeIn({ children }: { children: ReactNode }) {
  const opacity = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [opacity]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 8 },
    tab: {
      flex: 1,
      minHeight: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.panel,
    },
    selected: { backgroundColor: palette.card },
    label: { fontSize: 14, fontWeight: '500', color: palette.textMuted },
    selectedLabel: { color: palette.cardText, fontWeight: '600' },
  });
