# Universal Smart Design System — Complete Master Project Document

**Version:** 24.2.0 (Registry `v24.2.0`)  
**Date:** 21 December 2026  
**Document Purpose:** Single source of truth describing what the platform is, why it exists, what is required vs. not required, its maturity level compared with Atlassian Design System / Material Design 3 / Shopify Polaris, its full architecture, complete 67-item inventory, engines, exporters, workflows, test evidence, honest limits, and production roadmap.

---

## 1. Executive Summary — What It Is & Why It Exists

### What is Universal Smart Design System?
Universal Smart Design System is a **deterministic, platform-isolated, multi-project design system generator and workbench**. It enables product teams, design agencies, and freelancers to input a product brief (platform target, mobile OS, viewports, features, and brand identity) and immediately receive:

1. A **strictly scoped component catalog** containing only platform-eligible components and their transitive dependencies (zero desktop components leaking into mobile-only apps; zero native mobile bars leaking into web-only SaaS).
2. A **mathematically verified OKLCH color token engine** producing 50–950 tonal ramps (with the exact brand HEX locked at its natural lightness step), auto-harmonized secondary palettes (+30°), brand-tinted neutrals, Light / Dark / High-Contrast semantic token sets, and automated WCAG 2.2 AA contrast verification.
3. An **interactive 67-definition component workbench** with live brand-scoped rendering (`--ds-*`), contextual inspector controls (variant, state, theme, device context, RTL), quality review checklists, and copyable HTML/React reference code.
4. **Brand intake tooling**: local HTML5 Canvas logo dominant-color extraction, licensed custom font upload (`WOFF2/WOFF/TTF/OTF` via `FontFace` API), and a §16A Design Trend Intake analyzer requiring explicit Before/After approval.
5. **Client review & approval workflow**: stakeholder preview, inline comment threads with resolve/reopen tracking, and explicit `In review` / `Changes requested` / `Approved` sign-off.
6. **Multi-platform code & handoff exporters**: 5-collection Figma interchange JSON (`uds.figma-handoff.v1`), W3C DTCG JSON, CSS Custom Properties, Tailwind v4 `@theme`, React Theme TypeScript, SwiftUI (`Theme.swift`), Jetpack Compose (`Theme.kt`), Android XML (`colors.xml`), Markdown audit reports, and a **Complete System ZIP bundle** containing scoped starter React `.tsx` components.

### Why does it exist?
Most design teams face three recurring problems:
- **Platform leakage & bloat**: Copying a huge enterprise Figma kit into a mobile-only app leaves designers shipping breadcrumbs, desktop data tables, and cookie banners inside iOS/Android specs.
- **Broken accessibility after brand theming**: Swapping a brand HEX (especially bright yellow `#FFD600`, neon green `#00E676`, pure black `#000000`, or pure white `#FFFFFF`) breaks button text contrast, focus rings, and surface visibility across Light and Dark modes.
- **Fragile handoff**: Manual copy-pasting of HEX values into CSS, Tailwind, SwiftUI, and Compose causes drift between design specs and engineering repos.

Universal Smart Design System solves all three inside an **isolated multi-project workspace** with a calm, monochrome UI shell so the client's brand colors appear *only* inside component specimens — never fighting the platform chrome.

---

## 2. What Is Required vs. Not Required

| Area | Required Now (Implemented in This Prototype) | Not Required Now (Deferred / Optional Future Scope) |
|---|---|---|
| **Core Runtime** | Client-side React 19 + TypeScript + Vite + Tailwind v4 SPA | Microservices, message queues, Kubernetes |
| **Persistence** | Browser `localStorage` with quota error handling, versioning, and factory reset | Hosted PostgreSQL / Firestore (needed only when adding multi-user cloud sync) |
| **Authentication** | Local demo entry screen (name capture) for prototype review | Production OAuth / SSO / RBAC / tenant isolation |
| **Scope Engine** | Deterministic rule-based resolver (`resolveScopeManifest`) + FNV-1a hash + transitive dependency closure + conflict blocking | LLM/AI guessing for feature mapping (explicitly avoided to prevent hallucinations) |
| **Color Engine** | Pure math OKLCH conversion, gamut clamping, locked brand HEX, WCAG 2.2 AA contrast audit | Server-side color computation |
| **Logo & Trend Intake** | Local HTML5 Canvas pixel sampling + quantized swatch extraction + explicit approval | Cloud image storage or paid vision API calls |
| **Custom Fonts** | Local `FontFace` API loading (`WOFF2/WOFF/TTF/OTF`) with mandatory license confirmation | Server CDN font hosting / automated legal license verification |
| **Figma Integration** | Structured 5-collection JSON interchange manifest (`uds.figma-handoff.v1`) | Native `.fig` binary writing or live bidirectional Figma REST/Plugin sync (separate project) |
| **Code Exports** | CSS, Tailwind v4, DTCG JSON, React TS, SwiftUI, Jetpack Compose, Android XML, Markdown report, Complete System ZIP | Published npm monorepo / automated GitHub PR bot |
| **QA Certification** | 10 automated engine/contrast/isolation/exporter tests runnable inside Settings & QA | Physical-device touch QA & VoiceOver/TalkBack/NVDA human certification |

