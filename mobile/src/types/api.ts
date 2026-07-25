export interface User {
  id: number;
  username: string;
  displayName: string;
  role: string;
}

export interface Session {
  token: string;
  expiresInSeconds: number;
  sessionId: number;
  user: User;
}

export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  price: string;
  barcode: string | null;
  categoryId: string | null;
}

export interface Shortcut {
  slot: number;
  item: CatalogItem;
}

export interface ShortcutCategory {
  id: string;
  name: string;
  shortcuts: Shortcut[];
}

export interface CatalogResponse {
  categories: ShortcutCategory[];
}

export interface ItemSearchResponse {
  items: CatalogItem[];
}

export interface RegisterStatus {
  nextReceiptNumber: string;
  todaySales: string;
  businessDate: string;
}

export interface CartLine {
  id: string;
  item: CatalogItem;
  quantity: string;
}

export interface SaleRequest {
  clientTransactionId: string;
  lines: {
    itemId: string;
    quantity: string;
  }[];
  cashTendered: string;
  managerOverrideToken?: string;
}

export interface SaleReceipt {
  saleId: number;
  receiptNumber: string;
  total: string;
  cashTendered: string;
  change: string;
  createdAt: string;
}

export interface ManagerOverride {
  token: string;
  expiresInSeconds: number;
  overrideId: number;
  manager: {
    id: number;
    displayName: string;
  };
}

export interface ApiErrorBody {
  code: string;
  message: string;
  retryable: boolean;
  fieldErrors?: Record<string, string[]>;
}
