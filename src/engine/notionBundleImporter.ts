import type {
  ApplicationEntity,
  ArchitectureNode,
  ImportBatchReport,
  KnowledgeBridgeEntity,
  KnowledgeKind,
  PortfolioProjectEntity,
  PromptBlockItem,
  ResourceCategory,
  ResourceEntity,
  WorkspaceAttachment,
  WorkspaceStoreState,
} from '../types/phase3';
import { normalizeCanonicalUrl, slugifyText } from './workspaceStore';

export const PHASE_4_BUNDLE_URL =
  '/assets/aistudio/Design_OS_Phase_4_Consolidated_Implementation_403f0ac2.md';
export const PHASE_4_COLLECTION_ID = 'phase-4-notion-bundle-v1';

export interface ParsedNotionPage {
  title: string;
  pageId: string;
  sourcePageId: string; // notion:<page-id>
  sourceUrl: string;
  collection: string;
  parentPath: string;
  bodyMarkdown: string;
  childPageUrls: string[];
  externalUrls: { url: string; label: string }[];
  attachmentRefs: string[];
}

export interface ParsedAttachmentPayload {
  id: string;
  sourceRef: string;
  name: string;
  mime: string;
  dataUrl?: string;
  rawText?: string;
  architectureNodes?: ArchitectureNode[];
  architectureTitle?: string;
  architectureSubtitle?: string;
  sourcePageId?: string;
}

export interface ParsedPhase4Bundle {
  pages: ParsedNotionPage[];
  attachments: ParsedAttachmentPayload[];
  externalTargetsNotFetched: string[];
}

export interface ImportPreviewItem {
  id: string;
  entityType: 'knowledge' | 'attachment' | 'resource' | 'project' | 'application';
  title: string;
  classification: 'new' | 'update' | 'unchanged' | 'conflict';
  detail: string;
}

export interface Phase4ImportPreview {
  items: ImportPreviewItem[];
  counts: {
    new: number;
    update: number;
    unchanged: number;
    conflict: number;
    pages: number;
    attachments: number;
  };
  bundle: ParsedPhase4Bundle;
}

function classifyKnowledgeKind(page: ParsedNotionPage): KnowledgeKind {
  const t = page.title.toLowerCase();
  if (page.parentPath === '(root collection)' || t === 'design systems') return 'collection';
  if (t.includes('prompt')) return 'prompt';
  if (t.includes('master specification') || t.includes('qas ds')) return 'specification';
  if (t.includes('playbook') || t.includes('llm instructions') || t.includes('design standards')) {
    return 'guideline';
  }
  return 'note';
}

function guessResourceCategory(url: string, label: string): ResourceCategory {
  const hay = `${url} ${label}`.toLowerCase();
  if (hay.includes('figma.com')) return 'Figma';
  if (hay.includes('github.com')) return 'GitHub';
  if (hay.includes('icon')) return 'Icons';
  if (hay.includes('design-system') || hay.includes('material') || hay.includes('atlassian')) {
    return 'Design Systems';
  }
  if (hay.includes('modelcontextprotocol') || hay.includes('mcp') || hay.includes('ai')) {
    return 'AI/Automation';
  }
  if (
    hay.includes('nngroup') ||
    hay.includes('wcag') ||
    hay.includes('w3.org') ||
    hay.includes('sigchi') ||
    hay.includes('laws-of-ux') ||
    hay.includes('designcouncil') ||
    hay.includes('deceptive.design') ||
    hay.includes('ftc.gov')
  ) {
    return 'UX';
  }
  if (hay.includes('notion.com')) return 'Articles/Docs';
  return 'Articles/Docs';
}

function extractUrlsFromMarkdown(md: string): {
  childPageUrls: string[];
  externalUrls: { url: string; label: string }[];
  attachmentRefs: string[];
} {
  const childPageUrls: string[] = [];
  const externalUrls: { url: string; label: string }[] = [];
  const attachmentRefs: string[] = [];

  // <page url="...">Title</page>
  const pageRe = /<page\s+url="([^"]+)"[^>]*>([\s\S]*?)<\/page>/gi;
  let m: RegExpExecArray | null;
  while ((m = pageRe.exec(md)) !== null) {
    childPageUrls.push(m[1].trim());
  }

  // <image source="notion-file-block://..." /> or <embed source="..." />
  const assetRe = /<(?:image|embed)\s+source="([^"]+)"[^>]*\/?>/gi;
  while ((m = assetRe.exec(md)) !== null) {
    attachmentRefs.push(m[1].trim());
  }

  // Markdown links [label](url)
  const mdLinkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  while ((m = mdLinkRe.exec(md)) !== null) {
    const label = m[1].replace(/<[^>]+>/g, '').trim();
    const url = m[2].trim();
    // Skip Notion page wrapper targets and dummy http://design-system.md/ markdown auto-link inside prompt text
    if (url === 'http://design-system.md/' || url === 'https://design-system.md/') continue;
    externalUrls.push({ url, label: label || url });
  }

  // Mention URLs that point to external pages
  const mentionRe = /<mention\s+url="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/mention>/gi;
  while ((m = mentionRe.exec(md)) !== null) {
    const label = m[2].replace(/<[^>]+>/g, '').trim();
    externalUrls.push({ url: m[1].trim(), label: label || m[1].trim() });
  }

  return { childPageUrls, externalUrls, attachmentRefs };
}

function extractNotionPageIdFromUrl(url: string): string | null {
  const match = url.match(/([0-9a-f]{32})/i);
  return match ? match[1].toLowerCase() : null;
}