---

## 3. Honest Maturity Level vs. Atlassian, Material Design 3 & Shopify Polaris

| Capability | Atlassian / M3 / Polaris | Universal Smart Design System (Current) | Status |
|---|---|---|---|
| **Token Architecture (Primitive → Semantic → Component → Device → Density)** | Multi-tier semantic tokens with theme modes | 5-collection contract (`Primitive`, `Semantic`, `Component`, `Device`, `Density`) + Light/Dark/High-Contrast | **Production-grade core** |
| **Algorithmic Color Ramp & WCAG 2.2 AA** | Automated tonal palettes (M3 HCT / Polaris scales) | Full OKLCH tonal ramps, locked brand HEX, 100% pass across all 10 stress-test brand colors | **Production-grade core** |
| **Platform Isolation (Web vs. Mobile vs. OS)** | Separate packages per platform | Strict deterministic exclusion & dependency graph; 0 leaks verified automatically | **Stronger than static kits** |
| **Component Coverage** | ~60–100+ battle-tested packages | **67 unique definitions** with live interactive specimens & contextual inspectors | **Strong breadth (reference level)** |
| **Native Mobile Code Output** | Official SwiftUI / Compose libraries | Generated `Theme.swift`, `Theme.kt`, and `colors.xml` scoped to mobile projects | **Token layer complete; full native UI kit pending** |
| **Complete Runnable Handoff Bundle** | npm packages & starter kits | One-click `.zip` with tokens, native files, docs, and starter `.tsx` components | **Complete for starter handoff** |
| **Brand Intake & Trend Analysis** | Manual brand guidelines | Canvas dominant color extraction, custom font upload, §16A Trend Intake with explicit approval | **Complete (client-side)** |
| **Stakeholder Review Workflow** | Enterprise governance tools | Live stakeholder preview, inline comment threads, resolve/reopen, Approve/Changes status | **Complete (local-only)** |
| **Production-Hardened UI Packages** | Battle-tested ARIA/RTL packages used by millions | Starter reference snippets + interactive specimens (not a published npm package) | **Partial (manual hardening required)** |
| **Native Figma Library / Plugin Sync** | Official Figma community kits & Variables API | Interchange manifest JSON (`uds.figma-handoff.v1`); plugin adapter not built yet | **Pending (external gate)** |
| **Real Assistive-Tech & Cross-Browser Certification** | Dedicated accessibility engineering teams | Automated contrast/isolation checks; real screen reader audits marked pending | **Pending (human gate)** |

**Bottom line:** As a **design-system generator, governance workbench, token engine, and multi-platform starter kit**, this platform already operates at a high professional standard close to enterprise tooling. Where Atlassian / Material Design 3 / Polaris remain ahead is years of **published npm package hardening**, **native Figma `.fig` plugin sync**, **full native SwiftUI/Compose component libraries**, and **human assistive-tech certification**.

---

## 4. Architecture & File Map

