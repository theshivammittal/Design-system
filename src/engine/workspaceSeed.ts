import type {
  KnowledgeBridgeEntity,
  ResourceEntity,
  SkillEntity,
  ToolEntity,
  WorkflowEntity,
  WorkspaceStoreState,
} from '../types/phase3';

export const COLLECTION_01_ID = 'knowledge-collection-01';

export const SOURCE_01_NOTION_URL =
  'https://app.notion.com/p/My-Skills-Practical-AI-Experience-43ae9c33e4f48189a3cdc9dc30a19387?source=copy_link';

export function buildCollection01Seed(nowIso: string): {
  resource: ResourceEntity;
  tool: ToolEntity;
  skill: SkillEntity;
  workflow: WorkflowEntity;
  knowledge: KnowledgeBridgeEntity;
} {
  const resource: ResourceEntity = {
    id: 'source-practical-ai-experience-01',
    slug: 'practical-ai-experience-collection-01',
    entityType: 'resource',
    title: 'My Skills & Practical AI Experience — Knowledge Collection 01',
    summary:
      'Owner-supplied source document recording practical experience using ChatGPT as a browser-based execution agent for a LinkedIn profile audit.',
    resourceType: 'document',
    documentName: 'Design_OS_Practical_AI_Experience.docx',
    sourceDate: '2026-12-22',
    url: SOURCE_01_NOTION_URL,
    accessNote: 'Owner only unless explicitly approved. External Notion access may require permission.',
    evidenceStatus: 'source-provided',
    notes:
      'Source link supplied by the owner; link availability and contents were not independently verified during import. Does not contain screenshots, metrics, or standalone app proof.',
    tags: ['Knowledge Collection 01', 'AI & Automation', 'Source Document', 'Notion'],
    sourceIds: [],
    status: 'draft',
    visibility: 'private',
    createdAt: nowIso,
    updatedAt: nowIso,
    version: 1,
  };

  const tool: ToolEntity = {
    id: 'tool-chatgpt',
    slug: 'chatgpt',
    entityType: 'tool',
    title: 'ChatGPT',
    provider: 'OpenAI',
    summary:
      'AI assistant used in documented practical work for guided browser-based interface auditing and execution.',
    category: 'AI & Automation',
    skillIds: ['skill-agentic-ai-workflow-automation'],
    workflowIds: ['workflow-agentic-profile-audit'],
    appIds: [],
    sourceIds: ['source-practical-ai-experience-01'],
    evidenceStatus: 'self-documented',
    evidenceNotes:
      'Use case derived from linked self-documented skill records. No independent verification or official link added yet.',
    tags: ['AI Assistant', 'Browser Execution', 'OpenAI'],
    status: 'draft',
    visibility: 'private',
    createdAt: nowIso,
    updatedAt: nowIso,
    version: 1,
  };

  const skill: SkillEntity = {
    id: 'skill-agentic-ai-workflow-automation',
    slug: 'agentic-ai-workflow-automation',
    entityType: 'skill',
    title: 'Agentic AI Workflow Automation',
    shortTitle: 'Agentic AI',
    category: 'AI & Automation',
    summary:
      'Applied ChatGPT as a browser-based execution agent to audit and refine a professional LinkedIn profile against a resume, using explicit task constraints and human oversight.',
    toolIds: ['tool-chatgpt'],
    experience:
      'I used ChatGPT as a browser-based execution agent to audit my LinkedIn profile against my resume, prioritize relevant skills and reorganize Featured content without losing existing information. I defined the task and constraints, reviewed the executed changes and left unverified employment dates unchanged to protect accuracy.',
    competencies: [
      'Task delegation',
      'Structured instructions',
      'AI-assisted browser execution',
      'Content auditing',
      'Prioritization',
      'Human review',
      'Factual verification',
    ],
    context: 'Professional profile management',
    portfolioSummary:
      'Applied agentic AI to audit and refine a professional profile, guiding browser-based execution with explicit constraints and human oversight.',
    workflowIds: ['workflow-agentic-profile-audit'],
    evidenceStatus: 'self-documented',
    evidenceNotes:
      'Based on the owner’s written account in Knowledge Collection 01. Independent validation, before/after screenshots, and measurable outcomes were not provided. No claim of autonomous production automation, standalone agent development, quantified productivity improvement, or verified changes to employment dates is supported.',
    tags: [
      'Agentic AI',
      'Automation',
      'ChatGPT',
      'Browser Execution',
      'LinkedIn',
      'Profile Audit',
      'Human Oversight',
      'Verification',
    ],
    sourceIds: ['source-practical-ai-experience-01'],
    status: 'draft',
    visibility: 'private',
    createdAt: nowIso,
    updatedAt: nowIso,
    version: 1,
  };

  const workflow: WorkflowEntity = {
    id: 'workflow-agentic-profile-audit',
    slug: 'agentic-ai-profile-audit',
    entityType: 'workflow',
    title: 'Agentic AI Profile Audit',
    category: 'AI & Automation',
    processType: 'documented-process',
    summary:
      'Audit and refine a professional profile against a reference resume while preserving existing information and unverified facts.',
    goal:
      'Audit and refine a professional profile against a reference resume while preserving existing information and unverified facts.',
    inputSummary: 'Reference resume, target profile (LinkedIn), defined goals, allowed changes, and constraints.',
    constraints:
      'Preserve existing information, avoid modifying unverified employment dates, and require human verification before accepting changes.',
    outcome:
      'Reviewed profile content and documented reusable learning. No numerical outcome or independently verified result is claimed.',
    steps: [
      {
        id: 'step-1',
        label: 'Define goal',
        description: 'Specify the desired result, target interface, and permitted changes.',
      },
      {
        id: 'step-2',
        label: 'Provide references',
        description: 'Use the resume as the comparison source for the LinkedIn audit.',
      },
      {
        id: 'step-3',
        label: 'Set boundaries',
        description: 'Preserve existing information and avoid modifying unverified dates.',
      },
      {
        id: 'step-4',
        label: 'Delegate execution',
        description: 'Have AI identify discrepancies, prioritize skills, and reorganize Featured content.',
      },
      {
        id: 'step-5',
        label: 'Review and verify',
        description: 'Check changes against the reference and retain uncertain information until verified.',
      },
      {
        id: 'step-6',
        label: 'Record learning',
        description: 'Capture demonstrated skill, task, approach, and evidence for reuse.',
      },
    ],
    checklist: [
      'Goal and permitted actions clearly defined.',
      'Reference material accurate and relevant.',
      'No unnecessary deletion or unauthorized publication.',
      'Unverified facts preserved and flagged.',
      'Review actual output before accepting.',
      'Save evidence and lessons with appropriate visibility.',
    ],
    toolIds: ['tool-chatgpt'],
    skillIds: ['skill-agentic-ai-workflow-automation'],
    sourceIds: ['source-practical-ai-experience-01'],
    evidenceStatus: 'self-documented',
    evidenceNotes:
      'Reusable six-step process derived from documented experience—not a newly built automation product. Checklist items are recommended guidelines, not historical verbatim prompts.',
    tags: ['AI & Automation', 'Profile Audit', 'Human Oversight', 'ChatGPT', 'LinkedIn'],
    status: 'draft',
    visibility: 'private',
    createdAt: nowIso,
    updatedAt: nowIso,
    version: 1,
  };

  const knowledge: KnowledgeBridgeEntity = {
    id: 'knowledge-agentic-ai-collection-01',
    slug: 'agentic-ai-workflow-automation-note',
    entityType: 'knowledge',
    title: 'Agentic AI Workflow Automation',
    summary: 'Linked Knowledge view reading directly from the canonical Agentic AI skill record.',
    category: 'AI & Automation',
    conceptType: 'linked-skill',
    linkedEntityType: 'skill',
    linkedEntityId: 'skill-agentic-ai-workflow-automation',
    notes:
      'This entry dynamically reflects the canonical skill and its six-step workflow without duplicating narrative content.',
    tags: ['AI & Automation', 'Agentic AI', 'Knowledge Collection 01'],
    sourceIds: ['source-practical-ai-experience-01'],
    status: 'draft',
    visibility: 'private',
    createdAt: nowIso,
    updatedAt: nowIso,
    version: 1,
  };

  return { resource, tool, skill, workflow, knowledge };
}

