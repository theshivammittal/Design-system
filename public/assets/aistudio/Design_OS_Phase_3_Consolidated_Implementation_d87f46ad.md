# Design OS — Phase 3 Consolidated Implementation
## AI Studio · Tools & Skills · Workflows · Shared Knowledge Architecture

**Owner:** Shivam Mittal, Product Designer  
**Document version:** 1.0  
**Target:** Existing Design OS Google AI Studio application  
**Current project reference:** https://ai.studio/apps/1396961b-cbb7-4f36-ae06-4b19b36adebe  
**Primary content source:** Design_OS_Practical_AI_Experience.docx, Knowledge Collection 01, dated 22 December 2026  
**Previous specification:** Design_OS_Master_Specification.md  
**Implementation mode:** One consolidated change request covering necessary Phase 1/2 refinements, Phase 3 structure, functionality, real initial content and acceptance tests.

> Read this whole document before editing. Implement the requested work in the existing project, not a new app. Inspect current source, routes, data, design tokens and existing modules first. Use the current implementation as the baseline. Preserve working functionality and content. Do not generate fabricated achievements or tools, duplicate records, reset existing data, or change the global visual language unnecessarily. Complete all sections marked CURRENT in this pass. Future capabilities are architectural guidance, not permission to invent content.

---

## 1. Product context and objective

Design OS is a private personal Product Design & AI Workspace and a future controlled professional showcase. It is a living working platform, not just a resume website or a static design inspiration gallery.

The owner needs one place to record what he learns, what he creates, which tools he uses, what outcomes he can demonstrate and how he executes practical tasks. Each actual skill, application, workflow, design component or supporting source should be structured and reusable across the workspace. Over time the same professional evidence can support portfolio, resume, LinkedIn and interview preparation.

The platform must distinguish these concepts:

- **Design System:** The owner's reusable visual, functional design library and separately scoped generator.
- **AI Studio:** Applications, utilities, agents, and experiments the owner creates or contributes to.
- **Tools & Skills:** Third-party tools the owner uses, practical skills, and real evidence of how those tools are applied.
- **Workflows:** Repeatable step-by-step processes derived from real work.
- **Knowledge:** Curated learning records, concepts and reference notes; may refer to skills, workflows and components.
- **Projects:** Product design work and case studies, not the same as generated design systems.
- **Resources:** Canonical external references, source documents, repositories, tools and links.
- **Activity:** Actual changes and milestones, not a fabricated timeline.

One skill can demonstrate multiple competencies, use several tools and link to a workflow, without appearing as multiple independent duplicated records. A new external tool is not automatically an owner-built AI application.

The current source records a genuine practical AI task: ChatGPT was used as a browser-based execution agent to audit and refine the owner's LinkedIn profile using the resume, with explicit constraints and human oversight. This is a **practical skill and workflow**, not evidence that the owner developed or deployed a standalone LinkedIn automation product.

---

## 2. Phase 1 architecture review and necessary changes (CURRENT)

The existing screenshots show the global Overview, sidebar, profile, configurable accent, Master Library, component previews and separately nested Create Design System. The existing shell is suitable for this new knowledge source. No major redesign, new primary navigation module or rebuild is required.

### 2.1 Keep existing top-level navigation

Use the existing short, single-line labels:

| Workspace | Management |
|---|---|
| Overview | Access |
| Design System | Settings |
| AI Studio | |
| Tools & Skills | |
| Workflows | |
| Projects | |
| Knowledge | |
| Resources | |
| Activity | |

Do not add AI & Automation as a new global sidebar module. It belongs as a category/filter within Tools & Skills and a linked category in Knowledge. Do not add a second global sidebar or a second independent knowledge system.

### 2.2 Necessary shell refinements

