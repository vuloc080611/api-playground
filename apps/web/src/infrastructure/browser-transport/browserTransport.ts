import {
  MAX_REQUEST_BODY_BYTES,
  MAX_RESPONSE_BODY_BYTES,
  redactUrl,
  serializeRequestBody,
} from "@api-playground/core";
import type {
  ExecutionOutcome,
  RequestTransport,
  ResolvedRequest,
  ResponseHeader,
  TransportCapabilities,
} from "@api-playground/core";

async function readResponseStreamCapped(
  response: Response,
  maxBytes: number
): Promise<{ text: string; decodedBytes: number; truncated: boolean }> {
  if (!response.body) {
    const text = await response.text();
    const bytes = new TextEncoder().encode(text).byteLength;
    return { text, decodedBytes: bytes, truncated: false };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  let truncated = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      const remaining = maxBytes - totalBytes;
      if (value.byteLength > remaining) {
        if (remaining > 0) {
          chunks.push(value.subarray(0, remaining));
          totalBytes += remaining;
        }
        truncated = true;
        await reader.cancel();
        break;
      }

      chunks.push(value);
      totalBytes += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder("utf-8", { fatal: false }).decode(combined);
  return { text, decodedBytes: totalBytes, truncated };
}

export class BrowserTransport implements RequestTransport {
  readonly id = "browser" as const;

  capabilities(): TransportCapabilities {
    return {
      id: "browser",
      bypassesBrowserCors: false,
      supportsForbiddenHeaders: false,
      manualRedirectInspection: false,
      maxRequestBodyBytes: MAX_REQUEST_BODY_BYTES,
      maxResponseBodyBytes: MAX_RESPONSE_BODY_BYTES,
    };
  }

  async execute(request: ResolvedRequest, externalSignal: AbortSignal): Promise<ExecutionOutcome> {
    const startedAt = performance.now();
    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => controller.abort();
    if (externalSignal.aborted) {
      return { kind: "canceled", runId: request.runId, durationMs: 0 };
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });

    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, request.timeoutMs);

    try {
      const headers = new Headers();
      for (const h of request.headers) {
        headers.append(h.name, h.value);
      }

      const serialized = serializeRequestBody(request.body);
      const init: RequestInit = {
        method: request.method,
        headers,
        credentials: "omit",
        signal: controller.signal,
      };

      if (request.method !== "GET" && request.method !== "HEAD" && serialized.payload !== undefined) {
        init.body = serialized.payload;
      }

      const response = await fetch(request.url, init);

      const responseHeaders: ResponseHeader[] = [];
      response.headers.forEach((value, name) => {
        responseHeaders.push({ name, value });
      });

      const isBodyless = request.method === "HEAD" || response.status === 204 || response.status === 304;
      const bodyResult = isBodyless
        ? { text: "", decodedBytes: 0, truncated: false }
        : await readResponseStreamCapped(response, MAX_RESPONSE_BODY_BYTES);

      const durationMs = Math.max(1, Math.round(performance.now() - startedAt));

      return {
        kind: "response",
        response: {
          runId: request.runId,
          transport: "browser",
          method: request.method,
          redactedUrl: redactUrl(request.url),
          status: response.status,
          statusText: response.statusText,
          headers: responseHeaders,
          contentType: response.headers.get("content-type"),
          bodyText: bodyResult.text,
          decodedBytes: bodyResult.decodedBytes,
          truncated: bodyResult.truncated,
          durationMs,
          receivedAt: new Date().toISOString(),
        },
      };
    } catch (err: unknown) {
      const durationMs = Math.max(1, Math.round(performance.now() - startedAt));

      if (timedOut) {
        return {
          kind: "error",
          error: {
            runId: request.runId,
            transport: "browser",
            kind: "timeout",
            message: `Request timed out after ${Math.round(request.timeoutMs / 1000)}s.`,
            durationMs,
          },
        };
      }

      if (externalSignal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
        return { kind: "canceled", runId: request.runId, durationMs };
      }

      return {
        kind: "error",
        error: {
          runId: request.runId,
          transport: "browser",
          kind: "browser-network-or-policy",
          message:
            err instanceof Error
              ? err.message
              : "Browser could not complete the request.",
          durationMs,
        },
      };
    } finally {
      clearTimeout(timeoutTimer);
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export const browserTransport = new BrowserTransport();