/**
 * Idempotent upsert for Knowledge Collection 01.
 * - Never overwrites existing user edits.
 * - Checks stable ID, canonical slug, and semantic duplicate tool name ("ChatGPT").
 * - Yields zero fabricated AI Studio applications.
 */
export function applyCollection01SeedIdempotent(state: WorkspaceStoreState): {
  next: WorkspaceStoreState;
  changed: boolean;
} {
  if (state.importedCollectionIds.includes(COLLECTION_01_ID)) {
    return { next: state, changed: false };
  }

  const nowIso = new Date().toISOString();
  const seed = buildCollection01Seed(nowIso);
  let changed = false;

  const resources = [...state.resources];
  if (!resources.some((r) => r.id === seed.resource.id || r.slug === seed.resource.slug)) {
    resources.push(seed.resource);
    changed = true;
  }

  const tools = [...state.tools];
  const existingTool = tools.find(
    (t) =>
      t.id === seed.tool.id ||
      t.slug === seed.tool.slug ||
      t.title.trim().toLowerCase() === seed.tool.title.toLowerCase()
  );
  const canonicalToolId = existingTool ? existingTool.id : seed.tool.id;
  if (!existingTool) {
    tools.push(seed.tool);
    changed = true;
  } else {
    // Link new skill/workflow IDs non-destructively if missing
    const mergedSkillIds = Array.from(new Set([...existingTool.skillIds, seed.skill.id]));
    const mergedWorkflowIds = Array.from(new Set([...existingTool.workflowIds, seed.workflow.id]));
    const mergedSourceIds = Array.from(new Set([...existingTool.sourceIds, seed.resource.id]));
    if (
      mergedSkillIds.length !== existingTool.skillIds.length ||
      mergedWorkflowIds.length !== existingTool.workflowIds.length ||
      mergedSourceIds.length !== existingTool.sourceIds.length
    ) {
      const idx = tools.findIndex((t) => t.id === existingTool.id);
      tools[idx] = {
        ...existingTool,
        skillIds: mergedSkillIds,
        workflowIds: mergedWorkflowIds,
        sourceIds: mergedSourceIds,
      };
      changed = true;
    }
  }

  const skills = [...state.skills];
  if (!skills.some((s) => s.id === seed.skill.id || s.slug === seed.skill.slug)) {
    skills.push({ ...seed.skill, toolIds: [canonicalToolId] });
    changed = true;
  }

  const workflows = [...state.workflows];
  if (!workflows.some((w) => w.id === seed.workflow.id || w.slug === seed.workflow.slug)) {
    workflows.push({ ...seed.workflow, toolIds: [canonicalToolId] });
    changed = true;
  }

  const knowledge = [...state.knowledge];
  if (!knowledge.some((k) => k.id === seed.knowledge.id || k.slug === seed.knowledge.slug)) {
    knowledge.push(seed.knowledge);
    changed = true;
  }

  const activityLog = [...state.activityLog];
  if (changed) {
    activityLog.unshift({
      id: `act-import-collection-01`,
      entityType: 'resource',
      entityId: seed.resource.id,
      entityTitle: 'Knowledge Collection 01',
      action: 'imported',
      description:
        'Imported 1 skill, 1 linked tool (ChatGPT), 1 six-step workflow, 1 linked Knowledge entry, and 1 source record as private drafts. Zero standalone AI apps were seeded.',
      timestamp: nowIso,
      visibility: 'private',
    });
  }

  return {
    next: {
      ...state,
      importedCollectionIds: Array.from(new Set([...state.importedCollectionIds, COLLECTION_01_ID])),
      resources,
      tools,
      skills,
      workflows,
      knowledge,
      activityLog,
    },
    changed: true,
  };
}
