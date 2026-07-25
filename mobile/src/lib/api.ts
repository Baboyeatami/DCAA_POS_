import type {
  ApiErrorBody,
  CatalogResponse,
  ItemSearchResponse,
  ManagerOverride,
  RegisterStatus,
  SaleReceipt,
  SaleRequest,
  Session,
} from "@/types/api";

const developmentUrl = "http://10.0.2.2:3000";
export const defaultApiBaseUrl =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ?? developmentUrl;

let activeApiBaseUrl = defaultApiBaseUrl;

export function getApiBaseUrl(): string {
  return activeApiBaseUrl;
}

export function normalizeApiBaseUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error("Enter the POS server address.");
  }

  const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `http://${trimmed}`;
  const parsed = new URL(withProtocol);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("The server address must use HTTP or HTTPS.");
  }
  if (!parsed.hostname || parsed.username || parsed.password) {
    throw new Error("Enter a valid POS server address.");
  }
  if (
    (parsed.pathname && parsed.pathname !== "/") ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error("Enter only the server address, without a path or query.");
  }

  return `${parsed.protocol}//${parsed.host}`;
}

export function configureApiBaseUrl(value: string): string {
  activeApiBaseUrl = normalizeApiBaseUrl(value);
  return activeApiBaseUrl;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  token?: string;
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
      ...(options.signal ? { signal: options.signal } : {}),
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_UNAVAILABLE",
      "The POS server cannot be reached.",
      true,
    );
  }

  if (!response.ok) {
    const fallback: ApiErrorBody = {
      code: "REQUEST_FAILED",
      message: "The server could not complete the request.",
      retryable: response.status >= 500,
    };
    const body = (await response.json().catch(() => fallback)) as ApiErrorBody;
    throw new ApiError(response.status, body.code, body.message, body.retryable);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function testApiConnection(value: string): Promise<string> {
  const normalized = normalizeApiBaseUrl(value);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6_000);

  try {
    const response = await fetch(`${normalized}/health`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new ApiError(
        response.status,
        "HEALTH_CHECK_FAILED",
        `The server responded with HTTP ${response.status}.`,
        response.status >= 500,
      );
    }
    const body = (await response.json()) as { status?: string };
    if (body.status !== "ok") {
      throw new ApiError(
        response.status,
        "HEALTH_CHECK_FAILED",
        "The address responded, but it is not a compatible POS API.",
        false,
      );
    }
    return normalized;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      0,
      "NETWORK_UNAVAILABLE",
      "The POS server could not be reached at this address.",
      true,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export function login(
  username: string,
  password: string,
  deviceName = "DCAA Android Tablet",
): Promise<Session> {
  return apiRequest<Session>("/api/v1/auth/login", {
    method: "POST",
    body: { username, password, deviceName },
  });
}

export function logout(token: string): Promise<void> {
  return apiRequest<void>("/api/v1/auth/logout", {
    token,
    method: "POST",
  });
}

export function fetchHealth(signal?: AbortSignal): Promise<{ status: string }> {
  return apiRequest<{ status: string }>("/health", signal ? { signal } : {});
}

export function fetchCatalog(
  token: string,
  signal?: AbortSignal,
): Promise<CatalogResponse> {
  return apiRequest<CatalogResponse>("/api/v1/catalog/shortcuts", {
    token,
    ...(signal ? { signal } : {}),
  });
}

export function searchItems(
  token: string,
  query: string,
): Promise<ItemSearchResponse> {
  return apiRequest<ItemSearchResponse>(
    `/api/v1/items?query=${encodeURIComponent(query)}`,
    { token },
  );
}

export function findItemByBarcode(
  token: string,
  barcode: string,
): Promise<ItemSearchResponse> {
  return apiRequest<ItemSearchResponse>(
    `/api/v1/items?barcode=${encodeURIComponent(barcode)}`,
    { token },
  );
}

export function fetchRegisterStatus(
  token: string,
  signal?: AbortSignal,
): Promise<RegisterStatus> {
  return apiRequest<RegisterStatus>("/api/v1/register/status", {
    token,
    ...(signal ? { signal } : {}),
  });
}

export function requestManagerOverride(
  token: string,
  username: string,
  password: string,
): Promise<ManagerOverride> {
  return apiRequest<ManagerOverride>("/api/v1/auth/manager-override", {
    token,
    method: "POST",
    body: { username, password },
  });
}

export function createSale(
  token: string,
  sale: SaleRequest,
): Promise<SaleReceipt> {
  return apiRequest<SaleReceipt>("/api/v1/sales", {
    token,
    method: "POST",
    body: sale,
  });
}