1. Ensure all module routes use the same central PageHeader, toolbar, card, detail layout, typography, spacing and feedback primitives.
2. On Overview, retain meaningful existing Design System statistics but add links to new modules and data-derived counts. Do not show unsupported metrics or “ready to populate” where a module now has real content.
3. Preserve configurable accent colors, neutral UI surfaces, Light/Dark/System appearance and existing global layout. DM Sans remains the default.
4. Use Google Material Symbols Rounded for all interface icons (outlined by default and filled for active states as appropriate). Brand logos are the exception: they may be actual authorized brand marks or simple text/monograms; do not force a generic icon to impersonate a brand. If icons fail, render an accessible fallback, not raw ligature text.
5. Sidebar labels remain single-line and broad: 240px expanded, 64px collapsed as design-token defaults; tooltip labels and mobile drawer.
6. Header search should search the real data types implemented in this phase. Group results by type (Skill, Tool, Workflow, Application, Knowledge, Design Component, Resource) with category and clickable stable routes. Exclude archived/private records from unauthorized views and prevent inaccessible results.
7. Standardize local toolbar: tabs if applicable, Filters, Search, view controls where useful; result count near results. Use a responsive single row when space permits. Keep Add action in the page header or a consistent toolbar position. Show active filter chips, count, individual removal, Clear All, and no-results feedback.
8. Introduce a common data and detail layer for cross-linked entities. Do not duplicate source content just to populate different tabs.
9. Preserve all existing project records, favorites, local preferences and current functionality. Use a non-destructive schema migration.
10. Keep storage/security status truthful. Do not present a password screen or visibility badge as real privacy protection when data remains publicly served or locally stored.

### 2.3 Page titles and context

Use concise titles, no redundant headers on detail pages:

- AI Studio — owner-created applications and agents.
- Tools & Skills — tools used and demonstrated abilities.
- Workflows — repeatable processes.
- Knowledge — learning entries and reference notes.
- Detail page: breadcrumb + item name + relevant actions, without repeating the top-level page title above every detail.

Maintain responsive spacing (24–32px main padding where appropriate, reduced on narrow screens). No horizontal overflow, overlapping controls, or disproportionate whitespace.

---

## 3. Phase 2 regression and targeted finishing checks (CURRENT)

Previous screenshots showed the Master Library with Foundations, Components, Patterns, Tokens, Icons, Guidelines and Favorites; individual/group PNG actions were visible and the Button detail showed Playground, Variants & States, Specifications, Code and responsive/theme controls. Visual presence does not prove behavior.

Before or during Phase 3 integration:
- Preserve Master Library as independent from the project-specific generator.
- Retain the existing generator under Design System → Create Design System. Show generator-specific creation actions only in that context; do not remove any existing saved generator projects or features.
- Check if a dedicated Styles section is already provided. If missing, add a canonical Styles view linked to real color, typography, effect and layout-grid styles. Document mappings for Figma local styles and variables; do not claim native Figma sync if absent.
- Keep foundational tokens, primitive/semantic/component relationships, theme, brand and responsive modes. Do not introduce a second token system for Phase 3.
- Preserve real component previews, variants, device modes, properties, favorites, code and specifications.
- Verify Copy as PNG and Download PNG on a sample component, individual variant and group. The image must contain the preview only; preserve active theme/state, exclude action chrome, use 2x default, and provide real clipboard failure/download fallback. Do not show success until the actual operation succeeds.
- Fix only demonstrable issues such as clipping, redundant title, oversized preview space, disconnected property controls and generator stepper overflow. For a component detail page, prefer contextual properties beside the preview on desktop and stacked on mobile.
- Reuse stable component links for knowledge entries that demonstrate practical UX patterns.
- Keep quality-first collection; no bulk meaningless preview variants, no duplicated component definitions and no full-page templates.
- Regression-test key existing paths and report any unverified areas. Do not delay Phase 3 by rebuilding all foundations or inventing arbitrary additional component designs.

---

## 4. Phase 3 information architecture (CURRENT)

### 4.1 AI Studio

Purpose: a searchable directory of actual owner-created tools, agents, applications and experiments.

Local tabs: All, Applications, Agents, Utilities, Experiments, Favorites (only show categories with meaningful content or a useful empty state). Category filters may replace several tabs if excessive. Keep top-level UI labels compact.

