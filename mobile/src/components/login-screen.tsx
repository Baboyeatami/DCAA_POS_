import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/constants/colors";
import { useAuth } from "@/contexts/auth-context";
import { useServerConnection } from "@/contexts/server-context";
import { ApiError } from "@/lib/api";
import { ServerSettingsModal } from "@/components/server-settings-modal";

export function LoginScreen() {
  const { signIn } = useAuth();
  const { apiBaseUrl } = useServerConnection();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverSettingsVisible, setServerSettingsVisible] = useState(false);

  async function handleLogin() {
    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      await signIn(username.trim(), password);
    } catch (loginError) {
      setError(
        loginError instanceof ApiError
          ? loginError.message
          : "Login could not be completed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.page}
      >
        <View style={styles.brandPanel}>
          <View style={styles.brandMark}>
            <Text style={styles.brandInitials}>DCAA</Text>
          </View>
          <Text style={styles.brandTitle}>Point of Sale</Text>
          <Text style={styles.brandSubtitle}>
            Fast, dependable checkout for the school canteen.
          </Text>
          <View style={styles.featureRule} />
          <Text style={styles.featureText}>Android tablet cashier terminal</Text>
          <Text style={styles.featureText}>Secure local-server connection</Text>
          <Text style={styles.featureText}>Barcode-ready checkout</Text>
        </View>

        <View style={styles.formPanel}>
          <View style={styles.formCard}>
            <Text style={styles.eyebrow}>CASHIER ACCESS</Text>
            <Text style={styles.formTitle}>Sign in to begin</Text>
            <Text style={styles.formDescription}>
              Use the same account assigned in the DCAA desktop system.
            </Text>

            <Pressable
              accessibilityHint="Opens the API server connection settings"
              accessibilityRole="button"
              onPress={() => setServerSettingsVisible(true)}
              style={({ pressed }) => [
                styles.serverCard,
                pressed && styles.serverCardPressed,
              ]}
            >
              <View style={styles.serverDetails}>
                <Text style={styles.serverLabel}>POS API SERVER</Text>
                <Text numberOfLines={1} style={styles.serverAddress}>
                  {apiBaseUrl}
                </Text>
              </View>
              <Text style={styles.serverAction}>Change</Text>
            </Pressable>

            <Text style={styles.label}>Username</Text>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
              onChangeText={setUsername}
              onSubmitEditing={() => undefined}
              placeholder="Cashier username"
              placeholderTextColor={colors.textMuted}
              returnKeyType="next"
              style={styles.input}
              value={username}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              editable={!isSubmitting}
              onChangeText={setPassword}
              onSubmitEditing={() => void handleLogin()}
              placeholder="Password"
              placeholderTextColor={colors.textMuted}
              returnKeyType="done"
              secureTextEntry
              style={styles.input}
              value={password}
            />

            {error ? (
              <Text accessibilityLiveRegion="polite" style={styles.error}>
                {error}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={() => void handleLogin()}
              style={({ pressed }) => [
                styles.loginButton,
                pressed && styles.loginButtonPressed,
                isSubmitting && styles.disabled,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.loginButtonText}>Sign in</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
      <ServerSettingsModal
        onClose={() => setServerSettingsVisible(false)}
        visible={serverSettingsVisible}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  page: {
    flex: 1,
    flexDirection: "row",
  },
  brandPanel: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 64,
    backgroundColor: colors.navy,
  },
  brandMark: {
    width: 92,
    height: 92,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.blue,
    marginBottom: 24,
  },
  brandInitials: {
    color: colors.white,
    fontWeight: "900",
    fontSize: 22,
    letterSpacing: 1.5,
  },
  brandTitle: {
    color: colors.white,
    fontSize: 42,
    fontWeight: "800",
  },
  brandSubtitle: {
    color: "#C5D6E7",
    fontSize: 18,
    lineHeight: 27,
    marginTop: 12,
    maxWidth: 480,
  },
  featureRule: {
    width: 72,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.greenLight,
    marginVertical: 28,
  },
  featureText: {
    color: "#DDE9F4",
    fontSize: 15,
    marginBottom: 10,
  },
  formPanel: {
    flex: 0.85,
    justifyContent: "center",
    padding: 42,
    backgroundColor: colors.background,
  },
  formCard: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 480,
    padding: 36,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  formTitle: {
    color: colors.text,
    fontSize: 32,
    fontWeight: "800",
    marginTop: 8,
  },
  formDescription: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 16,
  },
  serverCard: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#BFD3E7",
    borderRadius: 12,
    backgroundColor: "#EDF6FF",
  },
  serverCardPressed: {
    borderColor: colors.blue,
    backgroundColor: "#E2F0FD",
  },
  serverDetails: {
    flex: 1,
    marginRight: 12,
  },
  serverLabel: {
    color: colors.blue,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  serverAddress: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 3,
  },
  serverAction: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: "900",
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 7,
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 17,
    paddingHorizontal: 16,
    marginBottom: 17,
  },
  error: {
    color: colors.red,
    fontSize: 14,
    marginBottom: 12,
  },
  loginButton: {
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: colors.blue,
  },
  loginButtonPressed: {
    backgroundColor: colors.bluePressed,
  },
  loginButtonText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "800",
  },
  disabled: {
    opacity: 0.65,
  },
});
