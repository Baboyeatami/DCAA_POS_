import { useNetInfo } from "@react-native-community/netinfo";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useEffect, useMemo, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CartPanel } from "@/components/cart-panel";
import { CatalogPanel } from "@/components/catalog-panel";
import { ItemSearchModal } from "@/components/item-search-modal";
import { ManagerOverrideModal } from "@/components/manager-override-modal";
import { PosHeader } from "@/components/pos-header";
import { colors } from "@/constants/colors";
import { useAuth } from "@/contexts/auth-context";
import {
  addCartLine,
  cartItemCount,
  cartTotalCents,
  removeCartLine,
} from "@/lib/cart";
import {
  ApiError,
  createSale,
  fetchCatalog,
  fetchHealth,
  fetchRegisterStatus,
  findItemByBarcode,
} from "@/lib/api";
import {
  isDecimalQuantity,
  moneyToCents,
  quantityToThousandths,
} from "@/lib/money";
import type {
  CartLine,
  CatalogItem,
  ManagerOverride,
  SaleRequest,
} from "@/types/api";

export function PosScreen() {
  const queryClient = useQueryClient();
  const netInfo = useNetInfo();
  const { session, signOut, clearExpiredSession } = useAuth();
  const token = session!.token;

  const [cart, setCart] = useState<CartLine[]>([]);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [barcode, setBarcode] = useState("");
  const [cashTendered, setCashTendered] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const [searchVisible, setSearchVisible] = useState(false);
  const [managerVisible, setManagerVisible] = useState(false);
  const [managerOverride, setManagerOverride] =
    useState<ManagerOverride | null>(null);
  const [pendingDecimalAdd, setPendingDecimalAdd] = useState(false);
  const [pendingTransactionId, setPendingTransactionId] = useState<string | null>(
    null,
  );
  const [mode, setMode] = useState("Select an item to continue");

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    refetchInterval: 10_000,
    retry: 1,
  });
  const catalogQuery = useQuery({
    queryKey: ["catalog", token],
    queryFn: ({ signal }) => fetchCatalog(token, signal),
  });
  const registerQuery = useQuery({
    queryKey: ["register-status", token],
    queryFn: ({ signal }) => fetchRegisterStatus(token, signal),
    refetchInterval: 30_000,
  });

  const authError = [catalogQuery.error, registerQuery.error].find(
    (error) => error instanceof ApiError && error.status === 401,
  );
  useEffect(() => {
    if (authError) {
      void clearExpiredSession();
    }
  }, [authError, clearExpiredSession]);

  const categories = catalogQuery.data?.categories ?? [];
  const effectiveCategoryId = activeCategoryId || categories[0]?.id || "";
  const online =
    netInfo.isConnected !== false &&
    healthQuery.isSuccess &&
    healthQuery.data.status === "ok";
  const totalCents = useMemo(() => cartTotalCents(cart), [cart]);
  const itemCount = useMemo(() => cartItemCount(cart), [cart]);
  const cashCents = moneyToCents(cashTendered);
  const changeCents = (cashCents ?? 0) - totalCents;

  const barcodeMutation = useMutation({
    mutationFn: (value: string) => findItemByBarcode(token, value),
    onSuccess: (result) => {
      const item = result.items[0];
      if (!item) {
        Alert.alert("Barcode not found", "No inventory item uses this barcode.");
        return;
      }
      appendLine(item, "1");
      setBarcode("");
      setMode(`${item.name} added from barcode`);
    },
    onError: handleRequestError,
  });

  const checkoutMutation = useMutation({
    mutationFn: (request: SaleRequest) => createSale(token, request),
    onSuccess: (receipt) => {
      setCart([]);
      setCashTendered("");
      setSelectedItem(null);
      setManagerOverride(null);
      setPendingTransactionId(null);
      setMode(`Sale ${receipt.receiptNumber} completed`);
      void queryClient.invalidateQueries({ queryKey: ["register-status", token] });
      Alert.alert(
        "Transaction successful",
        `Official Receipt #${receipt.receiptNumber}\nChange: ₱ ${receipt.change}`,
      );
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        ["MANAGER_OVERRIDE_INVALID", "MANAGER_OVERRIDE_REQUIRED"].includes(
          error.code,
        )
      ) {
        setManagerOverride(null);
        setManagerVisible(true);
      }
      handleRequestError(error);
    },
  });

  function appendLine(item: CatalogItem, lineQuantity: string) {
    setCart((current) =>
      addCartLine(current, item, lineQuantity, Crypto.randomUUID()),
    );
    setSelectedItem(null);
    setQuantity("1");
  }

  function handleAddSelected() {
    if (!selectedItem) {
      return;
    }
    const parsedQuantity = quantityToThousandths(quantity);
    if (parsedQuantity === null) {
      Alert.alert(
        "Invalid quantity",
        "Enter a quantity greater than zero with up to three decimal places.",
      );
      return;
    }
    if (isDecimalQuantity(quantity) && !managerOverride) {
      setPendingDecimalAdd(true);
      setManagerVisible(true);
      setMode("Manager authorization required for decimal quantity");
      return;
    }
    appendLine(selectedItem, quantity);
    setMode(`${selectedItem.name} added to cart`);
  }

  function handleManagerAuthorized(override: ManagerOverride) {
    setManagerOverride(override);
    setManagerVisible(false);
    setMode(`Manager override approved by ${override.manager.displayName}`);
    if (pendingDecimalAdd && selectedItem) {
      appendLine(selectedItem, quantity);
    }
    setPendingDecimalAdd(false);
  }

  function handleManagerClose() {
    setManagerVisible(false);
    setPendingDecimalAdd(false);
  }

  function handleBarcodeSubmit() {
    const value = barcode.trim();
    if (value) {
      barcodeMutation.mutate(value);
    }
  }

  function handleSearchSelection(item: CatalogItem) {
    setSelectedItem(item);
    setQuantity("1");
    setSearchVisible(false);
    setMode(`${item.name} selected`);
  }

  function handleRemoveLine(lineId: string) {
    setCart((current) => removeCartLine(current, lineId));
    setPendingTransactionId(null);
    setMode("Item removed from cart");
  }

  function handleCheckout() {
    if (!online) {
      Alert.alert("Server offline", "Reconnect to the POS server before checkout.");
      return;
    }
    if (cashCents === null || cashCents < totalCents) {
      Alert.alert("Insufficient cash", "Enter cash equal to or above the total.");
      return;
    }

    const transactionId = pendingTransactionId ?? Crypto.randomUUID();
    setPendingTransactionId(transactionId);
    checkoutMutation.mutate({
      clientTransactionId: transactionId,
      lines: cart.map((line) => ({
        itemId: line.item.id,
        quantity: line.quantity,
      })),
      cashTendered,
      ...(managerOverride ? { managerOverrideToken: managerOverride.token } : {}),
    });
  }

  function handleRequestError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        void clearExpiredSession();
        return;
      }
      Alert.alert("Request failed", error.message);
      return;
    }
    Alert.alert("Request failed", "The operation could not be completed.");
  }

  function confirmLogout() {
    if (cart.length === 0) {
      void signOut();
      return;
    }
    Alert.alert(
      "Discard current cart?",
      "Logging out will remove the items in this unsaved sale.",
      [
        { text: "Keep working", style: "cancel" },
        {
          text: "Discard and logout",
          style: "destructive",
          onPress: () => void signOut(),
        },
      ],
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <PosHeader
        online={online}
        onLogout={confirmLogout}
        onManagerOverride={() => setManagerVisible(true)}
        overrideActive={Boolean(managerOverride)}
        todaySales={registerQuery.data?.todaySales ?? "0.00"}
        user={session!.user}
      />

      <View style={styles.workspace}>
        <CatalogPanel
          activeCategoryId={effectiveCategoryId}
          barcode={barcode}
          barcodeLoading={barcodeMutation.isPending}
          categories={categories}
          loading={catalogQuery.isLoading}
          onAddItem={handleAddSelected}
          onBarcodeChange={setBarcode}
          onBarcodeSubmit={handleBarcodeSubmit}
          onCategoryChange={setActiveCategoryId}
          onItemSelect={(item) => {
            setSelectedItem(item);
            setQuantity("1");
            setMode(`${item.name} selected; enter quantity`);
          }}
          onOpenSearch={() => setSearchVisible(true)}
          onQuantityChange={setQuantity}
          quantity={quantity}
          selectedItem={selectedItem}
        />
        <CartPanel
          cashTendered={cashTendered}
          changeCents={changeCents}
          checkoutLoading={checkoutMutation.isPending}
          itemCount={itemCount}
          lines={cart}
          onCashChange={(value) => {
            setCashTendered(value);
            setPendingTransactionId(null);
          }}
          onCheckout={handleCheckout}
          onRemoveLine={handleRemoveLine}
          online={online}
          receiptNumber={registerQuery.data?.nextReceiptNumber ?? "----------"}
          totalCents={totalCents}
        />
      </View>

      <View style={styles.statusBar}>
        <Text numberOfLines={1} style={styles.mode}>
          Mode: {mode}
        </Text>
        <Text style={styles.connection}>
          {online
            ? "Connected to local POS server"
            : "Waiting for local POS server"}
        </Text>
      </View>

      <ItemSearchModal
        onClose={() => setSearchVisible(false)}
        onSelect={handleSearchSelection}
        token={token}
        visible={searchVisible}
      />
      <ManagerOverrideModal
        onAuthorized={handleManagerAuthorized}
        onClose={handleManagerClose}
        token={token}
        visible={managerVisible}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  workspace: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
    padding: 12,
    backgroundColor: colors.background,
  },
  statusBar: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  mode: {
    flex: 1,
    color: colors.red,
    fontSize: 12,
    fontWeight: "700",
  },
  connection: {
    color: colors.textMuted,
    fontSize: 11,
  },
});
