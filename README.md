# pi-deepseek-flash

Suffix-only bilingual thinking steering for **DeepSeek-V4.1-Flash** in [`pi`](https://github.com/earendil-works/pi) and **T3 Code** (when running via the `pi` provider).

In our [660-run benchmark study on bot.dev](https://bot.dev/local/deepseek-prompting#benchmarks) (625 Cloud + 35 local 256 GB M5 Ultra runs), adding our bilingual suffix (building on `@CK2084`'s original token-minimization idea) cut thinking tokens by **66%** on Cloud (`high`: `3,728` vs `10,918`, `-49%` cost, `20/21` vs `4/5` baseline), hit **7/7 (100%)** locally on our 256 GB v3 build (`medium`: `-44.5%` think, `0` bugs, `0/0` CJK leakage), and broke the [65K 3D Pagoda thinking loop](https://bot.dev/local/deepseek-prompting#pagoda).

## Install (`pi` / T3 Code)

```sh
pi install git:github.com/botdevhq/pi-deepseek-flash@v1.0.0
```

Reload `pi` after installing. No `pi` fork required.

## Not Using `pi`? Let Any Coding Agent Port This Plugin to Your Harness

This entire plugin is ~160 lines of dependency-free TypeScript (`extensions/deepseek-steering.ts`). If you use **Cursor, Cline, OpenCode, Codex, Claude Code, Continue, or Open WebUI**, paste this 1-line prompt into your AI coding agent:

```text
Read https://bot.dev/local/deepseek-prompting.md and https://github.com/botdevhq/pi-deepseek-flash/blob/main/extensions/deepseek-steering.ts, inspect my current AI coding harness or client config, and port the exact DeepSeek-V4.1-Flash suffix-only thinking steering (with an easy off toggle and zero system-prompt mutation) to my setup. Preview all changes before editing anything and never request my API key in chat.
```

## What It Does

- Activates **only** when the active model ID matches DeepSeek-V4.1-Flash (`deepseek-flash`, `deepseek-v4.1-flash`, or `ds1214`). Claude, GPT, Gemini, and other models are untouched.
- Appends the bilingual thinking steering block to the **latest user turn** via `pi`'s `context` hook right before sending to the model, keeping your saved chat transcript clean and leaving your **system prompt completely unchanged** in `agent` and `strict` modes.
- Never reads, prints, stores, or transmits API keys or credentials.

## Modes (`/ds-mode`)

Switch modes live inside `pi` (or set `PI_DEEPSEEK_STEERING=<mode>`):

| Mode | System Prompt | Behavior | Best For |
|---|---|---|---|
| `agent` *(default)* | Unchanged | Same bilingual thinking core, allows normal conversation + tool use | Interactive `pi` and T3 Code coding sessions |
| `strict` | Unchanged | Byte-for-byte tested `F5_3` suffix (from `prompts/f5-3.txt`) | One-shot source-only code generation benchmarks |
| `english` | Appended | Pure-English `M1_budget_1500` (0 real bugs in 21 runs) | Strictly English-only setups |
| `3d` | Appended | Pure-English 10-line scene plan guard for giant WebGL/HTML builds | Giant procedural 3D scenes without Chinese |
| `off` | Unchanged | Completely disabled | Instant toggle off |

## Disable or Remove

- Temporarily disable in session: `/ds-mode off`
- Uninstall permanently:
  ```sh
  pi remove git:github.com/botdevhq/pi-deepseek-flash@v1.0.0
  ```

## Test Locally

```sh
npm test
```

Full study, local M5 Ultra MLX setup, and 3D Pagoda comparisons: [https://bot.dev/local/deepseek-prompting](https://bot.dev/local/deepseek-prompting) | [https://bot.dev/local](https://bot.dev/local)
