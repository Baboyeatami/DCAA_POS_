import { ActivityIndicator, StyleSheet, View } from "react-native";

import { LoginScreen } from "@/components/login-screen";
import { PosScreen } from "@/components/pos-screen";
import { colors } from "@/constants/colors";
import { useAuth } from "@/contexts/auth-context";
import { useServerConnection } from "@/contexts/server-context";

export default function HomeScreen() {
  const { session, isRestoring } = useAuth();
  const { isRestoring: isServerRestoring } = useServerConnection();

  if (isRestoring || isServerRestoring) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.blue} />
      </View>
    );
  }

  return session ? <PosScreen /> : <LoginScreen />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});
