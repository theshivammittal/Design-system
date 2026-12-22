# Universal Smart Design System
## Complete product requirements and AI implementation specification
Version 1.0 • 21 December 2026

## 1. Build directive for any LLM
Build a working design-system generation platform, not a static dashboard or a collection of mockups. Read this specification and the retained master-library requirements below before implementation. The new generator requirements take precedence where older roadmap entries defer generation. Preserve the existing reusable component library. Do not silently remove requirements, claim untested functionality, or modify Figma without approval. Use English for UI and documentation. Deliver runnable source, setup instructions, tests, and an updated living Markdown document at each milestone.

## 2. Product vision
A product designer creates a project, defines its platform, product needs and brand, and receives a relevant, editable, accessible design system with working components, design tokens, variants, documentation and developer/Figma handoff. The universal catalog is the source engine, not the default output of every project. The project output is isolated from other projects and can evolve without modifying the master catalog.

## 3. End-to-end journey
1. Sign in → Projects dashboard (search, create, duplicate, archive, restore).
2. Create project → name, description, client, optional logo and product brief.
3. Select product type: Website, Web App/SaaS, Mobile App, Web + Mobile, or Custom. For mobile select iOS, Android or cross-platform; for web select supported viewport ranges. Tablet is optional, not an automatic extra platform.
4. Select domain and features: authentication, commerce, analytics, messaging, forms, navigation, content, payments, AI, uploads, notifications, etc. Allow manual additions and exclusions.
5. Brand setup: primary/secondary colors, neutral palette, typography, radius, density, icon style, light/dark requirements. Preview and validate contrast.
6. Analyze requirements → propose a component manifest, required foundations, dependencies, platform-specific variants, and reasons for inclusion. Flag missing or conflicting requirements.
7. Review scope → approve or edit proposed inventory; show included/excluded counts by platform. No generation until scope is confirmed.
8. Generate project system → progress by foundations, tokens, components, variants, documentation, QA. Support cancel/retry; commit atomically on success.
9. Open project workspace → Foundations, Controls, Navigation, Feedback & Data, other relevant groups only. Search and inspect working components, customize, preview, review accessibility and export.
10. Save/version → review with stakeholder → approve → export selected scope or entire project. Later optionally generate screens from approved components.

## 4. Platform-aware generation contract
| Scope | Include when required | Exclude by default |
|---|---|---|
| Website | Header, responsive navigation, links, forms, content cards, footer, cookie preferences | Native app bars, mobile-only gestures, enterprise data grids |
| Web app/SaaS | Sidebar, breadcrumbs, tabs, tables, filters, pagination, dialogs, charts, forms | Native navigation bars, mobile-only pickers |
| Mobile app | App bar, bottom navigation, lists, sheets, touch controls, native-style pickers, safe-area layouts | Desktop sidebar, hover-only interactions, desktop data grid, website footer |
| Web + Mobile | Union of required web and mobile components, shared semantic tokens, separate platform adaptations | Duplicate shared primitives and unrelated features |
| Custom | Explicitly approved components and their dependencies | Everything not approved or required |

Responsive web on a phone is not a native mobile app. Device size and platform are separate axes. Mobile-only projects must not generate desktop variants, even hidden ones in exports. Web-only projects may include responsive mobile viewport adaptations, but not native app components. Both means generate both platform implementations where they differ, not duplicate all components. Shared foundations (color, typography primitives, spacing, radius, motion, accessibility) are reused with platform overrides only when necessary. Hover is applicable only where pointer capability exists; focus remains applicable for keyboard and assistive technology. Device-independent foundations never show a device switcher.

## 5. Generation engine
Maintain a versioned registry of component definitions with stable IDs, categories, supported platforms, product types, feature tags, dependencies, token references, supported properties/states, implementation adapters, documentation and test cases. Resolve scope deterministically; AI may suggest requirements but cannot bypass eligibility or dependency validation.

Algorithm: normalize brief → derive platform set → filter eligible registry → select baseline plus feature matches → apply user inclusions/exclusions → resolve transitive dependencies → reject incompatible dependencies or propose an adapter → deduplicate shared definitions → expand applicable variants only → resolve tokens and contrast → validate manifest → show scope review → generate and persist approved snapshot. Do not generate a Cartesian product of irrelevant properties. Explicit exclusion of a mandatory dependency must produce a clear conflict, not silently break the system. Unknown features must be surfaced for review, not hallucinated as working components.

Example input: `{"platforms":["mobile"],"mobileOS":["android"],"features":["auth","commerce"],"themes":["light","dark"]}`. Output: shared foundations, buttons, fields, validation, mobile navigation, product cards, cart controls and checkout patterns as approved; no desktop sidebar or desktop table variants. Example dual-platform output: one semantic color collection, shared button contract with web/mobile sizing adapters, web sidebar and mobile bottom navigation only if required.

## 6. Information architecture and interaction
Projects dashboard; project setup wizard; scope review; generation status; project overview; library; theme editor; accessibility report; versions; export; settings. Within library use compact monochrome shell, dark grey sidebar, DM Sans, Google Material Symbols Rounded for platform chrome, contextual property inspector, fixed preview canvas, short category names, non-clickable parent labels with expand/collapse arrows, indented children, no redundant headings, no undo/redo controls in inspector (Reset remains). Preserve theme toggle and responsive shell. Hide irrelevant properties and empty categories. Global search respects project scope. Components provide Overview, Playground, Variants, Tokens, Code and Quality Review as relevant. Interactive specimens must work, not merely resemble UI.

## 7. Token and component architecture
Primitive → semantic → component aliases; stable token IDs; independent brand, theme, platform, device, density and size dimensions. Generate only referenced tokens plus approved foundations; no unresolved aliases or cycles. Color engine creates accessible palettes and semantic pairs; support custom brand and light/dark without duplicating component sets. Provide typography, spacing, grid/breakpoints, elevation, radius, borders, focus, iconography, motion and accessibility. Components expose only supported sizes, variants, states, content, slots, icon properties, and resizing. Cover loading, empty, error, success, disabled, read-only, focus, selected and pressed where applicable. Provide anatomy, usage, do/don't, keyboard behavior, token dependencies and code. Keep platform-specific behavior distinct from brand styling.

## 8. Data model and service contracts (proposed implementation)
Entities: User, Workspace, Project, ProjectBrief, BrandConfig, RegistryVersion, ComponentDefinition, GenerationJob, ScopeManifest, TokenCollection, ProjectComponent, ProjectVersion, Review, ExportJob. Every project record has owner/workspace, stable ID, timestamps and revision. Manifest records registry version, selected platforms, features, approved inclusions/exclusions, dependency graph, resolved token IDs, component adapter IDs and validation findings. Project versions are immutable snapshots; edits create drafts. Use optimistic revision checks to prevent overwrite conflicts.

Suggested endpoints: POST /projects; PATCH /projects/:id/brief; POST /projects/:id/scope/preview; POST /projects/:id/generate; GET /jobs/:id; POST /jobs/:id/cancel; GET /projects/:id/manifest; PATCH /projects/:id/components/:componentId; POST /projects/:id/versions; POST /projects/:id/exports. Validate authorization and schema on server. Generation and exports are idempotent for the same approved revision. Failed jobs preserve last successful snapshot. Export is tied to a version, not mutable draft state.

## 9. Implementation architecture (recommended, replaceable)
Start with a local working prototype using existing HTML/CSS/JS and registry adapters; persist projects in IndexedDB or local storage for demo only. Production: React + TypeScript, token-driven CSS, schema validation, accessible primitives, server API, relational database, background generation worker and object storage for exports. Separate modules: app shell, project wizard, registry, scope resolver, token engine, component renderer, persistence, QA and exporters. Never put API keys in browser source. Production authentication, workspace isolation, authorization, rate limits, backups, audit logs and secure upload validation are mandatory before SaaS release. Demo login must be clearly labeled and never represented as security.

