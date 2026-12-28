#!/usr/bin/env node

const VERSION = "0.1.0";

function printHelp(): void {
  console.log(`API Playground Local Runner v${VERSION}

Usage:
  api-playground [--port <number>] [--help] [--version]

Options:
  --port <number>  Loopback port on 127.0.0.1 (planned for M3 Local Mode)
  --help           Show this help message
  --version        Show CLI version
`);
}

export function runCli(args: string[]): number {
  if (args.includes("--version") || args.includes("-v")) {
    console.log(VERSION);
    return 0;
  }

  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return 0;
  }

  console.log(
    `API Playground Local Runner v${VERSION} — local HTTP transport is scheduled for Day 6.`
  );
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = runCli(process.argv.slice(2));
}
