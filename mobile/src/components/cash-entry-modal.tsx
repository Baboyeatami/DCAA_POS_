import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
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
import {
  centsToMoneyInput,
  formatCents,
  moneyToCents,
  sanitizeMoneyInput,
} from "@/lib/money";

const STANDARD_TENDERS = [2_000, 5_000, 10_000, 20_000, 50_000, 100_000];

interface CashEntryModalProps {
  visible: boolean;
  totalCents: number;
  cashTendered: string;
  changeCents: number;
  canCheckout: boolean;
  checkoutLoading: boolean;
  online: boolean;
  onCashChange: (cash: string) => void;
  onClose: () => void;
  onCheckout: () => void;
}

export function CashEntryModal({
  visible,
  totalCents,
  cashTendered,
  changeCents,
  canCheckout,
  checkoutLoading,
  online,
  onCashChange,
  onClose,
  onCheckout,
}: CashEntryModalProps) {
  const inputRef = useRef<TextInput>(null);
  const [showValidation, setShowValidation] = useState(false);
  const cashCents = moneyToCents(cashTendered);
  const quickTenders = useMemo(
    () =>
      [...new Set([totalCents, ...STANDARD_TENDERS])]
        .filter((amount) => amount >= totalCents)
        .slice(0, 5),
    [totalCents],
  );

  function handleChange(value: string) {
    setShowValidation(false);
    onCashChange(sanitizeMoneyInput(value));
  }

  function handleClose() {
    Keyboard.dismiss();
    setShowValidation(false);
    onClose();
  }

  function handleCheckout() {
    if (!canCheckout) {
      setShowValidation(true);
      return;
    }
    Keyboard.dismiss();
    setShowValidation(false);
    onClose();
    onCheckout();
  }

  const validationMessage = !online
    ? "The server is offline. You can enter cash, but checkout remains disabled."
    : cashTendered && cashCents === null
      ? "Enter a valid amount with no more than two decimal places."
      : cashTendered && changeCents < 0
        ? `Add ₱ ${formatCents(Math.abs(changeCents))} more to complete this sale.`
        : "";

  return (
    <Modal
      animationType="fade"
      onRequestClose={handleClose}
      onShow={() => {
        setShowValidation(false);
        requestAnimationFrame(() => inputRef.current?.focus());
      }}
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
              <Text style={styles.eyebrow}>CASH PAYMENT</Text>
              <Text style={styles.title}>Enter cash tendered</Text>
            </View>
            <Pressable
              accessibilityLabel="Close cash entry"
              accessibilityRole="button"
              disabled={checkoutLoading}
              onPress={handleClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <View style={styles.content}>
            <View style={styles.entryColumn}>
              <Text style={styles.inputLabel}>CASH RECEIVED</Text>
              <View style={styles.inputShell}>
                <Text style={styles.currency}>₱</Text>
                <TextInput
                  ref={inputRef}
                  accessibilityLabel="Cash tendered amount"
                  editable={!checkoutLoading}
                  inputMode="decimal"
                  onChangeText={handleChange}
                  onSubmitEditing={() => Keyboard.dismiss()}
                  placeholder="0.00"
                  placeholderTextColor="#7390AA"
                  returnKeyType="done"
                  selectTextOnFocus
                  style={styles.input}
                  value={cashTendered}
                />
              </View>

              <Text style={styles.quickLabel}>QUICK CASH</Text>
              <View style={styles.quickRow}>
                {quickTenders.map((amount) => (
                  <Pressable
                    accessibilityLabel={
                      amount === totalCents
                        ? "Use exact cash"
                        : `Use ${formatCents(amount)} pesos`
                    }
                    accessibilityRole="button"
                    key={amount}
                    onPress={() => handleChange(centsToMoneyInput(amount))}
                    style={({ pressed }) => [
                      styles.quickButton,
                      amount === totalCents && styles.exactButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickText,
                        amount === totalCents && styles.exactText,
                      ]}
                    >
                      {amount === totalCents
                        ? "Exact"
                        : `₱${formatCents(amount).replace(".00", "")}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.summaryColumn}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>TOTAL</Text>
                <Text style={styles.totalValue}>
                  ₱ {formatCents(totalCents)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>CHANGE</Text>
                <Text
                  style={[
                    styles.changeValue,
                    changeCents < 0 && styles.insufficient,
                  ]}
                >
                  ₱ {formatCents(Math.max(changeCents, 0))}
                </Text>
              </View>

              {validationMessage && (showValidation || cashTendered || !online) ? (
                <Text accessibilityLiveRegion="polite" style={styles.message}>
                  {validationMessage}
                </Text>
              ) : (
                <Text style={styles.readyMessage}>
                  {canCheckout
                    ? "Amount is ready for checkout."
                    : "Enter cash equal to or above the total."}
                </Text>
              )}

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={checkoutLoading}
                  onPress={handleClose}
                  style={({ pressed }) => [
                    styles.useButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.useText}>Use amount</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={!canCheckout || checkoutLoading}
                  onPress={handleCheckout}
                  style={({ pressed }) => [
                    styles.checkoutButton,
                    (!canCheckout || checkoutLoading) && styles.disabled,
                    pressed && styles.pressed,
                  ]}
                >
                  {checkoutLoading ? (
                    <ActivityIndicator color={colors.navy} />
                  ) : (
                    <Text style={styles.checkoutText}>Complete sale</Text>
                  )}
                </Pressable>
              </View>
            </View>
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
    paddingTop: 18,
    paddingHorizontal: 24,
    backgroundColor: "rgba(7, 29, 50, 0.72)",
  },
  card: {
    width: 860,
    maxWidth: "96%",
    padding: 22,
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
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 3,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: colors.surfaceMuted,
  },
  closeText: {
    color: colors.text,
    fontSize: 25,
    lineHeight: 27,
  },
  content: {
    flexDirection: "row",
    gap: 22,
    marginTop: 17,
  },
  entryColumn: {
    flex: 1.2,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  inputShell: {
    height: 62,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.blue,
    borderRadius: 13,
    backgroundColor: "#F5FAFF",
  },
  currency: {
    color: colors.text,
    fontSize: 27,
    fontWeight: "900",
    paddingLeft: 15,
  },
  input: {
    flex: 1,
    height: 60,
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    paddingHorizontal: 12,
    textAlign: "right",
  },
  quickLabel: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.7,
    marginTop: 12,
    marginBottom: 6,
  },
  quickRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  quickButton: {
    minWidth: 68,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surfaceMuted,
  },
  exactButton: {
    borderColor: colors.blue,
    backgroundColor: "#E7F2FD",
  },
  quickText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
  },
  exactText: {
    color: colors.blue,
  },
  summaryColumn: {
    flex: 1,
    justifyContent: "space-between",
    padding: 15,
    borderRadius: 14,
    backgroundColor: colors.navy,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  summaryLabel: {
    color: "#9CB7D0",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  totalValue: {
    color: colors.greenLight,
    fontSize: 22,
    fontWeight: "900",
  },
  changeValue: {
    color: colors.white,
    fontSize: 19,
    fontWeight: "900",
  },
  insufficient: {
    color: "#FFB7B7",
  },
  message: {
    color: "#FFB7B7",
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
  },
  readyMessage: {
    color: "#C5D6E7",
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  useButton: {
    flex: 1,
    minHeight: 43,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#52728E",
    borderRadius: 10,
  },
  useText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "800",
  },
  checkoutButton: {
    flex: 1.25,
    minHeight: 43,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.greenLight,
  },
  checkoutText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: "900",
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.7,
  },
});