## 10. Exports and Figma
Export project-scoped JSON manifest, token JSON, CSS variables, component source/HTML where supported, documentation and accessibility report. Offer whole project, group, component and variant exports. Include version, platform scope, dependencies and alias mappings. Native Figma import is a separate implementation gate: create collections, modes, aliases, local styles, component sets, properties, auto layout and linked instances using verified IDs. JSON is not a native Figma file. Do not claim sync until round-trip tested. Existing master Figma library must not be overwritten or detached without approval.

## 11. UX, accessibility and edge cases
Use WCAG 2.2 AA as target; verify contrast, keyboard navigation, focus visibility, modal focus return, screen reader labels, reduced motion, zoom, touch targets and RTL. Provide skeleton/loading, progress, error recovery, empty states, clear filters, confirmation for destructive actions and unsaved-change protection. Handle missing brand, invalid color, conflicting platform/features, no eligible components, failed generation, offline, duplicate project name, interrupted export, dependency conflicts, long labels, missing icons, unavailable fonts and concurrent edits. Preserve user input on recoverable errors. No placeholder buttons or dead-end flows.

## 12. Acceptance tests
- Mobile-only manifest and every export contain zero desktop-only definitions or variants; Android/iOS rules respected.
- Web-only responsive project contains no native mobile components; both includes necessary adapters with shared foundations deduplicated.
- Changing scope shows additions/removals before regeneration; previous approved version remains intact.
- All selected dependencies resolve; exclusions produce actionable conflicts; same input and registry version produce same manifest.
- Theme changes update previews and exports; no unresolved aliases, irrelevant properties or unsupported states.
- Create, edit, duplicate, archive, restore and reload projects; no cross-project leakage.
- Test keyboard, touch, screen reader, responsive overflow, actual interactions, export round-trip and failed-job recovery. Record evidence and distinguish simulated tests from browser tests.

## 13. Delivery phases
A: preserve and verify existing master catalog and token engine. B: implement project dashboard, intake wizard, scope resolver and review. C: implement generation, persistence, scoped workspace and exports. D: browser QA, accessibility, edge cases and token consistency. E: native Figma integration after approval. F: production authentication, collaboration, billing and SaaS operations. G: approved-system page/dashboard generator and mobile companion. Do not build templates or unrelated features before core generation works. Current generator status: specification only; existing library has source-level verification history, not full production certification.

## 14. Handoff checklist for the implementing LLM
Return complete runnable project, README with install/run/build commands, architecture and schema, seed registry, sample mobile/web/both projects, test suite and actual test results, export samples, known limitations and updated master document. If starting from scratch, implement equivalent catalog coverage from the retained requirements; if supplied existing HTML, reuse and migrate it rather than rebuilding blindly. Start with the project flow and scope engine, then connect the library. Do not stop at a plan or screenshot.

---
# Appendix: retained master-library specification and implementation history
The following historical master document is preserved verbatim for continuity. Its historical phase gates and status entries describe the earlier library work; the new generator scope above is the current requested direction. Historical tests do not certify the new generator.

# Universal Smart Design System: Master Build Document
Version 24.1.0 | 21 December 2026 | This is the single source of truth

## A. Instructions for any AI tool or developer
1. Read the whole document before doing anything.
2. Check section C (status), then work only on the current phase.
3. Do not ask for information already given here. Use the stated defaults.
4. Ask only if two requirements conflict or access is missing.
5. Do not remove or rename existing tokens or components.
6. Never claim something works without testing it.
7. After each task, update section C and the change log.
8. The owner writes in Hinglish; reply in Hinglish, keep product UI and docs in English.

## B. Context
- Owner: a product designer who wants one reusable design system for any product.
- Current goal: complete the owner’s personal, reusable Universal Design System first: one coherent component and token library for dashboards, web and mobile, with a Figma-ready handoff. Brand customization is included only as a foundation capability.
- Future goal (deferred): a brand-to-design-system generator, web app, later SaaS, page/dashboard generator and mobile companion. The owner has explicitly reprioritized the personal master library before the generator.
- Approach: HTML first (better visual control), then sync to Figma. Direct-to-Figma output did not give the desired design quality.

## C. Current status
| Item | Status |
|---|---|
| **Current release** | **Personal Universal Design System — HTML master v24.1.0** |
| HTML master | `Universal_Design_System_Final.html` — v24.1 source-level usability and interaction patch; 86 story definitions including Motion, Accessibility, Link, Checkbox group and Radio group |
| Phase 1A: component library | All 83 v24 stories retained; 3 reusable stories added. Programmatic render checks pass; actual browser regression remains pending |
| Phase 1B: brand palette | Contextual Colors screen; monochrome shell independent from custom brand; shared JSON export contract |
| Foundation + token handoff | Primitive, Semantic, Component, Device, Density collections; active brand/theme/device selection; stable aliases; legacy CSS token path map |
| Usage guidelines and UX audit | Phase 2 source-level UX review and fixes completed for identified issues; visual screenshot audit blocked; real-device, browser and assistive technology validation pending |
| Native Figma | Existing earlier file remains unmodified. Importer/adapter, native styles, components, variable bindings, publishing and real-library reconciliation are next |
| Generator / SaaS / page templates / mobile companion | Deferred until the personal master library and Figma workflow are validated; prior roadmap remains below |

**Priority override:** Sections 1–19 and earlier change log describe the entire historical product roadmap. They remain for future use. For current work, this section and the latest v24.1 addendum take precedence. Do not start a new generator, separate product/dashboard preview, templates, auth backend, billing, or SaaS features.

Figma state as recorded in the earlier requirements file (re-verify before editing):
- 4 category pages, 116 component cards, 97 component sets, 1,685 variants
- 15 variable collections, 597 variables, six brand modes including Client, light/dark
- Desktop/Tablet/Mobile properties on 73 sets; Regular/Compact/Spacious spacing modes
- Material icons with swap, size, color, style and weight
- Not done: full keyboard/prototype behavior, exhaustive visual checks, library publishing

## 1. Product Overview
### 1.1 End product
A web app that turns a client's brand inputs into a complete, accessible, multi-platform design system, previews it live, and exports it for design and development. Later it generates web pages and dashboards from the approved theme.

### 1.2 Problem statement
Every new product repeats the same work on colors, typography, tokens and components. Teams lose time and ship inconsistent UI.

### 1.3 Value proposition
Enter a brand color, get a ready design system. Designers focus on user experience and layout.

### 1.4 Success metrics (targets)
- Time to first theme: under 5 minutes
- Contrast pass rate on semantic token pairs: 100%
- Hard-coded values in components: 0
- New product reuses at least 80% of components

## 2. Personas and Jobs-to-be-Done
| Persona | Job to be done |
|---|---|
| Product designer (owner) | Create and manage client themes quickly |
| Client / stakeholder | See the brand applied, then approve or request changes |
| Developer | Get tokens and code without manual handoff |

## 3. Core User Journey
Create project → Brand intake → Generate theme → Customize → Preview → Client review → Approve → Export / Generate pages

## 4. Information Architecture
1. Projects (create, duplicate, archive)
2. Brand Setup
3. Theme Editor
4. Foundations
5. Component Library and Playground
6. Preview
7. Accessibility Report
8. Client Review
9. Export
10. Page Generator (later)

## 5. Brand Intake
| Field | Required | Default |
|---|---|---|
| Company / product name | Yes | — |
| Primary color | Yes | — |
| Product type | Yes | — |
| Logo (light, dark, mark, favicon) | No | Text logo |
| Secondary / accent color | No | Auto |
| Heading and body typeface | No | DM Sans |
| Brand personality | No | Corporate |
| Corner style | No | Soft |
| Density | No | Regular |
| Platforms | No | All |
| Locales, RTL | No | English, LTR |
| Accessibility target | No | WCAG 2.2 AA |

The app suggests a primary color from the logo. Personality presets set radius, elevation and type weight; all are overridable.

## 6. Color Engine
- Tonal scales (50–950, OKLCH): primary, secondary, neutral (brand-tinted), success, warning, error, info
- Exact brand HEX is locked to the nearest lightness step
- Manual override and reset
- On-color is selected automatically
- Contrast: 4.5:1 normal text; 3:1 large text, icons, control borders, focus indicator
- Light brand colors get dark foreground text
- Neutral or black brands get an accent suggestion
- Status is never communicated by color alone
- 8-color data visualization palette, color-blind checked

