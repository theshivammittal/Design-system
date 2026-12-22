# Design OS
## Personal Product Design & AI Workspace — Master Product Specification

**Owner:** Shivam Mittal  
**Version:** 1.0 | **Status:** Phase 1 implementation brief + future roadmap  
**Target:** Enhance the existing Google AI Studio application; do not create a replacement project.  
**Existing app:** https://ai.studio/apps/cc8cff5a-5701-43a1-af99-12ca80cb3102?fullscreenApplet=true

> **Instruction to the implementation AI:** Read this entire specification before modifying the existing code. Implement Phase 1 only in the first pass. The later phases define the complete product architecture and scope, not permission to populate every new module now. Preserve existing working features and data. Make the application coherent, extensible, and visually polished first.

---

## 1. Product vision

Design OS is Shivam's private, long-term professional workspace that also functions as an interactive portfolio for selected employers. It combines a living personal design system, interactive component showcase, AI tools and agents directory, practical skills evidence, workflows, case studies, design knowledge, resources, and a history of professional learning and creation.

This is not merely a static portfolio, an inspiration gallery, a document repository, or a project-specific design-system generator. It is a working environment that can grow as its owner discovers, builds, and learns new things over many years.

### Core objectives

- Collect only mature, useful, accessible and high-quality UI designs and UX patterns.
- Explore actual interactive components rather than collecting screenshots alone.
- Reuse a selected design in Figma, an AI build prompt, or development without having to take a manual screenshot.
- Maintain universally reusable foundations, variables, tokens, and local-style definitions across Figma and web development.
- Show the owner's practical experience with design, AI, frontend development and product workflows through real work, not unsupported proficiency claims.
- Maintain one organized directory of the owner's own applications, repositories, demonstrations and reference links.
- Provide controlled, read-only employer access to selected evidence without exposing confidential work or granting owner privileges.
- Keep the existing project-specific generator as a valuable capability, separate from the Master Library.

### Relationship to other tools

| Tool | Role |
|---|---|
| Design OS | Visual, interactive, reusable evidence and personal workspace |
| Notion | Detailed written knowledge, UX playbooks and documentation |
| Figma | Editable product designs, design-system assets and handoff |
| Google AI Studio | Development and iterative enhancement of Design OS |
| ChatGPT, Claude and other AI tools | Research, design exploration, code and documentation |
| GitHub | Source control and backup of code |
| Deployment platform | Stable online access when production-ready |

Do not build a Notion clone or duplicate complete written playbooks unnecessarily. Link to them and present short actionable summaries or functional examples.

---

## 2. Existing application: preserve and reorganize

The shared preview was reviewed previously. It currently presents a project-based generator with three sample projects, an overview, foundations, component controls, navigation and feedback/data categories. The Orbit Analytics workspace displayed a component playground with device and theme controls, a variants tab, tokens, code, quality review and component JSON export. The Projects screen showed local demo storage and a demo user.

Observed examples to address:
- Buttons have a gallery and playground but individual PNG actions were not visible.
- Card & Accordion contains only a basic card and accordion in the observed gallery.
- Search & Filters has a basic playground; its Variants tab showed no variant definitions.
- Some HEX labels overlap in the color-scale gallery.
- An accordion icon rendered as the ligature text “expand_less”.
- The displayed AA pass metric is not evidence that all interactions are accessible.
- The shared preview includes a public-access/shared-data warning; it is not a verified private deployment.

Inspect the actual current source and reconcile these observations with the latest project state before making changes. Do not assume every observation is still present or that untested features work.

### Migration rules

