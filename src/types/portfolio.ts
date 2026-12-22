import type { AccentPresetId, AppearanceMode } from './designOs';
import type {
  ApplicationDevStatus,
  ApplicationType,
  OwnerContribution,
  ProjectKind,
  ResourceCategory,
  ResourceType,
  WorkflowStep,
} from './phase3';

export interface PortfolioSocialLink {
  id: string;
  label: string;
  url: string;
}

export interface PortfolioSectionFlags {
  projects: boolean;
  aiStudio: boolean;
  designSystems: boolean;
  workflows: boolean;
  skills: boolean;
  knowledge: boolean;
  resources: boolean;
}

export interface PortfolioSiteSettings {
  displayName: string;
  role: string;
  headline: string;
  bio: string;
  location: string;
  availability: string;
  contactEmail: string;
  customDomainNote: string;
  socialLinks: PortfolioSocialLink[];
  sections: PortfolioSectionFlags;
  /** Optional explicit allowlist overrides (when enabled, controls exact published item IDs) */
  selectedProjectIds: string[];
  selectedAppIds: string[];
  selectedSystemIds: string[];
  selectedWorkflowIds: string[];
  selectedSkillIds: string[];
  selectedToolIds: string[];
  selectedKnowledgeIds: string[];
  selectedResourceIds: string[];
  hasCustomizedSelection: boolean;
}

export interface PublishedProjectItem {
  id: string;
  title: string;
  summary: string;
  category: string;
  projectKind: ProjectKind;
  platforms: string[];
  role: string | null;
  clientAlias?: string;
  workDate?: string;
  tags: string[];
  problem: string;
  goals: string[];
  constraints: string[];
  decisions: string[];
  solutionSummary: string;
  outcomes: string;
  learnings: string[];
  links: { label: string; url: string }[];
  coverImageUrl?: string;
  coverImageAlt?: string;
  toolNames: string[];
  skillNames: string[];
}

export interface PublishedAppItem {
  id: string;
  title: string;
  summary: string;
  description: string;
  applicationType: ApplicationType;
  developmentStatus: ApplicationDevStatus;
  contribution: OwnerContribution;
  capabilities: string[];
  technologies: string[];
  platforms: string[];
  liveUrl?: string;
  repoUrl?: string;
  mediaUrl?: string;
  mediaAlt?: string;
}

export interface PublishedDesignSystemItem {
  id: string;
  name: string;
  client: string;
  productType: string;
  summary: string;
  platforms: string[];
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  componentCount: number;
  tokenCount: number;
  versionNumber: string;
  updatedAt: string;
}

export interface PublishedWorkflowItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  goal: string;
  outcome: string;
  steps: WorkflowStep[];
  toolNames: string[];
}

export interface PublishedSkillItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  experience: string;
  competencies: string[];
  portfolioSummary: string;
}

export interface PublishedToolItem {
  id: string;
  title: string;
  provider: string;
  category: string;
  summary: string;
  referenceUrl?: string;
}

export interface PublishedKnowledgeItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  bodyMarkdown: string;
  tags: string[];
  sourceEditDate?: string;
}

export interface PublishedResourceItem {
  id: string;
  title: string;
  summary: string;
  category?: ResourceCategory;
  resourceType: ResourceType;
  url?: string;
}

export interface PublishedPortfolioPayload {
  profile: {
    displayName: string;
    role: string;
    headline: string;
    bio: string;
    location: string;
    availability: string;
    contactEmail: string;
    avatarUrl?: string;
    customDomainNote?: string;
    socialLinks: PortfolioSocialLink[];
  };
  sections: PortfolioSectionFlags;
  projects: PublishedProjectItem[];
  apps: PublishedAppItem[];
  designSystems: PublishedDesignSystemItem[];
  workflows: PublishedWorkflowItem[];
  skills: PublishedSkillItem[];
  tools: PublishedToolItem[];
  knowledge: PublishedKnowledgeItem[];
  resources: PublishedResourceItem[];
  stats: {
    projects: number;
    apps: number;
    designSystems: number;
    workflows: number;
    skills: number;
    tools: number;
    knowledge: number;
    resources: number;
  };
}

export interface PublishedPortfolioRecord {
  id: 'live';
  version: number;
  ownerUid: string;
  ownerName: string;
  ownerRole: string;
  headline: string;
  accent: AccentPresetId;
  defaultTheme: AppearanceMode;
  contentHash: string;
  payload: PublishedPortfolioPayload;
  publishedAtIso: string;
}