| Semantic token | Light | Dark |
|---|---|---|
| color/bg/page | neutral-50 | neutral-950 |
| color/bg/surface | white | neutral-900 |
| color/bg/raised | white | neutral-800 |
| color/text/primary | neutral-900 | neutral-50 |
| color/text/secondary | neutral-600 | neutral-300 |
| color/border/subtle | neutral-200 | neutral-800 |
| color/border/control | neutral-500 | neutral-500 |
| color/action/primary | primary-600 | primary-400 |
| color/action/hover | primary-700 | primary-300 |
| color/action/subtle | primary-100 | primary-900 |
| color/focus/ring | primary-600 | primary-300 |

These are starting values; the engine adjusts steps when contrast fails.

## 7. Foundations
- Token architecture: primitive → semantic → component
- Type scale: display, H1–H6, body, label, caption, code; per breakpoint
- Spacing (4px base): 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80
- Radius: none, xs, sm, md, lg, xl, full
- Border: 1, 2, 4px
- Elevation: levels 0–5; surface tones in dark mode
- Motion: 100, 200, 300ms; reduced-motion support
- Opacity and z-index scales
- Grid: below 600 (4 columns, 16 margin), 600–1023 (8, 24), 1024 and up (12, 32); max width 1440
- Iconography: Material Symbols; 16–40px; outlined/filled, rounded/sharp; weight 200–700; instance swap
- Imagery: aspect ratios, illustrations, avatars, logo clear space

## 7A. Typography Selection
- Default for heading and body: **DM Sans** (from the early phases), with a system fallback.
- Font picker with separate heading and body choices: curated list (DM Sans, Inter, Manrope, Plus Jakarta Sans, Poppins, Roboto) and Google Fonts.
- Custom font upload (WOFF2, WOFF, TTF, OTF); the client confirms they hold the license.
- Changing the font updates all components and previews instantly, including in client review.
- Check weights, language support (including Devanagari when needed) and layout overflow.
- Exports include the font tokens; embed fonts where offline use is required.

## 8. Modes
Theme (light, dark, high contrast, system) × Brand × Device × Density × Platform. Each mode is independent.

## 9. Component Standard
- Size: XS–XL where useful
- Interaction state: default, hover, focus, pressed, selected, disabled, loading, read-only
- Validation: none, success, warning, error
- Status: neutral, info, success, warning, error
- Resizing: hug, fill, fixed
- Slots and booleans: label, helper text, leading/trailing icon
- Documentation: anatomy, variants, usage guidelines, do/don't, keyboard behavior, tokens, code

## 10. Component Inventory
| Component | Key properties |
|---|---|
| Button | Primary, secondary, tonal, text, elevated, destructive |
| Icon button, FAB, split, button group, action bar | Shape, menu, orientation |
| Text field, textarea, number | Outlined/filled, prefix, suffix, counter |
| Password, OTP | Visibility, strength, digit count |
| Select, combobox, multi-select | Search, chips, groups, empty |
| Checkbox, radio, switch | Checked, indeterminate, label position |
| Segmented control, chip | Selectable, removable, count |
| Slider | Single, range, steps |
| Date and time picker | Single, range, presets |
| File upload | Dropzone, progress, preview, error |
| Search, filters | Suggestions, clear, applied filters |
| Rich text, transfer list, drag and drop | Toolbar, reorder |
| App bar, sidebar, rail, bottom navigation | Collapsed, badge, nesting |
| Tabs, breadcrumb, pagination, stepper | Orientation, overflow |
| Card, list, tree, accordion, divider, carousel | Clickable, expandable |
| Dialog, drawer, bottom sheet | Size, position, sticky actions |
| Menu, popover, tooltip, command palette | Placement, shortcuts |
| Data table | Sort, filter, select, sticky header, mobile cards |
| Charts | Bar, line, area, pie, donut, scatter, sparkline |
| Badge, avatar, rating, timeline | Count, status, group |
| Alert, banner, toast, notification | Dismiss, action, duration |
| Loader, progress, skeleton | Linear, circular, determinate |
| Empty, error, success states | Icon, message, CTA |
| AI composer, chat, citation, attachment | Streaming, retry, feedback |
| Patterns: auth, onboarding, hero, pricing, checkout, header, footer | Reusable blocks |

## 11. Platform Adaptation
| Item | Web | iOS | Android |
|---|---|---|---|
| Minimum target | 24px (44px recommended for touch) | 44pt | 48dp |
| Units | rem | pt | dp / sp |
| Primary navigation | Top bar, sidebar | Tab bar | Navigation bar, rail |
| Back | Breadcrumb, browser | Top-left, swipe | System back |
| Selection list | Dropdown | Menu, picker, sheet | Menu, bottom sheet |
| Modal | Dialog, drawer | Sheet, alert | Dialog, bottom sheet |
| Feedback | Toast | Banner, alert | Snackbar |

Mobile also covers safe areas, keyboard avoidance and thumb reach.

## 12. Accessibility and Content Design
- Keyboard support, visible focus, focus trapping, screen reader labels
- 200% text resize, reduced motion, RTL
- Edge cases: long text, empty data, errors, offline
- Action-led button labels; error messages state the problem and the fix
- Locale-aware dates, numbers and currency

## 13. Export and Handoff
Design tokens (DTCG JSON), CSS variables, Tailwind config, React theme, iOS and Android tokens, brand guidelines PDF, logo assets.

## 14. Figma Library
- File: https://www.figma.com/design/hu395o6J7kRo2W2OENTBLc/
- Do not modify the Saath Design System
- Variables, styles, auto layout, variants, component properties
- Linked components only; no duplicates or detached instances
- Pages: Foundations & Tokens; Actions & Inputs; Navigation & Containers; Data, Feedback & States
- Token names match code; updates via JSON import or sync
- Available variable modes depend on the Figma plan

## 15. Governance
Naming: `color/action/primary/hover`, `Category/Component`. Semantic versioning, changelog, deprecation labels. Extend an existing component before adding one.

## 16. Product Acceptance Criteria
- Changing the brand color updates every component with no hard-coded colors
- All modes pass contrast checks
- Layouts hold at 360, 768 and 1440px
- A new product can be designed using only the theme and existing components

## 16A. Design Trend Intake (add new styles and components)
**Trigger:** the owner shares a website URL or screenshot, for example "add this trend".

**Workflow**
1. Capture: open the URL or read the screenshot. If it cannot be accessed, ask for a screenshot. A screenshot shows no hover, motion or responsive behavior, so mark those as assumed.
2. Analyze: color usage, typography, spacing, radius, borders, elevation, effects, layout, motion, components.
3. Compare with the existing system and classify each finding:
   - already exists: no change
   - new style: add as a style preset (tokens)
   - new variant: extend the existing component
   - new component: add only if nothing can be extended
4. Propose: show a before/after preview and the list of changes. **Wait for owner approval.**
5. Build: all states, sizes, themes, devices and platforms (sections 8–11), using tokens only.
6. Verify: contrast, keyboard, responsive, reduced motion, performance.
7. Release: bump version, log the source and date, allow rollback. Sync to Figma when Phase 4 is available.

**Rules**
- Trends are opt-in presets; the default style never changes silently.
- Existing components and projects must not break.
- Take design principles only. Do not copy logos, brand names, images, text, icons, paid fonts or source code.
- A trend that fails accessibility is adjusted or rejected, with the reason.

**Availability:** from Phase 1, any AI tool can follow this workflow manually. Inside the web app, automatic URL/screenshot analysis needs an AI API and backend (Phase 5 or later).

## 16B. Visual Style Engine
One component set, switchable styles. A style changes tokens and effects, not component structure or behavior.

