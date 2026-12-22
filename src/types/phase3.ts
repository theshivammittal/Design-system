export type VisibilityLevel = 'private' | 'employer' | 'public';

export type RecordStatus = 'draft' | 'active' | 'archived';

export type EvidenceStatus = 'self-documented' | 'source-provided' | 'unverified';

export type ApplicationType = 'application' | 'agent' | 'utility' | 'experiment';

export type ApplicationDevStatus = 'draft' | 'in-development' | 'prototype' | 'live' | 'archived';

export type OwnerContribution = 'created-by-me' | 'contributed-to' | 'experiment' | 'planned';

export type ResourceType = 'document' | 'notion' | 'repository' | 'reference' | 'file';

export type ResourceAccessStatus =
  | 'untested'
  | 'private'
  | 'requires-login'
  | 'broken'
  | 'available';

export type ResourceCategory =
  | 'Design Systems'
  | 'Figma'
  | 'Icons'
  | 'AI/Automation'
  | 'UX'
  | 'Articles/Docs'
  | 'GitHub'
  | 'Files';

export type KnowledgeKind =
  | 'collection'
  | 'guideline'
  | 'prompt'
  | 'specification'
  | 'note'
  | 'linked-skill'
  | 'linked-workflow';

export type ProjectKind = 'case-study' | 'concept';

export type Phase3EntityType =
  | 'tool'
  | 'skill'
  | 'workflow'
  | 'application'
  | 'knowledge'
  | 'resource'
  | 'project';

export interface BaseEntity {
  id: string;
  slug: string;
  entityType: Phase3EntityType;
  title: string;
  summary: string;
  tags: string[];
  status: RecordStatus;
  visibility: VisibilityLevel;
  sourceIds: string[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ToolEntity extends BaseEntity {
  entityType: 'tool';
  provider: string;
  category: string;
  referenceUrl?: string;
  skillIds: string[];
  workflowIds: string[];
  appIds: string[];
  evidenceStatus: EvidenceStatus;
  evidenceNotes: string;
}

export interface SkillEntity extends BaseEntity {
  entityType: 'skill';
  shortTitle?: string;
  category: string;
  toolIds: string[];
  experience: string;
  competencies: string[];
  context: string;
  portfolioSummary: string;
  workflowIds: string[];
  evidenceStatus: EvidenceStatus;
  evidenceNotes: string;
}

export interface WorkflowStep {
  id: string;
  label: string;
  description: string;
}

export interface WorkflowEntity extends BaseEntity {
  entityType: 'workflow';
  category: string;
  processType: 'documented-process' | 'integration';
  goal: string;
  inputSummary: string;
  constraints: string;
  outcome: string;
  steps: WorkflowStep[];
  checklist: string[];
  reviewGates?: string[];
  limitations?: string;
  toolIds: string[];
  skillIds: string[];
  evidenceStatus: EvidenceStatus;
  evidenceNotes: string;
}

export interface ApplicationEntity extends BaseEntity {
  entityType: 'application';
  applicationType: ApplicationType;
  developmentStatus: ApplicationDevStatus;
  contribution: OwnerContribution;
  description: string;
  capabilities: string[];
  technologies: string[];
  platforms: string[];
  liveUrl?: string;
  repoUrl?: string;
  mediaUrl?: string;
  mediaAlt?: string;
  accessNote?: string;
  limitations?: string;
  notes?: string;
  toolIds: string[];
  skillIds: string[];
  workflowIds: string[];
}

export interface PromptBlockItem {
  id: string;
  title: string;
  purpose: string;
  category: string;
  text: string;
  ownerVersion?: string;
}

export interface KnowledgeBridgeEntity extends BaseEntity {
  entityType: 'knowledge';
  category: string;
  conceptType: 'linked-skill' | 'linked-workflow' | 'note' | 'collection' | 'guideline' | 'prompt' | 'specification';
  knowledgeKind?: KnowledgeKind;
  collectionId?: string;
  parentId?: string;
  parentPath?: string;
  sourcePageId?: string;
  sourceUrl?: string;
  bodyMarkdown?: string;
  ownerNotes?: string;
  childIds?: string[];
  attachmentIds?: string[];
  promptItems?: PromptBlockItem[];
  linkedEntityType?: 'skill' | 'workflow';
  linkedEntityId?: string;
  notes?: string;
  relatedIds?: string[];
  sourceEditDate?: string;
}

export interface ResourceEntity extends BaseEntity {
  entityType: 'resource';
  resourceType: ResourceType;
  category?: ResourceCategory;
  context?: string;
  documentName?: string;
  sourceDate?: string;
  url?: string;
  canonicalUrlKey?: string;
  accessStatus?: ResourceAccessStatus;
  accessNote: string;
  evidenceStatus: EvidenceStatus;
  notes?: string;
  relatedIds?: string[];
}

export interface ProjectArtifact {
  id: string;
  title: string;
  alt: string;
  caption: string;
  state: 'draft' | 'approved' | 'anonymized' | 'placeholder';
  dataUrl?: string;
  url?: string;
}

export interface PortfolioProjectEntity extends BaseEntity {
  entityType: 'project';
  projectKind: ProjectKind;
  category: string;
  platforms: string[];
  role: string | null;
  clientAlias?: string;
  problem: string;
  goals: string[];
  constraints: string[];
  decisions: string[];
  solutionSummary: string;
  evidenceSlots: string[];
  artifacts: ProjectArtifact[];
  outcomes: string;
  evidenceStatus: EvidenceStatus;
  evidenceNotes: string;
  learnings: string[];
  links: { label: string; url: string; private?: boolean }[];
  toolIds: string[];
  skillIds: string[];
  workflowIds: string[];
  knowledgeIds: string[];
  caseStudyStatus: 'draft' | 'in-review' | 'approved' | 'archived';
  workDate?: string;
  sourceEditDate?: string;
}

export interface ArchitectureNode {
  num: string;
  title: string;
  detail: string;
  isEnd?: boolean;
}

export interface WorkspaceAttachment {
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
  visibility: VisibilityLevel;
  createdAt: string;
}

export interface ImportBatchReport {
  id: string;
  label: string;
  timestamp: string;
  sourcePagesTotal: number;
  sourcePagesAdded: number;
  sourcePagesUpdated: number;
  sourcePagesSkipped: number;
  attachmentsImported: number;
  resourcesAdded: number;
  resourcesLinked: number;
  projectsAdded: number;
  appsAdded: number;
  conflicts: string[];
  errors: string[];
  externalTargetsNotFetched: string[];
}

export type ActivityAction =
  | 'imported'
  | 'created'
  | 'updated'
  | 'archived'
  | 'restored'
  | 'exported'
  | 'rollback';

export interface ActivityLogEntry {
  id: string;
  entityType: Phase3EntityType | 'import' | 'backup';
  entityId: string;
  entityTitle: string;
  action: ActivityAction;
  description: string;
  timestamp: string;
  visibility: VisibilityLevel;
  batchId?: string;
  batchReport?: ImportBatchReport;
}

export interface WorkspaceStoreState {
  schemaVersion: 1 | 2;
  importedCollectionIds: string[];
  tools: ToolEntity[];
  skills: SkillEntity[];
  workflows: WorkflowEntity[];
  applications: ApplicationEntity[];
  knowledge: KnowledgeBridgeEntity[];
  resources: ResourceEntity[];
  projects: PortfolioProjectEntity[];
  attachments: WorkspaceAttachment[];
  importHistory: ImportBatchReport[];
  previousSnapshot?: string;
  activityLog: ActivityLogEntry[];
}