1. Preserve the existing project generator, project records, scoped definitions, review/QA, export formats, theme controls and existing working preview logic.
2. Keep them under **Design System → Projects** (label this internal area “Generator” if necessary to distinguish it from portfolio Projects). The top-level Projects module is for portfolio work and case studies.
3. Introduce **Master Library** as a separate universal design system under Design System. Its components are not restricted by a generated project's scope.
4. Preserve IDs, saved settings, version history and component definitions. Avoid destructive data migrations.
5. Reuse the existing component registry and renderers where appropriate. Do not duplicate the same design under multiple routes; use aliases, tags and related links.
6. Back up the current source and data; make a reversible migration. Keep old route compatibility where practical.
7. If currently local/demo-only, clearly label it as such. Do not claim cloud sync, genuine authentication, accessibility certification or AI functionality without implementation and verification.

---

## 3. Information architecture and navigation

### Top-level sidebar (exact display labels)

| Label | Route (recommended) | Purpose |
|---|---|---|
| Overview | /overview | Professional and workspace summary |
| Design System | /design-system | Master Library and project-specific generator |
| AI Studio | /ai-studio | Owner-built AI tools, agents, applications and demonstrations |
| Tools & Skills | /skills | Tools used and concrete examples of proficiency |
| Workflows | /workflows | Repeatable design and AI-assisted processes |
| Projects | /projects | Product projects and case studies |
| Knowledge | /knowledge | UX principles, functional micro-interactions and learnings |
| Resources | /resources | Reference links, resources, repositories and useful tools |
| Activity | /activity | Creation timeline, updates and learning history |
| Access | /access | Owner-only access controls |
| Settings | /settings | Appearance, preferences, account and storage |

Group the first nine under Workspace and the last two under Management. In employer view, hide owner-only routes. The app defaults to Overview; within Design System it defaults to Master Library. A user preference may later let the owner choose a different landing page.

### Mandatory sidebar rules

- Prefer one or two words, short and broad enough to support future growth. Keep the labels listed above unless the owner explicitly changes them.
- Use one line only; never wrap navigation text. Truncate gracefully with ellipsis and an accessible full-label tooltip if space becomes constrained.
- No unnecessary prefixes such as My, Personal, Manage, and no descriptive sentences in the sidebar.
- Use full, descriptive page headings inside the content area.
- Proposed expanded width 240px; collapsed width 64px. Implement these as tokens, not scattered literals.
- Consistent 20px icons, hit areas, alignment, indentation, active, hover, focus and disabled states; minimum comfortable touch targets on mobile.
- One icon family: Google Material Symbols Rounded, with outline and filled styles when needed. Ensure real icon rendering; never display raw ligature names when fonts fail.
- Persist sidebar collapse state. Provide tooltips and keyboard-accessible navigation in collapsed mode.
- For nested module navigation, use a predictable local navigation pattern (tabs or a secondary sidebar when warranted). Avoid two permanent wide sidebars, deep nested menus, duplicated routes or mixed primary/secondary navigation.
- Mobile: off-canvas navigation with proper close, focus return, scroll lock, accessible labels and Escape support.
- Use responsive layouts without horizontal overflow.

### Global header

Keep a slim sticky header with breadcrumb, global search, appearance control and user/account menu. Use concise action labels. Global search should only search items the current viewer is authorized to access. Phase 1 may limit it to existing routes and current registry; expand it as content is implemented. Do not display fake global search results.

---

## 4. Visual design language

Aim for a premium, mature, understated monochromatic SaaS workspace. Original interface, not a pixel copy of another product. Do not add decorative badges, unnecessary gradient backgrounds, filler headings, ornamental statistics or oversized marketing elements.

| Design area | Proposed baseline |
|---|---|
| Font | DM Sans; system sans-serif fallback |
| Light palette | Canvas #F7F7F8, surface #FFFFFF, border #E5E5E7, muted text #626262, primary text #171717 |
| Dark palette | Canvas #141414, surface #1C1C1E, border #303033, muted text #A3A3A3, primary text #F5F5F5 |
| Accent | Configurable token; black/white neutral default, accessible color pairings |
| Status | Success, warning, error, info; do not rely solely on color |
| Spacing | 4px base: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 |
| Radius | 4, 6, 8, 12, 16 and full pill where appropriate |
| Borders | Semantic 1px default with distinct focus/error states |
| Elevation | Minimal, purposeful; overlays may use more elevation |
| Icons | 16/20/24px, consistent optical alignment |
| Typography | 12/14/16px UI/body, 20/24/32px headings, responsive where needed |
| Motion | 120–240ms for most controls; reduced-motion support |
| Grid | Proposed 12-column desktop, 8 tablet, 4 mobile; fluid responsive containers |

