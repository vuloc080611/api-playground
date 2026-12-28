export const HTTP_METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
] as const;

export type HttpMethod = (typeof HTTP_METHODS)[number];

export interface KeyValue {
  id: string;
  name: string;
  value: string;
  enabled: boolean;
  secret?: boolean;
}

export type RequestBody =
  | { kind: "none" }
  | { kind: "json"; content: string }
  | { kind: "text"; content: string }
  | { kind: "urlencoded"; fields: KeyValue[] };

/**
 * AuthTemplate stores only non-secret configuration and references.
 * Secret values (tokens, passwords, API keys) live in memory only
 * and are never persisted to browser storage or workspace exports.
 */
export type AuthTemplate =
  | { kind: "none" }
  | { kind: "bearer"; secretRef: string }
  | { kind: "basic"; username: string; passwordSecretRef: string }
  | { kind: "api-key"; name: string; placement: "header" | "query"; secretRef: string };

/**
 * Unresolved, persistable request definition (may contain {{variable}} placeholders).
 */
export interface RequestTemplate {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValue[];
  headers: KeyValue[];
  body: RequestBody;
  auth: AuthTemplate;
  timeoutMs: number;
}

/**
 * Immutable, fully resolved request ready for transport execution.
 * Never persisted directly to storage.
 */
export interface ResolvedRequest {
  runId: string;
  method: HttpMethod;
  url: string;
  headers: ReadonlyArray<{ name: string; value: string }>;
  body: RequestBody;
  timeoutMs: number;
}

export const DEFAULT_TIMEOUT_MS = 30_000;
export const MIN_TIMEOUT_MS = 1_000;
export const MAX_TIMEOUT_MS = 120_000;
export const MAX_URL_LENGTH = 8_192;
export const MAX_REQUEST_BODY_BYTES = 1 * 1024 * 1024; // 1 MiB
export const MAX_RESPONSE_BODY_BYTES = 5 * 1024 * 1024; // 5 MiB

export function createDefaultRequestTemplate(id = "req-default"): RequestTemplate {
  return {
    id,
    name: "Untitled Request",
    method: "GET",
    url: "",
    params: [],
    headers: [],
    body: { kind: "none" },
    auth: { kind: "none" },
    timeoutMs: DEFAULT_TIMEOUT_MS,
  };
}
