import { StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import type { GrowingTemplateWithRules, PlantWateringGuideline } from '@/types';
import { careActivities, seasonHarvestLines, wateringLines } from '@/features/plants/details';
import { type Palette, useThemedStyles } from '@/theme';

function Group({
  title,
  rows,
}: {
  title: string;
  rows: { key: string; head: string; text: string }[];
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {rows.map((r) => (
        <View key={r.key} style={styles.row}>
          <Text style={styles.head}>{r.head}</Text>
          <Text style={styles.text}>{r.text}</Text>
        </View>
      ))}
    </View>
  );
}

function Empty({ message }: { message: string }) {
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.empty}>{message}</Text>;
}

/** Plant Care tab: watering guidance and recurring care from the plant's templates. */
export function PlantCareContent({
  guidelines,
  templates,
}: {
  guidelines: PlantWateringGuideline[];
  templates: GrowingTemplateWithRules[];
}) {
  const styles = useThemedStyles(createStyles);
  const watering = wateringLines(guidelines).map((w) => ({
    key: w.weather,
    head: w.weather,
    text: w.text,
  }));
  const activities = careActivities(templates).map((a) => ({
    key: a.type,
    head: a.type,
    text: a.text,
  }));
  if (!watering.length && !activities.length) {
    return <Empty message="Care guidance isn't available for this plant yet." />;
  }
  return (
    <View style={styles.stack}>
      {watering.length ? <Group title="Watering" rows={watering} /> : null}
      {activities.length ? <Group title="Care activities" rows={activities} /> : null}
    </View>
  );
}

/** Features tab: the harvest window for each season the plant can be grown in. */
export function PlantFeaturesContent({ templates }: { templates: GrowingTemplateWithRules[] }) {
  const rows = seasonHarvestLines(templates).map((h) => ({
    key: h.season,
    head: h.season.charAt(0).toUpperCase() + h.season.slice(1),
    text: h.text,
  }));
  if (!rows.length) return <Empty message="No harvest details are available for this plant yet." />;
  return <Group title="Harvest window by season" rows={rows} />;
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    stack: { gap: 12 },
    card: { padding: 16, borderRadius: 20, backgroundColor: palette.panel, gap: 10 },
    title: { fontSize: 16, fontWeight: '600' },
    row: { gap: 2 },
    head: { fontSize: 13, fontWeight: '600', color: palette.textMuted },
    text: { fontSize: 14, lineHeight: 20 },
    empty: { fontSize: 14, color: palette.textMuted, lineHeight: 20 },
  });