These are initial design defaults, not frozen client-specific variables. Centralize them, allow safe tuning and validate contrast in every theme. Use density intentionally: compact where appropriate, comfortable for browsing. Themes must update app chrome and previews predictably; component preview theme may be overridden independently.

### Token architecture

- Primitive tokens: raw palette ramps (50–950 where applicable), spacing, sizes, radius, border widths, shadows, font sizes/weights/line height, motion curves/durations, opacity, z-index.
- Semantic tokens: surface/background, foreground, muted, link, focus, on-accent, action, boundary, placeholder, disabled, overlay and all status colors.
- Component tokens: only where a semantic alias is insufficient (e.g., button background, input height).
- Use stable names like color/primitive/neutral/900, color/semantic/text/primary, space/16; map to CSS custom properties and Figma-friendly collections.
- Support independent modes for theme, brand, device (desktop/tablet/mobile) and density if useful. Do not force meaningless permutations.
- Figma compatibility means documented mappings and import/export-ready definitions initially, not a false claim of native synchronization. Future integration must handle Figma variables, aliases, modes and local styles such as typography, effects and grids.
- Use a single token source of truth. Avoid repeated independent CSS hex literals and duplicated styles.

---

## 5. Shared page architecture

Every module should look and behave like part of the same product.

1. Breadcrumb in global header.
2. Standard page header: title, brief purposeful description, optional primary action; secondary actions where relevant.
3. Local tabs or section navigation below page header, when needed.
4. Toolbar: tabs/filters/search/view controls according to task. For dense lists, use a predictable order (tabs → filters → search → view/display controls), adapting for available width.
5. Main content area: reusable grid, cards, table, detail layout or preview canvas.
6. Shared overlays and feedback: dialogs, drawers, menus, popovers, toast, loading and empty states.

### Reusable patterns

- Shared PageHeader, ModuleNav, Toolbar, SearchField, FilterBar, ViewSwitcher, Grid, DataTable, ItemCard, PreviewFrame, EmptyState, Skeleton, ErrorState, Dialog, Drawer, Toast, Status, IconButton, ExportActions.
- Card anatomy: title, necessary metadata, meaningful preview, actions. Optional description, tags, dates and version when useful.
- One card grid spacing and consistent content alignment. Adapt card size to meaningful content; do not create massive empty cards for tiny samples.
- Use semantic icons, not text labels disguised as icons.
- Details can be a page or drawer depending on depth. Use one consistent pattern for equivalent tasks.
- Every action must work or be honestly disabled/labeled as planned; no dead buttons pretending to be finished.
- Preserve filters and navigation context when returning from detail.
- Provide useful empty states with one clear next action when available.
- Use skeletons only for actual loading; do not show permanent shimmer placeholders on future modules.
- Provide confirmation for destructive or unsaved changes, recoverable actions/undo where possible, validation, failure messages, empty/no-results states, offline/storage failure handling and retry when safe.
- Follow keyboard tab order, meaningful accessible names, visible focus, correct dialog focus management, contrast, semantic HTML, touch targets, reduced motion and no horizontal overflow.

---

## 6. Module specifications (future content backlog)

### 6.1 Overview
Owner view: quick access to modules, recent work, favorites and meaningful real activity. Employer view: concise professional summary, selected work, selected practical skills, design-system showcase and relevant links. Use actual approved data. No fabricated experience, certifications, case study outcomes or metrics.

### 6.2 Design System
Two independent experiences:
- Master Library: universal curated foundations, components, UX patterns and interactive examples.
- Generator: surviving project-specific design system functionality with requirements, platform scope, theme, approved components, QA, versions and exports.

