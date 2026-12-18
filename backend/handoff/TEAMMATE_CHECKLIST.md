# Teammate integration checklist

- [ ] Replace `src/services/ai/index.js` and add `promptBuilder.js` and `outputFilter.js` beside it from `handoff/ai-hints/`.
- [ ] Keep the `../../utils/AppError.js` import path. Do not copy the test-only AppError stub.
- [ ] Update `.env.example`:

  ```dotenv
  LLM_API_URL=https://abliterator.ai/v1/chat/completions
  LLM_API_KEY=
  LLM_MODEL=deepseek-v4.1-flash-abliterated
  LLM_TIMEOUT_MS=60000
  LLM_MAX_TOKENS=2000
  ```

- [ ] Confirm the draft-hints route has the AI rate limiter and contest-mode check.
- [ ] Confirm Prisma field types match the input normalizer.
- [ ] Keep the error handler from returning `err.details` for 5xx errors.
- [ ] Remove the old OpenAI default model.
- [ ] Run the tests and a live smoke test with server-side environment variables.
- [ ] Credit the author in the commit message:

  `Co-authored-by: [Name] <[GitHub email]>`