```text
/
├── index.html                                  # HTML shell, SEO meta, Google Fonts + Material Symbols
├── metadata.json                               # App identity & metadata
├── package.json                                # Dependencies (react 19, vite 8, tailwind 4, jszip, lucide-react)
├── UNIVERSAL_SMART_DESIGN_SYSTEM_MASTER_DOC.md # This master reference document
├── public/
│   └── UNIVERSAL_SMART_DESIGN_SYSTEM_MASTER_DOC.md # Downloadable copy served by Export Center
└── src/
    ├── main.tsx                                # React entry point
    ├── index.css                               # Tailwind v4, monochrome shell tokens, dark sidebar, .ds-specimen scoping
    ├── App.tsx                                 # Root state router, localStorage persistence, font loader, review handlers
    ├── types/
    │   └── system.ts                           # All TypeScript domain contracts (Project, BrandConfig, ScopeManifest, Tokens)
    ├── engine/
    │   ├── colorEngine.ts                      # OKLCH math, 50–950 scales, semantic sets, WCAG 2.2 AA audit, CSS var mapper
    │   ├── registry.ts                         # Core registry (38 defs) + merged export (67 defs, v24.2.0) + icon catalog
    │   ├── registryExtended.ts                 # Extended catalog (+29 enterprise definitions)
    │   ├── scopeResolver.ts                    # Deterministic platform/feature resolver, dependency closure, FNV-1a hash
    │   ├── brandUtils.ts                       # HTML5 Canvas palette extractor + FontFace custom font loader
    │   ├── exporters.ts                        # uds.figma-handoff.v1, DTCG JSON, CSS, Tailwind v4, React TS, Markdown report
    │   ├── nativeExporters.ts                  # SwiftUI Theme.swift, Compose Theme.kt, Android colors.xml, JSZip packager
    │   ├── acceptanceTests.ts                  # Automated verification suite (10 auto + 2 honest manual QA gates)
    │   ├── seedProjects.ts                     # 3 isolated sample workspaces (PulsePay, Orbit, Relay)
    │   └── storage.ts                          # Safe localStorage adapter with quota detection & factory reset
    └── components/
        ├── DemoLoginView.tsx                   # Minimal demo sign-in shell
        ├── ProjectsDashboard.tsx               # Multi-project cards, search, duplicate, archive, delete, reset samples
        ├── ProjectWizard.tsx                   # Guided brief, platform, feature, brand & live scope preview wizard
        ├── GenerationModal.tsx                 # Staged atomic build confirmation modal
        ├── ProjectWorkspace.tsx                # Persistent dark-grey sidebar, project-scoped search, view router
        ├── WorkspaceViews.tsx                  # Overview, Theme Editor (tabs), Accessibility, Versions, Export Center, Scope & QA
        ├── BrandExtras.tsx                     # Logo & dominant color extractor, custom fonts, §16A Trend Intake
        ├── ReviewView.tsx                      # Stakeholder preview, approval status, inline comment threads
        ├── ComponentWorkbench.tsx              # Specimen viewport, contextual inspector, quality checklist, code panel
        ├── ComponentSpecimen.tsx               # Interactive specimens for core definitions
        └── ExtendedSpecimens.tsx               # Interactive specimens for extended enterprise definitions
```

### Key Architectural Principles
1. **Strict Brand Isolation**: Platform shell uses monochrome zinc tokens (`--shell-*`) and a persistent dark grey sidebar (`#141416`). Client brand colors apply *only* inside `.ds-specimen` containers via scoped `--ds-*` custom properties.
2. **Deterministic Single Source of Truth**: Both UI previews, sidebar navigation, global search, and every exporter read from the exact same `project.manifest` produced by `resolveScopeManifest`.
3. **Atomic Generation & Immutable Snapshots**: Editing scope creates a pending generation job; changes commit only when approved. Saved versions are immutable snapshots; exports tie to the active approved version.
4. **Honest Boundaries**: Automated checks and manual QA gates are explicitly separated in the UI and documentation. No fake "Figma synced" or "100% screen-reader certified" claims exist anywhere.

---

## 4.1 End-to-End Working Flow (How Everything Connects)

```text
[1. Projects Dashboard]
   ├── Open isolated project (PulsePay / Orbit / Relay)
   └── Create new project ──► [2. Project Wizard]
                                 ├── Product Type + Platform (Web / Mobile / Both)
                                 ├── Mobile OS (iOS / Android / Cross-platform) & Web Viewports
                                 ├── Feature Selection + Unknown Feature Capture
                                 └── Brand Config (Primary HEX, Fonts, Radius, Density, Preset)
                                          │
                                          ▼
                            [3. Deterministic Scope Resolver]
                                 ├── Platform & OS Eligibility Filter (strict isolation)
                                 ├── Transitive Dependency Closure (auto-pulls required items)
                                 ├── Conflict Detection (blocks excluding mandatory deps)
                                 └── FNV-1a Manifest Hash (uds-xxxxxxxx)
                                          │
                                          ▼
                             [4. Atomic Generation Modal]
                                 └── Commits approved v1.0.0 snapshot only when complete
                                          │
                                          ▼
                            [5. Isolated Project Workspace]
                                 ├── Overview: Metrics, category breakdown, platform counts
                                 ├── Component Workbench (67 definitions): Live --ds-* specimen,
                                 │     contextual inspector, quality checklist, HTML/React code
                                 ├── Theme Editor:
                                 │     ├── Tokens & Palette (OKLCH 50–950 ramps, live HEX lock)
                                 │     ├── Logo & Fonts (Canvas extractor + FontFace upload)
                                 │     └── Trend Intake §16A (Before/After → explicit approve/save)
                                 ├── Accessibility Report: WCAG 2.2 AA matrix (Light/Dark/High-Contrast)
                                 ├── Client Review: Stakeholder preview, comments, resolve, sign-off
                                 ├── Versions & Diffs: Immutable snapshots, restore as draft
                                 ├── Export Center:
                                 │     ├── uds.figma-handoff.v1 JSON (5 collections)
                                 │     ├── DTCG JSON / CSS / Tailwind v4 / React TS / Markdown Report
                                 │     ├── SwiftUI / Compose / Android XML (mobile scope only)
                                 │     └── Complete System ZIP (tokens + native + docs + starter .tsx)
                                 └── Scope & QA: Live automated checks (10/10) + manual gates (2)
```