Master Library navigation: Foundations, Components, Patterns, Tokens, Icons, Guidelines, Favorites (short labels only).
Foundations: color palettes, semantic tokens, typography per viewport, spacing, grids/breakpoints, containers, radius, borders, elevation, opacity, z-index, motion, accessibility, brand assets. Include a palette reference only if useful; distinguish brand-generated scales from reference scales.
Components must be grouped by purpose, not arbitrary overlapping categories:

| Family | Coverage examples |
|---|---|
| Buttons | Primary, secondary, tertiary, outline, ghost, destructive, icon-only, split, grouped, loading |
| Forms | Text/search/password inputs, textarea, number, OTP, upload, read-only, validation |
| Selection | Checkbox, radio, switch, select, combobox, multiselect, chips, segmented control, slider |
| Pickers | Date, date range, time, preset selectors |
| Search & Filters | Inline, expandable, global, command search, suggestions, recent, filters, results, clear/reset, advanced filters |
| Cards | Content, analytics/KPI, product, pricing, profile, project, file, notification, selection |
| Data | Tables, lists, tree views, pagination, sorting, charts, timeline, avatars, ratings |
| Navigation | Tabs, breadcrumbs, sidebars, top bars, rails, mobile bottom nav, steppers |
| Overlays | Dialog, confirmation, side drawer, modal, bottom sheet, popover, menus, tooltips |
| Feedback | Toast, snackbar, alert, banner, progress, spinner, skeleton, empty/error/success |
| Layout | Accordion, dividers, section headers, responsive containers, grids |
| Patterns | Authentication, onboarding, drag/drop with placeholder, bulk actions, selection, validation, keyboard flow, confirmation, filtering, loading and error recovery |

Classify by desktop web, mobile native/web or cross-platform and support appropriate responsive previews. A mobile-only generated project must not receive irrelevant desktop components. Universal library can contain all valid platforms with filters.
Do not fill the library with full-screen templates, random inspiration images or near-identical duplicates. Choose quality over quantity and retain provenance for reference material. Recreate only owned/permissioned designs exactly; otherwise create original implementations inspired by the underlying functional pattern.

Each component detail:
- Main preview/gallery, optionally a live interactive playground.
- Variant, size, theme, responsive and state controls.
- Applicable states: default, hover, pressed, focus-visible, selected, disabled, read-only, loading, error, empty, success and edge cases.
- Overview, Playground, Variants, Tokens, Code, Quality Review tabs from current app where relevant. Add clear guidance rather than forcing irrelevant tabs.
- Specs, behavior, accessibility guidance, usage examples, do/don't, source link, version, approval status, last update and favorites.
- Real UI, not just a screenshot. Allow original state selection without requiring the owner to manually manipulate the browser for every screenshot. For variants that are naturally state-driven, render a state gallery instead of an empty variants page.
- Copy code, JSON token/component export and convenient component deep links when supported.

### 6.3 AI Studio
Directory of owner-built tools, custom AI agents, helpers, experiments and live applications. Example category: AI UX Audit Tool. Add actual entries only when provided or verified.
Fields: title, brief problem solved, capability, role/contribution, screenshots/demo, live URL, repo URL, technology/tools used, workflow, version, status, visibility and access requirements. Support search/tag/filter and detail view. Credentials must never be stored in card content.
Separate own creations from third-party tools listed in Tools & Skills or Resources. Employer can view approved demos; tool execution must be deliberately authorized and rate-limited if it consumes paid API usage.

### 6.4 Tools & Skills
Show tools used and what the owner actually does with them. Potential tools: Figma, ChatGPT, Claude, Google AI Studio, Gemini, GitHub, Notion, Cloudflare, and any others the owner adds. Categories: research, UX audit, strategy, UI, design systems, prototyping, AI-assisted coding, deployment, documentation.
Create relationships to real projects, tools and workflows. Show evidence and examples, not unsupported percentage skill scores or fake achievements. Allow adding new tool entries, categories, source links, and relevant tags later.

