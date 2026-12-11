# Angular integrations guide

How `@assistanz/carbideui` supports several Angular majors, and how to add the next one.

## Support matrix

| Angular | Supported | How it is verified |
|---|---|---|
| 20 | yes | `integration/angular-20` consumer app |
| 21 | yes | `integration/angular-21` consumer app |
| 22 | yes | `integration/angular-22` consumer app (workspace also builds on 22) |

- **Declared range:** `@angular/common|core|forms|platform-browser|router` `>=20 <23`, `rxjs ^7.8.0`
  (`projects/carbideui/package.json`). Carbon peers: `@carbon/styles ^1.121.0`, `@carbon/charts ^1.27.28`.
- **Workspace** builds the library with the newest Angular (22.x). The library is compiled in partial
  mode, so one build serves every major in the range. Do not use APIs newer than the lowest
  supported major (20) in `projects/carbideui/src` (spec files may, e.g. `ChangeDetectionStrategy.Eager`).
- **Node** for Angular 22 tooling: >=24.15 (or >=22.22.3).

## What the `integration/` folder does

Each `integration/angular-<N>/` is a minimal Angular N application that installs the **built** library
(`"@assistanz/carbideui": "file:../../dist/carbideui"`), not the source. It proves a real consumer on that
major can:

1. resolve every public export category (header, inputs, tables, modal, notifications, theme, i18n),
2. compile with `strict` and `strictTemplates`,
3. inject the providers/services (`NotificationService`, `ToastService`, `NgccColorThemeService`,
   `provideNgccI18n()`),
4. produce a production build within the bundle budget (`scripts/verify-bundle-size.mjs`).

The three apps are the same except for the Angular version, title text, TypeScript version and (for 22)
the bundle budget. Root `scripts/verify-exports.mjs` checks the built package manifest first: `main`,
`module`, `types`, `typings`, every `exports` entry, no self-import in the `.d.ts`, and a non-trivial FESM bundle.

## Verify support (run before release or any dependency change)

```
npm run build:lib
npm run integration:build      # verify-exports, then ng20, ng21, ng22 (each: npm ci, typecheck, build, bundle size)
npm run integration:ng22       # a single major
```

Also run the normal gate from CLAUDE.md: type check, `npm test`, `npm run lint`, `npm run build-storybook`.
`integration:build` needs a fresh `dist/carbideui`, so always rebuild the library first.
Check the real exit code. Do not judge by the tail of the log.

## Add support for a new Angular major (N)

1. **Check tooling peers** for N: `@storybook/angular`, `@analogjs/vite-plugin-angular`,
   `@angular-eslint/*`, `ng-packagr`, `vitest`, and the required TypeScript and Node.
2. **Upgrade the workspace** one major at a time with `ng update` (see
   [DEPENDENCY_UPGRADES.md](./DEPENDENCY_UPGRADES.md)). Keep only migrations that matter.
3. **Create the integration app:** copy the newest `integration/angular-<N-1>` to `integration/angular-<N>`
   without `node_modules`, `dist`, `.angular` or `package-lock.json`. Then:
   - set `name` to `carbideui-integration-angular<N>`, all `@angular/*` to `^N.0.0`,
     TypeScript to the version Angular N requires, and Carbon to the library's peer versions;
   - update the title in `src/index.html`, the product name and text in `src/app/app.component.html`,
     and the comment in `app.component.ts`;
   - run `npm install` there once to create its `package-lock.json`, and commit the lock.
4. **Register it** in the root `package.json`: add `integration:ng<N>` (same shape as the others) and append it to
   `integration:build`.
5. **Run** `npm run build:lib && npm run integration:build`. Fix failures in the library, not in the consumer app.
   - Bundle budget: it is a guard, not a target. If the new major's runtime legitimately grows the bundle
     (22 added ~100 KiB), raise that app's `maxInitialBundleKb` and note it in the commit.
6. **Widen the peer range** in `projects/carbideui/package.json` to `>=20 <N+1` only after step 5 passes.
   Make it its own commit. Confirm `dist/carbideui/package.json` shows the range.
7. **Update docs:** the matrix above, the baseline in `DEPENDENCY_UPGRADES.md`, `README.md`
   ("Angular 20–N") and the release notes.

## Dropping an old major

Raise the lower bound in the peer range, delete its `integration/angular-<M>` folder, remove its
`integration:ng<M>` script from `integration:build`, and call it out as a breaking change in the release notes.

## Known pitfalls

- **Stale manifest fields:** `types` in `projects/carbideui/package.json` must match the file ng-packagr
  emits (`./types/assistanz-carbideui.d.ts` on ng-packagr 22; older versions emitted `./index.d.ts`).
  `verify-exports.mjs` catches a mismatch.
- **`@analogjs/vite-plugin-angular` 2.x** crashes Vitest on Angular 22; use 3.x.
- **Integration lock files** pin each app's Carbon and Angular versions. Re-run `npm install` in an app if you
  change its `package.json`, and commit the lock, or `npm ci` will fail in CI.
- The 20 and 21 apps still pin older Carbon versions in their lock files and pass. Bump them only if a change
  needs it.