List card:
- Real screenshot, original illustrative thumbnail or a neutral placeholder when no media exists.
- Title, short purpose, type, status, relevant platforms and technologies.
- Primary action: View details; when an actual live URL is known, a separate Open App action.
- Secondary actions: favorite, edit, copy link, archive via menu.
- Show ownership/contribution accurately: Created by me, contributed to, experiment, or planned.

Detail:
- Overview, capabilities, intended users, problem solved, my contribution, tools/technology, workflow, actual evidence, links and notes.
- Actual live app link/repository/demo only when supplied and valid. Missing links are not generated or guessed.
- Status: Draft, In development, Prototype, Live (confirmed), Archived. A status must not imply real deployment without verification.
- Optional media: screenshots, video, local illustrations or links, with alt text and provenance.
- Related skills/workflows and resource links.
- Access: private draft, selected employer visibility classification, or approved public-safe. These labels are metadata until actual backend authorization exists.

Create/edit form fields: title (required), concise purpose, category/type, current status, owner contribution, description / capability list, related tools and technologies, related skills/workflows, actual app link, repository link, source links, media, tags, notes, visibility.
Validate URL syntax; distinguish external references from internal routes. Never embed external credentials in records or URLs. Support drafts and archive; destructive delete requires confirmation.

Source status: the attached Practical AI Experience document does **not** identify a standalone AI application. Therefore do not fabricate a LinkedIn Audit app entry. Present a clean empty state if there are no existing owner-created app records (“Add application”); preserve any legitimate existing entries. An external application idea or link supplied later can be added via the form.

### 4.2 Tools & Skills

This combines two linked entity views, not two disconnected inventories.

Recommended local tabs: Tools, Skills, Favorites. Skill categories are data-driven (AI & Automation, UX Research, Product Design, Design Systems, Prototyping, Frontend, Documentation, Deployment, etc.). Start with real categories only; add other categories as owner evidence arrives.

**Tool entity:** title, product/provider, short purpose, category, official or source link only when known, supported use cases, linked skills, linked workflows, related owner-built applications, media, tags, status, source and visibility. Tool detail reads from linked evidence, not repeated manually authored claims.

**Skill entity:** title, category, concise summary, tool IDs, practical experience in first person, competencies demonstrated, context, supporting workflow, evidence status, source references, portfolio wording (approved phrasing), created/updated date, tags, favorite, visibility.

Skill cards show title, one concise real-task description, linked tool name, category, evidence indicator, favorite and detail action. Don't show numeric proficiency scores, years of experience, certifications or outcomes unless independently supplied. Use an accessible evidence label such as “Self-documented”; this means source content exists but is not independently verified.

Tool cards should explain what the owner actually used a tool for when linked evidence exists. If no evidence exists, leave it as a general reference or unverified draft, not a proven skill. Do not automatically add generic tool lists as professional claims.

Detail navigation: Overview, Practical Experience, Workflow, Sources or equivalent unified layout. Avoid hiding short useful content behind excessive tabs. Cross-link to full workflow and source from the same record.

### 4.3 Workflows

Library of repeatable, structured processes; no fake automation execution engine.

Workflow card: title, outcome, tool tags, number of steps, context, favorite and detail link. Distinguish a documented process from an actually implemented automated integration.

Workflow detail:
- Purpose, actual example/context, input material, restrictions, intended output.
- Connected ordered steps with concise action labels and descriptions.
- Related tools, skills and sources.
- Optional reusable prompts and checklists clearly marked as recommendations, not historical verbatim prompts.
- Copy workflow as structured text/Markdown; optional PNG export of the process diagram via shared export service where feasible.
- Do not simulate execution of LinkedIn account changes without actual integration and user authorization.
- Vertical stepper on small screens. Accessible ordered list text for screen reader users and diagram labels.

Create/edit: name, goal, inputs, steps (add/reorder/remove), outputs, limitations/verification, linked entities, sources, tags and visibility. Save as draft; archive without removing linked records.

