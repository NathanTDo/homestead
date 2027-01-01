import { Button, FormField } from '@/components/common';
import { Text, View } from '@/components/Themed';
import { PRIVACY_POLICY_URL } from '@/constants/links';
import { describeAuthError, OAuthButtons, validateSignUp } from '@/features/auth';
import { useScreenPadding } from '@/hooks/useScreenPadding';
import * as authRepository from '@/repositories/authRepository';
import { type Palette, useThemedStyles } from '@/theme';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

export default function SignUpScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const screenPadding = useScreenPadding();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const validationError = validateSignUp(email, password, displayName);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      // On success the auth listener updates the session and the root layout redirects.
      await authRepository.signUp(email.trim(), password, displayName.trim());
    } catch (e) {
      setError(describeAuthError(e, 'sign up'));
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
        <Text style={styles.title}>Create your account</Text>
        <FormField
          label="Name"
          value={displayName}
          onChangeText={setDisplayName}
          autoComplete="name"
          textContentType="name"
          maxLength={50}
        />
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
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={handleSubmit}
        />
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Button title="Sign up" onPress={handleSubmit} loading={submitting} />
        <OAuthButtons onError={setError} />
        <View style={styles.footer}>
          <Text>By signing up you agree to the</Text>
          <Button
            title="Privacy Policy"
            variant="link"
            onPress={() => WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
          />
        </View>
        <View style={styles.footer}>
          <Text>Already have an account?</Text>
          <Button title="Sign in" variant="link" onPress={() => router.replace('/login')} />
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