### Step-by-Step Operational Lifecycle
1. **Entry & Isolation**: Every project lives independently under its own `Project` record in `localStorage`. Brand changes, search results, review notes, and exports never leak across projects.
2. **Brief to Manifest**: Saving the Project Wizard invokes `resolveScopeManifest(brief)`. The resolver never guesses unknown features — it flags them for human review and blocks mandatory dependency exclusions before committing.
3. **Live Brand Theming**: Changing any HEX, font, radius, density, preset, or RTL flag recalculates `generateTokenBundle(brand)` synchronously. Brand tokens inject only into `.ds-specimen` containers (`--ds-*`), keeping the platform shell calm and monochrome.
4. **Asset & Trend Intake**: Uploading a logo or reference image runs local HTML5 Canvas pixel sampling in the browser (nothing leaves the device). Trend presets require clicking **Approve & save as style preset** and never silently overwrite an active theme.
5. **Review & Sign-off**: Stakeholders inspect the rendered preview card, post targeted comments, resolve items, and update status (`In review` → `Changes requested` → `Approved`).
6. **Immutable Release & Handoff**: Clicking **Save snapshot** freezes the active revision into `project.versions`. Exports and ZIP bundles always reflect the scoped `manifest` — omitting native mobile files for web-only apps and omitting desktop components for mobile-only apps.

---

## 4.2 Core Data Model Summary (`src/types/system.ts`)

| Type | Key Fields | Purpose |
|---|---|---|
| `Project` | `id`, `revision`, `hasUnsavedDraft`, `brief`, `brand`, `manifest`, `versions[]`, `activeVersionId`, `qualityReviews`, `reviewStatus`, `reviewComments[]` | Root isolated workspace record stored in `localStorage` |
| `ProjectBrief` | `name`, `client`, `productType`, `mobileOS`, `webViewports[]`, `features[]`, `unknownFeatures[]`, `manualIncludes[]`, `manualExcludes[]` | Structured input fed into the deterministic scope resolver |
| `BrandConfig` | `primaryHex`, `secondaryHex`, `secondaryAuto`, `neutralTint`, `headingFont`, `bodyFont`, `cornerStyle`, `density`, `stylePreset`, `themes[]`, `rtl`, `logoDataUrl?`, `customFonts?[]`, `savedPresets?[]` | Complete visual identity driving the OKLCH token engine |
| `ScopeManifest` | `registryVersion`, `platforms[]`, `mobileOS`, `included[]`, `excluded[]`, `conflicts[]`, `dependencyGraph`, `resolvedTokenIds[]`, `countsByPlatform`, `deterministicHash` | Single source of truth consumed by UI, search, tests, and exporters |
| `TokenBundle` | `primitives`, `semantic` (`light`/`dark`/`high-contrast`), `semanticAliases`, `componentTokens`, `contrastReport`, `meta` (`lockedPrimaryStep`, `passRate`) | Generated multi-tier tokens and WCAG 2.2 AA audit results |
| `ProjectVersion` | `id`, `versionNumber`, `revision`, `note`, `status`, frozen `brief`/`brand`/`manifest`, counts, `passRate` | Immutable release snapshot enabling version diffs & rollback |
| `ReviewComment` | `id`, `author`, `role`, `target`, `message`, `resolved`, `createdAt` | Stakeholder feedback thread entry tied to a project |

---

## 5. Core Engines Explained

### 5.1 OKLCH Color & Accessibility Engine (`src/engine/colorEngine.ts`)
- Converts input HEX to **OKLCH** (perceptually uniform lightness, chroma, hue) with sRGB gamut clamping.
- Generates 11-step ramps (`50` through `950`) for **Primary**, **Secondary** (auto-shifted `+30°` unless manually overridden), **Brand-Tinted Neutral**, **Success**, **Warning**, **Error**, and **Info**.
- **Brand HEX Lock**: Locks the user's exact input HEX at its closest natural lightness step so brand identity is preserved faithfully.
- **Extreme Brand Protection**: Edge cases like `#FFFFFF`, `#000000`, `#FFD600`, and `#00E676` are evaluated against surface visibility (`>= 1.5:1`) and text foreground contrast (`>= 4.5:1`), stepping down/up automatically when a raw HEX cannot pass WCAG 2.2 AA on buttons or links.
- Generates **3 semantic modes**: `light`, `dark`, and `high-contrast`, plus an 8-color data visualization palette.

