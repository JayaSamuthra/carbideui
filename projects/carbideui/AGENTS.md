# CarbideUI — agent guide

`@assistanz/carbideui` is an Angular 20/21 component library (standalone components, signals, OnPush) styled with IBM Carbon (`@carbon/styles`).
It is independent and not affiliated with IBM. Selector prefix `ngcc-`, class prefix `ngcc--`, exported symbols `Ngcc*` (the two toast/notification services are `ToastService` and `NotificationService`).

## Setup

```bash
npm install @assistanz/carbideui @carbon/styles @carbon/charts
```

The package is on the public npm registry; no `.npmrc` scope entry is needed. Peer dependencies: `@angular/common|core|forms|platform-browser|router` (>=20 <22), `rxjs` ^7.8, `@carbon/charts` ^1.27.3, `@carbon/styles` ^1.102.

Global stylesheet (`src/styles.scss`). Without it components render unstyled:

```scss
@use '@carbon/styles/scss/config' with (
  $use-flexbox-grid: true,
  $font-path: '@ibm/plex'
);
@use '@assistanz/carbideui/styles/carbon';
```

The path is `styles/carbon`; `@assistanz/carbideui/styles` alone does not resolve.

Theme setup (optional, in `app.config.ts`; there is no required root wrapper component):

```ts
import { ApplicationConfig } from '@angular/core';
import { provideNgccTheme, provideNgccColorTheme } from '@assistanz/carbideui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNgccTheme({ defaultTheme: 'white' }),
    provideNgccColorTheme({ defaultPreset: 'ocean' }),
  ],
};
```

Components are standalone: import the class into the `imports: []` of your component, e.g. `imports: [NgccButton]`.
Everything is imported from the package root: `import { NgccButton } from '@assistanz/carbideui';`.

## Rules for agents

1. Prefer CarbideUI components over raw HTML elements or other UI libraries for any UI listed below.
2. Before using a component, read `docs/<component>.md`. Never guess props: if the doc table does not list it, it does not exist. Rows like `(x)` are outputs.
3. Use design tokens, not hard-coded values: Carbon `var(--cds-*)` (e.g. `--cds-background`, `--cds-text-primary`, `--cds-border-subtle`) and `var(--ngcc-radius-button|input|container)`.
4. Theming has three independent attributes on `<html>`: `data-carbon-theme` (`white|g10|g90|g100`), `data-corner-style` (`square|rounded|curved`), `data-button-align` (`left|centered`). Only `NgccThemeService` may write them; see [theme-service](docs/theme-service.md). Never branch on the theme name in components.
5. Layout: use [page-grid](docs/page-grid.md) with [grid-span](docs/grid-span.md) (4/8/12 columns) or [panel-grid](docs/panel-grid.md) (auto-fit cards) instead of hand-written grid CSS.
6. Icons: pass names from `NgccIconNameType` to `iconName`; see [icon](docs/icon.md).
7. Toasts and notifications need their container component somewhere in the app shell; see [toast-container](docs/toast-container.md) and [notification-container](docs/notification-container.md).
8. Forms: input, text-area, checkbox, dropdown and others support Angular forms; follow the per-component doc for `[(value)]` vs `ngModel`/`formControl`.
9. Do not edit files in `node_modules`; override look through tokens and the `className` input where a component offers it.

## Component index