| Preset | Character |
|---|---|
| Clean Enterprise (default) | Flat surfaces, clear borders, dense data |
| Material | Tonal surfaces, expressive shape and motion |
| Liquid Glass | Translucency, blur, depth; mainly for navigation and overlays, with a solid fallback |
| Minimal | Low chrome, generous space |
| Bold | Strong color, large type |

Each preset defines: color tinting, typography, radius, border width and style, elevation, blur and transparency, icon style, density, motion.

**Motion and animation:** micro-interactions, transitions, loading states; CSS first, Lottie for illustrations (lazy-loaded, pausable, with a static fallback).

**Emphasis hierarchy:** high (one primary action per view), medium, low, muted/disabled. Muted text must still pass contrast; disabled items look clearly inactive.

**Quality references:** Material Design (Google), Human Interface Guidelines (Apple), Atlassian Design System, Carbon (IBM), Base (Uber). Study their principles and documentation quality; do not clone their assets or identity.

## 16C. UX and HCI Rules (built into components)
| Principle | Applied as |
|---|---|
| Fitts's law | Large targets, primary actions within easy reach |
| Hick's law | Limited choices, progressive disclosure |
| Miller's law | Chunked content and forms |
| Jakob's law | Familiar platform patterns |
| Doherty threshold | Feedback within 400ms |
| Gestalt | Spacing and grouping from tokens |
| Von Restorff effect | Only the primary action stands out |
| Tesler's law | System handles complexity (auto contrast, smart defaults) |
| Nielsen heuristics | Visible status, undo, error prevention, consistency |

## 16D. Zero-rework Quality Gate
Goal: apply the theme and ship without manual visual fixes. Every component and preset must pass: tokens only; contrast; all states; light and dark; 360/768/1440; long text and empty data; keyboard; reduced motion; smooth performance. A failing item is not released.

## 16E. System Self-upgrade
When the owner shares a whole design system (docs, URL, Figma file or screenshots):
1. Run the section 16A workflow on all of it.
2. Produce a gap report: tokens, components, patterns, motion, accessibility, documentation.
3. Recommend adopt, adapt or skip, with reasons.
4. After approval, add it in this system's naming and token structure.
5. Release as a new version with rollback.

The system never changes itself without approval.

## 16F. Platform Capacity
| Area | Target |
|---|---|
| Outputs | Website, web app, dashboard, iOS, Android, tablet |
| Themes | Unlimited projects and brands (limited by storage plan) |
| Style presets | 5 at launch, extendable |
| Component library | Full section 10 inventory, extendable |
| Intake | Form, logo, URL, screenshot, design file |
| Export | Section 13 formats |
| Scale limits | Users, storage, AI usage to be fixed in Phase 5 |

## 16G. Reference Library (20 design systems)
A curated list, not an official ranking. Use each system's current official documentation.

| # | Design system | Owner | Learn |
|---|---|---|---|
| 1 | Material Design 3 | Google | Tokens, dynamic color, motion |
| 2 | Human Interface Guidelines | Apple | iOS patterns, Liquid Glass |
| 3 | Fluent 2 | Microsoft | Cross-platform, design-to-code |
| 4 | Carbon | IBM | Data visualization, enterprise |
| 5 | Atlassian Design System | Atlassian | Tokens, content design |
| 6 | Polaris | Shopify | Commerce, admin patterns |
| 7 | Spectrum | Adobe | Accessibility, adaptive color |
| 8 | Primer | GitHub | Governance, developer tools |
| 9 | Base | Uber | Theming, scalability |
| 10 | Lightning | Salesforce | CRM, dense data |
| 11 | Fiori | SAP | Business workflows |
| 12 | Ant Design | Ant Group | Forms, tables |
| 13 | GOV.UK Design System | UK Government | Research-backed accessibility |
| 14 | USWDS | US Government | Accessible public services |
| 15 | Canvas | Workday | Enterprise forms |
| 16 | Paste | Twilio | Accessibility, content |
| 17 | Pajamas | GitLab | Component documentation |
| 18 | Garden | Zendesk | Support product patterns |
| 19 | Backpack | Skyscanner | Multi-platform, travel |
| 20 | Radix and shadcn/ui | Open source | Primitives, code structure |

**How to use:** before building a component, compare 3–5 relevant references for anatomy, states, accessibility and behavior. Then design it in this system's own tokens and style. Follow section 16A rules: no copying of brand, assets or code without checking its license.

## 17. Phase Plan

### Phase 1A: Universal component library (COMPLETE — closed 21 Dec 2026, v22)
- Storybook-style `component-library.html`: all components, default theme, DM Sans, variants, sizes, states, light/dark, responsive preview, code.
- Brand color inputs come after the owner approves this library.

### Phase 1B: Color engine and tokens (after 1A approval)
**Deliverable:** one file, `design-system.html`. HTML, CSS and vanilla JavaScript, no build step, works offline (system font fallback for DM Sans).

**Screen layout:** left panel for brand inputs; main area with tabs: Palette, Tokens, Preview, Contrast, Export.

**Tasks, in order**
1. Inputs: product name, primary HEX with picker, optional secondary HEX, logo upload, corner style, density. Validate HEX.
2. Convert HEX to OKLCH.
3. Build 50–950 scales with these lightness targets:

| 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|
| .975 | .945 | .895 | .825 | .73 | .63 | .55 | .48 | .41 | .34 | .25 |

4. Keep the brand hue. Taper chroma toward 50 and 950. Reduce chroma until the color is inside sRGB.
5. Replace the step nearest in lightness with the exact brand HEX.
6. Secondary default: brand hue + 30°. Neutral: brand hue, chroma about 0.012. Status hues: success 150, warning 75, error 27, info 240.
7. Generate semantic tokens for light and dark (section 6).
8. On-color: choose white or neutral-950, whichever has higher contrast.
9. Filled action rule: use the exact brand step if its on-color reaches 4.5:1 and the fill is visible on the surface; light brands keep the brand fill with dark text and a control border. Otherwise move to the nearest passing step.
10. Links and focus ring: pick the first step that passes 4.5:1 (text) or 3:1 (focus) on the surface.
11. Apply tokens as CSS variables. Theme: light, dark, system. Preview widths: 360, 768, 1440.
12. Preview components: buttons (all styles and states), text field, checkbox, radio, switch, card, alert, badge, tabs, table, dialog.
13. Contrast report: every semantic pair, ratio, pass/fail, both themes.
14. Export: tokens JSON (DTCG) and CSS variables, with copy and download.
15. Save the last theme locally; reset button.

**Data shape**
```json
{"meta":{"name":"","version":"1.0.0"},
 "color":{"primitive":{"primary":{"500":{"$type":"color","$value":"#000000"}}},
          "semantic":{"light":{},"dark":{}}},
 "space":{},"radius":{},"typography":{}}
```

**Test colors:** #2563EB, #F25C42, #FFD600, #00E676, #7C3AED, #E11D48, #000000, #FFFFFF, #808080, #0F172A

**Done when**
- All 10 test colors produce passing semantic pairs
- No component uses a hard-coded color
- Theme and brand change instantly
- No horizontal overflow at 360px
- Exports open as valid JSON and CSS

**Not in Phase 1:** login, backend, client sharing, generator, Figma sync, full component library.

### Phase 2: Foundations and core library
- Tasks: font picker and custom upload (7A), type scale, spacing, radius, elevation, motion, grid, icons; component playground with property controls; density, device and platform modes; core components; style presets (16B) and UX rules (16C).
- Done when: every core component covers section 9 and works by keyboard.

### Phase 3: MVP web app
- Tasks: projects, brand intake, font choice in client preview, complete section 10 inventory, search, client review link, comments, approval, export. Proposed stack: React, TypeScript, Tailwind, Supabase.
- Done when: one real client goes from intake to approval and export.

### Phase 4: Figma sync
- Tasks: audit the existing library, map token names, import variables, bind components, check modes against the Figma plan.
- Done when: a brand change updates the library with no unbound values.

### Phase 5: SaaS
- Tasks: accounts, cloud storage, roles, sharing, version history, billing, AI trend intake and self-upgrade (sections 16A, 16E).
- Done when: users cannot see each other's data and payments work in test mode.