/** Parse structured static diagram nodes from universal-design-system-architecture.html safely (no HTML execution) */
function parseStaticArchitectureHtml(html: string): {
  title: string;
  subtitle: string;
  nodes: ArchitectureNode[];
} {
  const decodeText = (s: string) =>
    s
      .replace(/<[^>]+>/g, '')
      .replace(/&rarr;|→/g, '→')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&middot;|·/g, '·')
      .replace(/\s+/g, ' ')
      .trim();

  const h2 = html.match(/<h2>([\s\S]*?)<\/h2>/i);
  const p = html.match(/<p>([\s\S]*?)<\/p>/i);
  const nodes: ArchitectureNode[] = [];

  const nodeRe = /<div\s+class="(node(?:\s+end)?)">([\s\S]*?)<\/div>/gi;
  let m: RegExpExecArray | null;
  while ((m = nodeRe.exec(html)) !== null) {
    const isEnd = m[1].includes('end');
    const inner = m[2];
    const numMatch = inner.match(/<span\s+class="num">([\s\S]*?)<\/span>/i);
    const boldMatch = inner.match(/<b>([\s\S]*?)<\/b>/i);
    const smallMatch = inner.match(/<small>([\s\S]*?)<\/small>/i);
    const num = numMatch ? decodeText(numMatch[1]) : '';
    const titleRaw = boldMatch ? boldMatch[1].replace(/<span[^>]*>[\s\S]*?<\/span>/i, '') : '';
    nodes.push({
      num,
      title: decodeText(titleRaw),
      detail: smallMatch ? decodeText(smallMatch[1]) : '',
      isEnd,
    });
  }

  return {
    title: h2 ? decodeText(h2[1]) : 'Universal Design System Architecture',
    subtitle: p ? decodeText(p[1]) : 'Reusable foundations and components → project-specific design',
    nodes,
  };
}

/** Extract individually copyable prompts from prompt-collection Notion pages (stored as text only; never executed) */
function extractPromptBlocks(page: ParsedNotionPage): PromptBlockItem[] {
  const t = page.title.toLowerCase();
  if (!t.includes('prompt')) return [];

  const cleaned = page.bodyMarkdown
    .replace(/<page\s+url="[^"]+"[^>]*>[\s\S]*?<\/page>/gi, '')
    .trim();

  // AI Prompts: split by "1. Add edge cases" and "2. Project Audit Prompt"
  if (t === 'ai prompts') {
    const idx2 = cleaned.search(/\n2\.\s+Project Audit Prompt/i);
    if (idx2 > 0) {
      return [
        {
          id: `${page.pageId}-prompt-1`,
          title: 'Add edge cases in the design',
          purpose: 'Identify missing loading, empty, error, form, accessibility, and system states.',
          category: 'UX Audit & States',
          text: cleaned.slice(0, idx2).replace(/^1\.\s+Add edge cases in the design\s*/i, '').trim(),
        },
        {
          id: `${page.pageId}-prompt-2`,
          title: 'Project Audit Prompt',
          purpose: 'Structured read-only UI/UX and design system consistency review with priority table.',
          category: 'Design Review',
          text: cleaned.slice(idx2).replace(/^\s*2\.\s+Project Audit Prompt\s*/i, '').trim(),
        },
      ];
    }
  }

  // Programming Prompt: single structured prompt
  if (t === 'programming prompt') {
    return [
      {
        id: `${page.pageId}-prompt-1`,
        title: 'Sync design system to Notion',
        purpose: 'Build UI, update Notion design system doc, and commit design-system.md together.',
        category: 'Engineering & Handoff',
        text: cleaned.replace(/^<b>1\.\s*Sync design system to notion<br\s*\/>\s*<\/b>\s*(?:<br\s*\/>)?/i, '').trim(),
      },
    ];
  }

  // Figma AI Agent Prompts: 21 numbered prompts starting with <b>01. ...</b>
  if (t === 'figma ai agent prompts') {
    const parts = cleaned.split(/(?=<b>\d{2}\.\s)/g).map((s) => s.trim()).filter(Boolean);
    return parts.map((chunk, i) => {
      const titleMatch = chunk.match(/^<b>(\d{2}\.\s*[^<]+)<\/b>/i);
      const purposeMatch = chunk.match(/<i>Purpose:\s*([^<]+)<\/i>/i);
      const title = titleMatch ? titleMatch[1].trim() : `Prompt ${i + 1}`;
      const purpose = purposeMatch ? purposeMatch[1].trim() : 'Figma AI agent task prompt.';
      const body = chunk
        .replace(/^<b>[^<]+<\/b>\s*/i, '')
        .replace(/^<i>Purpose:[^<]+<\/i>\s*/i, '')
        .replace(/<p\s*\/>\s*$/gi, '')
        .trim();
      return {
        id: `${page.pageId}-figma-${i + 1}`,
        title,
        purpose,
        category: 'Figma Agent',
        text: body,
      };
    });
  }

  return [];
}