### 4.4 Knowledge bridge

Do not build the full future Knowledge module yet. Add a functional linked view supporting this collection, which reads the same Skill entity and related Workflow. Show the category AI & Automation and entry title Agentic AI Workflow Automation. Provide a “View skill” and “View workflow” link, a source and short explanation. Do not create a second independent duplicate of the whole skill text.

The owner wants to record future knowledge items wherever appropriate by text, example, interaction, process or reference. The Knowledge module should eventually support independent learning notes as well as linked entity views. In this phase the minimal bridge is sufficient.

### 4.5 Resource and Activity bridges

For the source document and original Notion entry, store canonical source records once. Related views link to those records. Do not duplicate URLs in separately editable text fields.
If Activity already exists, record actual import/create/edit/archive events. Use actual event timestamps and link to the canonical item. Source date 22 December 2026 is not necessarily the date the LinkedIn task occurred; never invent a task date or activity history.
Overview should derive counts from real records after integration. Resource and Activity can retain existing minimal layouts if they are not yet fully built.

---

## 5. Actual initial content — Knowledge Collection 01 (CURRENT)

### 5.1 Source and evidence boundaries

Source document: Design_OS_Practical_AI_Experience.docx  
Collection: Knowledge Collection 01 — Shivam Mittal  
Source document date: 22 December 2026  
Original source: My Skills & Practical AI Experience (Notion)  
Notion source link supplied by the owner in earlier discussion: https://app.notion.com/p/My-Skills-Practical-AI-Experience-43ae9c33e4f48189a3cdc9dc30a19387?source=copy_link

The attached document is the authoritative narrative for this seed. It contains one skill entry and one six-step reusable workflow. It does not include screenshots, external validation, employment dates, numerical performance outcomes, a portfolio project case study, code, live app links, or proof of a standalone automation product. Use “Self-documented” evidence status. A source link is not the same as proof that its current page has been verified or that an employer can access it.

Do not show the resume itself, raw LinkedIn personal data, employment dates, or confidential information. Since the current app may be shared/demo-only, keep these records as local/private development data or seed drafts until the owner explicitly approves safe showcase visibility and real authentication is implemented. Do not add private source content to a publicly served bundle. The generic professional narrative can be offered as a draft the owner reviews before public use.

### 5.2 Canonical skill record

**Stable ID:** skill-agentic-ai-workflow-automation  
**Slug:** agentic-ai-workflow-automation  
**Title:** Agentic AI Workflow Automation  
**Short display title where necessary:** Agentic AI  
**Category:** AI & Automation  
**Primary tool:** ChatGPT  
**Context:** Professional profile management  
**Evidence status:** Self-documented  
**Visibility:** Private draft by default  
**Source:** Knowledge Collection 01 (see source above)

**Card description:**
Applied ChatGPT as a browser-based execution agent to audit and refine a professional LinkedIn profile against a resume, using explicit task constraints and human oversight.

**Overview:**
Agentic AI goes beyond generating suggestions: it can assist with executing a defined task within an interface while the user sets constraints, reviews changes and retains oversight.

**My practical experience:**
I used ChatGPT as a browser-based execution agent to audit my LinkedIn profile against my resume, prioritize relevant skills and reorganize Featured content without losing existing information. I defined the task and constraints, reviewed the executed changes and left unverified employment dates unchanged to protect accuracy.

**Skills demonstrated:**
- Task delegation
- Structured instructions
- AI-assisted browser execution
- Content auditing
- Prioritization
- Human review
- Factual verification

**Portfolio summary (source wording):**
Applied agentic AI to audit and refine a professional profile, guiding browser-based execution with explicit constraints and human oversight.

**Tags:** Agentic AI, Automation, ChatGPT, Browser Execution, LinkedIn, Profile Audit, Human Oversight, Verification.

**Evidence detail:**
This is based on the owner's written account in the source document. Independent validation, before/after screenshots and measurable results were not provided. No claim of autonomous production automation, standalone agent development, quantified productivity improvement, or verified changes to employment dates is supported.

