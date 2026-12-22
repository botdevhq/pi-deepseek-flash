# pi-deepseek-flash

Suffix-only thinking steering for **DeepSeek-V4.1-Flash** in [`pi`](https://github.com/earendil-works/pi) and **T3 Code** (when running via the `pi` provider).

## Install (`pi` / T3 Code)

```sh
pi install git:github.com/botdevhq/pi-deepseek-flash@v1.1.0
```

Reload `pi` after installing. No `pi` fork required.

## The Simple Rule (305 Real Coding Problems)

Default DeepSeek-V4.1-Flash on `high` thinking gives the best quality, so leave it default if you don't want to think about it. Use this optional shortcut when DeepSeek feels too slow or expensive, or for scoped subagent tasks where a frontier model hands DeepSeek one focused job and reviews the result (nearly 2x faster at half the cost, with no drop on one-shot tasks). Full results live at [bot.dev/local/deepseek-prompting](https://bot.dev/local/deepseek-prompting).

- **Default DeepSeek (no prompt, `high` thinking):** Best accuracy with nothing to toggle (`83%` fixed across 157 real GitHub bugs, `74%` on the 23 hardest bugs vs `59%` steered).
- **Optional shortcut (`agent` mode):** Nearly 2x faster (`1.9x`) and almost half the cost (`-48%`), fixing about 6 fewer bugs out of 100 on 50-step GitHub issues (`77%` vs `83%` default; tied at 25 steps: `73%` vs `71%`). Lowering DeepSeek's built-in thinking to `medium` with no prompt does the same thing (`79%`, `1.4x` faster, `29%` cheaper).
- **Single-prompt coding (`strict` mode):** Faster (`1.3x`, `27%` less thinking) with no measured accuracy drop (`87%` vs `84%` on 148 hard coding challenges; `93%` vs `91%` at a 65K token cap).
- **Zero Chinese leakage:** Across all 2,662 real-world coding runs and earlier tests, zero prompt-induced Chinese characters leaked into generated code or patches.

## Not Using `pi`? Let Your Coding Agent Test and Port It

This plugin is ~160 lines of dependency-free TypeScript (`extensions/deepseek-steering.ts`). If you use Cursor, Cline, OpenCode, Codex, Claude Code, Continue, or Open WebUI, paste this prompt into your agent:

```text
Read https://bot.dev/local/deepseek-prompting.md and https://github.com/botdevhq/pi-deepseek-flash/blob/main/extensions/deepseek-steering.ts, inspect my current AI coding setup, and help me run a quick A/B test on 1 or 2 real tasks from my own repo (stock vs steered) before changing anything. If it helps, port the suffix-only steering cleanly with an easy off toggle and zero system-prompt changes. Preview all edits first and never ask for my API key in chat.
```

## What It Does

- Activates only when the active model ID matches DeepSeek-V4.1-Flash (`deepseek-flash`, `deepseek-v4-flash`, `deepseek-v4.1-flash`, or `ds1214`). Claude, GPT, Gemini, and other models are untouched.
- Appends the steering suffix to the latest user turn via `pi`'s `context` hook right before sending to the model, keeping saved chat history clean and leaving your system prompt unchanged in `agent`, `strict`, and `english` modes.
- Never reads, prints, stores, or transmits API keys or credentials.

## Modes (`/ds-mode`)

Switch modes live inside `pi` (or set `PI_DEEPSEEK_STEERING=<mode>`):

| Mode | System Prompt | Behavior | Best For |
|---|---|---|---|
| `agent` *(default)* | Unchanged | Bilingual thinking core, allows normal conversation and tool calls | Fast everyday `pi` and T3 Code sessions (`1.87x` faster, `-48%` cost) |
| `strict` | Unchanged | Canonical bilingual source-only suffix (`prompts/bilingual-strict.txt`) | One-shot hard coding (edged out stock on LiveCodeBench Hard, `-24%` to `-27%` thinking) |
| `english` | Unchanged | Pure-English "Reserve the answer" suffix, zero Chinese characters | Pure-English setups (`-21%` to `-30%` thinking on SWE-bench, milder tradeoff) |
| `3d` | Appended | Pure-English 10-line scene plan guard for giant WebGL/HTML builds | Giant procedural 3D scenes without Chinese |
| `off` | Unchanged | Completely disabled | Hard multi-hour bugs where max stock accuracy beats speed |

## Release Notes (v1.1.0)

- Upgraded `english` mode from the older system-prompt version to the suffix-only "Reserve the answer" prompt (zero system-prompt changes, zero Chinese characters).
- Added `deepseek-v4-flash` model ID matching.
- Renamed internal strict prompt file and export to `prompts/bilingual-strict.txt` and `STRICT_BILINGUAL_SUFFIX` (only affects custom code importing internal constants directly; normal `pi` plugin usage is unchanged).

## Disable or Remove

- Temporarily disable in session: `/ds-mode off`
- Uninstall permanently:
  ```sh
  pi remove git:github.com/botdevhq/pi-deepseek-flash@v1.1.0
  ```

## Test Locally

```sh
npm test
```

Full study, local M5 Ultra setup, and 3D Pagoda comparisons: [bot.dev/local/deepseek-prompting](https://bot.dev/local/deepseek-prompting) | [bot.dev/local](https://bot.dev/local)

Original token-minimization inspiration credit to `@CK2084`.