### 6.5 Workflows
Reusable processes: product discovery, UX audit, architecture, design-system creation, screenshot-to-component, prototyping, frontend, accessibility review, documentation and deployment.
Each workflow can contain ordered steps, inputs, outputs, tools used, example evidence, reusable prompts/checklists and linked resources. Provide visual examples rather than unnecessarily long text. Owner can keep detailed playbooks in Notion and link them.

### 6.6 Projects
Approved real or concept case studies with title, product type, platform, problem, role, constraints, process, artifacts, decisions, final outcome, links and confidentiality status. Distinguish concept work from client work. Never expose client assets without permission. Preserve verified claims and make sensitive details anonymizable.
Not the same as generated design-system projects; link the associated Generator project where relevant.

### 6.7 Knowledge
Short practical UX lessons, design principles, reusable patterns and experiments. For interactive concepts (drag-drop placeholders, validation, filtering, dialogs), link to a real preview in Design System instead of duplicating it. Link longer Notion entries. Include tags, notes, examples, source and update history.

### 6.8 Resources
Canonical directory of useful external websites, design system docs, Figma files, GitHub repositories, AI tools and learning material. Categorize and tag, store URL/title/description, source and favorites. Related modules should reference resource IDs rather than duplicate URLs.

### 6.9 Activity
Chronological real updates to the owner's library, tools, workflows, research, skills and projects. Record meaningful events with timestamp, linked entity, change summary and visibility. No generated fake history. Private drafts and confidential events never appear in employer activity.

### 6.10 Access
Initially restrict this to owner-only placeholder until production auth exists. Later manage recipients, invited accounts/access grants, expiration, revocation, selected module/item access, read-only employer view, and audit history. Do not implement insecure mock password barriers as if they were protection.

### 6.11 Settings
Appearance (Light/Dark/System), accent, sidebar preference, density, export settings, data storage status, backup/import/export, profile and secure account management. Preserve preferences across reload when storage allows.

---

## 7. Global image export — mandatory design-system feature

Every individual visual preview, selected variant, pattern, and foundation sample must expose two consistent icon-only actions in its top-right action area:

| Icon | Tooltip | Action |
|---|---|---|
| Copy | Copy as PNG | Put the rendered image onto the clipboard |
| Download | Download PNG | Save a PNG to the device |

- Use the same shared ExportActions component and export service everywhere.
- Export only the selected preview, not the sidebar, toolbar, property controls, text documentation, hover overlays or action icons.
- Preserve active state, theme, size, responsive breakpoint, labels and styling. Wait for fonts/images to load.
- Default 2× resolution, transparent background where meaningful, optional explicit opaque background.
- Support individual sample and complete grouped variant exports; distinguish those scopes clearly.
- Use accessible icon labels, keyboard focus, busy/disabled state during export and actual success/error feedback.
- Use a secure-context Clipboard API for image/png when supported; if permissions or browser capability prevent clipboard use, offer the download fallback and tell the user why. Do not show “Copied” until the operation succeeds.
- Handle external-image/CORS and font issues; avoid exporting a blank canvas. Use allowed assets and verify output size.
- Name files consistently (component-variant-state-theme.png).
- PNG paste creates a raster reference, not an editable Figma component. Native editable Figma export is a distinct later capability.
- Phase 1: implement and verify the shared service on real existing component previews and variants; integrate other visual surfaces as modules grow. Do not add decorative nonworking icons.

---

## 8. Daily capture and reusable design workflow

1. Discover a useful UI pattern or idea.
2. Capture a screenshot, source link, written idea or owned design.
3. In early phases, send the screenshot/reference and instructions to Google AI Studio to extend the existing implementation.
4. Later optionally use an in-app AI-assisted generator to create an original, functional draft.
5. Normalize tokens, layout, responsive behavior, keyboard support, states and edge cases.
6. Review and approve; assign category, tags, platform and status; check for duplicates.
7. Save to the correct library, retaining reference and ownership/visibility.
8. Reuse via live preview, PNG, component deep link, code, tokens or Figma-compatible references.

