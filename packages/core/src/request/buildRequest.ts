import { MAX_REQUEST_BODY_BYTES } from "../models/http.js";
import type { RequestTemplate, ResolvedRequest } from "../models/http.js";
import { validateResolvedRequest } from "../validation/schemas.js";

export interface BuildRequestSuccess {
  ok: true;
  request: ResolvedRequest;
}

export interface BuildRequestFailure {
  ok: false;
  errors: string[];
}

export type BuildRequestResult = BuildRequestSuccess | BuildRequestFailure;

function encodeBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  if (typeof btoa === "function") {
    return btoa(binary);
  }
  // Fallback for environments without global btoa
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] ?? 0;
    const b1 = bytes[i + 1] ?? 0;
    const b2 = bytes[i + 2] ?? 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += chars[(triplet >> 18) & 63];
    out += chars[(triplet >> 12) & 63];
    out += i + 1 < bytes.length ? chars[(triplet >> 6) & 63] : "=";
    out += i + 2 < bytes.length ? chars[triplet & 63] : "=";
  }
  return out;
}

/**
 * Redacts query parameter values and strips any credentials from a URL
 * so history entries and response metadata never leak query secrets.
 */
export function redactUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.username = "";
    parsed.password = "";
    if (parsed.search.length > 0) {
      const redactedPairs: string[] = [];
      for (const [key] of parsed.searchParams.entries()) {
        redactedPairs.push(`${encodeURIComponent(key)}=[REDACTED]`);
      }
      const queryPart = redactedPairs.length > 0 ? `?${redactedPairs.join("&")}` : "";
      return `${parsed.origin}${parsed.pathname}${queryPart}${parsed.hash}`;
    }
    return `${parsed.origin}${parsed.pathname}${parsed.hash}`;
  } catch {
    const qIdx = rawUrl.indexOf("?");
    return qIdx >= 0 ? `${rawUrl.slice(0, qIdx)}?[REDACTED]` : rawUrl;
  }
}

/**
 * Serializes a RequestBody into a string payload + default Content-Type.
 */
export function serializeRequestBody(
  body: ResolvedRequest["body"]
): { payload: string | undefined; defaultContentType: string | undefined; byteLength: number } {
  if (body.kind === "none") {
    return { payload: undefined, defaultContentType: undefined, byteLength: 0 };
  }
  if (body.kind === "json") {
    const byteLength = new TextEncoder().encode(body.content).byteLength;
    return { payload: body.content, defaultContentType: "application/json", byteLength };
  }
  if (body.kind === "text") {
    const byteLength = new TextEncoder().encode(body.content).byteLength;
    return { payload: body.content, defaultContentType: "text/plain; charset=utf-8", byteLength };
  }

  const params = new URLSearchParams();
  for (const field of body.fields) {
    if (field.enabled && field.name.length > 0) {
      params.append(field.name, field.value);
    }
  }
  const encoded = params.toString();
  const byteLength = new TextEncoder().encode(encoded).byteLength;
  return {
    payload: encoded,
    defaultContentType: "application/x-www-form-urlencoded; charset=utf-8",
    byteLength,
  };
}

/**
 * Compiles a RequestTemplate + ephemeral in-memory secrets into a validated,
 * immutable ResolvedRequest ready for transport execution.
 */
export function buildResolvedRequest(
  template: RequestTemplate,
  secrets: Readonly<Record<string, string>>,
  runId: string
): BuildRequestResult {
  const errors: string[] = [];

  // Normalize enabled headers
  const headers: Array<{ name: string; value: string }> = template.headers
    .filter((h) => h.enabled && h.name.trim().length > 0)
    .map((h) => ({ name: h.name.trim(), value: h.value }));

  const hasHeader = (name: string) =>
    headers.some((h) => h.name.toLowerCase() === name.toLowerCase());

  // Apply authentication
  let finalUrl = template.url.trim();

  if (template.auth.kind === "bearer") {
    const token = (secrets[template.auth.secretRef] ?? "").trim();
    if (!token) {
      errors.push("Bearer auth is selected, but no token is set in memory.");
    } else if (hasHeader("authorization")) {
      errors.push(
        "Auth conflict: both Bearer Auth and a manual Authorization header are enabled. Disable one."
      );
    } else {
      headers.push({ name: "Authorization", value: `Bearer ${token}` });
    }
  } else if (template.auth.kind === "basic") {
    const password = secrets[template.auth.passwordSecretRef] ?? "";
    if (hasHeader("authorization")) {
      errors.push(
        "Auth conflict: both Basic Auth and a manual Authorization header are enabled. Disable one."
      );
    } else {
      const encoded = encodeBase64Utf8(`${template.auth.username}:${password}`);
      headers.push({ name: "Authorization", value: `Basic ${encoded}` });
    }
  } else if (template.auth.kind === "api-key") {
    const keyName = template.auth.name.trim();
    const keyValue = secrets[template.auth.secretRef] ?? "";
    if (!keyName) {
      errors.push("API Key auth requires a non-empty key name.");
    } else if (!keyValue) {
      errors.push(`API Key '${keyName}' is selected, but no key value is set in memory.`);
    } else if (template.auth.placement === "header") {
      if (hasHeader(keyName)) {
        errors.push(`Auth conflict: manual header '${keyName}' is already enabled.`);
      } else {
        headers.push({ name: keyName, value: keyValue });
      }
    } else {
      try {
        const parsed = new URL(finalUrl);
        parsed.searchParams.append(keyName, keyValue);
        finalUrl = parsed.toString();
      } catch {
        // URL validation below will report invalid URL cleanly
      }
    }
  }

  // Body JSON validation & default Content-Type
  if (template.body.kind === "json" && template.body.content.trim().length > 0) {
    try {
      JSON.parse(template.body.content);
    } catch (err: unknown) {
      errors.push(
        `Invalid JSON body: ${err instanceof Error ? err.message : "syntax error"}`
      );
    }
  }

  const serialized = serializeRequestBody(template.body);
  if (serialized.byteLength > MAX_REQUEST_BODY_BYTES) {
    errors.push(
      `Request body (${serialized.byteLength} bytes) exceeds maximum limit of ${MAX_REQUEST_BODY_BYTES} bytes (1 MiB).`
    );
  }
  if (serialized.defaultContentType && !hasHeader("content-type")) {
    headers.push({ name: "Content-Type", value: serialized.defaultContentType });
  }

  const validation = validateResolvedRequest({
    runId,
    method: template.method,
    url: finalUrl,
    headers,
    body: template.body,
    timeoutMs: template.timeoutMs,
  });

  if (!validation.success) {
    for (const issue of validation.error.issues) {
      errors.push(issue.message);
    }
  }

  if (errors.length > 0 || !validation.success) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    request: validation.data,
  };
}