/** Deterministic parser for Appendix A (14 Notion pages) and Appendix B (2 attachments) */
export function parsePhase4MarkdownBundle(markdown: string): ParsedPhase4Bundle {
  const pages: ParsedNotionPage[] = [];
  const attachments: ParsedAttachmentPayload[] = [];
  const externalTargetsNotFetched: string[] = [];

  const appAIdx = markdown.indexOf('# Appendix A');
  const appBIdx = markdown.indexOf('# Appendix B');
  const appAText =
    appAIdx >= 0
      ? markdown.slice(appAIdx, appBIdx > appAIdx ? appBIdx : markdown.length)
      : markdown;

  const sectionRe =
    /## Source page — ([^\n]+)\n+([\s\S]*?)~~~~notion-markdown\n([\s\S]*?)\n~~~~/g;
  let m: RegExpExecArray | null;
  while ((m = sectionRe.exec(appAText)) !== null) {
    const title = m[1].trim();
    const meta = m[2];
    const bodyMarkdown = m[3].trim();
    const pageId = meta.match(/-\s*Page ID:\s*([^\n]+)/)?.[1]?.trim() ?? slugifyText(title);
    const sourceUrl = meta.match(/-\s*Source:\s*([^\n]+)/)?.[1]?.trim() ?? '';
    const collection = meta.match(/-\s*Collection:\s*([^\n]+)/)?.[1]?.trim() ?? 'General';
    const parentPath = meta.match(/-\s*Parent path:\s*([^\n]+)/)?.[1]?.trim() ?? '(root collection)';

    const extracted = extractUrlsFromMarkdown(bodyMarkdown);
    pages.push({
      title,
      pageId,
      sourcePageId: `notion:${pageId}`,
      sourceUrl,
      collection,
      parentPath,
      bodyMarkdown,
      ...extracted,
    });
  }

  // Parse Appendix B attachments
  if (appBIdx >= 0) {
    const appBText = markdown.slice(appBIdx);

    // 1. Design Standards PNG base64
    const imgRefMatch = appBText.match(
      /## Design Standards attachment[\s\S]*?-\s*Original reference:\s*([^\n]+)[\s\S]*?```base64\n([\s\S]*?)\n```/
    );
    if (imgRefMatch) {
      const sourceRef = imgRefMatch[1].trim();
      const base64Clean = imgRefMatch[2].replace(/\s+/g, '');
      attachments.push({
        id: 'att-design-standards-icons',
        sourceRef,
        name: 'image.png',
        mime: 'image/png',
        dataUrl: `data:image/png;base64,${base64Clean}`,
        sourcePageId: 'notion:432e9c33e4f480209de4fb0f595b609f',
      });
    }

    // 2. Universal Design System architecture HTML (parsed statically — never executed!)
    const htmlRefMatch = appBText.match(
      /## Universal Design System — Master Specification attachment[\s\S]*?-\s*Original reference:\s*([^\n]+)[\s\S]*?~~~~html\n([\s\S]*?)\n~~~~/
    );
    if (htmlRefMatch) {
      const sourceRef = htmlRefMatch[1].trim();
      const rawText = htmlRefMatch[2].trim();
      const parsedDiagram = parseStaticArchitectureHtml(rawText);
      attachments.push({
        id: 'att-uds-architecture',
        sourceRef,
        name: 'universal-design-system-architecture.html',
        mime: 'text/html',
        rawText,
        architectureTitle: parsedDiagram.title,
        architectureSubtitle: parsedDiagram.subtitle,
        architectureNodes: parsedDiagram.nodes,
        sourcePageId: 'notion:439e9c33e4f48106986dc4d40543a58a',
      });
    }
  }

  // Track external un-fetched targets honestly
  const knownPageIds = new Set(pages.map((p) => p.pageId.toLowerCase()));
  for (const p of pages) {
    for (const ext of p.externalUrls) {
      const notionId = extractNotionPageIdFromUrl(ext.url);
      if (notionId && !knownPageIds.has(notionId)) {
        externalTargetsNotFetched.push(`${ext.label} (${ext.url})`);
      } else if (!notionId) {
        externalTargetsNotFetched.push(ext.url);
      }
    }
  }

  return {
    pages,
    attachments,
    externalTargetsNotFetched: Array.from(new Set(externalTargetsNotFetched)),
  };
}