### Phase 6: Page and dashboard generator
- Input: product type, pages, sections, navigation, data fields.
- Tasks: layout rules, section reorder, content editing, HTML/React export. Use only existing components.
- Done when: a requirement form produces an editable responsive page.

### Phase 7: Mobile companion
- Tasks: theme preview, client comments and approval on iOS and Android.
- Done when: the approval flow works on both.

## 18. Change log
- 21 Dec 2026: Master build document created. No code yet.
- 21 Dec 2026: Added Design Trend Intake (section 16A).
- 21 Dec 2026: Added style engine, UX rules, quality gate, self-upgrade and capacity (16B–16F).
- 21 Dec 2026: Added reference library (16G).

## 19. Start command
> Read this document and build Phase 1 only. Deliver `design-system.html`, test it with the 10 test colors, report what passed and failed, and update sections C and 18.
- 21 Dec 2026: Phase 1 built. 10 test colors pass the defined semantic pairs in light and dark; no horizontal page overflow at 360px; tokens JSON parses. Neutral scale uses deeper dark steps (600 .53, 700 .43, 800 .32, 900 .24, 950 .18) than the Phase 1 lightness table. Not tested: real iOS/Android devices, screen readers, full keyboard audit, CSS export in a separate project.
- 21 Dec 2026: Default font changed to DM Sans and font selection added (7A). `design-system.html` still uses Inter; update pending.
- 21 Dec 2026: Owner reordered work: universal component library first, brand customization later. `component-library.html` v1 built.

---

## 20. Latest implementation addendum — HTML-first dashboard and demo login
**Date:** 21 December 2026 | **HTML library revision:** 1 (login fix)  
**Current deliverable:** `Universal_Design_System_Dashboard.html`

This is an append-only update. All earlier requirements, specifications, phases, and prior implementation history above remain intact. This addendum is the latest status for the dashboard prototype only; it does not imply that every earlier requirement is complete.

### Owner instructions and ongoing delivery
- Continue refining HTML first; do not update the Figma library until the owner explicitly requests that.
- Use the supplied Mobile Talent reference for dashboard representation and interaction conventions, not its colors or proprietary visual identity.
- Keep the component library focused on reusable atoms and molecules; no unnecessary composed application templates or filler. The separate sample dashboard is for preview/testing only.
- Whenever a revised HTML file is delivered, also provide this same master Markdown document, preserving all existing content and appending actual changes, decisions, and outstanding tests.

### HTML dashboard implementation history
- Reworked the supplied component-library prototype into a dashboard-style library with four organized category pages: Foundations & Tokens; Actions & Inputs; Navigation & Containers; Data, Feedback & States.
- 81 unique component/foundation cards; 394 independently rendered variant-option examples checked at code level; 4,304 supplied Material Symbols names retained in the searchable icon catalog.
- Component detail playground, configurable relevant properties, preview widths (Fit, Mobile 360, Tablet 768, Desktop 1200 and custom), light/dark UI, and standalone component HTML export.
- Single and range sliders have thumb-specific focus treatment rather than outlines around the entire label and track; displayed default single-slider value is 60% with matching track fill.
- Dashboard preview includes sample project data, status metrics, charts, filterable project table and local demo project creation. No server or persistent production data store.

### Login requirements and revision 1 fix
- User will eventually distribute the dashboard to authorized people with assigned credentials. The present HTML prototype must open on clicking **Log in** even with fields empty.
- User reported that the original form-submit demo login did not open.
- Replaced the primary action with a direct, non-form-submit click target, with Enter/Space accessibility and existing optional credential fields. A normal form submit remains supported as a secondary path.
- Added a static hash-navigation fallback and pre-rendered all 81 cards so an embedded preview that cannot run the interactive scripts can still open a readable dashboard. The fallback informs the user to open the downloaded file in a browser for interactive controls.
- No credentials are stored or validated, and no real authentication or authorization is implemented. Do not share sensitive data in this demo. The eventual production system must use a server-side identity provider/API and secured account provisioning, session and logout controls; do not implement security by hard-coding passwords in HTML.

### Verification and remaining work
- Passed JavaScript syntax check, 81-card/394-variant renderer audit, icon name inventory, and simulated full script startup with local storage blocked. Direct login click, 31-card Actions & Inputs landing category, logout, and repeat form-submit login passed the simulated DOM interaction test.
- The browser executable was unavailable in the execution environment, so actual embedded preview and real-browser visual/login behavior are not independently verified. The direct click and static fallback address likely sandbox form restrictions; the exact cause of the original failure was not confirmed in a live browser.
- Material Symbols glyph rendering needs the online Google font resources; names remain searchable without those resources.
- Pending: real-browser responsive and accessibility checks; full property/state QA; production authentication/backend; brand token engine integration; Figma sync (explicitly deferred).



## 21. HTML revision 2 — Figma representation and token visibility
- Owner requires Figma-equivalent architecture, components, properties, variables and tokens; retain DM Sans throughout the UI.
- Added a live web token inventory to Foundations and a Tokens tab to component detail views. It lists semantic colors, spacing, typography, geometry, motion, layout and component aliases, with resolved values for the active theme.
- Existing component inventory, login and dashboard retained. Added CSS foundation variables and explicit DM Sans inheritance for form controls.
- The token catalog is a provisional web mapping, not an export of the 597 Figma variables. The component Tokens tab currently shows the shared catalog, not per-component dependency tracing. Added component aliases are not yet bound throughout existing CSS.
- Pending: live Figma audit and exact collection/mode/name/value reconciliation, full alias binding, device/brand mode parity, visual and browser testing. No Figma changes made.
- Verification: JavaScript syntax check only for this revision.


## Revision 3 — Sidebar navigation
- Implemented: 76px collapsed icon rail, expanded sidebar, independent category disclosures, active navigation, persisted rail preference, responsive mobile drawer retained.
- Reference: Recruitment – Mobile Talent.html interaction pattern; UDS colors and DM Sans retained.
- Pending: visual/browser verification and exact Figma parity.


## v5 — Device modes and monochrome shell
- Implemented: fixed canvas; Desktop, Tablet and Mobile component modes; device-aware shared controls, icons, spacing and card padding; synchronized typography and layout device properties.
- Implemented: neutral light/dark shell, dark sidebar in both modes. Semantic feedback colors retained.
- Pending: browser interaction verification, per-component device audit, exact Figma token reconciliation.


## v6 — Navigation and export
- Login top-right theme toggle shares saved theme with library.
- Dashboard preview removed from navigation; dormant demo code retained.
- Sidebar scrollbar hidden; scrolling and category expansion retained. Removed misplaced rail collapse control.
- Selected category hides sibling filter tabs.
- Library and component JSON exports include light/dark token trees, component property metadata and device defaults. HTML download remains in Code tab.
- Pending: browser interaction QA, actual Figma importer compatibility and live variable reconciliation. JSON is an interchange format, not a native Figma file.


## v7 — Polish and real-browser check (21 December 2026)
**Progress: Phase 1A (built; QA and owner approval pending). Do not start the next phase before approval.**
- Polish (CSS only, `polish-v7` block): larger mobile/touch targets, mobile export button shortened to "JSON", tablet header and sidebar fit.
- Tested in headless Chromium: demo login; 80 component/foundation cards opened with no page errors (earlier records say 81; the difference is unchecked); no horizontal page overflow at 1440, 768 and 360px on the last category page; JavaScript syntax.
- Pending: chart card preview looks clipped at the bottom; every property/state/variant; dark mode visual check; keyboard and screen reader audit; touch devices; export file validation; Figma reconciliation (deferred).


## v8 — Mobile Talent layout conventions (21 December 2026)
**Progress: still Phase 1A (QA and owner approval pending).**
- Applied (CSS `layout-v8`): 250px sidebar, 64px sticky header, 32px desktop page padding, 22px page title, underline category tabs (scroll sideways on small screens), compact table cells. UDS colors and DM Sans retained.
- Sidebar navigation behavior was not changed; it already follows the reference pattern (Revision 3).
- Reference was compared mainly through its markup: its styles did not load fully offline, so this is not a visual match check.
- Tested: 80 cards open without page errors; no horizontal overflow at 1440, 768, 360px.
- Pending: card previews for table and chart look clipped; collapsed rail and dark mode visual check.


