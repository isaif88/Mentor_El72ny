# Pull request

## Title

Add hardened AI hint drafting integration

## Description

### What changed

Replaces the AI hint service with a global-fetch client that follows the teammate's `generateHintDrafts` contract and returns `{ level1, level2, level3 }`. Adds Prisma-style input normalization, prompt-field sanitization, random learner-code delimiters, tolerant JSON parsing, one retry for rejected output, schema checks, and output filtering.

### Why

The service needs to accept real Prisma values while keeping learner data, provider errors, and credentials out of logs and client-facing errors. The additional filter checks reject code-like output before a mentor reviews a draft.

### How to test

- Run `npm test`.
- Run `npm run test:integration` (mocked fetch; no network).
- Configure the sponsor API environment variables and run the live smoke script separately.

### Security notes

All request fields are treated as untrusted data. The module returns generic errors without details and does not log code or keys. Prompt injection defenses are layered and heuristic; they do not establish immunity. The route layer must enforce authentication, ownership, rate limiting, and contest mode. A mentor reviews every hint before it is sent.
