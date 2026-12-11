# Release Notes — v1.6.0

Minor release: `ngcc-table` gets a server-driven mode and a row action menu, and the library now supports
Angular 22 (peer range `>=20 <23`). Existing apps keep working; there are no breaking changes.

## Angular 22 support

- The peer range for `@angular/common`, `core`, `forms`, `platform-browser` and `router` is now
  `>=20 <23` (it was `>=20 <22`).
- The workspace builds on Angular 22, and a new consumer app, `integration/angular-22`, is checked in CI next
  to the Angular 20 and 21 apps (`npm run integration:ng22`).
- Carbon dependencies moved up: `@carbon/styles` ^1.121 and `@carbon/charts` ^1.27.28. Storybook was updated
  as well. The Angular 20 and 21 integration apps use the same Carbon versions.

## Table (`ngcc-table`)

### Server-side mode

Set `config.serverSide` when the server does the paging, sorting and searching. `rows` then holds only the
current page, and the table does not sort, filter or slice it.

| Addition          | Details                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **`queryChange`** | New output, emitted on paging, sorting and search with an `NgccTableQuery`: `{ page, pageSize, sort, search }`. `page` is zero-based |
| **`totalItems`**  | Full row count on the server, used by the paginator. Defaults to `rows.length`                                                       |
| **Search**        | Always dynamic in this mode. `debounceMs` (default 300) waits after typing before emitting `queryChange`                             |
| **Loading**       | Set `loading` while the request is running to show the skeleton                                                                      |

```html
<ngcc-table
  [rows]="page()"
  [columns]="columns"
  [config]="{ serverSide: true, totalItems: total() }"
  [loading]="loading()"
  (queryChange)="load($event)"
/>
```

### Row action menu

`config.rowActions` adds an overflow-menu column. Choosing an item emits `rowAction` with an
`NgccTableRowActionEvent` (`{ action, row, rowIndex }`). Each `NgccTableRowAction` takes an optional
`disabled` (boolean or `(row) => boolean`) and `visible` (`(row) => boolean`), so actions can depend on the row.

### Theme-aware row and loading colors

Row hover, selected and loading (skeleton) colors now follow the active color theme and any color
customization, through global overrides in `styles/_theme-table.scss`. No inline colors were added.

New exported types: `NgccTableQuery`, `NgccTableRowAction`, `NgccTableRowActionEvent`.

## Fixes

- **`NgccInputNumber` was not exported** from the public API, so it could not be imported from
  `@assistanz/carbideui`. It is now exported.
- **Security:** the `dompurify` override is now 3.5.1, which fixes GHSA-qm7q-q8h9-jg8q and GHSA-hrxw-jjj6-2g2j.
- **CI:** the DCO check handles sign-off comments and reopened pull requests.

## Documentation

- Added component and API documentation (`docs/`), and updated the Angular integration and dependency
  upgrade guides for Angular 22.
- The table server-side mode is covered in `docs/V1.4.0_USAGE_REFERENCE.md` and in new Storybook stories.

## Upgrade

No action needed. To use the server-side table, set `config.serverSide` and handle `queryChange`. On
Angular 22, install the library as usual; the peer range now allows it.