/** Build the 3 real source-backed private draft Projects from Phase 4 specification */
function buildPhase4DraftProjects(nowIso: string): PortfolioProjectEntity[] {
  return [
    {
      id: 'proj-configurable-print-commerce',
      slug: 'configurable-print-commerce',
      entityType: 'project',
      projectKind: 'case-study',
      title: 'Configurable Print Commerce',
      summary:
        'UX/UI exploration for B2B and B2C configurable print buying covering PDP structure, artwork upload flows, navigation, and account states.',
      category: 'E-Commerce',
      platforms: ['Web'],
      role: 'Product Designer (UX/UI exploration & handoff prep — confirm final title)',
      clientAlias: 'Print Commerce Client (4over B2B & Shop Hopkins B2C)',
      problem:
        'Configurable print buying requires coordinating run size, quantity, technical specifications, and artwork files within existing Magento platform constraints.',
      goals: [
        'Clarify PDP right-side decision flow by grouping run size, quantity, summary, and specifications.',
        'Explore artwork upload, review, and edit states without introducing an unnecessary third primary action.',
        'Preserve clear form and data boundaries across product configuration and account workflows.',
      ],
      constraints: [
        'Magento platform constraints affecting checkout, forms, and account architecture.',
        'Dual-brand scope spanning 4over (B2B) and Shop Hopkins (B2C) under the same owner.',
        'Private draft using source notes; client identity approval required before external sharing.',
      ],
      decisions: [
        'PDP right-side layout grouping quantity/run size with specification summary for clearer scanning.',
        'Artwork upload, review, and edit explored without adding an unnecessary third primary action.',
        'Independent form and data boundaries maintained across configuration steps.',
        'Shop Hopkins header/mega menu exploration plus two Coroplast concepts (brand-forward and evolutionary; final choice not confirmed).',
        'Favorites, Save for Later, and Save Project scenarios documented across logged-in and logged-out states (final implementation uncertain).',
        '90-day forced password reset noted as approved/released in source; independent release evidence and impact not supplied.',
      ],
      solutionSummary:
        'Iterative UX/UI exploration, multi-state coverage, developer handoff preparation, and stakeholder review documentation across PDP, navigation, artwork flows, and account states.',
      evidenceSlots: [
        'Authorized PDP layout iterations',
        'Configuration & specification states',
        'Artwork upload, review & edit flow',
        'Header & mega menu navigation concepts',
        'Logged-in / logged-out account & Favorites states',
      ],
      artifacts: [],
      outcomes:
        'Design exploration and state coverage are documented in source records. Measured business impact, conversion metrics, user research results, and live launch verification are not supplied.',
      evidenceStatus: 'source-provided',
      evidenceNotes:
        'Private draft based on the 4over & Shop Hopkins case-study master notes. Do not expose internal ticket IDs or confidential client material externally.',
      learnings: [
        'Explicit user correction preserved: 4over is B2B and Shop Hopkins is B2C (supersedes blanket B2B wording).',
        'Keeping form boundaries independent avoids unintended validation collisions on complex configurable products.',
      ],
      links: [],
      toolIds: [],
      skillIds: [],
      workflowIds: [],
      knowledgeIds: [],
      tags: ['E-Commerce', 'B2B', 'B2C', 'Magento', 'Configurator', 'UX/UI'],
      caseStudyStatus: 'draft',
      status: 'draft',
      visibility: 'private',
      sourceIds: [],
      createdAt: nowIso,
      updatedAt: nowIso,
      version: 1,
    },
    {
      id: 'proj-security-operations-workspace',
      slug: 'security-operations-workspace',
      entityType: 'project',
      projectKind: 'case-study',
      title: 'Security Operations Workspace',
      summary:
        'Enterprise multi-tenant B2B SaaS security dashboard designed to consolidate alert, incident, investigation, and asset context.',
      category: 'Enterprise SaaS',
      platforms: ['Web'],
      role: null,
      clientAlias: 'Multi-Tenant Security Platform (TITAN reference)',
      problem:
        'Security analysts and authorized tenants need consolidated alert, incident, investigation, and evidence context across fragmented monitoring tools.',
      goals: [
        'Reduce context switching across alerts, incidents, investigations, and asset views (goal, not measured result).',
        'Improve analyst triage clarity through dense tables, structured filters, and contextual drawers (goal, not measured result).',
        'Support strict tenant and analyst role boundaries in navigation and access requirements.',
      ],
      constraints: [
        'Multi-tenant enterprise security requirements and role-aware navigation boundaries.',
        'Exact owner role to be confirmed before publishing externally.',
        'No real security event logs, customer data, or unverified certifications may be shown.',
      ],
      decisions: [
        'Documented core views: login, dashboard, alerts, incidents, investigations, assets, and contextual drawers.',
        'Threat Intelligence, Playbooks, and Reports referenced in documentation; dedicated views not substantiated.',
        'Cortex, ESET, and LogRhythm cited as ecosystem integrations; actual live integrations and security certification are unverified.',
      ],
      solutionSummary:
        'Functional documentation mapping core SOC triage workflows, multi-tenant role boundaries, dense tabular views, and contextual detail drawers.',
      evidenceSlots: [
        'End-to-end analyst triage workflow maps',
        'Dense alert & incident tables with filters',
        'Contextual investigation drawers',
        'Role-aware multi-tenant navigation',
        'Authorized and anonymized UI visuals',
      ],
      artifacts: [],
      outcomes:
        'Functional scope is documented. Production implementation status, live integrations, security certifications, and triage-time improvements remain unverified.',
      evidenceStatus: 'source-provided',
      evidenceNotes:
        'Private draft derived from TITAN functional documentation. Requires owner role confirmation and anonymized visuals before review.',
      learnings: [
        'Distinguishing documented core views from referenced-but-unsubstantiated modules keeps portfolio claims accurate.',
      ],
      links: [],
      toolIds: [],
      skillIds: [],
      workflowIds: [],
      knowledgeIds: [],
      tags: ['Cybersecurity', 'Enterprise SaaS', 'B2B', 'Multi-tenant', 'Dashboards'],
      caseStudyStatus: 'draft',
      status: 'draft',
      visibility: 'private',
      sourceIds: [],
      createdAt: nowIso,
      updatedAt: nowIso,
      version: 1,
    },
    {
      id: 'proj-zorbit-workforce-concept',
      slug: 'zorbit-global-workforce-saas',
      entityType: 'project',
      projectKind: 'concept',
      title: 'Zorbit',
      summary:
        'AI-native global workforce B2B SaaS concept uniting role-based onboarding, payments, compliance, contractor workflows, and contextual AI assistance.',
      category: 'AI-Native SaaS',
      platforms: ['Web'],
      role: null,
      clientAlias: 'Personal Product Concept',
      problem:
        'Distributed business teams and global contractors need role-based workforce operations spanning onboarding, payments, compliance, approvals, and everyday actions.',
      goals: [
        'Connect business operations (workforce directory, onboarding, payments, compliance, approvals) with contractor self-service.',
        'Explore a contextual AI Command Center and prompt drawer aligned with role-based permissions.',
      ],
      constraints: [
        'Concept exploration — AI behavior, live payroll rails, legal compliance, user research, and launch are not verified.',
        'Exact role statement to be confirmed by owner.',
        'Figma reference file is private owner media until approved.',
      ],
      decisions: [
        'Proposed AI Command Center alongside workforce directory, onboarding, payments, compliance, and approvals modules.',
        'Separate contractor workspace covering home, projects, timesheets, payments, invoices, and compliance.',
        'Contextual AI drawer and prompt interaction explored; distinguished clearly from verified product behavior.',
      ],
      solutionSummary:
        'Product master documentation and private Figma design concept outlining dual-role global hiring operations with proposed AI command workflows.',
      evidenceSlots: [
        'Approved Figma screens & component frames',
        'Employer vs. contractor IA comparison',
        'Contextual AI drawer interaction concept',
      ],
      artifacts: [],
      outcomes:
        'Concept documentation and private Figma reference exist. Live payroll execution, regulatory compliance, AI accuracy, research validation, and production launch are not claimed.',
      evidenceStatus: 'source-provided',
      evidenceNotes:
        'Private concept draft linked to owner-supplied Figma reference. Attach approved visual exports before marking ready for review.',
      learnings: [
        'Clearly separating designed concepts from proposed modules and verified functionality protects credibility during portfolio reviews.',
      ],
      links: [
        {
          label: 'Zorbit Figma Reference (Private)',
          url: 'https://www.figma.com/design/1vgsJ4lJBluOiux2mNl4Cz/Dashboard-Project-01--Zorbit-AI-Native-SaaS-Platform-for-Global-Hiring-2025-?node-id=2-4',
          private: true,
        },
      ],
      toolIds: [],
      skillIds: [],
      workflowIds: [],
      knowledgeIds: [],
      tags: ['AI-Native', 'SaaS', 'B2B', 'Global Hiring', 'Concept'],
      caseStudyStatus: 'draft',
      status: 'draft',
      visibility: 'private',
      sourceIds: ['res-zorbit-figma'],
      createdAt: nowIso,
      updatedAt: nowIso,
      version: 1,
    },
  ];
}

