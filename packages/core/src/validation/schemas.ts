import { z } from "zod";
import {
  DEFAULT_TIMEOUT_MS,
  HTTP_METHODS,
  MAX_TIMEOUT_MS,
  MAX_URL_LENGTH,
  MIN_TIMEOUT_MS,
} from "../models/http.js";

const HEADER_NAME_RE = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const CRLF_RE = /[\r\n]/;

export const httpMethodSchema = z.enum(HTTP_METHODS);

export const keyValueSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  value: z.string(),
  enabled: z.boolean(),
  secret: z.boolean().optional(),
});

export const requestBodySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }),
  z.object({ kind: z.literal("json"), content: z.string() }),
  z.object({ kind: z.literal("text"), content: z.string() }),
  z.object({ kind: z.literal("urlencoded"), fields: z.array(keyValueSchema) }),
]);

export const authTemplateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }),
  z.object({ kind: z.literal("bearer"), secretRef: z.string().min(1) }),
  z.object({
    kind: z.literal("basic"),
    username: z.string(),
    passwordSecretRef: z.string().min(1),
  }),
  z.object({
    kind: z.literal("api-key"),
    name: z.string().min(1),
    placement: z.enum(["header", "query"]),
    secretRef: z.string().min(1),
  }),
]);

export const timeoutMsSchema = z
  .number()
  .int()
  .min(MIN_TIMEOUT_MS)
  .max(MAX_TIMEOUT_MS)
  .default(DEFAULT_TIMEOUT_MS);

export const requestTemplateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(160),
  method: httpMethodSchema,
  url: z.string().max(MAX_URL_LENGTH),
  params: z.array(keyValueSchema),
  headers: z.array(keyValueSchema),
  body: requestBodySchema,
  auth: authTemplateSchema,
  timeoutMs: timeoutMsSchema,
});

export const resolvedHeaderSchema = z.object({
  name: z
    .string()
    .min(1, "Header name cannot be empty")
    .refine((val) => !CRLF_RE.test(val), "Header name cannot contain CR/LF")
    .refine((val) => HEADER_NAME_RE.test(val), "Header name contains invalid RFC 7230 characters"),
  value: z.string().refine((val) => !CRLF_RE.test(val), "Header value cannot contain CR/LF"),
});

export const absoluteHttpUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  .max(MAX_URL_LENGTH, `URL exceeds maximum length of ${MAX_URL_LENGTH} characters`)
  .superRefine((raw, ctx) => {
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "URL must be a valid absolute HTTP(S) URL",
      });
      return;
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Unsupported protocol '${parsed.protocol}'; only http: and https: are allowed`,
      });
    }

    if (parsed.username !== "" || parsed.password !== "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Embedded credentials (userinfo) in URL are not allowed; use Auth instead",
      });
    }
  });

export const resolvedRequestSchema = z
  .object({
    runId: z.string().min(1),
    method: httpMethodSchema,
    url: absoluteHttpUrlSchema,
    headers: z.array(resolvedHeaderSchema),
    body: requestBodySchema,
    timeoutMs: timeoutMsSchema,
  })
  .superRefine((req, ctx) => {
    if ((req.method === "GET" || req.method === "HEAD") && req.body.kind !== "none") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["body"],
        message: `${req.method} requests cannot include a request body`,
      });
    }
  });

export function validateResolvedRequest(input: unknown) {
  return resolvedRequestSchema.safeParse(input);
}
