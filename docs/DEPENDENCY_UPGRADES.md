# Dependency upgrade log and playbook

Keep this file current. Add a new entry to the log at the top of "Upgrade log" whenever a major
dependency moves, and follow the playbook so every upgrade is done the same way.

## Current baseline

| Package | Version | Where |
|---|---|---|
| `@angular/*`, `@angular/cli`, `@angular/build`, devkit, `ng-packagr` | 22.3.x | root devDependencies |
| TypeScript | ~6.0 | root |
| Vitest, `@vitest/coverage-v8`, `@vitest/ui` | 4.1.x | root |
| `@analogjs/vite-plugin-angular` | ^3.0 | root |
| `@angular-eslint/*` | ^22 | root |
| `@carbon/styles` | ^1.121.0 | root and library peer |
| `@carbon/charts` | ^1.27.28 | root and library peer |
| `storybook`, `@storybook/angular`, `addon-a11y`, `addon-docs`, `addon-themes` | ^10.6.10 | root |
| Node (tooling) | >=24.15, or >=22.22.3 | local and CI |

Published peer range (`projects/carbideui/package.json`): `@angular/common|core|forms|platform-browser|router`
`>=20 <23`, `rxjs ^7.8.0`. This is the consumer-facing support window (Angular 20, 21, 22).
It is separate from the version the workspace builds with.

## Upgrade log

### Angular 22 workspace upgrade (branch `angular-22-upgrade`)
- Stepped `ng update` 20 -> 21 -> 22. Angular does not allow skipping a major.
- Bumped: TypeScript ~5.8 -> ~6.0, Vitest 3 -> 4.1, `@analogjs/vite-plugin-angular` 2.4 -> 3.0,
  `@angular-eslint/*` 20 -> 22.
- `ng update` migrations: removed unused `CommonModule` imports (17 components); added
  `ChangeDetectionStrategy.Eager` to spec host components (specs only); suppressed
  `nullishCoalescingNotNullable` and `optionalChainNotNullable` diagnostics in the library tsconfigs.
- Manual fixes:
  - Removed `@angular-eslint/no-conflicting-lifecycle` from `eslint.config.js` (rule removed in v22).
  - Stubbed `window.matchMedia` in `ngcc-theme.service.spec.ts` (Vitest 4 spies only on existing
    functions; jsdom has no `matchMedia`).
- Pitfalls:
  - Angular 22 tooling refuses Node below 24.15 (or 22.22.3). Check `node -v` first.
  - `@analogjs/vite-plugin-angular` 2.x crashes Vitest under Angular 22 (`cache.has is not a function`).
- Fixed along the way: the library manifest `types` field pointed at `./index.d.ts`, but ng-packagr 22
  emits `./types/assistanz-carbideui.d.ts`; `scripts/verify-exports.mjs` caught it. Carbon in the
  `integration/angular-20` and `angular-21` apps was older than the library peers; both now match.
- Added `integration/angular-22` and `integration:ng22`; see
  [ANGULAR_INTEGRATIONS_GUIDE.md](./ANGULAR_INTEGRATIONS_GUIDE.md). Its largest-chunk bundle budget is 900 KiB
  (the Angular 22 runtime adds ~100 KiB).
- Peer range left at `>=20 <23`. Verified with the `integration/` consumer apps on Angular 20, 21 and 22.

### Storybook 10.6.10
- Went from the earlier 10.x to 10.6.10. `@storybook/angular@11` needs Angular >=21 and was not
  compatible with the Angular 20 workspace at the time. Storybook 11 is a candidate now that the
  workspace is on Angular 22; check `@storybook/angular` peers first.
- `@storybook/angular@10.6.10` supports Angular >=18 <23.
- `npm install` hit an ERESOLVE peer conflict, so `--legacy-peer-deps` was used. That skips peer installs,
  so `@angular-devkit/architect` and `@angular-devkit/core` had to be added explicitly as devDependencies
  (the builder fails with "Cannot find package '@angular-devkit/architect'" without them).
- `configDir` in `angular.json` now points at `.storybook` (it used to point at a non-existent
  `projects/carbideui/.storybook`, and only the npm scripts' `--config-dir` flag hid that). Both
  `ng run carbideui:build-storybook` and `npm run build-storybook` work.
- The Storybook build regenerates `projects/carbideui/documentation.json`. Decide whether to commit it.

### Carbon
- `@carbon/styles` -> ^1.121.0 and `@carbon/charts` -> ^1.27.28, in both the root and the library peers.

## Playbook for the next upgrade

1. Branch off, and confirm `node -v` meets the target tooling's minimum.
2. Check peers of the tools that bind to Angular before bumping: `@storybook/angular`,
   `@analogjs/vite-plugin-angular`, `@angular-eslint/*`, `ng-packagr`, `vitest`.
   Use `npm view <pkg> peerDependencies --json`.
3. Angular: one major at a time, `npx ng update @angular/core@N @angular/cli@N --force --allow-dirty`.
   Review the migration diff and drop anything unrelated to the upgrade.
4. Align the rest: typescript to the version Angular requires, angular-eslint to the same major,
   Vitest and the analog plugin to what supports it.
5. Prefer a plain `npm install`. If ERESOLVE forces `--legacy-peer-deps`, add the missing peers by hand
   and note it here.
6. Update the baseline table and add a log entry above.
7. Only change the published peer range deliberately, in its own commit, and say so in the PR.

## Verification checklist (CLAUDE.md requires all of it)

```
npx tsc -p projects/carbideui/tsconfig.lib.json --noEmit
npm test
npm run lint
npm run build:lib
npm run build-storybook      # check the real exit code, not just the log tail
```

Also confirm `dist/carbideui/package.json` still declares the intended peer range.
For a change to the supported Angular window, build a small consumer app against each supported
major (20, 21, 22) and exercise the components.
