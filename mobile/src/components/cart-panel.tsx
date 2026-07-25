import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { CashEntryModal } from "@/components/cash-entry-modal";
import { colors } from "@/constants/colors";
import { formatCents, lineTotalCents } from "@/lib/money";
import type { CartLine } from "@/types/api";

interface CartPanelProps {
  receiptNumber: string;
  lines: CartLine[];
  itemCount: number;
  totalCents: number;
  cashTendered: string;
  changeCents: number;
  online: boolean;
  checkoutLoading: boolean;
  onCashChange: (cash: string) => void;
  onRemoveLine: (lineId: string) => void;
  onCheckout: () => void;
}

export function CartPanel({
  receiptNumber,
  lines,
  itemCount,
  totalCents,
  cashTendered,
  changeCents,
  online,
  checkoutLoading,
  onCashChange,
  onRemoveLine,
  onCheckout,
}: CartPanelProps) {
  const [cashEntryVisible, setCashEntryVisible] = useState(false);
  const canCheckout =
    online &&
    lines.length > 0 &&
    changeCents >= 0 &&
    cashTendered.trim().length > 0 &&
    !checkoutLoading;

  return (
    <View style={styles.panel}>
      <View style={styles.headingRow}>
        <View>
          <Text style={styles.eyebrow}>CURRENT SALE</Text>
          <Text style={styles.receipt}>OR #{receiptNumber}</Text>
        </View>
        <View style={styles.itemBadge}>
          <Text style={styles.itemCount}>{itemCount.toLocaleString("en-PH")}</Text>
          <Text style={styles.itemLabel}>items</Text>
        </View>
      </View>

      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeaderText, styles.productColumn]}>PRODUCT</Text>
        <Text style={[styles.tableHeaderText, styles.numberColumn]}>QTY</Text>
        <Text style={[styles.tableHeaderText, styles.numberColumn]}>TOTAL</Text>
        <View style={styles.removeColumn} />
      </View>

      <FlatList
        contentContainerStyle={lines.length ? styles.listContent : styles.emptyList}
        data={lines}
        keyExtractor={(line) => line.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <View style={styles.line}>
            <View style={styles.productColumn}>
              <Text numberOfLines={1} style={styles.productName}>
                {item.item.name}
              </Text>
              <Text style={styles.unitPrice}>₱ {item.item.price} each</Text>
            </View>
            <Text style={[styles.lineNumber, styles.numberColumn]}>
              {item.quantity}
            </Text>
            <Text style={[styles.lineTotal, styles.numberColumn]}>
              {formatCents(lineTotalCents(item.item.price, item.quantity))}
            </Text>
            <Pressable
              accessibilityLabel={`Remove ${item.item.name}`}
              accessibilityRole="button"
              onPress={() => onRemoveLine(item.id)}
              style={({ pressed }) => [
                styles.removeButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.removeText}>×</Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>▤</Text>
            <Text style={styles.emptyTitle}>Cart is empty</Text>
            <Text style={styles.emptyText}>Select a product to begin the sale.</Text>
          </View>
        }
        style={styles.list}
      />

      <View style={styles.checkout}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>GRAND TOTAL</Text>
          <Text style={styles.totalValue}>₱ {formatCents(totalCents)}</Text>
        </View>

        <View style={styles.cashRow}>
          <View style={styles.cashField}>
            <Text style={styles.cashLabel}>CASH TENDERED</Text>
            <Pressable
              accessibilityLabel="Cash tendered"
              accessibilityHint="Opens a keyboard-friendly cash entry screen"
              accessibilityRole="button"
              disabled={lines.length === 0 || checkoutLoading}
              onPress={() => setCashEntryVisible(true)}
              style={({ pressed }) => [
                styles.cashInputButton,
                pressed && styles.cashInputPressed,
                (lines.length === 0 || checkoutLoading) && styles.disabled,
              ]}
            >
              <Text
                style={[
                  styles.cashInputText,
                  !cashTendered && styles.cashInputPlaceholder,
                ]}
              >
                {cashTendered || "0.00"}
              </Text>
              <Text style={styles.cashInputHint}>Tap to enter</Text>
            </Pressable>
          </View>
          <View style={styles.changeBlock}>
            <Text style={styles.changeLabel}>CHANGE</Text>
            <Text
              style={[
                styles.changeValue,
                changeCents < 0 && styles.insufficientChange,
              ]}
            >
              ₱ {formatCents(Math.max(changeCents, 0))}
            </Text>
          </View>
        </View>

        {!online ? (
          <Text accessibilityLiveRegion="polite" style={styles.offlineMessage}>
            Checkout is disabled until the POS server reconnects.
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={!canCheckout}
          onPress={onCheckout}
          style={({ pressed }) => [
            styles.checkoutButton,
            !canCheckout && styles.disabled,
            pressed && styles.checkoutPressed,
          ]}
        >
          {checkoutLoading ? (
            <ActivityIndicator color={colors.navy} />
          ) : (
            <Text style={styles.checkoutText}>Complete cash sale</Text>
          )}
        </Pressable>
      </View>

      <CashEntryModal
        canCheckout={canCheckout}
        cashTendered={cashTendered}
        changeCents={changeCents}
        checkoutLoading={checkoutLoading}
        onCashChange={onCashChange}
        onCheckout={onCheckout}
        onClose={() => setCashEntryVisible(false)}
        online={online}
        totalCents={totalCents}
        visible={cashEntryVisible}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 0.9,
    minWidth: 390,
    overflow: "hidden",
    borderRadius: 18,
    backgroundColor: colors.navy,
  },
  headingRow: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#315472",
  },
  eyebrow: {
    color: "#9CB7D0",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.9,
  },
  receipt: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "800",
    marginTop: 4,
  },
  itemBadge: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: "#1C466D",
    gap: 5,
  },
  itemCount: {
    color: colors.greenLight,
    fontSize: 17,
    fontWeight: "900",
  },
  itemLabel: {
    color: "#C5D6E7",
    fontSize: 11,
  },
  tableHeader: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    backgroundColor: "#173B5C",
  },
  tableHeaderText: {
    color: "#9CB7D0",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  productColumn: {
    flex: 1,
  },
  numberColumn: {
    width: 66,
    textAlign: "right",
  },
  removeColumn: {
    width: 38,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  emptyList: {
    flexGrow: 1,
  },
  line: {
    minHeight: 61,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#284A67",
  },
  productName: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "700",
  },
  unitPrice: {
    color: "#8EABC4",
    fontSize: 10,
    marginTop: 3,
  },
  lineNumber: {
    color: "#C5D6E7",
    fontSize: 12,
  },
  lineTotal: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "800",
  },
  removeButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
    borderRadius: 9,
    backgroundColor: "rgba(193, 61, 61, 0.2)",
  },
  removeText: {
    color: "#FFB7B7",
    fontSize: 21,
    lineHeight: 22,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  emptyIcon: {
    color: "#55738E",
    fontSize: 34,
  },
  emptyTitle: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 10,
  },
  emptyText: {
    color: "#8EABC4",
    fontSize: 12,
    marginTop: 5,
  },
  checkout: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: "#315472",
    backgroundColor: "#143A5D",
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 11,
  },
  totalLabel: {
    color: "#9CB7D0",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  totalValue: {
    color: colors.greenLight,
    fontSize: 30,
    fontWeight: "900",
  },
  cashRow: {
    flexDirection: "row",
    gap: 11,
  },
  cashField: {
    flex: 1,
  },
  cashLabel: {
    color: "#9CB7D0",
    fontSize: 9,
    fontWeight: "800",
    marginBottom: 4,
  },
  cashInputButton: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#52728E",
    borderRadius: 10,
    backgroundColor: "#0E2D49",
    paddingHorizontal: 12,
  },
  cashInputPressed: {
    borderColor: colors.greenLight,
    backgroundColor: "#163C5C",
  },
  cashInputText: {
    color: colors.white,
    fontSize: 22,
    fontWeight: "800",
  },
  cashInputPlaceholder: {
    color: "#7390AA",
  },
  cashInputHint: {
    color: "#8EABC4",
    fontSize: 9,
    fontWeight: "700",
  },
  changeBlock: {
    width: 135,
    justifyContent: "center",
    alignItems: "flex-end",
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: "#1B486E",
  },
  changeLabel: {
    color: "#9CB7D0",
    fontSize: 9,
    fontWeight: "800",
  },
  changeValue: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "800",
    marginTop: 4,
  },
  insufficientChange: {
    color: "#FFB7B7",
  },
  offlineMessage: {
    color: "#FFB7B7",
    fontSize: 11,
    textAlign: "center",
    marginTop: 9,
  },
  checkoutButton: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: colors.greenLight,
    marginTop: 11,
  },
  checkoutPressed: {
    opacity: 0.75,
  },
  checkoutText: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: "900",
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.65,
  },
});
