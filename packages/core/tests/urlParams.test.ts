import { describe, expect, it } from "vitest";
import {
  applyParamsToUrl,
  formatBulkKeyValueText,
  parseBulkKeyValueText,
  syncParamsFromUrl,
} from "../src/index.js";
import type { KeyValue } from "../src/index.js";

describe("URL <-> Query Params 2-way sync", () => {
  it("parses duplicate query params and preserves disabled rows", () => {
    const existing: KeyValue[] = [
      { id: "p1", name: "tag", value: "a", enabled: true },
      { id: "p-off", name: "debug", value: "1", enabled: false },
    ];

    const synced = syncParamsFromUrl("https://api.example.com/items?tag=ts&tag=react&limit=20", existing);
    expect(synced).toHaveLength(4);
    expect(synced[0]).toMatchObject({ id: "p1", name: "tag", value: "ts", enabled: true });
    expect(synced[1]).toMatchObject({ name: "tag", value: "react", enabled: true });
    expect(synced[2]).toMatchObject({ name: "limit", value: "20", enabled: true });
    expect(synced[3]).toMatchObject({ id: "p-off", name: "debug", value: "1", enabled: false });
  });

  it("applies enabled params to URL while preserving hash and {{variable}} templates", () => {
    const params: KeyValue[] = [
      { id: "1", name: "q", value: "hello world", enabled: true },
      { id: "2", name: "token", value: "{{apiToken}}", enabled: true },
      { id: "3", name: "ignored", value: "off", enabled: false },
    ];

    const nextUrl = applyParamsToUrl("https://{{host}}/search?old=1#top", params);
    expect(nextUrl).toBe("https://{{host}}/search?q=hello%20world&token={{apiToken}}#top");
  });

  it("strips query string cleanly when all params are disabled or empty", () => {
    const params: KeyValue[] = [{ id: "1", name: "page", value: "2", enabled: false }];
    expect(applyParamsToUrl("https://api.example.com/users?page=2#sec", params)).toBe(
      "https://api.example.com/users#sec"
    );
  });

  it("round-trips bulk key-value text including commented disabled rows", () => {
    const parsed = parseBulkKeyValueText("Accept: application/json\n# X-Debug: true", ":");
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({ name: "Accept", value: "application/json", enabled: true });
    expect(parsed[1]).toMatchObject({ name: "X-Debug", value: "true", enabled: false });

    const formatted = formatBulkKeyValueText(parsed, ":");
    expect(formatted).toBe("Accept: application/json\n# X-Debug: true");
  });
});
