# Security Policy

## Scope & Guarantees

API Playground is designed as a local-first REST debugging workspace:

- **No account & no telemetry by default.**
- **No hosted public proxy:** In Browser Mode, requests go directly from your browser to the target URL you specify. In Local Mode, requests are sent from your own local machine.
- **In-memory secrets:** Known authentication credentials and secret-marked variables are kept in memory only and excluded from default persistence and exports. *(Note: Arbitrary free-text fields such as request bodies cannot be guaranteed secret-free automatically; review before exporting.)*
- **Inert response rendering:** Untrusted response payloads (HTML/SVG/JSON) are rendered strictly as text — never executed.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities or share real API credentials in public threads.

Report vulnerabilities privately via GitHub Security Advisories on the repository (or contact the maintainer directly) with reproduction steps using synthetic/redacted fixtures.