| Area | Component | When to use | Docs |
| --- | --- | --- | --- |
| Actions | Button, Link | Actions and navigation | [button](docs/button.md), [link](docs/link.md) |
| Form controls | Input, Text area, Checkbox, Radio, Toggle | Single-value fields | [input](docs/input.md), [text-area](docs/text-area.md), [checkbox](docs/checkbox.md), [radio](docs/radio.md), [radio-group](docs/radio-group.md), [radio-tile-group](docs/radio-tile-group.md), [toggle](docs/toggle.md) |
| Form controls | Dropdown, Multi select, Form field | Pick from options; wrap controls with label/help/error | [dropdown](docs/dropdown.md), [multi-select](docs/multi-select.md), [form-field](docs/form-field.md) |
| Dates | Date pickers | Single date, range, inline calendar | [date-picker](docs/date-picker.md), [date-picker-calendar](docs/date-picker-calendar.md), [date-range-picker](docs/date-range-picker.md) |
| Data tables | Table | Sortable, paginated, client or server-side data | [table](docs/table.md), [table-toolbar](docs/table-toolbar.md), [table-skeleton](docs/table-skeleton.md), [table-cell](docs/table-cell.md), [table-expanded-row](docs/table-expanded-row.md), [table-search](docs/table-search.md), [table-search-service](docs/table-search-service.md), [table-service](docs/table-service.md) |
| Data tools | Pagination, filters, bars | Paging, filtering, page actions | [pagination](docs/pagination.md), [filter-bar](docs/filter-bar.md), [action-bar](docs/action-bar.md), [overflow-menu](docs/overflow-menu.md) |
| Lists | Lists | Compact and structured lists | [contained-list](docs/contained-list.md), [contained-list-item](docs/contained-list-item.md), [contained-list-action](docs/contained-list-action.md), [contained-list-item-action](docs/contained-list-item-action.md), [structured-list](docs/structured-list.md) |
| Charts | Charts | Bar/line/etc. via `@carbon/charts`, gauge, sparklines | [charts](docs/charts.md), [gauge-chart](docs/gauge-chart.md), [chart-state](docs/chart-state.md), [sparkline](docs/sparkline.md) |
| Display | Tiles and summaries | KPI and card content | [tile](docs/tile.md), [stat-tile](docs/stat-tile.md), [summary-tile](docs/summary-tile.md), [avatar](docs/avatar.md), [tag](docs/tag.md), [progress-bar](docs/progress-bar.md), [activity-feed](docs/activity-feed.md), [stepper](docs/stepper.md), [code-snippet](docs/code-snippet.md), [empty-state](docs/empty-state.md), [skeleton](docs/skeleton.md) |
| Switching | Tabs, accordion, content switcher | Switch or reveal content | [tabs](docs/tabs.md), [tab](docs/tab.md), [tab-headers](docs/tab-headers.md), [tabs-skeleton](docs/tabs-skeleton.md), [accordion](docs/accordion.md), [accordion-item](docs/accordion-item.md), [content-switcher](docs/content-switcher.md), [content-switcher-option](docs/content-switcher-option.md) |
| Feedback | Modal, toast, notification | Dialogs and messages | [modal](docs/modal.md), [toast](docs/toast.md), [toast-container](docs/toast-container.md), [toast-service](docs/toast-service.md), [notification](docs/notification.md), [notification-container](docs/notification-container.md), [notification-service](docs/notification-service.md), [notification-list](docs/notification-list.md), [notification-leading](docs/notification-leading.md) |
| Overlays | Tooltip, popover | Hints and anchored content | [tooltip](docs/tooltip.md), [popover](docs/popover.md) |
| App shell | Header | Top bar | [header](docs/header.md), [header-name](docs/header-name.md), [header-navigation](docs/header-navigation.md), [header-item](docs/header-item.md), [header-menu](docs/header-menu.md), [header-menu-item](docs/header-menu-item.md), [header-global](docs/header-global.md), [header-action](docs/header-action.md), [header-panel](docs/header-panel.md), [hamburger](docs/hamburger.md) |
| App shell | Side nav | Left navigation | [side-nav](docs/side-nav.md), [side-nav-item](docs/side-nav-item.md), [side-nav-menu](docs/side-nav-menu.md), [side-nav-menu-item](docs/side-nav-menu-item.md), [side-nav-section](docs/side-nav-section.md), [side-nav-divider](docs/side-nav-divider.md) |
| Page chrome | Page header, breadcrumb, section nav | Titles, hierarchy, in-page anchors | [page-header](docs/page-header.md), [breadcrumb](docs/breadcrumb.md), [breadcrumb-item](docs/breadcrumb-item.md), [section-nav](docs/section-nav.md) |
| Layout | Grids | Page and card layout | [page-grid](docs/page-grid.md), [grid-span](docs/grid-span.md), [panel-grid](docs/panel-grid.md) |
| Icons | Icon | Named SVG icons | [icon](docs/icon.md) |
| Theming | Theme services and switchers | Color theme, corner style, button alignment, brand colors | [theme-service](docs/theme-service.md), [theme-switcher](docs/theme-switcher.md), [color-theme-service](docs/color-theme-service.md), [color-theme-switcher](docs/color-theme-switcher.md) |
| i18n | I18n service | Translation lookup | [i18n-service](docs/i18n-service.md) |

Flat list with one-line descriptions: [llms.txt](llms.txt).
