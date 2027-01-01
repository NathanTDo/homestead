import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Button, FormField } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { describeAuthError, parseRecoveryUrl, validateNewPassword } from '@/features/auth';
import { useScreenPadding } from '@/hooks/useScreenPadding';
import * as authRepository from '@/repositories/authRepository';
import { type Palette, useThemedStyles } from '@/theme';

/**
 * Opened by the link in the reset email. It sits outside the route groups because setting the
 * password signs the user in, which would otherwise move them out of the (auth) group.
 */
export default function ResetPasswordScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const screenPadding = useScreenPadding();
  const tokens = parseRecoveryUrl(Linking.useURL());
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!tokens) return;
    const validationError = validateNewPassword(password, confirm);
    if (validationError) return setError(validationError);
    setError(null);
    setSubmitting(true);
    try {
      await authRepository.resetPassword(tokens.accessToken, tokens.refreshToken, password);
      router.replace('/');
    } catch (e) {
      setError(describeAuthError(e, 'reset your password'));
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.content, screenPadding]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Choose a new password</Text>
        {tokens ? (
          <>
            <FormField
              label="New password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
            />
            <FormField
              label="Confirm password"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              onSubmitEditing={handleSubmit}
            />
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
            <Button title="Save password" onPress={handleSubmit} loading={submitting} />
          </>
        ) : (
          <>
            <Text accessibilityRole="alert">This reset link is invalid or has expired.</Text>
            <View style={styles.footer}>
              <Button
                title="Request a new link"
                onPress={() => router.replace('/forgot-password')}
              />
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
    title: { fontSize: 28, fontWeight: 'bold', marginBottom: 24 },
    error: { color: palette.danger, marginBottom: 12 },
    footer: { marginTop: 16 },
  });