## v9 — Sidebar tree and card previews (21 December 2026)
**Progress: still Phase 1A (QA and owner approval pending).**
- Sidebar sub-items follow the owner's screenshot: dashed vertical line, circle nodes, dashed connectors, folder shape and component count per group.
- Table and chart card previews no longer clipped; card footers aligned.
- Tested: 80 cards open without page errors; no horizontal overflow at 1440, 768, 360px.
- Pending: nested folders (+/−) and "Add Folder" not added (library has no nested or user-created folders); collapsed rail, mobile drawer and dark mode visual check.


## v10 — Review comment and three-view check (21 December 2026)
**Progress: still Phase 1A (QA and owner approval pending).**
- Removed the duplicate "Device mode" field from Properties; the Desktop/Tablet/Mobile switcher above the canvas is the only control.
- Tablet header: search field given room.
- Tested: 80 components x 3 device modes at 1440, 768 and 360px viewports (240 checks each): no page or preview horizontal overflow, no script errors. Button height per mode: 28 / 32 / 36px.
- Pending: Mobile control height (36px) is below the 44pt iOS / 48dp Android targets in section 11; owner decision needed. Tokens and Code tabs, dark mode, real devices not checked.


## v21 — Google icons (21 December 2026)
**Progress: still Phase 1A (QA and owner approval pending).**
- Base file: owner-supplied `Universal_Design_System_Dashboard_v20.html`. Changes made between v10 and v20 are not recorded in this document.
- UI, sidebar and component preview icons are Google Material Symbols Rounded; a small subset is embedded so they work offline. Text glyphs are swapped on screen; keyboard shortcut symbols stay as text.
- Tested: 81 components opened at 1440, 768 and 360px with no unrendered UI icons, horizontal overflow or script errors.
- Pending: the full icon catalog and Outlined/Sharp styles still need the online Google font; standalone component export and dark mode not checked.
- Review fix: sidebar sub-items now each have their own Google icon (folder icon removed); tree lines and counts retained.


## v22 — JSON export everywhere + Variants layout (21 December 2026)
**Progress: still Phase 1A (QA and owner approval pending).**
- Base file: `Universal_Design_System_Dashboard_v21.html`.
- Export JSON now exists wherever Figma-importable data is shown: category page header (tokens + component properties of that category), component Variants tab (variant properties, defaults, full variant combinations, capped at 2,000), component Tokens tab (tokens-only DTCG file and full component file), component Code tab (component JSON next to HTML download), and Iconography (icon catalog with current style, weight and size). Header and component-detail Export JSON retained.
- Variants tab: the right Properties panel is hidden so State, Size and other groups are no longer duplicated; the Variants view uses the full width. Other tabs keep the Properties panel.
- Tested in headless Chromium: all export buttons download a file, 0 script errors, no horizontal overflow at 360px.
- Pending: JSON import into real Figma not tested (interchange format, not native Figma); dark mode, keyboard and screen reader audit; Google icon font could not load in the test environment.

### v22 update — export menu
- The labelled Export JSON buttons inside tabs were removed. Each component page, category page and Iconography now has one icon-only download button at the top right. On component pages it opens a menu: Component JSON, Tokens only JSON, Variants JSON. On category pages: Category JSON, Tokens only JSON. Iconography downloads its catalog directly. The menu closes after a pick or an outside click.

### v22 update — device switcher scope
- The Desktop/Tablet/Mobile switcher is shown only on Playground and Variants tabs of device-aware components. It is hidden on Guidelines, Quality, Tokens and Code, and on components that are device independent.

### v22 update — breadcrumb back navigation
- The back arrow button in component and Iconography headers was removed. The top breadcrumb now reads "Back to Library › <category page> › <component>"; the first two parts are clickable and return to the component list.