### 5.3 Canonical tool record

**Stable ID:** tool-chatgpt  
**Name:** ChatGPT  
**Provider:** OpenAI  
**Category:** AI & Automation  
**Description:** AI assistant used in this documented task for guided interface-based audit and execution.
**Actual use case:** LinkedIn profile management against a resume, skills prioritization and Featured content organization under explicit constraints.
**Related skill:** skill-agentic-ai-workflow-automation
**Related workflow:** workflow-agentic-profile-audit
**Source:** Knowledge Collection 01
**Evidence:** Self-documented practical use.
**Visibility:** Private draft until reviewed.

If a ChatGPT record already exists, merge or link the new skill by stable identity. Do not overwrite unrelated existing verified uses or create duplicate ChatGPT cards. LinkedIn is the target interface, not an owner-built AI tool. An official link may be added later if verified; do not guess a project-specific URL.

### 5.4 Canonical workflow record

**Stable ID:** workflow-agentic-profile-audit  
**Title:** Agentic AI Profile Audit  
**Category:** AI & Automation  
**Type:** Reusable process derived from documented experience  
**Goal:** Audit and refine a professional profile against a reference resume while preserving existing information and unverified facts.
**Inputs:** Reference resume, target profile, defined goals, allowed changes and constraints.
**Tools:** ChatGPT (execution assistant); LinkedIn (target interface); resume (reference).
**Outcome:** Reviewed profile content and documented reusable learning. Do not claim a numerical outcome or an independently verified result.
**Related skill:** skill-agentic-ai-workflow-automation  
**Evidence:** Reusable interpretation of source experience, not a newly built automation.

| Order | Label | Detail |
|---|---|---|
| 1 | Define goal | Specify the desired result, target interface and permitted changes. |
| 2 | Provide references | Use the resume as the comparison source for the LinkedIn audit. |
| 3 | Set boundaries | Preserve existing information and avoid modifying unverified dates. |
| 4 | Delegate execution | Have AI identify discrepancies, prioritize skills and reorganize Featured content. |
| 5 | Review and verify | Check changes against the reference and retain uncertain information until verified. |
| 6 | Record learning | Capture demonstrated skill, task, approach and evidence for reuse. |

**Suggested reusable checklist (not a claimed historical prompt):**
- Goal and permitted actions clearly defined.
- Reference material accurate and relevant.
- No unnecessary deletion or unauthorized publication.
- Unverified facts preserved and flagged.
- Review actual output before accepting.
- Save evidence and lessons with appropriate visibility.

**Conceptual illustration:** A simple horizontal or vertical sequence of four nodes: Resume → AI Audit → LinkedIn Profile → Human Review. Use original diagrams and accessible labels, not fake screenshots. Caption: “Illustrative workflow — conceptual representation of the documented process.” Keep diagram optional and compact; the six-step workflow is the authoritative sequence.

### 5.5 Knowledge view record

Stable ID: knowledge-agentic-ai-collection-01  
Type: linked skill view  
Title: Agentic AI Workflow Automation  
Category: AI & Automation  
Primary reference: skill-agentic-ai-workflow-automation  
Related workflow: workflow-agentic-profile-audit  
Source date: 2026-12-22  
The view derives title, summary, experience and evidence from the canonical skill. Only Knowledge-specific notes or tags may be stored separately if necessary.

### 5.6 Source record

Stable ID: source-practical-ai-experience-01  
Title: My Skills & Practical AI Experience — Knowledge Collection 01  
Source type: owner-supplied document / Notion source reference  
Document name: Design_OS_Practical_AI_Experience.docx  
Source date: 2026-12-22  
URL: the Notion reference in section 5.1  
Access: owner only unless explicitly approved  
Evidence status: source provided; link not independently verified in this task.

Show source metadata with a sensible fallback if a viewer cannot open the original Notion page. Do not display sensitive source materials automatically.

---

## 6. Proposed data model and integration contract (CURRENT)

