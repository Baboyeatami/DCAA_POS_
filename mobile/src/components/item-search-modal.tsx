import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors } from "@/constants/colors";
import { ApiError, searchItems } from "@/lib/api";
import type { CatalogItem } from "@/types/api";

interface ItemSearchModalProps {
  visible: boolean;
  token: string;
  onClose: () => void;
  onSelect: (item: CatalogItem) => void;
}

export function ItemSearchModal({
  visible,
  token,
  onClose,
  onSelect,
}: ItemSearchModalProps) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSearch() {
    setLoading(true);
    setError("");
    try {
      const result = await searchItems(token, query.trim());
      setItems(result.items);
      if (result.items.length === 0) {
        setError("No matching products were found.");
      }
    } catch (searchError) {
      setError(
        searchError instanceof ApiError
          ? searchError.message
          : "Item search failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  function resetSearch() {
    setQuery("");
    setItems([]);
    setError("");
    setLoading(false);
  }

  function handleClose() {
    resetSearch();
    onClose();
  }

  function handleSelect(item: CatalogItem) {
    resetSearch();
    onSelect(item);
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
          <View style={styles.heading}>
            <View>
              <Text style={styles.eyebrow}>PRODUCT CATALOG</Text>
              <Text style={styles.title}>Search items</Text>
            </View>
            <Pressable
              accessibilityLabel="Close item search"
              accessibilityRole="button"
              onPress={handleClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <View style={styles.searchRow}>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setQuery}
              onSubmitEditing={() => void handleSearch()}
              placeholder="Product name"
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              style={styles.input}
              value={query}
            />
            <Pressable
              accessibilityRole="button"
              disabled={loading}
              onPress={() => void handleSearch()}
              style={({ pressed }) => [
                styles.searchButton,
                pressed && styles.pressed,
              ]}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.searchText}>Search</Text>
              )}
            </Pressable>
          </View>

          {error ? (
            <Text accessibilityLiveRegion="polite" style={styles.message}>
              {error}
            </Text>
          ) : null}

          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => handleSelect(item)}
                style={({ pressed }) => [
                  styles.result,
                  pressed && styles.resultPressed,
                ]}
              >
                <View style={styles.resultDetails}>
                  <Text style={styles.resultName}>{item.name}</Text>
                  <Text numberOfLines={1} style={styles.resultDescription}>
                    {item.description || `Item ID ${item.id}`}
                  </Text>
                </View>
                <Text style={styles.resultPrice}>₱ {item.price}</Text>
              </Pressable>
            )}
            style={styles.list}
          />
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
    width: "74%",
    maxWidth: 850,
    height: "78%",
    padding: 24,
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  heading: {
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
    fontSize: 25,
    fontWeight: "900",
    marginTop: 4,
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
  searchRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
  },
  searchButton: {
    width: 120,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: colors.blue,
  },
  searchText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  message: {
    color: colors.red,
    fontSize: 13,
    marginTop: 12,
  },
  list: {
    flex: 1,
    marginTop: 14,
  },
  result: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  resultPressed: {
    backgroundColor: "#EAF4FD",
  },
  resultDetails: {
    flex: 1,
  },
  resultName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  resultDescription: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  resultPrice: {
    color: colors.green,
    fontSize: 16,
    fontWeight: "900",
  },
  pressed: {
    opacity: 0.65,
  },
});