### v22 update — group tabs and naming
- Every category group page (Colors, Buttons, Fields & inputs, and so on) now shows one tab menu at the top (one tab per component in the group) and a single card for the selected tab, instead of a grid of cards. The last opened component stays selected when returning from its detail page. Verified: all groups render exactly one card.
- Removed the "Variable collections & tokens" disclosure from the Colors page (token inventory remains in each component's Tokens tab).
- Breadcrumb, page title fallback and the "Back to ..." link use the sidebar names (Foundations, Controls, Navigation, Feedback & Data) instead of the longer internal page names.

### v22 update — group opens the full component screen
- The small card view is gone from normal navigation. Clicking a sidebar group (and the app start) opens the full component screen directly: group title, a tab menu of the group's components (only when the group has more than one), then the big workbench with Playground, Variants, Guidelines, Quality, Tokens and Code tabs. Card grid remains only for search results.
- Breadcrumb is "<sidebar section> › <group>". The separate back arrow and "Back to Library" link were removed because there is no list screen to return to.
- Export menu gains "Whole group JSON" on groups with several components.
- Tested in headless Chromium: every sidebar group and every component tab opens a full workbench (or icon library), no script errors, no 360px overflow.


## v22 — Phase 1A closing entry (21 December 2026)
**Progress: Phase 1A closed on the owner's instruction ("pehle phase done"). Phase 1B is next and has not been started.**
- Mobile touch targets (section 11): in Mobile mode buttons, icon buttons, text fields, selects and textareas are now at least 44px high and buttons at least 44px wide (previously 36px high at the smallest sizes). This follows the section 11 default, so no owner decision was needed.
- Breadcrumb fix: long group names could push the header past the screen at 768px; the breadcrumb now truncates.
- Tested in headless Chromium: all 81 components x light/dark x Desktop/Tablet/Mobile at 1440, 768 and 360px: no page horizontal overflow, no script errors. Default-state text contrast (4.5:1 normal, 3:1 large) passes for all 81 components in light and dark. Every focusable control in each component's default preview shows a focus style change.
- Known exceptions: OTP digit boxes are 40px wide (44px high) so six digits fit at 360px; the show/hide button inside a password field is 42px high inside a 44px field.
- Not tested and carried over (not blocking 1A close): screen reader behavior, real iOS/Android devices, contrast of non-default states in every variant, importing the JSON into real Figma, full Google Material Symbols font (blocked in the test environment).

## v23 — Phase 1B color engine inside the dashboard (21 December 2026)
**Progress: Phase 1B built in `Universal_Design_System_Dashboard_v23.html`; owner approval pending.** This replaces the separate `design-system.html` deliverable, on the owner's instruction to add it to the existing design. Section C is superseded by this entry.
- Added: Color engine screen (brand inputs; Palette, Tokens, Preview, Contrast, Export). "Apply brand" themes component demos; the dashboard shell stays monochrome.
- Tested in headless Chromium: the 10 test colors pass the engine's semantic pairs in light and dark; no script errors or page overflow on the engine tabs at 1440 and 360px.
- Not tested: contrast of every component with a brand applied, real devices, screen readers, keyboard audit, export use in a separate project.
- Not done: the existing "Export JSON" buttons do not use the new brand tokens.

## v24.0.0 — Personal Universal Design System master (21 December 2026)

### Release intent
The owner wants one strong personal system first, not another tool to generate design systems. Keep the Storybook-like workspace, individual stories and variants, monochrome interface, DM Sans, Google Material Symbols and compact non-clickable sidebar parent labels. Brand changes apply only inside component previews. No generated dashboard or ready-to-use screen templates are added. The login is a demo access screen, not authentication.

### Current HTML delivery
- `Universal_Design_System_Final.html` is based on the exact v23 file; all 81 existing stories are retained, plus Motion and Accessibility (83 total).
- Sidebar groups: Foundations, Controls, Navigation, Feedback & Data. Child rows open the relevant story group and internal tabs open specific components. Parent labels remain non-interactive; chevrons disclose groups. Navigation indentation is retained; count badges and decorative tree connectors are removed from the rendered sidebar.
- Light/dark theme toggle remains available on login and in the application header; shell remains black, white and neutral gray. Brand preview affects the demos, not navigation chrome.
- Properties are visible only in Playground when there are actual editable properties; hide on Variants, Guidelines, Tokens, Quality and Code. Reset remains; no undo/redo controls.
- Device selection appears only on appropriate stories. It changes component metrics, not the design canvas width. Typography and layout use device context; colors, iconography, motion and other intrinsic foundations do not get an unnecessary device switch.
- Brand palette is reached from Colors or Color scales, with HEX input or color picker, neutral and status ramps, palette, semantic tokens, sample component preview, contrast and export. It retains corner and density options; brand name is optional metadata. Removed logo upload and screen-width switches. Apply brand can be switched off for monochrome story rendering.
- Motion story: 100/200/300 ms and three easing curves; play interaction and reduced-motion CSS. Accessibility story: focusable controls, labeled checkbox, error text, semantic contrast table. Existing quality-review checklist remains manual and locally stored.
- Component guidelines: family-level do/avoid rules, targeted exceptions for complex components, UX rationale and verification expectations. A number of complex stories are visual or isolated interaction specimens; do not treat them as production-tested implementations.

### Token and Figma handoff contract
Global Export JSON, per-component export and brand palette export use the versioned `uds.figma-handoff.v1` schema. Variants and icon catalog remain separate exports. When brand is enabled, global export reads the applied demo values rather than shell colors; brand palette export intentionally exports the custom palette even when it is not applied. Export carries active mode metadata, resolved by-theme semantic values, legacy token-path-to-CSS-variable mapping and component-property metadata.

| Collection | Modes | Intended use |
|---|---|---|
| Primitive | Base | Raw sRGB HEX colors (palette and resolved color values), numeric space/radius/border/icon scales, type weights, easing and shadow specifications |
| Semantic | light, dark | 32 named semantic color roles, linked by alias to Primitive |
| Component | Base | 48 family-level component color/geometry aliases and specifications, not a complete CSS dependency graph |
| Device | Desktop, Tablet, Mobile | 20 metric variables, independent of variant axes |
| Density | Compact, Regular, Spacious | Medium base control height, composed with device sizing |

- Default medium control heights: 40/44/48 px; base sizes xs/sm/md/lg/xl: 28/34/40/48/54 px, device offsets 0/4/8 px, mobile ordinary controls have a 44 px floor. Not every inherited component has identical target behavior; review complex controls.
- Typography display: 48/40/32 px; H1: 32/28/26 px; H2 24, title 18, body 16, label 14, caption 12. Grid intent: 12/8/4 columns; gutter 24/16/16 px; margin 32/24/16 px. Layout previews are schematic.
- Medium density base heights: 36/40/48 px. Add the device offset independently. Do not make a Cartesian combination of all brand, theme, density and device axes as Figma component variants.
- `resolvedType` uses COLOR, FLOAT and STRING. FLOAT size values are pixels, duration values milliseconds, line heights unitless; shadow/easing STRING specifications need style transformation. A variable alias is `{type: "VARIABLE_ALIAS", collection, name}`. Resolve by collection + name after all destination variables exist. Stable legacy names remain mapped to their CSS source.
- Native Figma does not accept this custom manifest as a direct design-file import. Build a Figma plugin/adapter or use a compatible transformation; resolve aliases using destination IDs, apply modes, create local styles and component sets, bind variables, test both themes, and publish only after review. Do not overwrite the existing Figma library without a separate instruction and reconciliation.
- Each component entry lists its property axes, defaults, group, applicable device mode and family token paths. Variant export excludes device/icon modes, and limits combinations to 2,000 with a truncation flag. Existing icon names are preserved; correct font appearance may require network.

### UX quality gates (manual review backlog)
| Principle | Implementation direction | Acceptance |
|---|---|---|
| Hick's law | Keep contextual properties and minimize competing actions | One obvious action; no unnecessary filters |
| Fitts's law | Device sizes, padding and focus targets | Validate actual hit regions, including icon-only, OTP and native fields |
| Jakob's law | Familiar navigation and native controls | Discoverable state, consistent interactions |
| Gestalt proximity / common region | Group related options and visually separate sections | Correct hierarchy, no clipped labels |
| Visibility of system status | Loading, success, errors, progress, disabled states | State conveyed without color alone |
| Error prevention and recovery | Confirmation, retry, range validation, persistence | No silent data loss or duplicate submissions |
| User control and freedom | Cancel, escape, reset and clear | Focus restored and value preserved where relevant |
| Recognition over recall | Labels, helper text, visible selection and naming | No dependency on icon memory |
| Accessibility | Contrast, semantic labels, focus, reduced motion | WCAG-focused manual audit, real keyboard/screen reader and zoom testing |
| Flexibility | Independent tokens, modes and reference implementation | No duplicated component sets for theme or brand |

### Verification record for v24
- JavaScript syntax validation: all five script blocks passed Node syntax check.
- Node VM programmatic smoke test with a simulated document/CSS variable environment: 83 story definitions × three device contexts × two themes = 498 render-function checks completed with no exceptions. This was not actual DOM/visual rendering and does not prove every story's interactions, layouts or states.
- Export manifest validation in the same harness: 83 component records; default and custom-brand collections; no missing alias targets or malformed color values. Base manifest contained 188 variables, default custom-brand manifest 235 variables; exact primitive count varies by palette.
- Color algorithm check: seven representative brand inputs (#2563EB, #E11D48, #FFFFFF, #000000, #FFFF00, #22C55E, #7C3AED) returned zero failures across the engine's listed 42 contrast pairs. This checks semantic colors only, not every rendered element or state.
- Browser-based test was attempted; local Chromium executable is missing. Therefore browser interaction, screenshot/overflow verification, actual download round-trip and live icon rendering are **not verified for v24**. The v22 and v23 prior browser reports are retained below/above as history, not assumed to apply to v24.
- No Figma file changes, native importer or production deployment were performed. No production accessibility certification claimed.

### Next implementation sequence
1. Open the final HTML in a real browser and review login/theme, all child routes, responsive device controls, inspector, brand palette, exports, and layout at 1440/768/360 px. Check keyboard and reduced motion. Fix any regression before declaring final production readiness.
2. Complete actual token binding/dependency trace and individual behavior/state coverage across all 83 stories; expand edge-case specs and accessibility checks using Quality review.
3. Run the native Figma handoff as a separate approved task. Create/verify variables, modes, aliases, styles, auto-layout and variant components. Reconcile existing IDs before updating; confirm no duplicates or detached instances.
4. Use the personal Figma library in a representative dashboard, web and mobile project to validate flexibility. Do not add project templates to this master file unless requested.
5. Only after the personal library is accepted, resume the historical generator/SaaS roadmap in sections 17 and 18. Keep the design system core and product builder separate.

### Changelog
v24.0.0: preserve v23; personal master priority; contextual brand palette; semantic/component/device/density export contract; two new foundation stories; compact sidebar; contextual properties; documented verification limits and future Figma workflow.

## v24.1.0 — Phase 2: source-level usability & interaction audit (21 December 2026)

### Current intent and scope
The owner instructed us to run the next audit and continuously update this same master MD. The current HTML and MD are maintained as the same named Library items, with version history. Review the actual HTML source first, prioritize the highest-risk usability and accessibility defects, preserve the existing monochrome layout, avoid unnecessary inspector options, and retain all prior stories. No new product generator, templates, or native Figma changes.

**Evidence limitation:** The cloud browser explicitly blocked opening the local HTML file URL under its URL security policy. No live browser screenshot was accepted or captured in this run, and no alternative browser workaround was attempted. The following is a **source-level design and interaction review**, not a completed visual audit, real-world usability study, or WCAG conformance assessment. Actual interaction and screenshot checks remain open.

### Audit scope and findings
| ID | Area / user step | Priority | Source finding | Implemented change | Evidence status |
|---|---|---|---|---|---|
| UX-01 | Enter library and navigate components | High | Re-rendering navigation, story tabs and device controls could drop keyboard focus | Restore focus to current control or story title after navigation; guard unknown stories; Escape restores mobile menu trigger | Source patch; browser keyboard check pending |
| UX-02 | Complete forms and understand errors | High | Field helpers were included inside wrapping labels; password label wrapped two controls; errors inconsistently had semantic binding | Explicit label/field IDs, separate helper text, aria-describedby, aria-invalid, actual readonly where supported. Removed non-native readonly choices for file/select; removed irrelevant placeholder properties for date/time/file | Seven error-association markup assertions passed |
| UX-03 | Enter verification code | High | Auto-advanced even with nonnumeric input; full code paste and empty Backspace navigation missing | Numeric filter, paste distribution, previous/next field keyboard movement, digit position labels, code error label, OTP mobile touch sizing | Paste sanitization and final-focus logic passed in simulated document; real device/autofill/paste pending |
| UX-04 | Select date range | High | No live validation of chronological order | End min bound, ordered dates helper, native custom validity, aria-invalid/describedby, preserve values on error | Date ordering logic assertions passed; native validation UI pending |
| UX-05 | Review destructive action | High | Dialog was a visual specimen with non-operative confirm/cancel | Native modal trigger, title/description semantics, cancel/confirm result, Escape native close and return focus via close listener | Generated markup passed; actual focus trap and browser Escape pending |
| UX-06 | Work with tables | High | Static rows only; no empty, loading, error, selection or sort | Added default/loading/empty/error states, selection and header select-all, status feedback, sortable Customer column with aria-sort, accessible caption and scroll region, recovery actions. Sorting/selection properties hidden for non-data states | Variant markup and tab checks passed; browser interaction pending |
| UX-07 | Transfer, filter and remove items | Medium | Transfer list only moved in one direction, reset filters was inert, chip removal and selection shared one target | Added reverse transfer with count/empty-selection feedback, Clear filters behavior, distinct labeled chip-remove action | Generated markup checked; browser interactions pending |
| UX-08 | Toggle password and navigation icons | Medium | Password toggle state/label did not update; icon-only navigation actions lacked accessible names | Show/hide names and pressed state change with visibility; navigation buttons receive meaningful accessible names | Markup evaluated; browser/screen reader check pending |
| UX-09 | Check Accessibility foundation | High | Contrast table hook was an ID that was rewritten by specimen ID scoping; panel never resolved by the old ID | Stable data attribute hook; refresh tables after story setup and theme changes | Hook assertion passed; actual computed styles and rendered ratios pending |
| UX-10 | Export JSON | Medium | Menu declared ARIA menu semantics without matching arrow-key pattern; popup focus not managed | Simple disclosure semantics, aria-expanded, focus first item on open, Escape/choice closes and returns focus, width bound on narrow screens | Source review; real download round-trip and keyboard pending |
| UX-11 | Use app with unavailable icon fonts | Medium | Legacy observer forcibly removed fallback class | Retain fallback until Material Symbols font loading succeeds; refresh generated glyph fallback attributes | Source review; offline font rendering pending |
| UX-12 | Discover missing foundational controls | Medium | No individual text Link or grouped radio/checkbox specimens | Added Link, Checkbox group, Radio group; native grouping with fieldset/legend. All previous 83 stories preserved | 86 story definitions; new stories included in variant and JSON checks |
| UX-13 | Responsive header / state clarity | Medium | Small-screen header crowded; disabled/loading or read-only states had incomplete representations | Header search wraps at <=480px; preserve fixed canvas, contextual sizing; button loading retains action label, exposes busy state; readonly uses distinct surface | CSS and source checks; screenshot/zoom/touch audit pending |

### UX principles applied
- **Hick:** contextual table options, no unsupported or irrelevant field properties.
- **Fitts:** explicit input labels, dedicated removal target, mobile sizing and navigation behavior.
- **Jakob:** native form, grouped radio/checkbox, modal, chronological date ordering and link semantics.
- **Visibility of system status:** loading, no results, failures, selection count, transfer count and dialog outcome.
- **Error prevention and recovery:** date validation, verification-code filtering, retry and clear filters.
- **User control and freedom:** reverse transfer, clear, cancel, Escape and focus return.
- **Recognition over recall:** explicit accessible labels, table headings, status and grouped choices.
- **Consistency:** unchanged shell, same story groups, shared token system, independent device/theme modes.

### New story inventory and handoff
- Story count: **86** (83 retained + Link + Checkbox group + Radio group).
- Link lives under Buttons. Checkbox group and Radio group live under Selection controls. No new sidebar parent category.
- Table is expanded in place; not a new data-dashboard template. Table state variants include default, loading, empty and error. Selection and sorting are optional in the data state.
- JSON contract remains uds.figma-handoff.v1, producer version **24.1.0**. Existing five collections and aliases retained. New story/property records flow automatically into full, component, group and variants JSON; Figma native import remains unimplemented.
- Existing documented drawer, bottom sheet, tooltip, file upload, rich text editor, prompt/AI, authentication, and other complex stories still require targeted interaction/state and assistive technology tests. Do not claim that every specimen is a production component.
- Checkbox and radio groups use native semantics; Link is a library-local interactive demonstration to its usage guidance.
- Table sorting is the local customer-name example, not a data backend or full-featured data grid.

### Validation record (v24.1.0)
- All five script blocks passed Node syntax validation.
- Programmatic VM smoke test (simulated document and CSS-variable environment): **86 story definitions × 3 device contexts × 2 themes = 516 render-function checks**, no exceptions.
- Expanded Cartesian property check at default device context: **3,218 generated property combinations** rendered without exceptions, missing markup assertion or duplicated specimen IDs; **510 story-tab render calls** completed without exceptions. Device-independent stories were included in the smoke-test contexts but do not display irrelevant device toggles.
- **14 targeted assertions passed**, including seven field/error relationships, OTP paste/sanitization, OTP last-field focus logic in a mock, date ordering, default and brand manifest alias existence, accessibility ratio data hook, and absence of device axis in variant export.
- Full and forced-brand manifest checks retained five collection names; default manifest contains 188 variables; default custom-brand contains 235 variables; no malformed color values or unresolved aliases in harness.
- Seven representative brand algorithm contrast runs returned zero failures across the engine's listed semantic pairs, not the full rendered component set.
- Tests evaluate source render functions and small logic helpers only, **not** a browser DOM, visual rendering, responsive overflow, actual interactions, native accessibility, downloads or clipboard permissions. No screenshot based audit is marked complete.

### Outstanding gates and next work
1. **Visual audit still open:** use a permitted browser session opened by the user or provided screenshots from the actual HTML. Inspect the login/theme toggle; search/sidebar; Button device sizes and stable canvas; Colors and brand palette; table states and sorting; modal, OTP, password, transfer, accessibility and export. At 1440, 768 and 360px, test overflow, focus, mobile header, icon fallback, text scaling and reduced motion. Record captured screenshots and findings when available.
2. **Native behavior / accessibility gate:** exercise all modified interactions in a real browser, keyboard-only and screen reader; verify ARIA states, modal focus restoration, OTP on mobile autofill, date validation, row selection and sorting; validate actual contrast, not only engine outputs.
3. **Token architecture and consistency gate (Phase 3):** reconcile actual rendered CSS versus exported aliases for all families, density, theme, typography, elevation, motion and device values; fill missing component dependencies, token types and states. Do not change Figma until HTML baseline is validated.
4. **Figma native gate:** map five collections into native variables, bind aliases to actual IDs, create styles and components from approved inventory, audit variants and modes, publish when approved; retain existing project/library IDs.
5. **Real project validation:** validate reusable design system in desktop dashboard, website and mobile contexts without adding screen templates to this master.
6. Generator/SaaS remains a separate deferred phase.

### Changelog
v24.1.0: source-level Phase 2 review, 3 new reusable stories, forms/OTP/date/table/dialog/transfer/chip/filter/export/focus/font fallback corrections; preserves original theme and fixed canvas; explicit evidence boundaries; living master MD updated in place.