Adapt the following logical schema to the existing architecture rather than introducing incompatible storage or a new stack. All IDs must be stable and unique. Avoid copying whole objects into nested records.

Common entity fields:

- id, slug, entityType, title, summary
- categoryId, tags[]
- status (draft, active/approved, archived)
- visibility classification (private, employer, public)
- sourceIds[], relatedEntityIds[], attachmentIds[]
- createdAt, updatedAt, version
- ownerId if actual user model exists

Tool: provider, useCases derived from related Skill records, skillIds[], workflowIds[], appIds[], referenceUrl (optional).  
Skill: toolIds[], experience, competencies[], context, portfolioSummary, workflowIds[], evidenceStatus, evidenceNotes.  
Workflow: ordered steps[{id, label, description}], inputSummary, outcome, constraints, toolIds[], skillIds[], checklist[], processType.  
Application: contribution, applicationType, capabilities[], developmentStatus, liveUrl?, repoUrl?, toolIds[], skillIds[], workflowIds[], attachments[].  
Knowledge: linkedEntityId? or independent note content (not both duplicate), conceptType, notes.  
Resource/Source: title, type, URL?, documentName?, evidenceStatus, visibility, sourceDate?.  
Activity: entityId, action, timestamp, description, visibility.  
Favorite: entityType, entityId, ownerId or local profile scope.

Use explicit relation IDs. A cross-link displayed on multiple pages represents the same underlying entity. Archive doesn't destroy relations; handle inaccessible/deleted links gracefully. Search indexing and card counts must respect status and visibility.

### 6.1 Seed import rules

Use idempotent import/upsert. Check existing IDs, canonical slugs and existing semantic duplicates (e.g., ChatGPT tool). Never automatically overwrite user edits on subsequent runs. Record source provenance and import versions. If conflict, present or log a merge recommendation and preserve both legitimate content until reviewed. Never duplicate the skill across modules as independent records.

The initial import yields one documented skill, one linked tool (or reuses existing ChatGPT), one workflow, one linked Knowledge view and one source record, with cross-links. It yields zero new standalone AI applications from this particular source. Other existing app records remain unchanged.

### 6.2 Persistence and editing

- If an existing persistence adapter exists, preserve and extend it.
- Local development storage can support owner-side edits, but it is device/browser-specific and not secure cloud persistence.
- Use schema versioning, validated imports, backup/export and reversible migration.
- Don't ship a fake backend, fake API, unsupported sync or fake sign-in.
- In shared builds, do not embed private content in client assets or public seed data. Keep private material in local entry/import or authenticated backend storage.
- Keep data entry, edit, archive, restore and favorites functional as appropriate. After refresh, retain supported stored changes.
- Handle malformed URL, missing title, duplicate record, empty workflow, storage quota/failure, invalid imported file and failed export with helpful feedback.

---

## 7. Common UI and interaction system (CURRENT)

Use the global design tokens and typography from Phase 1. All equivalent patterns share components.

### 7.1 Collection page

- Page title, concise description and one contextual Add action.
- Local tabs if meaningful.
- One Filter panel, Search field and optional Grid/List switch.
- Active filter count and chips, Clear All, result count.
- Responsive card grid and list/table view when useful.
- Card hierarchy: visual or semantic icon, title, one concise summary, essential tags/context, clear actions.
- No oversized blank placeholders, ornamental badges, repeated explanations or pseudo-statistics.
- Empty state describes why and provides a functional next step. Distinguish no items from no search matches. No permanent skeleton loading on empty modules.

### 7.2 Detail page

- Breadcrumb, entity title, relevant status and action menu.
- Readable concise summary and evidence.
- Related items linked by type and stable destination.
- Media only if it adds value; never fabricate case study screenshots.
- Functional copy/share links within access boundaries; don't promise external viewer access merely by copying a URL.
- Edit as a consistent drawer or full page depending on content depth. Use consistent validation, Cancel and Save.
- Preserve browsing filters and scroll context when returning.
- Mobile layout stacks fields and actions without overflow; workflow is vertical.

