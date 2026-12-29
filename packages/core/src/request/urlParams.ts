import type { KeyValue } from "../models/http.js";

/**
 * Splits a raw URL string into base (before '?') and query string (between '?' and '#'),
 * preserving any hash fragment separately. Works even on partial or templated URLs
 * containing `{{variable}}` placeholders.
 */
export function splitUrlParts(rawUrl: string): {
  base: string;
  query: string | null;
  hash: string;
} {
  const hashIdx = rawUrl.indexOf("#");
  const withoutHash = hashIdx >= 0 ? rawUrl.slice(0, hashIdx) : rawUrl;
  const hash = hashIdx >= 0 ? rawUrl.slice(hashIdx) : "";

  const qIdx = withoutHash.indexOf("?");
  if (qIdx < 0) {
    return { base: withoutHash, query: null, hash };
  }

  return {
    base: withoutHash.slice(0, qIdx),
    query: withoutHash.slice(qIdx + 1),
    hash,
  };
}

function safeDecodeQueryComponent(raw: string): string {
  // Keep {{variable}} templates untouched if present
  try {
    return decodeURIComponent(raw.replace(/\+/g, " "));
  } catch {
    return raw;
  }
}

function encodeQueryComponentPreservingTemplates(raw: string): string {
  // Encode everything except {{...}} template tokens so variables stay readable
  return raw
    .split(/(\{\{[^}]+\}\})/g)
    .map((part) => (/^\{\{[^}]+\}\}$/.test(part) ? part : encodeURIComponent(part)))
    .join("");
}

/**
 * Parses query parameters from a raw URL string into KeyValue rows,
 * preserving duplicate keys and reusing existing enabled row IDs where possible
 * while retaining disabled rows from `existingParams`.
 */
export function syncParamsFromUrl(rawUrl: string, existingParams: KeyValue[]): KeyValue[] {
  const { query } = splitUrlParts(rawUrl);
  const disabledRows = existingParams.filter((p) => !p.enabled);
  const existingEnabled = existingParams.filter((p) => p.enabled);

  if (query === null || query.length === 0) {
    return disabledRows;
  }

  const parsedEnabled: KeyValue[] = [];
  const pairs = query.split("&");

  pairs.forEach((pair, idx) => {
    if (pair.length === 0) return;
    const eqIdx = pair.indexOf("=");
    const rawName = eqIdx >= 0 ? pair.slice(0, eqIdx) : pair;
    const rawValue = eqIdx >= 0 ? pair.slice(eqIdx + 1) : "";

    const prev = existingEnabled[idx];
    parsedEnabled.push({
      id: prev?.id ?? `param-${Date.now()}-${idx}`,
      name: safeDecodeQueryComponent(rawName),
      value: safeDecodeQueryComponent(rawValue),
      enabled: true,
      secret: prev?.secret,
    });
  });

  return [...parsedEnabled, ...disabledRows];
}

/**
 * Rebuilds the URL string from enabled KeyValue query params while preserving
 * the base URL, hash fragment, duplicate keys, and `{{variable}}` tokens.
 */
export function applyParamsToUrl(rawUrl: string, params: KeyValue[]): string {
  const { base, hash } = splitUrlParts(rawUrl);
  const active = params.filter((p) => p.enabled && (p.name.length > 0 || p.value.length > 0));

  if (active.length === 0) {
    return `${base}${hash}`;
  }

  const queryString = active
    .map((p) => {
      const k = encodeQueryComponentPreservingTemplates(p.name);
      const v = encodeQueryComponentPreservingTemplates(p.value);
      return `${k}=${v}`;
    })
    .join("&");

  return `${base}?${queryString}${hash}`;
}

/**
 * Parses bulk text (lines of `key: value` or `key=value`) into KeyValue rows.
 */
export function parseBulkKeyValueText(
  text: string,
  separator: ":" | "=" = ":"
): KeyValue[] {
  const rows: KeyValue[] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    const disabled = trimmed.startsWith("#") || trimmed.startsWith("//");
    const cleaned = disabled ? trimmed.replace(/^(#|\/\/)\s*/, "") : trimmed;
    const sepIdx = cleaned.indexOf(separator);

    if (sepIdx < 0) {
      rows.push({
        id: `kv-${Date.now()}-${idx}`,
        name: cleaned.trim(),
        value: "",
        enabled: !disabled,
      });
      return;
    }

    rows.push({
      id: `kv-${Date.now()}-${idx}`,
      name: cleaned.slice(0, sepIdx).trim(),
      value: cleaned.slice(sepIdx + 1).trim(),
      enabled: !disabled,
    });
  });

  return rows;
}

/**
 * Formats KeyValue rows into bulk text for editing.
 */
export function formatBulkKeyValueText(
  rows: KeyValue[],
  separator: ":" | "=" = ":"
): string {
  return rows
    .filter((r) => r.name.length > 0 || r.value.length > 0)
    .map((r) => {
      const prefix = r.enabled ? "" : "# ";
      return separator === ":" ? `${prefix}${r.name}: ${r.value}` : `${prefix}${r.name}=${r.value}`;
    })
    .join("\n");
}
