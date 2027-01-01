import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Button, FormField } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { describeAuthError, OAuthButtons, validateSignIn } from '@/features/auth';
import { useScreenPadding } from '@/hooks/useScreenPadding';
import * as authRepository from '@/repositories/authRepository';
import { type Palette, useThemedStyles } from '@/theme';

export default function LoginScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const screenPadding = useScreenPadding();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const validationError = validateSignIn(email, password);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      // On success the auth listener updates the session and the root layout redirects.
      await authRepository.signIn(email.trim(), password);
    } catch (e) {
      setError(describeAuthError(e, 'sign in'));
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
        <Text style={styles.title}>Welcome back</Text>
        <FormField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <FormField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={handleSubmit}
        />
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Button title="Sign in" onPress={handleSubmit} loading={submitting} />
        <OAuthButtons onError={setError} />
        <Button
          title="Forgot password?"
          variant="link"
          onPress={() => router.push('/forgot-password')}
        />
        <View style={styles.footer}>
          <Text>No account?</Text>
          <Button title="Sign up" variant="link" onPress={() => router.replace('/signup')} />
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
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 16,
      gap: 4,
    },
  });