Example: discover an excellent search pattern, add a new Search & Filters entry, verify typing/clear/suggestions/empty states, approve, copy its PNG and paste it into an AI prompt or Figma. The library grows incrementally, not by mass-producing filler.

AI integrations are optional future features. Do not send confidential screenshots to an AI provider without authorization. Generated code/content should be reviewed before publication; untrusted generated code must not execute with owner privileges.

---

## 9. Data architecture and cross-module relationships

Use stable IDs, a typed model, reusable registries and real persistence. Recommended entities:
- User/Profile, Role/AccessGrant
- Foundation, TokenCollection, Token, Theme, Component, Variant, Pattern
- GeneratorProject, Scope, ProjectRevision
- Tool, SkillEvidence, Workflow, WorkflowStep
- PortfolioProject/CaseStudy, KnowledgeEntry, Resource
- Favorite, Tag, ActivityEvent, Attachment, Version

Common content metadata: id, title, slug, type, summary, category, tags, visibility, status (draft/approved/archived), source link, owner, created/updated timestamps, and optional related IDs.
Avoid duplicate records; a tool can relate to several workflows, resources and case studies. A pattern may be linked from Knowledge. Project-scoped aliases refer to shared definitions with valid overrides.
Favor stable deep links. Handle deleted or archived links gracefully. Use migrations and backward compatibility for existing data. For prototype local storage, version schemas, validate imports, back up/export data and report storage failures. Production needs authenticated synchronization and authorization, not merely browser local storage.

---

## 10. Security, privacy and employer access

Production architecture must enforce all authorization on the server or appropriate backend security rules. Frontend hiding is not protection. Implement secure identity, owner-only mutation, read-only employer scoped access, and optional public-safe profile.

| Capability | Owner | Employer | Public |
|---|---|---|---|
| View approved profile | Yes | Yes | Optional |
| View approved selected items | Yes | Granted only | Explicitly public only |
| Edit content or settings | Yes | No | No |
| Private knowledge and drafts | Yes | No | No |
| Execute paid/AI tools | Owner limits | Denied by default; explicit limits | Denied |
| Manage access | Yes | No | No |

Optional passwords/access codes: store only secure password hashes, use expiry, revocation, rate limits and session management. Prefer individually scoped invitations or accounts over one permanent shared password. No secrets or cleartext passwords in frontend source, query strings, exported JSON or Git. A parent portal password does not protect separately deployed external applications; each must enforce its own access. Restrict direct API and asset URLs too; authorization must cover search, exports, downloads, activity, deep links and attachments. Verify both permitted and denied paths. Protect employer identity where stored. Do not publish client-sensitive assets or screenshots without permission.

Phase 1 remains a **development/demo environment** until real auth is in place. Prepare role-aware architecture, but don't publish private or client content to the current shared preview. Production access controls are a release gate regardless of when content modules are added. Do not mark an employer-ready deployment as complete before security is verified.

---

## 11. Implementation approach

Use the existing framework and build system unless inspection reveals a compelling reason to migrate. Recommended for a new architecture: React + TypeScript, centralized token CSS and reusable component primitives. Firebase Auth/Firestore/Storage or another suitable secure backend may be selected later after reviewing existing dependencies, privacy and deployment needs. Keep Gemini API credentials server-side. GitHub source control and a suitable deployment target such as Cloudflare Pages for frontend or a backend-compatible host may be used when configured; select hosting based on actual backend needs.

Do not rewrite the app, add a new framework just for preference, delete existing pages, disconnect saved data, or introduce unnecessary dependencies. Audit first, make incremental changes and reuse working code.

