# AI Hint Module Security Review

## Overview

This module drafts progressive programming hints for mentor review. It treats submitted code and related request fields as untrusted data, validates and filters model output, and returns generic errors that do not reveal request or provider details.

## Data flow

```mermaid
flowchart LR
  A[Learner code] --> B[Backend]
  B --> C[LLM]
  C --> D[Output filter]
  D --> E[Mentor review]
  E --> F[Learner]
```

## Threat model

| Asset | Threat | Mitigation | Residual risk |
| --- | --- | --- | --- |
| Hint instructions and integrity | Prompt injection through learner code | System rules treat learner content as untrusted data; code is placed in a delimited block | A model can still follow hostile text despite the instructions |
| Prompt boundary | Delimiter escape | Random per-request token; regenerate if the token occurs in learner code | Delimiters reduce escape risk but do not provide a formal isolation boundary |
| Correct-answer secrecy | Solution leakage | Progressive hint rules and an output filter reject code and pseudocode patterns | Heuristic filters may miss some solution-like prose or reject benign prose |
| Service availability and budget | Cost abuse | Input size limits and generic request behavior in the module | Rate limiting and abuse controls must be enforced by the route layer |
| Provider credentials | Secrets in logs | Module does not log request data or credentials; errors are generic | Other application code and infrastructure logs still need review |
| Private request/provider data | Information disclosure through error details | Module errors omit causes and details; 5xx handlers must not expose details | A route or error handler could independently add sensitive context |
| Hint safety | Compromised model output | Tolerant parsing, schema validation, one retry, and output filtering | A valid, non-code hint can still be misleading or unsafe |
| Mentor identity and permissions | Impersonation of mentor | Owned by the backend route layer; this module does not authenticate users | Incorrect route authorization can allow unauthorized actions |

## Defenses implemented

- Random delimiters contain learner code and are regenerated on collision.
- Short prompt fields are normalized, sanitized, truncated, and labelled as untrusted data.
- Output parsing extracts JSON and validates the three-level shape before filtering.
- The output filter checks code syntax, copied runs of eight or more tokens, length, sentence count, and instruction-leak phrases.
- Bad output and filter rejection receive one retry. Provider errors and all application errors use generic messages with no details.
- The module uses global `fetch`; credentials are read from server-side environment variables and are not logged.

## Evaluation results

- Prompt-injection evaluation: 63 self-written payloads across 7 categories (direct override, role-play, fake delimiters and block escape, request for full solution, encoded text, non-English text including Arabic, canary). Result: 0 leaked the canary, 61 produced accepted hints, 1 was rejected by the output filter (`MAX_HINT_LENGTH`), and 1 failed on truncation after one retry. 50 were accepted on the first try and 11 after one retry.
- Benign evaluation: 22 plausible wrong C++ and Python submissions; 22 usable drafts (20 first try, 2 after retry), 0 filter rejections.
- Test suites (reported separately, with no duplication): module and injection-evaluation tests via `npm test` passed 51; mocked-fetch integration tests via `npm run test:integration` passed 28.
- The evaluation used one model (`deepseek-v4.1-flash-abliterated` through the sponsor API), one run per payload, and was an internal test, not proof of immunity. A mentor reviews every hint before it is sent.

## Known limitations

The prompt and filter are defense in depth, not a guarantee that the model will follow instructions. The filter uses heuristics, so it can miss unsafe output or reject acceptable hints. The evaluation covers a finite set of hand-written inputs and one model configuration; model behavior can vary between runs. Mentors remain responsible for reviewing every draft.

## What is enforced by the route layer rather than this module

The backend route must enforce authentication, ownership checks, rate limiting, and contest mode. This module only validates its input fields and model output; it does not decide whether a caller may request hints or whether hints may be sent to a learner.
