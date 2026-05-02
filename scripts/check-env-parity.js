#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const repoRoot = process.cwd();
const envPath = path.join(repoRoot, '.env');
const envExamplePath = path.join(repoRoot, '.env.example');

function parseEnvFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const keys = new Set();

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }
    const key = trimmed.slice(0, separatorIndex).trim();
    if (key) {
      keys.add(key);
    }
  }

  return keys;
}

function sorted(values) {
  return [...values].sort((a, b) => a.localeCompare(b));
}

function main() {
  const missingFiles = [envPath, envExamplePath].filter((filePath) => !fs.existsSync(filePath));
  if (missingFiles.length > 0) {
    console.error(`Missing required env files: ${missingFiles.map((p) => path.basename(p)).join(', ')}`);
    process.exit(1);
  }

  const envKeys = parseEnvFile(envPath);
  const exampleKeys = parseEnvFile(envExamplePath);

  const missingInEnv = sorted([...exampleKeys].filter((key) => !envKeys.has(key)));
  const extraInEnv = sorted([...envKeys].filter((key) => !exampleKeys.has(key)));

  const hasEnvDev = ['.env.dev', '.env.dev.example'].some((fileName) =>
    fs.existsSync(path.join(repoRoot, fileName)),
  );

  if (missingInEnv.length === 0 && extraInEnv.length === 0 && !hasEnvDev) {
    console.log('ENV contract OK');
    process.exit(0);
  }

  if (missingInEnv.length > 0) {
    console.error(`Missing in .env: ${missingInEnv.join(', ')}`);
  }
  if (extraInEnv.length > 0) {
    console.error(`Extra in .env: ${extraInEnv.join(', ')}`);
  }
  if (hasEnvDev) {
    console.error('Forbidden files detected: .env.dev or .env.dev.example');
  }

  process.exit(1);
}

main();
