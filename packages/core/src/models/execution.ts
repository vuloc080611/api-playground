import type { HttpMethod, ResolvedRequest } from "./http.js";

export type TransportId = "browser" | "local";

export interface TransportCapabilities {
  readonly id: TransportId;
  readonly bypassesBrowserCors: boolean;
  readonly supportsForbiddenHeaders: boolean;
  readonly manualRedirectInspection: boolean;
  readonly maxRequestBodyBytes: number;
  readonly maxResponseBodyBytes: number;
}

export interface ResponseHeader {
  name: string;
  value: string;
}

export interface ResponseSnapshot {
  runId: string;
  transport: TransportId;
  method: HttpMethod;
  /** Redacted destination URL (no query secret values or credentials). */
  redactedUrl: string;
  status: number;
  statusText: string;
  headers: ResponseHeader[];
  contentType: string | null;
  /** Decoded body text capped at transport maxResponseBodyBytes. */
  bodyText: string;
  /** Decoded bytes actually read (not raw wire transfer size). */
  decodedBytes: number;
  truncated: boolean;
  durationMs: number;
  receivedAt: string;
}

export type ExecutionErrorKind =
  | "validation"
  | "timeout"
  | "canceled"
  | "browser-network-or-policy"
  | "local-dns"
  | "local-connection"
  | "local-tls"
  | "policy-blocked"
  | "oversize"
  | "internal";

export interface ExecutionError {
  runId: string;
  transport: TransportId;
  kind: ExecutionErrorKind;
  message: string;
  code?: string;
  durationMs: number;
}

export type ExecutionOutcome =
  | { kind: "response"; response: ResponseSnapshot }
  | { kind: "error"; error: ExecutionError }
  | { kind: "canceled"; runId: string; durationMs: number };

export interface RequestTransport {
  readonly id: TransportId;
  capabilities(): TransportCapabilities;
  execute(request: ResolvedRequest, signal: AbortSignal): Promise<ExecutionOutcome>;
}