/** Build the 2 genuine optional owner-built AI Studio prototype concepts (no fake live URLs or pricing) */
function buildPhase4Apps(nowIso: string): ApplicationEntity[] {
  return [
    {
      id: 'app-design-os-prototype',
      slug: 'design-os-workspace',
      entityType: 'application',
      applicationType: 'application',
      developmentStatus: 'prototype',
      contribution: 'created-by-me',
      title: 'Design OS',
      summary:
        'Personal design operating system combining a live Master Library, Design System Generator, knowledge base, workflows, and portfolio evidence.',
      description:
        'Active workspace prototype unifying reusable UI components, foundations, tokens, styles, project-scoped generation, Notion knowledge imports, and documented workflows inside a single browser application.',
      capabilities: [
        'Interactive Master Library with live scaled previews and PNG export',
        'Deterministic multi-platform Design System Generator',
        'Private local knowledge base with Notion markdown parsing and safe rendering',
        'Projects, AI Studio, Tools & Skills, Workflows, Resources, and real Activity tracking',
      ],
      technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
      platforms: ['Web'],
      liveUrl: 'https://ai.studio/apps/1396961b-cbb7-4f36-ae06-4b19b36adebe',
      accessNote: 'Shared AI Studio app preview link supplied by owner; external availability not independently verified.',
      limitations:
        'Local browser storage only in this prototype. Real authentication, cloud sync, and employer read-only authorization are not active yet.',
      toolIds: ['tool-chatgpt'],
      skillIds: ['skill-agentic-ai-workflow-automation'],
      workflowIds: ['workflow-agentic-profile-audit'],
      sourceIds: [],
      tags: ['Design OS', 'Design Systems', 'Prototype', 'React'],
      status: 'draft',
      visibility: 'private',
      createdAt: nowIso,
      updatedAt: nowIso,
      version: 1,
    },
    {
      id: 'app-unitcart-concept',
      slug: 'unitcart-price-comparison',
      entityType: 'application',
      applicationType: 'experiment',
      developmentStatus: 'draft',
      contribution: 'created-by-me',
      title: 'UnitCart',
      summary:
        'India-first comparable-unit grocery and shopping price comparison concept focused on normalizing pack sizes across merchants.',
      description:
        'Prototype concept exploring how shoppers can normalize pack sizes to comparable units, compare prices across merchants, and manage shopping lists with deep links to merchant apps.',
      capabilities: [
        'Pack-size to comparable-unit price normalization (requested concept feature)',
        'Cross-merchant price comparison view (requested concept feature)',
        'Shopping list and merchant/app deep links (requested concept feature)',
      ],
      technologies: [],
      platforms: ['Web', 'Mobile'],
      accessNote: 'No live deployment URL supplied yet. Launch action intentionally hidden.',
      limitations:
        'Concept draft only. Live pricing feeds, merchant integrations, deployment, and production implementation are not confirmed. Zero fictional product pricing or merchant data included.',
      toolIds: [],
      skillIds: [],
      workflowIds: [],
      sourceIds: [],
      tags: ['Concept', 'Price Comparison', 'India', 'Shopping'],
      status: 'draft',
      visibility: 'private',
      createdAt: nowIso,
      updatedAt: nowIso,
      version: 1,
    },
  ];
}

/** 5 owner-provided canonical resources from Phase 4 Section 6 */
function buildOwnerProvidedResources(nowIso: string): ResourceEntity[] {
  const defs: {
    id: string;
    title: string;
    url: string;
    category: ResourceCategory;
    resourceType: ResourceEntity['resourceType'];
    context: string;
    accessNote: string;
    tags: string[];
  }[] = [
    {
      id: 'res-uds-figma',
      title: 'Universal Design System — Master Library (Figma)',
      url: 'https://www.figma.com/design/hu395o6J7kRo2W2OENTBLc/Universal-Design-System-%E2%80%94-Master-Library',
      category: 'Figma',
      resourceType: 'reference',
      context: 'Owner-provided Figma reference for the Universal Design System Master Library.',
      accessNote: 'Untested external Figma link; availability and sharing permissions not verified.',
      tags: ['Figma', 'Design System', 'Master Library'],
    },
    {
      id: 'res-saath-figma',
      title: 'Saath Design System (Figma)',
      url: 'https://www.figma.com/design/KYZ5hx9cuKqejNEmAbdbgq/Saath-Design-System',
      category: 'Figma',
      resourceType: 'reference',
      context: 'Owner-provided Figma reference for the Saath Design System.',
      accessNote: 'Untested external Figma link; availability and sharing permissions not verified.',
      tags: ['Figma', 'Design System', 'Saath'],
    },
    {
      id: 'res-practical-ai-notion',
      title: 'Practical AI Experience (Notion)',
      url: 'https://app.notion.com/p/My-Skills-Practical-AI-Experience-43ae9c33e4f48189a3cdc9dc30a19387?source=copy_link',
      category: 'AI/Automation',
      resourceType: 'notion',
      context: 'Source Notion page for Knowledge Collection 01 practical AI workflow documentation.',
      accessNote: 'Private provenance link; requires owner Notion permissions.',
      tags: ['Notion', 'AI & Automation', 'Collection 01'],
    },
    {
      id: 'res-freefall-github',
      title: 'Freefall (GitHub — Third-Party Reference)',
      url: 'https://github.com/walidboulanouar/freefall/tree/main',
      category: 'GitHub',
      resourceType: 'repository',
      context: 'Third-party open-source repository saved as a technical reference — NOT owner work.',
      accessNote: 'Untested external GitHub link. Third-party attribution preserved.',
      tags: ['GitHub', 'Third-Party Reference'],
    },
    {
      id: 'res-zorbit-figma',
      title: 'Zorbit AI-Native SaaS Platform (Figma)',
      url: 'https://www.figma.com/design/1vgsJ4lJBluOiux2mNl4Cz/Dashboard-Project-01--Zorbit-AI-Native-SaaS-Platform-for-Global-Hiring-2025-?node-id=2-4',
      category: 'Figma',
      resourceType: 'reference',
      context: 'Private owner Figma reference linked to the Zorbit concept draft project.',
      accessNote: 'Private owner reference; link accessibility untested.',
      tags: ['Figma', 'Zorbit', 'Concept'],
    },
  ];

  return defs.map((d) => ({
    id: d.id,
    slug: slugifyText(d.title),
    entityType: 'resource',
    title: d.title,
    summary: d.context,
    context: d.context,
    resourceType: d.resourceType,
    category: d.category,
    url: d.url,
    canonicalUrlKey: normalizeCanonicalUrl(d.url),
    accessStatus: 'untested',
    accessNote: d.accessNote,
    evidenceStatus: 'source-provided',
    tags: d.tags,
    sourceIds: [],
    status: 'draft',
    visibility: 'private',
    createdAt: nowIso,
    updatedAt: nowIso,
    version: 1,
  }));
}

