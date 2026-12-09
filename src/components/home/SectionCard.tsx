import { Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { type Palette, useThemedStyles } from '@/theme';

interface SectionCardProps {
  /** Shown on the label strip, e.g. "Your Plants". */
  title: string;
  /** A text button at the right of the label strip, e.g. "View all". */
  action?: { label: string; onPress: () => void };
  /** Shown after the action, at the far right of the label strip, e.g. a sort button. */
  trailing?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * A home section: a card with the title and an optional link at the top, and a body that holds
 * the content. In the light look the whole card is the label green, and each item sits on its
 * own cream tile.
 */
export function SectionCard({ title, action, trailing, children }: SectionCardProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <View testID={`${title}-label`} style={styles.label}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <View style={styles.right}>
          {action ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={action.onPress}>
              <Text style={styles.action}>{action.label}</Text>
            </Pressable>
          ) : null}
          {trailing}
        </View>
      </View>
      <View testID={`${title}-body`} style={styles.body}>
        {children}
      </View>
    </View>
  );
}

/** Shared styles for the content inside a section body. */
export const createSectionBodyStyles = (palette: Palette) =>
  StyleSheet.create({
    // The items sit apart, each on its own rounded tile, with a gap between them.
    list: { backgroundColor: 'transparent', gap: 8, paddingVertical: 8 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      borderRadius: 14,
      backgroundColor: palette.sectionItem,
    },
    text: { color: palette.sectionBodyText },
    muted: { color: palette.sectionBodyText, opacity: 0.6 },
    itemText: { color: palette.sectionItemText },
    itemMuted: { color: palette.sectionItemText, opacity: 0.6 },
    link: {
      fontSize: 14,
      fontWeight: '600',
      color: palette.sectionBodyText,
      textDecorationLine: 'underline',
    },
    empty: { backgroundColor: 'transparent', alignItems: 'center', paddingVertical: 12, gap: 6 },
  });

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    // The same shape as the calendar: an 8 px frame around a body with smaller corners.
    card: {
      marginTop: 16,
      padding: 8,
      borderRadius: 24,
      backgroundColor: palette.sectionLabel,
    },
    label: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingTop: 4,
      paddingBottom: 12,
    },
    title: { fontSize: 18, fontWeight: '600', color: palette.sectionLabelText },
    right: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'transparent' },
    action: {
      fontSize: 14,
      fontWeight: '600',
      color: palette.sectionLabelText,
      textDecorationLine: 'underline',
    },
    body: {
      paddingHorizontal: 8,
      paddingVertical: 0,
      borderRadius: 20,
      backgroundColor: palette.sectionBody,
    },
  });
