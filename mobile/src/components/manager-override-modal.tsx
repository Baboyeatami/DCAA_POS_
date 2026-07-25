import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors } from "@/constants/colors";
import { ApiError, requestManagerOverride } from "@/lib/api";
import type { ManagerOverride } from "@/types/api";

interface ManagerOverrideModalProps {
  visible: boolean;
  token: string;
  onClose: () => void;
  onAuthorized: (override: ManagerOverride) => void;
}

export function ManagerOverrideModal({
  visible,
  token,
  onClose,
  onAuthorized,
}: ManagerOverrideModalProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleAuthorize() {
    if (!username.trim() || !password) {
      setError("Enter manager credentials.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const override = await requestManagerOverride(
        token,
        username.trim(),
        password,
      );
      resetForm();
      onAuthorized(override);
    } catch (overrideError) {
      setError(
        overrideError instanceof ApiError
          ? overrideError.message
          : "Manager authorization failed.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setUsername("");
    setPassword("");
    setError("");
    setSubmitting(false);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  return (
    <Modal
      animationType="fade"
      onRequestClose={handleClose}
      transparent
      visible={visible}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>MANAGER AUTHORIZATION</Text>
          <Text style={styles.title}>Allow decimal quantity</Text>
          <Text style={styles.description}>
            This one-time approval is recorded and consumed when the current sale
            is completed.
          </Text>

          <Text style={styles.label}>Manager username</Text>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            editable={!submitting}
            onChangeText={setUsername}
            placeholder="Username"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            value={username}
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            editable={!submitting}
            onChangeText={setPassword}
            onSubmitEditing={() => void handleAuthorize()}
            placeholder="Password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            style={styles.input}
            value={password}
          />

          {error ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={submitting}
              onPress={handleClose}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={submitting}
              onPress={() => void handleAuthorize()}
              style={({ pressed }) => [
                styles.authorizeButton,
                pressed && styles.pressed,
                submitting && styles.disabled,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.authorizeText}>Authorize</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    backgroundColor: colors.overlay,
  },
  card: {
    width: 470,
    padding: 28,
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "900",
    marginTop: 7,
  },
  description: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 20,
  },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 13,
    marginBottom: 14,
  },
  error: {
    color: colors.red,
    fontSize: 13,
    marginBottom: 13,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 5,
  },
  cancelButton: {
    minWidth: 105,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
  },
  cancelText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  authorizeButton: {
    minWidth: 125,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: colors.blue,
  },
  authorizeText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.72,
  },
});
