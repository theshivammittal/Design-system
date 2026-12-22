import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getAccentPreset, type AccentPresetId, type AppearanceMode, type DesignOsPreferences } from '../types/designOs';
import type {
  PortfolioSiteSettings,
  PublishedAppItem,
  PublishedDesignSystemItem,
  PublishedKnowledgeItem,
  PublishedPortfolioPayload,
  PublishedPortfolioRecord,
  PublishedProjectItem,
  PublishedResourceItem,
  PublishedSkillItem,
  PublishedToolItem,
  PublishedWorkflowItem,
} from '../types/portfolio';
import type { WorkspaceStoreState } from '../types/phase3';
import type { Project } from '../types/system';

const PORTFOLIO_SETTINGS_KEY = 'design_os_portfolio_site_v1';
const LAST_PUBLISHED_META_KEY = 'design_os_portfolio_last_pub_v1';
export const MAX_PAYLOAD_BYTES = 820000;
const MAX_INLINE_AVATAR_LEN = 65000;

export interface LocalLastPublishedMeta {
  version: number;
  contentHash: string;
  publishedAtIso: string;
}

export function sanitizeHttpUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeMediaUrl(raw?: string, allowSmallDataUrl = false): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('https://')) return trimmed;
  if (
    allowSmallDataUrl &&
    trimmed.length <= MAX_INLINE_AVATAR_LEN &&
    /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

function clamp(text: string | undefined | null, maxLen: number): string {
  return (text ?? '').trim().slice(0, maxLen);
}

export function getDefaultPortfolioSettings(preferences: DesignOsPreferences): PortfolioSiteSettings {
  return {
    displayName: preferences.ownerName || 'Shivam Mittal',
    role: preferences.ownerRole || 'Senior Product & Systems Designer',
    headline: 'Crafting scalable design systems, thoughtful interfaces, and AI-assisted workflows.',
    bio: 'A curated portfolio of product case studies, multi-platform design systems, interactive AI prototypes, and repeatable UX processes.',
    location: '',
    availability: 'Open to select opportunities',
    contactEmail: '',
    customDomainNote: '',
    socialLinks: [],
    sections: {
      projects: true,
      aiStudio: true,
      designSystems: true,
      workflows: true,
      skills: true,
      knowledge: false,
      resources: false,
    },
    selectedProjectIds: [],
    selectedAppIds: [],
    selectedSystemIds: [],
    selectedWorkflowIds: [],
    selectedSkillIds: [],
    selectedToolIds: [],
    selectedKnowledgeIds: [],
    selectedResourceIds: [],
    hasCustomizedSelection: false,
  };
}

export function loadPortfolioSettings(preferences: DesignOsPreferences): PortfolioSiteSettings {
  const defaults = getDefaultPortfolioSettings(preferences);
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PortfolioSiteSettings>;
    return {
      ...defaults,
      ...parsed,
      sections: {
        ...defaults.sections,
        ...(parsed.sections ?? {}),
      },
      socialLinks: Array.isArray(parsed.socialLinks) ? parsed.socialLinks : [],
      selectedProjectIds: Array.isArray(parsed.selectedProjectIds) ? parsed.selectedProjectIds : [],
      selectedAppIds: Array.isArray(parsed.selectedAppIds) ? parsed.selectedAppIds : [],
      selectedSystemIds: Array.isArray(parsed.selectedSystemIds) ? parsed.selectedSystemIds : [],
      selectedWorkflowIds: Array.isArray(parsed.selectedWorkflowIds) ? parsed.selectedWorkflowIds : [],
      selectedSkillIds: Array.isArray(parsed.selectedSkillIds) ? parsed.selectedSkillIds : [],
      selectedToolIds: Array.isArray(parsed.selectedToolIds) ? parsed.selectedToolIds : [],
      selectedKnowledgeIds: Array.isArray(parsed.selectedKnowledgeIds) ? parsed.selectedKnowledgeIds : [],
      selectedResourceIds: Array.isArray(parsed.selectedResourceIds) ? parsed.selectedResourceIds : [],
      hasCustomizedSelection: Boolean(parsed.hasCustomizedSelection),
    };
  } catch {
    return defaults;
  }
}