Suggested implementation order:
1. Inventory existing routes, components, theme system, data and exports.
2. Back up existing project and establish baseline behavior.
3. Centralize app shell, routing, tokens and reusable layout primitives.
4. Move existing Generator into Design System, add Master Library route with honest baseline/empty state; use existing reusable definitions as a starting point where compatible.
5. Add all top-level modules with consistent routes and minimal empty states.
6. Fix existing visible icon and overflow issues and variants/state presentation where technically appropriate.
7. Implement reusable PNG export on existing previews.
8. Check responsive navigation, themes, keyboard, data preservation and export output.
9. Report completed work, unverified features, known remaining issues and exact next-phase backlog.

---

## 12. Phase plan and acceptance criteria

### Phase 1 — Current assignment: polish the platform skeleton
- Unified navigation, global header and consistent page shells.
- Premium monochrome light/dark/system themes with central tokens and configurable accent.
- Shared reusable interface primitives, layout conventions and responsive behavior.
- Exact short sidebar labels, no two-line wrapping, accessible collapsed mode.
- Existing generator intact and appropriately nested.
- New Master Library entry point and all other modules accessible with clean empty states/minimal existing content; no fabricated datasets or mass content generation.
- Real shared copy/download PNG actions on existing previews, with meaningful error fallback.
- Fix known obvious rendering and layout issues.
- No production privacy claims or uncontrolled sharing.

### Phase 2 — Curated Master Library content
Build foundations, token/style mappings, component galleries and genuinely live patterns by family; approve quality and avoid duplicates.

### Phase 3 — AI Studio, Tools & Skills and Workflows
Add actual owner tools, links, skill evidence and repeatable processes; link related items.

### Phase 4 — Projects, Knowledge, Resources and Activity
Add verified portfolio projects, practical learning, reference library and actual activity.

### Phase 5 — Advanced platform capabilities
Secure persistence/auth, employer access, access expiration, backups, optional in-app AI capture and Figma integration. Authentication and authorization must be completed **before** release of any private content or employer access; do not defer security past that point.

### Phase 1 acceptance checklist
- [ ] Existing sample project opens and its existing playground, tokens, review and export routes still work.
- [ ] All eleven top-level navigation routes work and direct reload is supported by the chosen routing strategy.
- [ ] Sidebar labels remain single-line at desktop/tablet widths; mobile navigation works.
- [ ] App shell, header, tabs, empty states and buttons share tokens and primitives across modules.
- [ ] Light, dark and system appearance work; theme selection persists; accent is configurable where implemented.
- [ ] No raw icon ligature text, clipped color labels, unintended overlap, layout overflow or newly broken navigation.
- [ ] PNG copy and download tested on an individual preview and a group of variants; screenshots preserve theme/state and exclude action chrome.
- [ ] Loading, empty, no-results, error, focus, disabled and confirmation states are handled for supported interactions.
- [ ] Keyboard navigation, responsive layouts (e.g., 1440, 1024, 768 and 390px), contrast and reduced motion are tested; report limits of accessibility verification.
- [ ] No fake data or unsupported claims added to new modules.
- [ ] Existing data retained, backups/migrations noted, and no secrets committed or shared.
- [ ] Build/type checks and available automated tests pass; report actual test results and any remaining failures.

---

## 13. Copy-ready instruction for Google AI Studio

Read the full Design OS master specification. Modify this existing application in place, and perform **Phase 1 only**. First inspect the current code, routes, components, persistence and design tokens. Preserve all existing working features, data, project-specific generation, scopes, playgrounds, themes, review, versions and exports.

Build a premium, mature, monochromatic unified app shell named Design OS with short single-line sidebar labels, shared navigation, global header, responsive layouts, centralized design tokens, DM Sans, one consistent Material Symbols icon family, light/dark/system appearance, reusable cards, tables, tabs, overlays and state feedback. Make the proposed Master Library the default destination within Design System, preserving the existing Generator as a nested capability. Create the remaining modules as consistent navigable skeletal pages with truthful empty states. Do not populate them with unnecessary dummy content.

