import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import type { PlantAttribute } from '@/features/plants';
import { type Palette, useThemedStyles } from '@/theme';

const TINTS: Record<string, string> = {
  seasons: '#FDE2E0',
  germination: '#DDF3D4',
  maturity: '#FDF1C9',
  harvest: '#DCE8FB',
};

/** Rounded panel of icon + value + label cells, three to a row. Renders nothing when empty. */
export function PlantAttributeGrid({ attributes }: { attributes: PlantAttribute[] }) {
  const styles = useThemedStyles(createStyles);
  if (attributes.length === 0) return null;
  return (
    <View style={styles.grid}>
      {attributes.map((a) => (
        <View
          key={a.key}
          accessible
          accessibilityLabel={`${a.label}: ${a.value}`}
          style={styles.cell}
        >
          <View style={[styles.icon, { backgroundColor: TINTS[a.key] }]}>
            <Ionicons name={a.icon} size={16} color="#163D2B" />
          </View>
          <View style={styles.texts}>
            <Text style={styles.value} numberOfLines={2}>
              {a.value}
            </Text>
            <Text style={styles.label}>{a.label}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      rowGap: 14,
      padding: 14,
      borderRadius: 20,
      backgroundColor: palette.panel,
    },
    cell: { width: '33.33%', flexDirection: 'row', alignItems: 'center', gap: 8 },
    icon: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    texts: { flex: 1 },
    value: { fontSize: 12, fontWeight: '600' },
    label: { fontSize: 11, color: palette.textMuted },
  });
