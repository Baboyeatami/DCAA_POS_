import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/colors";
import type { User } from "@/types/api";

interface PosHeaderProps {
  user: User;
  online: boolean;
  todaySales: string;
  overrideActive: boolean;
  onManagerOverride: () => void;
  onLogout: () => void;
}

export function PosHeader({
  user,
  online,
  todaySales,
  overrideActive,
  onManagerOverride,
  onLogout,
}: PosHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>D</Text>
        </View>
        <View>
          <Text style={styles.title}>DCAA Point of Sale</Text>
          <Text style={styles.subtitle}>Android cashier terminal</Text>
        </View>
      </View>

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>TODAY&apos;S SALES</Text>
        <Text style={styles.summaryValue}>₱ {todaySales}</Text>
      </View>

      <View style={styles.actions}>
        <View style={[styles.statusChip, online ? styles.online : styles.offline]}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: online ? colors.green : colors.red },
            ]}
          />
          <Text style={styles.statusText}>{online ? "Server online" : "Offline"}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onManagerOverride}
          style={({ pressed }) => [
            styles.secondaryButton,
            overrideActive && styles.overrideActive,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.secondaryText}>
            {overrideActive ? "Override ready" : "Manager override"}
          </Text>
        </Pressable>
        <View style={styles.userBlock}>
          <Text numberOfLines={1} style={styles.userName}>
            {user.displayName}
          </Text>
          <Text style={styles.userRole}>{user.role}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onLogout}
          style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    backgroundColor: colors.navy,
  },
  brand: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logo: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  logoText: {
    color: colors.white,
    fontWeight: "900",
    fontSize: 23,
  },
  title: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    color: "#ABC2D8",
    fontSize: 11,
    marginTop: 2,
  },
  summary: {
    paddingHorizontal: 28,
    alignItems: "center",
  },
  summaryLabel: {
    color: "#9CB7D0",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  summaryValue: {
    color: colors.greenLight,
    fontSize: 19,
    fontWeight: "800",
    marginTop: 2,
  },
  actions: {
    flex: 1.4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
  },
  statusChip: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 11,
    borderRadius: 18,
    gap: 7,
  },
  online: {
    backgroundColor: "rgba(21, 148, 71, 0.18)",
  },
  offline: {
    backgroundColor: "rgba(193, 61, 61, 0.2)",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  secondaryButton: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#4B6E90",
    borderRadius: 10,
  },
  overrideActive: {
    borderColor: colors.greenLight,
    backgroundColor: "rgba(141, 240, 171, 0.12)",
  },
  secondaryText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  userBlock: {
    maxWidth: 120,
    alignItems: "flex-end",
  },
  userName: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "700",
  },
  userRole: {
    color: "#9CB7D0",
    fontSize: 10,
    marginTop: 2,
  },
  logoutButton: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#244F76",
  },
  logoutText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.72,
  },
});
