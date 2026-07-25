import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors } from "@/constants/colors";
import { useServerConnection } from "@/contexts/server-context";
import { ApiError, testApiConnection } from "@/lib/api";

interface ServerSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ServerSettingsModal({
  visible,
  onClose,
}: ServerSettingsModalProps) {
  const {
    apiBaseUrl,
    defaultApiBaseUrl,
    saveApiBaseUrl,
    restoreDefaultApiBaseUrl,
  } = useServerConnection();
  const [address, setAddress] = useState(apiBaseUrl);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function handleConnectAndSave() {
    setIsSaving(true);
    setMessage("Testing server connection…");
    setIsError(false);
    try {
      const normalized = await testApiConnection(address);
      await saveApiBaseUrl(normalized);
      setAddress(normalized);
      setMessage(`Connected to ${normalized}`);
      onClose();
    } catch (connectionError) {
      setMessage(
        connectionError instanceof ApiError || connectionError instanceof Error
          ? connectionError.message
          : "The server connection could not be saved.",
      );
      setIsError(true);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRestoreDefault() {
    setIsSaving(true);
    setMessage("");
    setIsError(false);
    try {
      await restoreDefaultApiBaseUrl();
      setAddress(defaultApiBaseUrl);
      setMessage("The build-default server address has been restored.");
    } catch {
      setMessage("The default server address could not be restored.");
      setIsError(true);
    } finally {
      setIsSaving(false);
    }
  }

  function handleClose() {
    setAddress(apiBaseUrl);
    setMessage("");
    setIsError(false);
    onClose();
  }

  return (
    <Modal
      animationType="fade"
      onRequestClose={handleClose}
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <View style={styles.card}>
          <View style={styles.headingRow}>
            <View>
              <Text style={styles.eyebrow}>SERVER CONNECTION</Text>
              <Text style={styles.title}>Connect this tablet</Text>
            </View>
            <Pressable
              accessibilityLabel="Close server settings"
              accessibilityRole="button"
              disabled={isSaving}
              onPress={handleClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <Text style={styles.description}>
            Enter the Node.js API address on your local network. The tablet saves
            this address and uses it after restarts.
          </Text>

          <Text style={styles.label}>API server address</Text>
          <TextInput
            accessibilityLabel="API server address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!isSaving}
            keyboardType="url"
            onChangeText={setAddress}
            onSubmitEditing={() => void handleConnectAndSave()}
            placeholder="http://192.168.1.180:3000"
            placeholderTextColor={colors.textMuted}
            returnKeyType="go"
            selectTextOnFocus
            style={styles.input}
            value={address}
          />
          <Text style={styles.hint}>
            You may enter an IP and port without “http://”. HTTPS is recommended
            for production.
          </Text>

          {message ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.message, isError && styles.error]}
            >
              {message}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={isSaving}
              onPress={() => void handleRestoreDefault()}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryText}>Restore build default</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={isSaving}
              onPress={() => void handleConnectAndSave()}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
                isSaving && styles.disabled,
              ]}
            >
              {isSaving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryText}>Test and save</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 36,
    paddingHorizontal: 30,
    backgroundColor: colors.overlay,
  },
  card: {
    width: 620,
    maxWidth: "92%",
    padding: 28,
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900",
    marginTop: 5,
  },
  closeButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
  },
  closeText: {
    color: colors.text,
    fontSize: 26,
    lineHeight: 28,
  },
  description: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 20,
  },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 7,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 17,
    paddingHorizontal: 14,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 7,
  },
  message: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 13,
  },
  error: {
    color: colors.red,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 22,
  },
  secondaryButton: {
    minWidth: 175,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
  },
  secondaryText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  primaryButton: {
    minWidth: 145,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: colors.blue,
  },
  primaryText: {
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
