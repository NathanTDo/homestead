import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { LayoutAnimation, Modal, Pressable, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { SORT_MODES, SORT_MODE_LABELS, type PlantSortMode } from '@/features/plants/sort';
import { type Palette, usePalette, useThemedStyles } from '@/theme';

interface SortMenuProps {
  mode: PlantSortMode;
  onChange: (mode: PlantSortMode) => void;
  /** What is sorted, for the accessibility label. */
  name?: string;
  /** The options to offer. Defaults to all of them. */
  modes?: readonly PlantSortMode[];
  /** The arrows' color. Defaults to the text color. */
  color?: string;
}

/**
 * A button showing the current sort that opens a bottom sheet of options. A sheet is used
 * because no native menu library is installed. Choosing an option applies it and closes.
 */
export function SortMenu({
  mode,
  onChange,
  name = 'plants',
  modes = SORT_MODES,
  color,
}: SortMenuProps) {
  const [open, setOpen] = useState(false);
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const close = () => setOpen(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sort ${name}, currently ${SORT_MODE_LABELS[mode]}`}
        onPress={() => setOpen(true)}
        style={styles.button}
      >
        <Ionicons name="swap-vertical" size={24} color={color ?? palette.text} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={styles.backdrop}
          onPress={close}
        />
        <View accessibilityViewIsModal style={styles.sheet}>
          <Text accessibilityRole="header" style={styles.title}>
            Sort {name} by
          </Text>
          {modes.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected: option === mode }}
              accessibilityLabel={SORT_MODE_LABELS[option]}
              onPress={() => {
                // Cards glide to their new places.
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                onChange(option);
                close();
              }}
              style={styles.option}
            >
              <Text style={styles.optionText}>{SORT_MODE_LABELS[option]}</Text>
              {option === mode ? (
                <Ionicons name="checkmark" size={22} color={palette.link} />
              ) : null}
            </Pressable>
          ))}
        </View>
      </Modal>
    </>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    // Just the arrows on the container's own background, in a 44 px touch target.
    button: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44 },
    backdrop: { flex: 1, backgroundColor: palette.overlay },
    sheet: {
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: palette.panel,
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 32,
    },
    title: { fontSize: 18, fontWeight: '600', marginBottom: 4 },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 48,
    },
    optionText: { fontSize: 16 },
  });