/** Generate a preview classification before committing any import */
export function previewPhase4Import(
  current: WorkspaceStoreState,
  bundle: ParsedPhase4Bundle,
  includeSeedProjects = true,
  includeOptionalApps = true
): Phase4ImportPreview {
  const items: ImportPreviewItem[] = [];

  for (const page of bundle.pages) {
    const existing = current.knowledge.find(
      (k) => k.sourcePageId === page.sourcePageId || k.id === `knowledge-${page.sourcePageId}`
    );
    if (!existing) {
      items.push({
        id: `knowledge-${page.sourcePageId}`,
        entityType: 'knowledge',
        title: page.title,
        classification: 'new',
        detail: `${page.collection} · ${page.parentPath}`,
      });
    } else if (existing.bodyMarkdown === page.bodyMarkdown) {
      items.push({
        id: existing.id,
        entityType: 'knowledge',
        title: page.title,
        classification: 'unchanged',
        detail: 'Matches stored Notion snapshot',
      });
    } else if (existing.ownerNotes) {
      items.push({
        id: existing.id,
        entityType: 'knowledge',
        title: page.title,
        classification: 'conflict',
        detail: 'Source body differs; owner notes will be preserved on update',
      });
    } else {
      items.push({
        id: existing.id,
        entityType: 'knowledge',
        title: page.title,
        classification: 'update',
        detail: 'Will refresh Notion snapshot',
      });
    }
  }

  for (const att of bundle.attachments) {
    const exists = current.attachments.some((a) => a.id === att.id);
    items.push({
      id: att.id,
      entityType: 'attachment',
      title: att.name,
      classification: exists ? 'unchanged' : 'new',
      detail: att.mime === 'text/html' ? 'Static architecture diagram (no script execution)' : 'Decoded PNG image',
    });
  }

  const seenCanonical = new Set(
    current.resources
      .map((r) => (r.url ? r.canonicalUrlKey ?? normalizeCanonicalUrl(r.url) : null))
      .filter((x): x is string => Boolean(x))
  );

  const allUrls = [
    ...buildOwnerProvidedResources('').map((r) => ({ url: r.url ?? '', label: r.title })),
    ...bundle.pages.flatMap((p) => p.externalUrls),
  ];
  const localSeen = new Set<string>();
  for (const ref of allUrls) {
    if (!ref.url) continue;
    const key = normalizeCanonicalUrl(ref.url);
    if (localSeen.has(key)) continue;
    localSeen.add(key);
    items.push({
      id: key,
      entityType: 'resource',
      title: ref.label || ref.url,
      classification: seenCanonical.has(key) ? 'unchanged' : 'new',
      detail: seenCanonical.has(key) ? 'Deduplicated — will merge source link' : key,
    });
  }

  if (includeSeedProjects) {
    for (const proj of buildPhase4DraftProjects('')) {
      const exists = current.projects.some((p) => p.id === proj.id);
      items.push({
        id: proj.id,
        entityType: 'project',
        title: proj.title,
        classification: exists ? 'unchanged' : 'new',
        detail: `Private ${proj.projectKind} draft`,
      });
    }
  }

  if (includeOptionalApps) {
    for (const app of buildPhase4Apps('')) {
      const exists = current.applications.some((a) => a.id === app.id);
      items.push({
        id: app.id,
        entityType: 'application',
        title: app.title,
        classification: exists ? 'unchanged' : 'new',
        detail: `${app.developmentStatus} · private draft`,
      });
    }
  }

  const counts = {
    new: items.filter((i) => i.classification === 'new').length,
    update: items.filter((i) => i.classification === 'update').length,
    unchanged: items.filter((i) => i.classification === 'unchanged').length,
    conflict: items.filter((i) => i.classification === 'conflict').length,
    pages: bundle.pages.length,
    attachments: bundle.attachments.length,
  };

  return { items, counts, bundle };
}

/**
 * Idempotent Phase 4 import by stable `notion:<page-id>`, canonical URL, and entity ID.
 * - Never overwrites existing Phase 3 skills/tools/workflows or owner annotations (`ownerNotes`).
 * - Stores a clean pre-import snapshot for one-click rollback.
 * - Logs ONE grouped batch Activity entry with counts/conflicts/errors.
 */
