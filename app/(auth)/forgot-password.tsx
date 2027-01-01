import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Button, FormField } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { describeAuthError, validateEmail } from '@/features/auth';
import { useScreenPadding } from '@/hooks/useScreenPadding';
import * as authRepository from '@/repositories/authRepository';
import { type Palette, useThemedStyles } from '@/theme';

export default function ForgotPasswordScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const screenPadding = useScreenPadding();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit() {
    const validationError = validateEmail(email);
    if (validationError) return setError(validationError);
    setError(null);
    setSubmitting(true);
    try {
      await authRepository.requestPasswordReset(email.trim(), Linking.createURL('reset-password'));
      setSent(true);
    } catch (e) {
      setError(describeAuthError(e, 'send the reset link'));
    } finally {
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
        <Text style={styles.title}>Reset password</Text>
        {sent ? (
          <Text>
            If an account exists for {email.trim()}, a reset link is on its way. Open it on this
            device.
          </Text>
        ) : (
          <>
            <FormField
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              onSubmitEditing={handleSubmit}
            />
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
            <Button title="Send reset link" onPress={handleSubmit} loading={submitting} />
          </>
        )}
        <View style={styles.footer}>
          <Button title="Back to sign in" variant="link" onPress={() => router.replace('/login')} />
        </View>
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
    footer: { alignItems: 'center', marginTop: 16 },
  });