### 7.3 Search, filters and view states

Search real titles, summaries, tool names, category labels and tags. Use case-insensitive matching and clear input. Scope local searches to active collections and global search to accessible entities. Filters depend on module:
- Tools & Skills: entity type, category, tool, evidence status, status/visibility (owner only).
- AI Studio: application type, technology, development status, visibility (owner only).
- Workflows: category, tool, process type, related skill.
- Knowledge: category, source type, related entity.
No meaningless filters; preserve selections on return. Clear All resets them. Provide keyboard navigation, no-results, loading if actual asynchronous operations, storage error and success states. Do not reveal private record counts to unauthorized viewers.

### 7.4 Visual workflow example

Use an original conceptual diagram with consistent Material icons: document, AI assist, profile, verification. Label each node with the actual step it describes. Prefer CSS/HTML layout, standard components and meaningful labels. No external screenshot is required. Include descriptive alt text or equivalent semantic ordered steps. If PNG export is available, use the shared PreviewFrame and ExportActions with the same verified clipboard/download behavior; export the process diagram only, not page chrome.

### 7.5 Accessibility and responsive behavior

Use semantic headings, landmarks, keyboard tab order, visible focus, proper label association, no icon-only button without accessible name, sufficient contrast, no color-only status, reduced motion and responsive overlays. Verify with keyboard and representative widths. Do not claim full accessibility certification from a visual check or automated ratio alone.

---

## 8. Employer showcase, privacy and truthful content (CURRENT guardrails; FUTURE production release)

Owner workspace is the editing environment. Employer view is a later controlled presentation mode with only reviewed professional material. Build role-aware UI and data architecture now, but don't present local visibility flags as real authentication. Production access is a release gate before private content or employer access is enabled.

- Drafts default private.
- Read-only view for authorized recipients, with selected entity/module access.
- Use actual identity/authentication and backend authorization before production; support expiry/revocation and rate limits later. Never store cleartext passwords or private API keys in frontend code.
- Access checks must apply to data APIs, direct routes, search, favorites, activity, exports, and media.
- Separately deployed apps require their own security; a password on Design OS alone does not protect their URLs.
- Employer-safe copy may say what the owner actually did. Do not invent measured results, client scope, enterprise deployments, certificates, development skills, or independently verified outcomes.
- Link to source if permitted; never require employer access to private Notion/resume to understand the skill.
- Original source is preserved as owner reference. Do not expose private URLs automatically or send source attachments to third parties.
- No fake password modal, fake “secure” badge or false claims that public deployments are private.

---

## 9. Incremental implementation sequence — execute in one pass

1. Inventory current code, storage, existing modules, UI primitives, navigation and data. Back up existing state. Confirm baseline builds.
2. Reuse current shell. Apply only necessary corrections from section 2. Do not rename unrelated modules.
3. Run targeted Phase 2 regression/finishing checks in section 3.
4. Implement/adapt shared entity types, relationships, source registry, persistence, migration and search indexing.
5. Implement AI Studio gallery and detail/edit flow. Preserve legitimate existing apps; don't seed fake apps.
6. Implement Tools & Skills with genuine tool and skill records, filters and details.
7. Implement Workflows with ordered steps, related entity links and text export.
8. Implement Knowledge/Resource/Activity bridges and real Overview counts.
9. Import source content once, safely and idempotently, as owner-controlled draft data. Review evidence labels, source wording and visibility.
10. Apply responsive layouts, keyboard states, shared iconography, actual interactions and state handling.
11. Test all new and affected existing features. Run available build/type/lint tests; fix errors introduced in the pass.
12. Report what is complete, remaining known issues, any unimplemented features, data limitations, migration behavior, and the next recommended phase. Do not automatically start Phase 4.

---

## 10. Acceptance checklist (CURRENT)