### 5.2 Deterministic Scope Resolver (`src/engine/scopeResolver.ts`)
- Inputs: `productType`, `mobileOS`, `webViewports`, `features`, `unknownFeatures`, `manualIncludes`, `manualExcludes`.
- Filters the 67-item registry by `supportedPlatforms` and `mobileOS` (`ios` / `android` / `cross-platform`).
- Expands **transitive dependencies** automatically (e.g., selecting *Data Table* pulls in *Checkbox & Radio Group*, *Progress*, and *States*).
- Detects **actionable conflicts** whenever a user manually excludes a mandatory dependency (e.g., excluding *Button* flags 13 blocking conflicts in the Android mobile test brief).
- Surfaces **unknown features** (e.g., `ar-spatial-mirror`) as unmapped warnings instead of silently ignoring or hallucinating components.
- Computes a deterministic **FNV-1a hash** (`uds-xxxxxxxx`) from the brief + registry version so identical inputs always yield the exact same manifest hash.

### 5.3 Brand Extras Engine (`src/engine/brandUtils.ts`)
- **Logo & Reference Palette Extraction**: Resizes uploaded images onto a local HTML5 `<canvas>` (max 240px), skips transparent pixels, quantizes RGB into 24-unit clusters, ranks chromatic brand candidates using OKLCH chroma weighting, deduplicates close shades, and returns up to 5 swatches with percentage coverage, brightness mood (`light`/`dark`/`balanced`), and a suggested style preset.
- **Custom Font Loader**: Validates `.woff2/.woff/.ttf/.otf`, requires explicit license confirmation, converts to a safe Data URL, registers the font immediately via the browser `FontFace` API, and adds it to Heading/Body pickers across the project.
- **§16A Trend Intake Analyzer**: Runs Canvas extraction on any UI screenshot/moodboard, displays a **Before vs. After** comparison card, lets the designer override the proposed primary swatch or preset name, and saves to `brand.savedPresets` **only after explicit approval**. Applying a preset is a separate manual click.

### 5.4 Client Review & Approval (`src/components/ReviewView.tsx`)
- Renders a live stakeholder preview card (logo/name, email input, primary/secondary buttons, WCAG AA pass banner) using the active project's tokens.
- Supports release status transitions: `In review`, `Changes requested`, `Approved`.
- Stores inline comments tagged with author, role (`Stakeholder` / `Owner` / `Developer`), target component/area, timestamp, and resolved/open state.
- Provides one-click **Copy summary** for sharing review outcomes outside the app.

---

## 6. Seed Workspaces (Isolated Demo Projects)

| Project Name | Platforms | Mobile OS | Included | Excluded | Deterministic Hash |
|---|---|---|---:|---:|---|
| **PulsePay Mobile** | `mobile` | `android` | 46 | 21 | `uds-39f5eae3` |
| **Orbit Analytics** | `web` | — | 56 | 11 | `uds-5cf746cf` |
| **Relay Workspace** | `web + mobile` | `cross-platform` | 49 | 18 | `uds-f898d7ad` |

Every project keeps completely isolated brand tokens, version history, quality checklists, review comments, and search scope.

---

## 7. Complete Verified Component & Foundation Inventory (67 Total)

- **Registry Version:** `24.2.0`
- **Category Breakdown:** Foundations (`9`) · Controls (`27`) · Navigation (`20`) · Feedback & Data (`11`)
- **Platform Breakdown:** Shared Web+Mobile (`51`) · Web-only (`13`) · Mobile-only (`3`)