export function applyPhase4Import(
  current: WorkspaceStoreState,
  bundle: ParsedPhase4Bundle,
  options: {
    label?: string;
    includeSeedProjects?: boolean;
    includeOptionalApps?: boolean;
  } = {}
): { next: WorkspaceStoreState; report: ImportBatchReport } {
  const nowIso = new Date().toISOString();
  const includeSeedProjects = options.includeSeedProjects ?? true;
  const includeOptionalApps = options.includeOptionalApps ?? true;

  // Store lightweight rollback snapshot without recursive previousSnapshot
  const rollbackCopy: WorkspaceStoreState = { ...current, previousSnapshot: undefined };
  const previousSnapshot = JSON.stringify(rollbackCopy);

  let sourcePagesAdded = 0;
  let sourcePagesUpdated = 0;
  let sourcePagesSkipped = 0;
  let attachmentsImported = 0;
  let resourcesAdded = 0;
  let resourcesLinked = 0;
  let projectsAdded = 0;
  let appsAdded = 0;
  const conflicts: string[] = [];
  const errors: string[] = [];

  // 1. Attachments (private)
  const attachments = [...current.attachments];
  for (const rawAtt of bundle.attachments) {
    const existingIdx = attachments.findIndex((a) => a.id === rawAtt.id);
    const record: WorkspaceAttachment = {
      ...rawAtt,
      visibility: 'private',
      createdAt: existingIdx >= 0 ? attachments[existingIdx].createdAt : nowIso,
    };
    if (existingIdx >= 0) {
      attachments[existingIdx] = record;
    } else {
      attachments.push(record);
      attachmentsImported++;
    }
  }

  // 2. Build page ID -> knowledge record ID lookup for exact parent/child linking
  const pageUrlToId = new Map<string, string>();
  const pageIdToKnowledgeId = new Map<string, string>();
  for (const page of bundle.pages) {
    const kId = `knowledge-${page.sourcePageId}`;
    pageIdToKnowledgeId.set(page.pageId.toLowerCase(), kId);
    if (page.sourceUrl) {
      pageUrlToId.set(normalizeCanonicalUrl(page.sourceUrl), page.pageId.toLowerCase());
    }
  }

  // Find root collection IDs by title match
  const rootCollectionMap = new Map<string, string>();
  for (const page of bundle.pages) {
    if (page.parentPath === '(root collection)') {
      rootCollectionMap.set(page.title.trim(), `knowledge-${page.sourcePageId}`);
    }
  }

  // 3. Upsert Knowledge pages (preserving ownerNotes & existing Phase 3 linked-skill records!)
  const knowledge = [...current.knowledge];
  for (const page of bundle.pages) {
    const kId = `knowledge-${page.sourcePageId}`;
    const childIds = page.childPageUrls
      .map((u) => {
        const pid = extractNotionPageIdFromUrl(u);
        return pid ? pageIdToKnowledgeId.get(pid) : undefined;
      })
      .filter((x): x is string => Boolean(x));

    // Parent ID derived from childIds inverse or parentPath leaf
    let parentId: string | undefined;
    for (const candidate of bundle.pages) {
      if (
        candidate.childPageUrls.some(
          (u) => extractNotionPageIdFromUrl(u) === page.pageId.toLowerCase()
        )
      ) {
        parentId = `knowledge-${candidate.sourcePageId}`;
        break;
      }
    }

    const attachmentIds = bundle.attachments
      .filter((a) => a.sourcePageId === page.sourcePageId)
      .map((a) => a.id);

    const promptItems = extractPromptBlocks(page);
    const kind = classifyKnowledgeKind(page);
    const firstSentence =
      page.bodyMarkdown
        .replace(/<[^>]+>/g, ' ')
        .replace(/[#>*_`|-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180) || `${page.collection} source record.`;

    const existingIdx = knowledge.findIndex(
      (k) => k.sourcePageId === page.sourcePageId || k.id === kId
    );
    const nextTags = Array.from(
      new Set([
        page.collection.replace(/^\d+\.\s*/, ''),
        kind === 'prompt'
          ? 'Prompts'
          : kind === 'specification'
          ? 'Specification'
          : kind === 'guideline'
          ? 'Guidelines'
          : kind === 'collection'
          ? 'Collection'
          : 'Notes',
        'Notion Source',
      ])
    );

    if (existingIdx >= 0) {
      const prev = knowledge[existingIdx];
      if (prev.bodyMarkdown === page.bodyMarkdown && prev.childIds?.length === childIds.length) {
        sourcePagesSkipped++;
      } else {
        if (prev.ownerNotes) {
          conflicts.push(`Updated source snapshot for “${page.title}” while preserving owner notes.`);
        }
        knowledge[existingIdx] = {
          ...prev,
          title: page.title,
          summary: prev.summary || firstSentence,
          category: page.collection,
          knowledgeKind: kind,
          conceptType: kind,
          collectionId: rootCollectionMap.get(page.collection),
          parentId,
          parentPath: page.parentPath,
          sourcePageId: page.sourcePageId,
          sourceUrl: page.sourceUrl,
          bodyMarkdown: page.bodyMarkdown,
          childIds,
          attachmentIds,
          promptItems: promptItems.length > 0 ? promptItems : prev.promptItems,
          updatedAt: nowIso,
          version: prev.version + 1,
        };
        sourcePagesUpdated++;
      }
    } else {
      const rec: KnowledgeBridgeEntity = {
        id: kId,
        slug: slugifyText(page.title),
        entityType: 'knowledge',
        title: page.title,
        summary: firstSentence,
        category: page.collection,
        conceptType: kind,
        knowledgeKind: kind,
        collectionId: rootCollectionMap.get(page.collection),
        parentId,
        parentPath: page.parentPath,
        sourcePageId: page.sourcePageId,
        sourceUrl: page.sourceUrl,
        bodyMarkdown: page.bodyMarkdown,
        ownerNotes: '',
        childIds,
        attachmentIds,
        promptItems: promptItems.length > 0 ? promptItems : undefined,
        tags: nextTags,
        sourceIds: [],
        relatedIds:
          page.title.toLowerCase().includes('master specification')
            ? ['design-system-master-library']
            : undefined,
        status: 'draft',
        visibility: 'private',
        createdAt: nowIso,
        updatedAt: nowIso,
        version: 1,
      };
      knowledge.push(rec);
      sourcePagesAdded++;
    }
  }

  // 4. Deduplicated canonical Resources (preserving meaningful query params & all sourceIds!)
  const resources = [...current.resources];
  const upsertResource = (candidate: {
    id?: string;
    title: string;
    url: string;
    category?: ResourceCategory;
    resourceType?: ResourceEntity['resourceType'];
    context?: string;
    accessNote?: string;
    sourceId?: string;
    tags?: string[];
  }): string => {
    const key = normalizeCanonicalUrl(candidate.url);
    const existingIdx = resources.findIndex(
      (r) =>
        (candidate.id && r.id === candidate.id) ||
        (r.url && (r.canonicalUrlKey ?? normalizeCanonicalUrl(r.url)) === key)
    );
    if (existingIdx >= 0) {
      const prev = resources[existingIdx];
      const mergedSources = candidate.sourceId
        ? Array.from(new Set([...prev.sourceIds, candidate.sourceId]))
        : prev.sourceIds;
      if (mergedSources.length !== prev.sourceIds.length) {
        resources[existingIdx] = { ...prev, sourceIds: mergedSources, canonicalUrlKey: key };
        resourcesLinked++;
      }
      return prev.id;
    }

    const res: ResourceEntity = {
      id: candidate.id ?? `res-${slugifyText(candidate.title).slice(0, 32)}-${resources.length + 1}`,
      slug: slugifyText(candidate.title),
      entityType: 'resource',
      title: candidate.title,
      summary: candidate.context ?? 'Canonical external reference extracted from Notion source.',
      context: candidate.context,
      resourceType: candidate.resourceType ?? (candidate.url.includes('notion.com') ? 'notion' : 'reference'),
      category: candidate.category ?? guessResourceCategory(candidate.url, candidate.title),
      url: candidate.url,
      canonicalUrlKey: key,
      accessStatus: candidate.url.includes('notion.com') ? 'private' : 'untested',
      accessNote:
        candidate.accessNote ??
        (candidate.url.includes('notion.com')
          ? 'Private Notion provenance link; requires owner access.'
          : 'Untested external link; availability not verified during import.'),
      evidenceStatus: 'source-provided',
      tags: candidate.tags ?? [candidate.category ?? guessResourceCategory(candidate.url, candidate.title)],
      sourceIds: candidate.sourceId ? [candidate.sourceId] : [],
      status: 'draft',
      visibility: 'private',
      createdAt: nowIso,
      updatedAt: nowIso,
      version: 1,
    };
    resources.push(res);
    resourcesAdded++;
    return res.id;
  };

  // Owner-provided extra references first so stable IDs attach cleanly
  for (const ownerRes of buildOwnerProvidedResources(nowIso)) {
    if (ownerRes.url) {
      upsertResource({
        id: ownerRes.id,
        title: ownerRes.title,
        url: ownerRes.url,
        category: ownerRes.category,
        resourceType: ownerRes.resourceType,
        context: ownerRes.context,
        accessNote: ownerRes.accessNote,
        tags: ownerRes.tags,
      });
    }
  }

  // Extract Notion page provenance links & every external URL from every page snapshot
  for (const page of bundle.pages) {
    const kId = `knowledge-${page.sourcePageId}`;
    const kIdx = knowledge.findIndex((k) => k.id === kId);
    const linkedResIds: string[] = [];

    if (page.sourceUrl) {
      linkedResIds.push(
        upsertResource({
          title: `${page.title} (Notion source)`,
          url: page.sourceUrl,
          category: page.collection.includes('AI') ? 'AI/Automation' : 'UX',
          resourceType: 'notion',
          context: `Private provenance source for “${page.title}” (${page.parentPath}).`,
          sourceId: kId,
          tags: ['Notion Source', 'Provenance'],
        })
      );
    }

    for (const ext of page.externalUrls) {
      const cat = guessResourceCategory(ext.url, ext.label);
      linkedResIds.push(
        upsertResource({
          title: ext.label.length > 90 ? `${ext.label.slice(0, 87)}…` : ext.label,
          url: ext.url,
          category: cat,
          context: `Referenced inside “${page.title}”.`,
          sourceId: kId,
          tags: [cat, 'From Notion'],
        })
      );
    }

    if (kIdx >= 0) {
      knowledge[kIdx] = {
        ...knowledge[kIdx],
        sourceIds: Array.from(new Set([...knowledge[kIdx].sourceIds, ...linkedResIds])),
      };
    }
  }

  // 5. Projects (private drafts only)
  const projects = [...current.projects];
  if (includeSeedProjects) {
    for (const proj of buildPhase4DraftProjects(nowIso)) {
      if (!projects.some((p) => p.id === proj.id || p.slug === proj.slug)) {
        projects.push(proj);
        projectsAdded++;
      }
    }
  }

  // 6. Optional owner-built AI Studio prototypes
  const applications = [...current.applications];
  if (includeOptionalApps) {
    for (const app of buildPhase4Apps(nowIso)) {
      if (!applications.some((a) => a.id === app.id || a.slug === app.slug)) {
        applications.push(app);
        appsAdded++;
      }
    }
  }

  // 7. Cross-link Knowledge prompts/guidelines into existing Agentic AI workflow & skill non-destructively
  const batchId = `batch-phase4-${Date.now()}`;
  const report: ImportBatchReport = {
    id: batchId,
    label: options.label ?? 'Phase 4 Notion Knowledge & Portfolio Import',
    timestamp: nowIso,
    sourcePagesTotal: bundle.pages.length,
    sourcePagesAdded,
    sourcePagesUpdated,
    sourcePagesSkipped,
    attachmentsImported,
    resourcesAdded,
    resourcesLinked,
    projectsAdded,
    appsAdded,
    conflicts,
    errors,
    externalTargetsNotFetched: bundle.externalTargetsNotFetched,
  };

  const activityLog = [
    {
      id: `act-${batchId}`,
      entityType: 'import' as const,
      entityId: batchId,
      entityTitle: report.label,
      action: 'imported' as const,
      description: `${sourcePagesAdded} new / ${sourcePagesUpdated} updated / ${sourcePagesSkipped} unchanged Notion pages · ${attachmentsImported} attachments · ${resourcesAdded} resources · ${projectsAdded} draft projects · ${appsAdded} studio prototypes.`,
      timestamp: nowIso,
      visibility: 'private' as const,
      batchId,
      batchReport: report,
    },
    ...current.activityLog,
  ];

  const next: WorkspaceStoreState = {
    ...current,
    schemaVersion: 2,
    importedCollectionIds: Array.from(
      new Set([...current.importedCollectionIds, PHASE_4_COLLECTION_ID])
    ),
    knowledge,
    attachments,
    resources,
    projects,
    applications,
    importHistory: [report, ...current.importHistory].slice(0, 20),
    previousSnapshot,
    activityLog,
  };

  return { next, report };
}

export function rollbackLastImport(current: WorkspaceStoreState): WorkspaceStoreState | null {
  if (!current.previousSnapshot) return null;
  try {
    const parsed = JSON.parse(current.previousSnapshot) as WorkspaceStoreState;
    const nowIso = new Date().toISOString();
    return {
      ...parsed,
      schemaVersion: 2,
      previousSnapshot: undefined,
      activityLog: [
        {
          id: `act-rollback-${Date.now()}`,
          entityType: 'import',
          entityId: 'rollback',
          entityTitle: 'Import rolled back',
          action: 'rollback',
          description: 'Restored workspace state captured immediately prior to the latest import batch.',
          timestamp: nowIso,
          visibility: 'private',
        },
        ...(parsed.activityLog ?? []),
      ],
    };
  } catch {
    return null;
  }
}
