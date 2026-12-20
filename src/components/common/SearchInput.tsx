import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { useThemeColor } from '@/components/Themed';
import { FONT_FAMILY, type Palette, usePalette, useThemedStyles } from '@/theme';

interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Lets a screen focus the field. */
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}

export function SearchInput({
  value,
  onChangeText,
  placeholder = 'Search',
  inputRef,
}: SearchInputProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const color = useThemeColor({}, 'text');
  return (
    <TextInput
      ref={inputRef}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={palette.textMuted}
      accessibilityLabel={placeholder}
      autoCapitalize="none"
      autoCorrect={false}
      clearButtonMode="while-editing"
      returnKeyType="search"
      style={[styles.input, { color }]}
    />
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    input: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 12,
      backgroundColor: palette.panel,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 16,
      fontFamily: FONT_FAMILY.regular,
    },
  });