| ID | Name | Category | Group | Platforms | Dependencies |
|---|---|---|---|---|---|
| `foundation-color` | Color & Semantic Tokens | Foundations | Color | web/mobile | — |
| `foundation-typography` | Typography Scale | Foundations | Typography | web/mobile | foundation-color |
| `foundation-spacing` | Spacing & Grid | Foundations | Spacing & Layout | web/mobile | — |
| `foundation-motion` | Motion & Reduced Motion | Foundations | Motion | web/mobile | — |
| `foundation-iconography` | Iconography | Foundations | Iconography | web/mobile | — |
| `foundation-accessibility` | Accessibility & Contrast | Foundations | Accessibility | web/mobile | foundation-color |
| `foundation-elevation` | Elevation, Z-Index & Opacity | Foundations | Visual Depth | web/mobile | foundation-color |
| `foundation-brand-assets` | Logo & Brand Assets | Foundations | Brand Identity | web/mobile | foundation-color |
| `foundation-safe-areas` | Breakpoints & Safe Areas | Foundations | Spacing & Layout | web/mobile | foundation-spacing |
| `ctrl-button` | Button | Controls | Actions | web/mobile | foundation-color, foundation-typography |
| `ctrl-link` | Link | Controls | Actions | web | foundation-color |
| `ctrl-fab` | Floating Action Button | Controls | Actions | mobile | ctrl-button |
| `ctrl-icon-button` | Icon Button & Button Group | Controls | Actions | web/mobile | ctrl-button, foundation-iconography |
| `ctrl-split-button` | Split Button & Action Bar | Controls | Actions | web | ctrl-button, nav-menu-popover |
| `ctrl-text-field` | Text Field | Controls | Inputs | web/mobile | foundation-color, foundation-typography |
| `ctrl-password` | Password Field | Controls | Inputs | web/mobile | ctrl-text-field, ctrl-button |
| `ctrl-otp` | OTP Verification Code | Controls | Inputs | web/mobile | ctrl-text-field |
| `ctrl-date-range` | Date Range Picker | Controls | Inputs | web/mobile | ctrl-text-field |
| `ctrl-textarea` | Textarea & Counter | Controls | Inputs | web/mobile | ctrl-text-field |
| `ctrl-number-input` | Number Input & Stepper | Controls | Inputs | web/mobile | ctrl-text-field |
| `ctrl-time-picker` | Time Picker & Presets | Controls | Inputs | web/mobile | ctrl-text-field |
| `ctrl-rich-text` | Rich Text Editor | Controls | Inputs | web | ctrl-icon-button |
| `ctrl-reorder-list` | Drag & Drop Reorder List | Controls | Inputs | web/mobile | ctrl-icon-button |
| `ctrl-file-upload` | File Upload | Controls | Inputs | web/mobile | ctrl-button, fb-progress |
| `ctrl-selection-group` | Checkbox & Radio Group | Controls | Selection | web/mobile | foundation-color |
| `ctrl-switch` | Switch | Controls | Selection | web/mobile | foundation-color |
| `ctrl-slider` | Slider | Controls | Selection | web/mobile | foundation-color |
| `ctrl-segmented-chips` | Segmented Control & Chips | Controls | Selection | web/mobile | ctrl-button |
| `ctrl-select` | Select Dropdown | Controls | Selection | web/mobile | foundation-color |
| `ctrl-combobox` | Combobox & Multi-Select | Controls | Selection | web/mobile | ctrl-text-field, ctrl-segmented-chips |
| `ctrl-transfer-list` | Transfer List | Controls | Selection | web | ctrl-button, ctrl-selection-group |
| `ctrl-rating` | Rating Control | Controls | Selection | web/mobile | foundation-color |
| `ctrl-search-filters` | Search & Filters | Controls | Discovery | web/mobile | ctrl-text-field, ctrl-segmented-chips |
| `pat-auth` | Authentication Flow | Controls | Patterns | web/mobile | ctrl-button, ctrl-text-field, ctrl-password |
| `pat-ai-composer` | AI Prompt Composer | Controls | Patterns | web/mobile | ctrl-button, ctrl-text-field, fb-progress |
| `pat-checkout` | Checkout Summary | Controls | Patterns | web/mobile | ctrl-button, ctrl-text-field |
| `nav-website-header` | Website Header & Footer | Navigation | Web Shell | web | ctrl-button, ctrl-link |
| `nav-web-sidebar` | Sidebar Navigation | Navigation | Web Shell | web | foundation-iconography |
| `nav-breadcrumbs` | Breadcrumbs | Navigation | Web Shell | web | ctrl-link |
| `nav-rail` | Navigation Rail | Navigation | Web Shell | web/mobile | foundation-iconography |
| `nav-mobile-appbar` | Mobile App Bar | Navigation | Mobile Navigation | mobile | foundation-iconography |
| `nav-mobile-bottom` | Bottom Navigation Bar | Navigation | Mobile Navigation | mobile | foundation-iconography |
| `nav-tabs` | Tabs & Underline Bar | Navigation | In-Page Navigation | web/mobile | foundation-color |
| `nav-pagination` | Pagination | Navigation | In-Page Navigation | web | ctrl-button |
| `nav-stepper` | Stepper & Progress Flow | Navigation | In-Page Navigation | web/mobile | foundation-color |
| `nav-card` | Card & Accordion | Navigation | Containers | web/mobile | foundation-color, foundation-spacing |
| `nav-list-tree` | List & Tree View | Navigation | Containers | web/mobile | foundation-iconography |
| `nav-carousel` | Carousel & Slide Deck | Navigation | Containers | web/mobile | ctrl-icon-button |
| `nav-divider` | Divider & Section Header | Navigation | Containers | web/mobile | foundation-color |
| `nav-dialog` | Dialog & Sheet | Navigation | Overlays | web/mobile | ctrl-button |
| `nav-drawer` | Side Drawer / Panel | Navigation | Overlays | web/mobile | ctrl-button |
| `nav-menu-popover` | Menu & Popover | Navigation | Overlays | web/mobile | ctrl-button |
| `nav-tooltip` | Tooltip | Navigation | Overlays | web | foundation-color |
| `nav-command-palette` | Command Palette | Navigation | Overlays | web | ctrl-search-filters, nav-dialog |
| `pat-commerce` | Commerce Product & Cart | Navigation | Patterns | web/mobile | ctrl-button, nav-card |
| `pat-pricing` | Pricing & Plan Matrix | Navigation | Patterns | web | ctrl-button, nav-card |
| `fb-data-table` | Data Table | Feedback & Data | Data Display | web | ctrl-selection-group, fb-progress, fb-states |
| `fb-charts` | Charts & Data Viz | Feedback & Data | Data Display | web/mobile | foundation-color |
| `fb-avatar-badge` | Avatar, Rating & Timeline | Feedback & Data | Data Display | web/mobile | foundation-color |
| `fb-sparkline-area` | Area, Scatter & Sparkline | Feedback & Data | Data Display | web/mobile | fb-charts |
| `fb-alert-toast` | Alert, Banner & Toast | Feedback & Data | Feedback | web/mobile | foundation-color, ctrl-button |
| `fb-progress` | Progress, Loader & Skeleton | Feedback & Data | Feedback | web/mobile | foundation-color |
| `fb-states` | Empty, Error & Success States | Feedback & Data | Feedback | web/mobile | ctrl-button |
| `fb-badge-status` | Badge & Status Indicator | Feedback & Data | Feedback | web/mobile | foundation-color |
| `fb-banner` | System Banner & Snackbar Queue | Feedback & Data | Feedback | web/mobile | fb-alert-toast, ctrl-button |
| `pat-cookie-prefs` | Cookie Preferences | Feedback & Data | Patterns | web | ctrl-button, ctrl-switch |
| `pat-onboarding` | Onboarding Checklist | Feedback & Data | Patterns | web/mobile | fb-progress, ctrl-button |