Implement the shared PNG copy and download utility on existing component previews and variants. Fix observed color label clipping, raw icon text, and unsuitable empty gallery states while preserving working logic. Do not implement fake authentication or change sharing permissions. Keep private content out of public/demo storage.

Use existing technology where reasonable; do not rebuild unnecessarily. Test the actual application and preserve backward compatibility. At completion, summarize the exact implemented changes, tests performed, unresolved limitations and the next phase. Do not claim success for features that have not been implemented and verified.


---

## 14. Global Design Guidelines (Permanent Standard)

These rules apply permanently to **all existing and future Design OS modules**. Do not introduce one-off exceptions.

### 14.1 Layout & Navigation Shell
- **Sidebar dimensions:** Expanded width `240px` (`--os-sidebar-w`), collapsed width `64px` (`--os-sidebar-w-collapsed`).
- **Navigation rows:** Compact `32px` row height (`h-8`), concise **single-line** labels (`whitespace-nowrap truncate`), tooltips on collapsed icons and truncated labels.
- **Main content padding:** Standardized to `24–32px` (`p-6 lg:p-8`) across all views and screen sizes.
- **Header:** Slim sticky header (`56px`, `--os-header-h`) with mobile menu trigger, breadcrumb trail, global search, appearance switcher (Light / Dark / System), and consistent profile menu.

### 14.2 Exclusive Iconography System
- **Single icon library:** Use **Google Material Symbols Rounded** exclusively via `<AppIcon />` across the entire application. Do **not** mix in `lucide-react`, other icon sets, emojis, or Unicode symbol glyphs (`◆`, `▾`, `▸`, `✓`, `•`, `★`, `▲`, `✕`).
- **Style states:** Outlined (`FILL 0`) by default; filled (`FILL 1`) for active or selected states where appropriate (e.g., active sidebar item, favorited star, selected toggle/rating).
- **Standard sizes only:** Restrict icon sizes strictly to **`16px`**, **`20px`**, and **`24px`** (`size?: 16 | 20 | 24`).
- **Font loading:** Load Material Symbols Rounded with `&display=block` so raw ligature names never flash before the glyph font loads.

### 14.3 Centralized Design Tokens & Shared Primitives
- All typography (`DM Sans` UI, `JetBrains Mono` technical/tabular), spacing (`4px` base scale), borders, corner radii, motion, semantic status colors, and light/dark/system surfaces must come from centralized CSS custom properties in `/src/index.css`.
- Reuse shared UI primitives (`PageHeader`, `ModuleNav`, `SearchField`, `ViewSwitcher`, `EmptyState`, `StatusNotice`, `ConfirmDialog`, `ToastBar`, `ExportActions`, `AppIcon`) across modules for visual and interaction consistency.

### 14.4 Module Boundaries & Action Placement
- **Overview:** Represents the **complete Design OS workspace** across all modules (live counts derived from real state, complete workspace modules directory, recent Design Systems, and recent activity). Do not show development status banners or module-specific primary CTAs on Overview.
- **Design System:** Houses the primary **Create Design System** action inside the Design System module header. Keeps the independent **Master Library** separate from the project-based **Create Design System** generator.
- **Settings:** Displays the **Development status · Local browser storage & privacy limitations** notice prominently alongside appearance, accent token, density, PNG export background defaults, profile settings, storage usage meter, and JSON backup/restore.

### 14.5 Profile Menu Standard
- Render a consistent profile control in the global header and corresponding menu displaying:
  1. **Photo** (locally uploaded image square-cropped and stored in browser `localStorage`, or crisp monochrome initials fallback—never a fake stock portrait).
  2. **Display name**.
  3. **Professional role**.
- Keep profile management accessible under **Settings**.

### 14.6 Quality, Accessibility & Honesty
- Maintain light, dark, and system theme parity with verified focus rings (`shell-focus`), semantic roles, ARIA labels, keyboard-accessible dialogs/menus, and responsive layouts.
- Preserve existing user data and backward compatibility. Never fabricate datasets, fake metrics, fake authentication, or unsupported claims in unpopulated modules.