### Shell and regressions
- [ ] All original 11 top-level routes remain, short single-line navigation, no new AI & Automation primary sidebar.
- [ ] Design System → Master Library and Create Design System retain records and working functionality.
- [ ] Component playground, tokens, settings, favorites and existing exports are not broken by Phase 3.
- [ ] Relevant prior clipping/redundancy issues corrected or named as unresolved.
- [ ] Consistent layout, Material Symbols UI icons, DM Sans, centralized color tokens, configurable accent and light/dark modes.
- [ ] Mobile sidebar and page widths validated, no horizontal clipping.

### Data and content
- [ ] One canonical Agentic AI Workflow Automation skill from supplied source; no unsupported claims.
- [ ] ChatGPT linked as one canonical tool; no duplicate if it already exists.
- [ ] One connected six-step workflow in correct order; accurate labels and source.
- [ ] Knowledge bridge reads the canonical skill, not a duplicate copy.
- [ ] Source record preserves document name/source date and original Notion reference with appropriate visibility.
- [ ] No fabricated LinkedIn automation application, live URL, repo, screenshots, metrics, or historical activity.
- [ ] Documented task and conceptual workflow are clearly distinguished from building a new tool.
- [ ] Import repeated twice produces no duplicates, and does not overwrite owner edits silently.

### Functionality
- [ ] AI Studio add/edit/archive and accessible empty state work, even with no source applications.
- [ ] Tool/skill/workflow add/edit/archive, favorite and stable links work.
- [ ] Filters, search, clear, active filter chips and results work consistently.
- [ ] Global search resolves actual accessible results.
- [ ] Cross-links navigate to real related records; unavailable items handled.
- [ ] Workflow steps render in order on desktop and mobile; edit/reorder persists if supported.
- [ ] Copy workflow as text works, and preview PNG actions actually export where implemented.
- [ ] Validation, storage failure, empty/no-results, keyboard focus, and destructive confirmations tested.
- [ ] Data survives reload in the supported storage mode; backup and migration behavior documented.

### Safety and release
- [ ] No private data embedded in public frontend bundles; private content remains controlled.
- [ ] No fake auth or security promises; production release is gated on real authentication and authorization.
- [ ] Actual tests listed with results; any unavailable test or unverified feature explicitly reported.
- [ ] No unnecessary changes to unrelated modules, project data, design language or future content.

---

## 11. Post-implementation owner review and future expansion

After Phase 3, ask the owner to review:
- AI Studio list and add application form.
- Tools & Skills list, ChatGPT tool page and Agentic AI skill detail.
- Workflows list and six-step process.
- Knowledge linked record and Overview counts.
- Any existing Design System page affected by shared changes.

Next data intake will be the owner's actual application links, additional tools, skills, knowledge documents, resources and workflows. Import each with source provenance and classify it in the right module. New owner-built app links are required before describing them as live; don't assume application details from general skill descriptions. Phase 4 focuses on Projects, Knowledge, Resources and Activity as separate full content modules. Advanced AI capture, Figma synchronization and production employer access remain future capabilities unless explicitly authorized and implemented.

---

## 12. Copy-ready execution instruction

Implement this entire Phase 3 consolidated specification in the existing Design OS project. First reconcile the current source with the Phase 1 and Phase 2 regression requirements. Do not rebuild the system or remove existing functionality. Maintain a single shared application shell, navigation and design system.

Build AI Studio, Tools & Skills and Workflows as working, scalable, editable modules with shared UI and real cross-linked records. Create only the minimal Overview, Knowledge, Resources and Activity integrations necessary to support this collection. Use the supplied documented practical AI experience exactly in meaning. Seed one skill, one linked tool, one six-step workflow, one linked Knowledge entry and its source, safely as owner-controlled draft data. Do not invent any standalone AI application, automation product, evidence, screenshots, links, metrics or professional claims.

Complete the stated implementation and acceptance checks in one pass. Preserve private data controls and report actual storage/access limitations. Fix genuine issues discovered in the current scope. At handoff, provide a concise summary of changes, tested paths, remaining limitations, preserved features and what needs owner-provided data. Do not initiate the next phase without approval.