---

## 8. Multi-Platform Export Formats & Complete System ZIP

| Format | Filename | Scope Guard | Purpose |
|---|---|---|---|
| **Figma Handoff Manifest** | `*.figma-handoff.json` | Project / Group / Component / Variants | `uds.figma-handoff.v1` 5-collection interchange manifest (`Primitive`, `Semantic`, `Component`, `Device`, `Density`) |
| **W3C DTCG Tokens** | `*.tokens.dtcg.json` | Project | Standard `$type` / `$value` design tokens JSON for Style Dictionary & tooling |
| **CSS Custom Properties** | `*.tokens.css` | Project | `:root` light tokens, `.dark` overrides, `prefers-reduced-motion` |
| **Tailwind v4 `@theme`** | `*.tailwind.css` | Project | Drop-in Tailwind v4 theme variables |
| **React Theme TypeScript** | `*.theme.ts` | Project | Typed `projectTheme` constant for JS/TS apps |
| **Documentation & Audit Report** | `*.documentation-report.md` | Project | Component inventory + full WCAG 2.2 AA contrast audit |
| **SwiftUI Theme** | `Theme.swift` | **Mobile / iOS / Cross-platform only** | Native `UDSTheme` enum with 44pt min touch targets |
| **Jetpack Compose Theme** | `Theme.kt` | **Mobile / Android / Cross-platform only** | Material 3 `lightColorScheme` / `darkColorScheme` with 48dp touch targets |
| **Android Color Resources** | `colors.xml` | **Mobile / Android / Cross-platform only** | Standard Android XML `<color>` resource file |
| **PDF Specification** | `*-design-system.pdf` | Project | Real multi-page A4 PDF (jsPDF) with cover band, visual OKLCH color swatches, semantic tokens, component inventory, and WCAG 2.2 AA audit |
| **Figma Vector Sheet** | `*.figma-spec-sheet.svg` | Project | Drag-and-drop editable vector SVG sheet (named layer groups for palettes, typography, UI specimens, and component cards — no plugin required) |
| **Figma Plugin Package** | `*-figma-plugin.zip` | Project | Runnable Figma Development Plugin (`manifest.json`, `code.js`, `ui.html`, embedded tokens) creating real Figma Variables & Auto Layout frames |
| **Complete System ZIP** | `<project>-design-system.zip` | Project-scoped | `README.md`, `tokens/*`, `docs/*`, `native/*` (only when mobile in scope), `components/*.tsx` + `index.ts` |

---

## 9. Verified Acceptance Test Results

Run live inside **Scope & QA** (`src/engine/acceptanceTests.ts`) and verified via `npx tsx` on **Orbit Analytics** (`Registry v24.2.0`):