export function savePortfolioSettings(settings: PortfolioSiteSettings): void {
  try {
    window.localStorage.setItem(PORTFOLIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Non-fatal if storage quota is full
  }
}

export function loadLastPublishedMeta(): LocalLastPublishedMeta | null {
  try {
    const raw = window.localStorage.getItem(LAST_PUBLISHED_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalLastPublishedMeta;
    if (
      typeof parsed.version === 'number' &&
      typeof parsed.contentHash === 'string' &&
      typeof parsed.publishedAtIso === 'string'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastPublishedMeta(meta: LocalLastPublishedMeta | null): void {
  try {
    if (!meta) {
      window.localStorage.removeItem(LAST_PUBLISHED_META_KEY);
      return;
    }
    window.localStorage.setItem(LAST_PUBLISHED_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage failures
  }
}

/** Ensures first-time publish selection defaults safely: includes non-archived public/employer items first, or all non-archived items if none are marked public yet. */
export function resolveInitialSelections(
  workspace: WorkspaceStoreState,
  designSystems: Project[]
): Pick<
  PortfolioSiteSettings,
  | 'selectedProjectIds'
  | 'selectedAppIds'
  | 'selectedSystemIds'
  | 'selectedWorkflowIds'
  | 'selectedSkillIds'
  | 'selectedToolIds'
  | 'selectedKnowledgeIds'
  | 'selectedResourceIds'
> {
  const nonArchived = <T extends { status: string; visibility: string; id: string }>(list: T[]) => {
    const active = list.filter((item) => item.status !== 'archived');
    const explicitPublic = active.filter((item) => item.visibility === 'public');
    return (explicitPublic.length > 0 ? explicitPublic : active.filter((item) => item.visibility !== 'private')).map(
      (item) => item.id
    );
  };

  return {
    selectedProjectIds: nonArchived(workspace.projects),
    selectedAppIds: nonArchived(workspace.applications),
    selectedSystemIds: designSystems.filter((p) => !p.archived).map((p) => p.id),
    selectedWorkflowIds: nonArchived(workspace.workflows),
    selectedSkillIds: nonArchived(workspace.skills),
    selectedToolIds: nonArchived(workspace.tools),
    selectedKnowledgeIds: workspace.knowledge
      .filter((k) => k.status !== 'archived' && k.visibility === 'public')
      .map((k) => k.id),
    selectedResourceIds: workspace.resources
      .filter((r) => r.status !== 'archived' && r.visibility === 'public')
      .map((r) => r.id),
  };
}

/** Lightweight deterministic FNV-1a hex fingerprint for detecting unpublished edits */
export function computeContentHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function buildPublishedSnapshot(params: {
  settings: PortfolioSiteSettings;
  preferences: DesignOsPreferences;
  authPhotoUrl?: string;
  workspace: WorkspaceStoreState;
  designSystems: Project[];
}): {
  payload: PublishedPortfolioPayload;
  payloadJson: string;
  contentHash: string;
  byteSize: number;
  oversized: boolean;
} {
  const { settings, preferences, authPhotoUrl, workspace, designSystems } = params;
  const toolTitleById = new Map(workspace.tools.map((t) => [t.id, t.title]));
  const skillTitleById = new Map(workspace.skills.map((s) => [s.id, s.title]));

  const selection = settings.hasCustomizedSelection
    ? settings
    : { ...settings, ...resolveInitialSelections(workspace, designSystems) };

  const projectSet = new Set(selection.selectedProjectIds);
  const appSet = new Set(selection.selectedAppIds);
  const systemSet = new Set(selection.selectedSystemIds);
  const workflowSet = new Set(selection.selectedWorkflowIds);
  const skillSet = new Set(selection.selectedSkillIds);
  const toolSet = new Set(selection.selectedToolIds);
  const knowledgeSet = new Set(selection.selectedKnowledgeIds);
  const resourceSet = new Set(selection.selectedResourceIds);

  const projects: PublishedProjectItem[] = settings.sections.projects
    ? workspace.projects
        .filter((p) => p.status !== 'archived' && projectSet.has(p.id))
        .map((p) => {
          const coverArtifact = p.artifacts.find((a) => a.url || a.dataUrl);
          return {
            id: p.id,
            title: clamp(p.title, 160),
            summary: clamp(p.summary, 600),
            category: clamp(p.category, 80),
            projectKind: p.projectKind,
            platforms: p.platforms.slice(0, 8),
            role: p.role ? clamp(p.role, 120) : null,
            clientAlias: p.clientAlias ? clamp(p.clientAlias, 120) : undefined,
            workDate: p.workDate ? clamp(p.workDate, 40) : undefined,
            tags: p.tags.slice(0, 12),
            problem: clamp(p.problem, 2400),
            goals: p.goals.slice(0, 12).map((g) => clamp(g, 300)),
            constraints: p.constraints.slice(0, 12).map((c) => clamp(c, 300)),
            decisions: p.decisions.slice(0, 12).map((d) => clamp(d, 400)),
            solutionSummary: clamp(p.solutionSummary, 3000),
            outcomes: clamp(p.outcomes, 2000),
            learnings: p.learnings.slice(0, 12).map((l) => clamp(l, 300)),
            links: p.links
              .filter((l) => !l.private)
              .map((l) => ({ label: clamp(l.label, 80), url: sanitizeHttpUrl(l.url) ?? '' }))
              .filter((l) => Boolean(l.url)),
            coverImageUrl: sanitizeMediaUrl(coverArtifact?.url || coverArtifact?.dataUrl, false),
            coverImageAlt: coverArtifact ? clamp(coverArtifact.alt || p.title, 160) : undefined,
            toolNames: p.toolIds.map((id) => toolTitleById.get(id)).filter((x): x is string => Boolean(x)),
            skillNames: p.skillIds.map((id) => skillTitleById.get(id)).filter((x): x is string => Boolean(x)),
          };
        })
    : [];

  const apps: PublishedAppItem[] = settings.sections.aiStudio
    ? workspace.applications
        .filter((a) => a.status !== 'archived' && appSet.has(a.id))
        .map((a) => ({
          id: a.id,
          title: clamp(a.title, 160),
          summary: clamp(a.summary, 600),
          description: clamp(a.description, 2400),
          applicationType: a.applicationType,
          developmentStatus: a.developmentStatus,
          contribution: a.contribution,
          capabilities: a.capabilities.slice(0, 12).map((c) => clamp(c, 160)),
          technologies: a.technologies.slice(0, 12).map((t) => clamp(t, 60)),
          platforms: a.platforms.slice(0, 6),
          liveUrl: sanitizeHttpUrl(a.liveUrl),
          repoUrl: sanitizeHttpUrl(a.repoUrl),
          mediaUrl: sanitizeMediaUrl(a.mediaUrl, false),
          mediaAlt: a.mediaAlt ? clamp(a.mediaAlt, 160) : undefined,
        }))
    : [];

  const publishedSystems: PublishedDesignSystemItem[] = settings.sections.designSystems
    ? designSystems
        .filter((p) => !p.archived && systemSet.has(p.id))
        .map((p) => {
          const activeVersion = p.versions.find((v) => v.id === p.activeVersionId) ?? p.versions[p.versions.length - 1];
          return {
            id: p.id,
            name: clamp(p.brief.name, 120),
            client: clamp(p.brief.client, 100),
            productType: clamp(p.brief.productType, 60),
            summary: clamp(p.brief.description || p.brief.productBrief, 500),
            platforms: p.manifest.platforms.slice(0, 4),
            primaryColor: p.brand.primaryHex,
            secondaryColor: p.brand.secondaryHex,
            accentColor: p.brand.primaryHex,
            headingFont: clamp(p.brand.headingFont, 60),
            bodyFont: clamp(p.brand.bodyFont, 60),
            componentCount: p.manifest.countsByPlatform.total,
            tokenCount: p.manifest.resolvedTokenIds.length,
            versionNumber: activeVersion?.versionNumber ?? '1.0.0',
            updatedAt: p.updatedAt,
          };
        })
    : [];

  const workflows: PublishedWorkflowItem[] = settings.sections.workflows
    ? workspace.workflows
        .filter((w) => w.status !== 'archived' && workflowSet.has(w.id))
        .map((w) => ({
          id: w.id,
          title: clamp(w.title, 160),
          category: clamp(w.category, 80),
          summary: clamp(w.summary, 600),
          goal: clamp(w.goal, 600),
          outcome: clamp(w.outcome, 600),
          steps: w.steps.slice(0, 12).map((s) => ({
            id: s.id,
            label: clamp(s.label, 120),
            description: clamp(s.description, 400),
          })),
          toolNames: w.toolIds.map((id) => toolTitleById.get(id)).filter((x): x is string => Boolean(x)),
        }))
    : [];

  const skills: PublishedSkillItem[] = settings.sections.skills
    ? workspace.skills
        .filter((s) => s.status !== 'archived' && skillSet.has(s.id))
        .map((s) => ({
          id: s.id,
          title: clamp(s.title, 120),
          category: clamp(s.category, 80),
          summary: clamp(s.summary, 500),
          experience: clamp(s.experience, 160),
          competencies: s.competencies.slice(0, 12).map((c) => clamp(c, 120)),
          portfolioSummary: clamp(s.portfolioSummary, 600),
        }))
    : [];

  const tools: PublishedToolItem[] = settings.sections.skills
    ? workspace.tools
        .filter((t) => t.status !== 'archived' && toolSet.has(t.id))
        .map((t) => ({
          id: t.id,
          title: clamp(t.title, 100),
          provider: clamp(t.provider, 80),
          category: clamp(t.category, 80),
          summary: clamp(t.summary, 350),
          referenceUrl: sanitizeHttpUrl(t.referenceUrl),
        }))
    : [];

  const knowledge: PublishedKnowledgeItem[] = settings.sections.knowledge
    ? workspace.knowledge
        .filter((k) => k.status !== 'archived' && knowledgeSet.has(k.id))
        .map((k) => ({
          id: k.id,
          title: clamp(k.title, 160),
          category: clamp(k.category, 80),
          summary: clamp(k.summary, 500),
          bodyMarkdown: clamp(k.bodyMarkdown ?? '', 12000),
          tags: k.tags.slice(0, 10),
          sourceEditDate: k.sourceEditDate ? clamp(k.sourceEditDate, 40) : undefined,
        }))
    : [];

  const resources: PublishedResourceItem[] = settings.sections.resources
    ? workspace.resources
        .filter((r) => r.status !== 'archived' && resourceSet.has(r.id))
        .map((r) => ({
          id: r.id,
          title: clamp(r.title, 160),
          summary: clamp(r.summary, 400),
          category: r.category,
          resourceType: r.resourceType,
          url: sanitizeHttpUrl(r.url),
        }))
    : [];

  const safeLinks = settings.socialLinks
    .map((l) => ({
      id: l.id,
      label: clamp(l.label, 40),
      url: sanitizeHttpUrl(l.url) ?? '',
    }))
    .filter((l) => l.label && l.url)
    .slice(0, 10);

  const safeAvatar =
    sanitizeMediaUrl(preferences.ownerAvatarDataUrl, true) ||
    sanitizeMediaUrl(authPhotoUrl, false);

  const payload: PublishedPortfolioPayload = {
    profile: {
      displayName: clamp(settings.displayName || preferences.ownerName || 'Design OS Owner', 100),
      role: clamp(settings.role || preferences.ownerRole || 'Product Designer', 120),
      headline: clamp(settings.headline, 200),
      bio: clamp(settings.bio, 1200),
      location: clamp(settings.location, 80),
      availability: clamp(settings.availability, 80),
      contactEmail: clamp(settings.contactEmail, 160),
      avatarUrl: safeAvatar,
      customDomainNote: settings.customDomainNote ? clamp(settings.customDomainNote, 200) : undefined,
      socialLinks: safeLinks,
    },
    sections: settings.sections,
    projects,
    apps,
    designSystems: publishedSystems,
    workflows,
    skills,
    tools,
    knowledge,
    resources,
    stats: {
      projects: projects.length,
      apps: apps.length,
      designSystems: publishedSystems.length,
      workflows: workflows.length,
      skills: skills.length,
      tools: tools.length,
      knowledge: knowledge.length,
      resources: resources.length,
    },
  };

  const payloadJson = JSON.stringify(payload);
  const hashSource = JSON.stringify({
    accent: preferences.accent,
    defaultTheme: preferences.appearance,
    payload,
  });
  const byteSize = new TextEncoder().encode(payloadJson).length;
  return {
    payload,
    payloadJson,
    contentHash: computeContentHash(hashSource),
    byteSize,
    oversized: byteSize > MAX_PAYLOAD_BYTES,
  };
}

export async function fetchPublishedPortfolio(): Promise<PublishedPortfolioRecord | null> {
  const path = 'publicPortfolio/live';
  const ref = doc(db, 'publicPortfolio', 'live');
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    // Do not throw unhandled crash for offline/unconfigured visitor views
    console.warn('Could not load public portfolio:', error);
    return null;
  }
  if (!snap.exists()) return null;

  const data = snap.data() as {
    id?: string;
    version?: number;
    ownerUid?: string;
    ownerName?: string;
    ownerRole?: string;
    headline?: string;
    accent?: string;
    defaultTheme?: string;
    contentHash?: string;
    payloadJson?: string;
    publishedAt?: { toDate?: () => Date } | string;
  };

  if (data.id !== 'live' || typeof data.payloadJson !== 'string') return null;

  try {
    const parsed = JSON.parse(data.payloadJson) as PublishedPortfolioPayload;
    const validAccent = getAccentPreset((data.accent as AccentPresetId) || 'neutral').id;
    const validTheme: AppearanceMode =
      data.defaultTheme === 'dark' || data.defaultTheme === 'light' || data.defaultTheme === 'system'
        ? data.defaultTheme
        : 'light';
    const publishedAtIso =
      data.publishedAt && typeof data.publishedAt === 'object' && typeof data.publishedAt.toDate === 'function'
        ? data.publishedAt.toDate().toISOString()
        : typeof data.publishedAt === 'string'
        ? data.publishedAt
        : new Date().toISOString();

    return {
      id: 'live',
      version: typeof data.version === 'number' ? data.version : 1,
      ownerUid: String(data.ownerUid || ''),
      ownerName: String(data.ownerName || parsed.profile?.displayName || 'Portfolio'),
      ownerRole: String(data.ownerRole || parsed.profile?.role || ''),
      headline: String(data.headline || parsed.profile?.headline || ''),
      accent: validAccent,
      defaultTheme: validTheme,
      contentHash: String(data.contentHash || ''),
      payload: parsed,
      publishedAtIso,
    };
  } catch (err) {
    console.error('Malformed published portfolio snapshot:', err, path);
    return null;
  }
}

export async function publishPortfolioSnapshot(params: {
  ownerUid: string;
  previousVersion: number;
  settings: PortfolioSiteSettings;
  preferences: DesignOsPreferences;
  authPhotoUrl?: string;
  workspace: WorkspaceStoreState;
  designSystems: Project[];
}): Promise<PublishedPortfolioRecord> {
  const built = buildPublishedSnapshot({
    settings: params.settings,
    preferences: params.preferences,
    authPhotoUrl: params.authPhotoUrl,
    workspace: params.workspace,
    designSystems: params.designSystems,
  });

  if (built.oversized) {
    throw new Error(
      `Published portfolio snapshot is too large (${Math.round(built.byteSize / 1024)} KB). Please remove large content or reduce selected items.`
    );
  }

  const nextVersion = Math.max(1, params.previousVersion + 1);
  const path = 'publicPortfolio/live';
  const ref = doc(db, 'publicPortfolio', 'live');
  const writePayload = {
    id: 'live' as const,
    version: nextVersion,
    ownerUid: params.ownerUid,
    ownerName: clamp(built.payload.profile.displayName || 'Portfolio', 100),
    ownerRole: clamp(built.payload.profile.role, 120),
    headline: clamp(built.payload.profile.headline, 200),
    accent: getAccentPreset(params.preferences.accent).id,
    defaultTheme: params.preferences.appearance,
    contentHash: built.contentHash,
    payloadJson: built.payloadJson,
    publishedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, writePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  const publishedAtIso = new Date().toISOString();
  saveLastPublishedMeta({
    version: nextVersion,
    contentHash: built.contentHash,
    publishedAtIso,
  });

  return {
    id: 'live',
    version: nextVersion,
    ownerUid: params.ownerUid,
    ownerName: writePayload.ownerName,
    ownerRole: writePayload.ownerRole,
    headline: writePayload.headline,
    accent: writePayload.accent,
    defaultTheme: writePayload.defaultTheme,
    contentHash: built.contentHash,
    payload: built.payload,
    publishedAtIso,
  };
}

export async function unpublishPortfolioSnapshot(): Promise<void> {
  const path = 'publicPortfolio/live';
  const ref = doc(db, 'publicPortfolio', 'live');
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  saveLastPublishedMeta(null);
}
