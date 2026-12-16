import { StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { Text, useThemeColor, View } from '@/components/Themed';
import { FONT_FAMILY, type Palette, usePalette, useThemedStyles } from '@/theme';

interface FormFieldProps extends TextInputProps {
  label: string;
}

export function FormField({ label, style, ...inputProps }: FormFieldProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const color = useThemeColor({}, 'text');
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={palette.textMuted}
        {...inputProps}
        style={[styles.input, { color }, style]}
        accessibilityLabel={label}
      />
    </View>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    container: { marginBottom: 16 },
    label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
    input: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 12,
      backgroundColor: palette.panel,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 16,
      fontFamily: FONT_FAMILY.regular,
    },
  });