| Type | Status | Test ID | Check | Verified Evidence |
|---|---|---|---|---|
| Automated | **PASS** | `acc-mobile-isolation` | Mobile-only manifest contains zero desktop components | Verified 43 mobile-eligible items; 0 desktop leaks (Android OS respected). |
| Automated | **PASS** | `acc-web-isolation` | Web-only manifest contains zero native mobile components | Verified 50 web-eligible items; 0 native mobile leaks. |
| Automated | **PASS** | `acc-determinism` | Same brief and registry version produce identical manifest hash | Run 1: `uds-291805d2` · Run 2: `uds-291805d2` |
| Automated | **PASS** | `acc-dependency-conflict` | Excluding mandatory dependency flags actionable conflict | Detected 13 blocking conflict(s) when excluding Button. |
| Automated | **PASS** | `acc-unknown-feature` | Unknown feature surfaced for review instead of hallucinated | Flagged `"ar-spatial-mirror"` as unmapped warning. |
| Automated | **PASS** | `acc-10-brand-colors` | All 10 reference brand colors achieve 100% AA contrast | Passed light & dark checks across `#2563EB`, `#F25C42`, `#FFD600`, `#00E676`, `#7C3AED`, `#E11D48`, `#000000`, `#FFFFFF`, `#808080`, `#0F172A`. |
| Automated | **PASS** | `acc-project-tokens` | Active project has zero unresolved token refs | All 24 referenced semantic tokens resolve cleanly. |
| Automated | **PASS** | `acc-project-deps` | Active project satisfies all transitive dependencies | 56 components verified with closed dependency graph. |
| Automated | **PASS** | `acc-exporters` | All 6 core & native exporters generate valid output | Verified `uds.figma-handoff.v1`, DTCG JSON, CSS, SwiftUI (1,556 B), Compose (1,288 B), Android XML (1,917 B). |
| Automated | **PASS** | `acc-registry-integrity` | Master catalog has unique IDs and valid count | Verified **67** unique component/foundation definitions. |
| Manual gate | **PENDING** | `man-screen-reader` | VoiceOver / TalkBack / NVDA screen reader walkthrough | Requires real assistive technology verification outside automated checks. |
| Manual gate | **PENDING** | `man-figma-roundtrip` | Native Figma plugin import & round-trip reconciliation | JSON manifest is an interchange format; native Figma sync is a separate approved gate. |

**Build & Typecheck Status:** `vite build` (`compile_applet`) succeeded · `tsc --noEmit` (`lint_applet`) passed with zero errors.

---

## 10. Known Limitations & Honest Boundaries

1. **No Native Figma `.fig` Write or Live Plugin Sync**: `uds.figma-handoff.v1` is a structured JSON interchange manifest designed for a future Figma plugin adapter. It does not directly write `.fig` binary files or sync into existing Figma files.
2. **Browser-Local Storage (`localStorage`)**: Data persists per browser on the current device (ideal for a single-user prototype). Very large uploaded fonts/images are capped (`< 1.5 MB` font recommendation; logo resized to max 240px on Canvas) to respect browser quota limits.
3. **No Multi-User Cloud Backend / Auth**: Real stakeholder sharing via URL links, SSO, team permissions, and audit logs requires connecting a backend (e.g., PostgreSQL/Firestore + authentication).
4. **Reference Starters vs. Published npm Package**: Exported React `.tsx`, SwiftUI `Theme.swift`, and Compose `Theme.kt` files are clean starter handoff layers — teams still run final accessibility/edge-case testing inside their production app.
5. **Human Accessibility Certification**: Automated WCAG 2.2 AA contrast audits verify semantic token pairs, but keyboard traps, focus order, dynamic announcements, and screen-reader phrasing (VoiceOver, TalkBack, NVDA) must be certified by human QA on real devices.

---

## 11. Local Development, Commands & Data Storage

- **Install dependencies:** `npm install`
- **Development server:** Managed automatically on port `3000` (AI Studio runtime; or `npm run dev` locally).
- **Production build:** `npm run build`
- **TypeScript lint check:** `npm run lint` (`tsc --noEmit`)
- **Reset demo data:** Use **"Reset sample projects"** on the Projects Dashboard to restore the 3 clean seed workspaces.
- **Download this document from the app:** Open any project → **Export** → click **"Download master doc (.md)"**.

---

## 12. Recommended Roadmap to Enterprise SaaS

1. **Phase A — Native Figma Plugin Adapter**: Build a companion Figma Plugin consuming `uds.figma-handoff.v1` to automatically create/update all 5 Variable collections (`Primitive`, `Semantic`, `Component`, `Device`, `Density`) and component frames with diff reconciliation.
2. **Phase B — Cloud Persistence & Auth**: Add backend storage (Firestore or PostgreSQL) + authenticated share links so external clients can leave review comments without sharing a browser session.
3. **Phase C — Published Component Packages**: Upgrade starter `.tsx` files into a full buildable npm package with Storybook docs, automated Playwright + axe-core CI checks, and semantic-release versioning.
4. **Phase D — Full Native Mobile UI Kits**: Expand `Theme.swift` and `Theme.kt` token layers into ready-to-use SwiftUI Views and Jetpack Compose Composables matching all 51+ mobile-eligible components.
5. **Phase E — Assistive-Tech Certification**: Execute manual VoiceOver (iOS/macOS), TalkBack (Android), and NVDA (Windows) walkthroughs across all core flows and flip manual QA gates to signed-off status.
