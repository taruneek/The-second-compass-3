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

export const TRUSTED_RESOURCE_LANDING_PAGES: Record<string, string> = {
  'developer.mozilla.org': 'https://developer.mozilla.org/en-US/docs/Learn',
  'web.dev': 'https://web.dev/learn',
  'roadmap.sh': 'https://roadmap.sh',
  'freecodecamp.org': 'https://www.freecodecamp.org/learn',
  'cs50.harvard.edu': 'https://cs50.harvard.edu/x/',
  'javascript.info': 'https://javascript.info',
  'react.dev': 'https://react.dev/learn',
  'typescriptlang.org': 'https://www.typescriptlang.org/docs/',
  'docs.python.org': 'https://docs.python.org/3/tutorial/',
  'python.org': 'https://www.python.org/about/gettingstarted/',
  'kaggle.com': 'https://www.kaggle.com/learn',
  'figma.com': 'https://help.figma.com',
  'threejs.org': 'https://threejs.org/docs/',
  'p5js.org': 'https://p5js.org/tutorials/',
  'godotengine.org': 'https://docs.godotengine.org/',
  'gdquest.com': 'https://www.gdquest.com/tutorial/godot/',
  'github.com': 'https://github.com/skills',
  'youtube.com': 'https://www.youtube.com',
  'youtu.be': 'https://www.youtube.com',
  'tailwindcss.com': 'https://tailwindcss.com/docs',
  'nodejs.org': 'https://nodejs.org/en/learn',
  'w3schools.com': 'https://www.w3schools.com',
  'learn.microsoft.com': 'https://learn.microsoft.com/en-us/training/',
  'css-tricks.com': 'https://css-tricks.com/guides/',
  'theodinproject.com': 'https://www.theodinproject.com',
  'scrimba.com': 'https://scrimba.com/allcourses',
  'khanacademy.org': 'https://www.khanacademy.org/computing',
  'unity.com': 'https://learn.unity.com',
  'blender.org': 'https://www.blender.org/support/tutorials/',
};

function isSuspiciousOrHallucinatedPath(parsed: URL): boolean {
  const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
  if (
    /placeholder|example|fake|todo|undefined|null|\.\.\.|your-|insert-/.test(
      pathAndQuery
    )
  ) {
    return true;
  }
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length > 6) {
    return true;
  }
  return false;
}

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
    const matchedDomain = TRUSTED_RESOURCE_DOMAINS.find(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );

    if (!matchedDomain) {
      return FALLBACK_RESOURCE_URL;
    }

    const landingUrl =
      TRUSTED_RESOURCE_LANDING_PAGES[matchedDomain] ??
      `https://${matchedDomain}`;

    if (isSuspiciousOrHallucinatedPath(parsed)) {
      return landingUrl;
    }

    // Strip arbitrary tracking query params while preserving meaningful video/help queries
    if (
      parsed.search &&
      matchedDomain !== 'youtube.com' &&
      matchedDomain !== 'youtu.be'
    ) {
      parsed.search = '';
    }
    parsed.hash = '';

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
