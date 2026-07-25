import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors } from "@/constants/colors";
import type { CatalogItem, ShortcutCategory } from "@/types/api";

interface CatalogPanelProps {
  categories: ShortcutCategory[];
  activeCategoryId: string;
  selectedItem: CatalogItem | null;
  quantity: string;
  barcode: string;
  barcodeLoading: boolean;
  loading: boolean;
  onCategoryChange: (categoryId: string) => void;
  onItemSelect: (item: CatalogItem) => void;
  onQuantityChange: (quantity: string) => void;
  onAddItem: () => void;
  onBarcodeChange: (barcode: string) => void;
  onBarcodeSubmit: () => void;
  onOpenSearch: () => void;
}

export function CatalogPanel({
  categories,
  activeCategoryId,
  selectedItem,
  quantity,
  barcode,
  barcodeLoading,
  loading,
  onCategoryChange,
  onItemSelect,
  onQuantityChange,
  onAddItem,
  onBarcodeChange,
  onBarcodeSubmit,
  onOpenSearch,
}: CatalogPanelProps) {
  const activeCategory =
    categories.find((category) => category.id === activeCategoryId) ?? categories[0];

  return (
    <View style={styles.panel}>
      <View style={styles.inputRow}>
        <View style={styles.selectedBlock}>
          <Text style={styles.fieldLabel}>SELECTED ITEM</Text>
          <Text numberOfLines={1} style={styles.selectedName}>
            {selectedItem?.name ?? "Choose an item"}
          </Text>
          <Text style={styles.selectedPrice}>
            {selectedItem ? `₱ ${selectedItem.price}` : "Tap a shortcut or search"}
          </Text>
        </View>
        <View style={styles.quantityBlock}>
          <Text style={styles.fieldLabel}>QUANTITY</Text>
          <TextInput
            accessibilityLabel="Item quantity"
            inputMode="decimal"
            onChangeText={onQuantityChange}
            onSubmitEditing={onAddItem}
            selectTextOnFocus
            style={styles.quantityInput}
            value={quantity}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={!selectedItem}
          onPress={onAddItem}
          style={({ pressed }) => [
            styles.addButton,
            !selectedItem && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.addButtonText}>Add item</Text>
        </Pressable>
      </View>

      <View style={styles.toolsRow}>
        <View style={styles.barcodeField}>
          <Text style={styles.fieldLabel}>BARCODE SCANNER</Text>
          <TextInput
            accessibilityLabel="Barcode scanner input"
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={onBarcodeChange}
            onSubmitEditing={onBarcodeSubmit}
            placeholder="Scan barcode, then press Enter"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={styles.barcodeInput}
            value={barcode}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={barcodeLoading || !barcode.trim()}
          onPress={onBarcodeSubmit}
          style={({ pressed }) => [
            styles.scanButton,
            (barcodeLoading || !barcode.trim()) && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          {barcodeLoading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.scanButtonText}>Find barcode</Text>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onOpenSearch}
          style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}
        >
          <Text style={styles.searchButtonText}>Search items</Text>
        </Pressable>
      </View>

      <View style={styles.categoryRow}>
        {categories.map((category) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: category.id === activeCategoryId }}
            key={category.id}
            onPress={() => onCategoryChange(category.id)}
            style={[
              styles.categoryTab,
              category.id === activeCategoryId && styles.activeCategoryTab,
            ]}
          >
            <Text
              style={[
                styles.categoryText,
                category.id === activeCategoryId && styles.activeCategoryText,
              ]}
            >
              {category.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.grid}
        keyboardShouldPersistTaps="handled"
        style={styles.gridScroll}
      >
        {loading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={colors.blue} />
            <Text style={styles.emptyText}>Loading shortcuts…</Text>
          </View>
        ) : activeCategory?.shortcuts.length ? (
          activeCategory.shortcuts.map((shortcut) => (
            <Pressable
              accessibilityLabel={`${shortcut.item.name}, ${shortcut.item.price} pesos`}
              accessibilityRole="button"
              key={`${activeCategory.id}-${shortcut.slot}`}
              onPress={() => onItemSelect(shortcut.item)}
              style={({ pressed }) => [
                styles.itemTile,
                selectedItem?.id === shortcut.item.id && styles.selectedTile,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.slotBadge}>
                <Text style={styles.slotText}>{shortcut.slot}</Text>
              </View>
              <Text numberOfLines={2} style={styles.itemName}>
                {shortcut.item.name}
              </Text>
              <Text style={styles.itemPrice}>₱ {shortcut.item.price}</Text>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No shortcuts assigned</Text>
            <Text style={styles.emptyText}>
              Assign products through the desktop button settings.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1.45,
    minWidth: 520,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputRow: {
    minHeight: 92,
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  selectedBlock: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 13,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  selectedName: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  selectedPrice: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 3,
  },
  quantityBlock: {
    width: 128,
    justifyContent: "center",
  },
  quantityInput: {
    height: 55,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 25,
    fontWeight: "700",
    textAlign: "center",
  },
  addButton: {
    width: 118,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: colors.blue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "800",
  },
  toolsRow: {
    minHeight: 67,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingTop: 10,
  },
  barcodeField: {
    flex: 1,
  },
  barcodeInput: {
    height: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: 14,
  },
  scanButton: {
    height: 42,
    minWidth: 116,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.navyLight,
  },
  scanButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "800",
  },
  searchButton: {
    height: 42,
    minWidth: 112,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.blue,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  searchButtonText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: "800",
  },
  categoryRow: {
    flexDirection: "row",
    gap: 7,
    marginTop: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  categoryTab: {
    minWidth: 96,
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  activeCategoryTab: {
    borderBottomColor: colors.blue,
  },
  categoryText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  activeCategoryText: {
    color: colors.blue,
  },
  gridScroll: {
    flex: 1,
    marginTop: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    paddingBottom: 8,
  },
  itemTile: {
    width: "31.8%",
    minHeight: 88,
    justifyContent: "space-between",
    padding: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.surfaceMuted,
  },
  selectedTile: {
    borderWidth: 2,
    borderColor: colors.blue,
    backgroundColor: "#EAF4FD",
  },
  slotBadge: {
    alignSelf: "flex-start",
    minWidth: 24,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: "#DCEAF7",
  },
  slotText: {
    color: colors.navyLight,
    fontSize: 10,
    fontWeight: "800",
    textAlign: "center",
  },
  itemName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
    marginVertical: 7,
  },
  itemPrice: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "800",
  },
  emptyState: {
    width: "100%",
    minHeight: 190,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 8,
  },
  disabled: {
    opacity: 0.42,
  },
  pressed: {
    opacity: 0.72,
  },
});
