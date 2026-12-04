import { sanitizeStringArray, sanitizeText } from '../src/utils/sanitize.ts';
import type { CareerPathSuggestion, RoadmapWeek } from '../src/types/career.ts';

export interface RawPathObj {
  id?: string;
  title?: string;
  domainLabel?: string;
  whyItFitsYou?: string;
  skillsNeeded?: string[];
  honestChallenge?: string;
}

export function normalizePathObj(
  raw: RawPathObj,
  index: number
): CareerPathSuggestion | null {
  if (!raw || !raw.title || !raw.whyItFitsYou) {
    return null;
  }
  return {
    id: sanitizeText(raw.id, 60) || `path-${index + 1}`,
    title: sanitizeText(raw.title, 100),
    domainLabel: sanitizeText(raw.domainLabel, 60) || 'Engineering & Tech',
    whyItFitsYou: sanitizeText(raw.whyItFitsYou, 420),
    skillsNeeded: sanitizeStringArray(raw.skillsNeeded, 5, 60),
    honestChallenge:
      sanitizeText(raw.honestChallenge, 360) ||
      'Requires consistent weekly practice outside class.',
  };
}

export const FALLBACK_RESOURCE_URL = 'https://roadmap.sh';

export const TRUSTED_RESOURCE_DOMAINS = [
  'developer.mozilla.org',
  'web.dev',
  'roadmap.sh',
  'freecodecamp.org',
  'cs50.harvard.edu',
  'javascript.info',
  'react.dev',
  'typescriptlang.org',
  'docs.python.org',
  'python.org',
  'kaggle.com',
  'figma.com',
  'threejs.org',
  'p5js.org',
  'godotengine.org',
  'gdquest.com',
  'github.com',
  'youtube.com',
  'youtu.be',
  'tailwindcss.com',
  'nodejs.org',
  'w3schools.com',
  'learn.microsoft.com',
  'css-tricks.com',
  'theodinproject.com',
  'scrimba.com',
  'khanacademy.org',
  'unity.com',
  'blender.org',
] as const;

export function sanitizeTrustedResourceUrl(rawUrl: unknown): string {
  const cleaned = sanitizeText(rawUrl, 240);
  if (!cleaned) {
    return FALLBACK_RESOURCE_URL;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return FALLBACK_RESOURCE_URL;
    }

    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const isTrusted = TRUSTED_RESOURCE_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );

    if (!isTrusted) {
      return FALLBACK_RESOURCE_URL;
    }

    return parsed.toString();
  } catch {
    return FALLBACK_RESOURCE_URL;
  }
}

export function normalizeWeekObj(
  raw: Record<string, unknown>,
  weekNumber: number
): RoadmapWeek {
  const skillsRaw = Array.isArray(raw.skills) ? raw.skills : [];
  const projectRaw = (raw.project ?? {}) as Record<string, unknown>;
  const tasksRaw = Array.isArray(raw.tasks) ? raw.tasks : [];

  return {
    weekNumber: Number(raw.weekNumber) || weekNumber,
    theme: sanitizeText(raw.theme, 100) || `Week ${weekNumber}`,
    skills: skillsRaw.slice(0, 3).map((s) => {
      const item = (s ?? {}) as Record<string, unknown>;
      return {
        name: sanitizeText(item.name, 70) || 'Core Skill',
        summary: sanitizeText(item.summary, 140),
        resourceName: sanitizeText(item.resourceName, 70) || 'Free Guide',
        resourceUrl: sanitizeTrustedResourceUrl(item.resourceUrl),
      };
    }),
    project: {
      title:
        sanitizeText(projectRaw.title, 90) || `Week ${weekNumber} Mini-Project`,
      description: sanitizeText(projectRaw.description, 260),
      githubTip:
        sanitizeText(projectRaw.githubTip, 220) ||
        'Push your code with a short README and one screenshot.',
    },
    tasks: tasksRaw.slice(0, 5).map((t, idx) => {
      const item = (t ?? {}) as Record<string, unknown>;
      return {
        id: sanitizeText(item.id, 60) || `w${weekNumber}-t${idx + 1}`,
        label: sanitizeText(item.label, 140) || `Complete step ${idx + 1}`,
        estimatedTime: sanitizeText(item.estimatedTime, 30) || '45m',
        done: false,
      };
    }),
  };
}
