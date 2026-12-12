import { sanitizeStringArray, sanitizeText } from '../src/utils/sanitize.ts';
import type { CareerPathSuggestion, RoadmapWeek } from '../src/types/career.ts';

export interface RawPathObj {
  id?: string;
  title?: string;
  domainLabel?: string;
  whyItFitsYou?: string;
  skillsNeeded?: string[];
  honestChallenge?: string;
  howToTestThis?: string;
  isLowConfidence?: boolean;
  confidenceNote?: string;
}

export function normalizePathObj(
  raw: RawPathObj,
  index: number
): CareerPathSuggestion | null {
  if (!raw || !raw.title || !raw.whyItFitsYou) {
    return null;
  }
  const howToTestThis = sanitizeText(raw.howToTestThis, 240);
  const confidenceNote = sanitizeText(raw.confidenceNote, 240);
  return {
    id: sanitizeText(raw.id, 60) || `path-${index + 1}`,
    title: sanitizeText(raw.title, 100),
    domainLabel: sanitizeText(raw.domainLabel, 60) || 'Engineering & Tech',
    whyItFitsYou: sanitizeText(raw.whyItFitsYou, 420),
    skillsNeeded: sanitizeStringArray(raw.skillsNeeded, 5, 60),
    honestChallenge:
      sanitizeText(raw.honestChallenge, 360) ||
      'Requires consistent weekly practice outside class.',
    ...(howToTestThis ? { howToTestThis } : {}),
    ...(raw.isLowConfidence !== undefined
      ? { isLowConfidence: Boolean(raw.isLowConfidence) }
      : {}),
    ...(confidenceNote ? { confidenceNote } : {}),
  };
}

export const FALLBACK_RESOURCE_URL = 'https://roadmap.sh';
export const NON_TECH_FALLBACK_RESOURCE_URL = 'https://www.khanacademy.org';

export const TRUSTED_RESOURCE_DOMAINS = [
  // Tech, Coding, Data & Interactive Media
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
  // General Open Learning & Indian MOOCs
  'coursera.org',
  'edx.org',
  'swayam.gov.in',
  'nptel.ac.in',
  'ocw.mit.edu',
  'open.edu',
  'alison.com',
  'ed.ted.com',
  // Commerce, Finance, Marketing & Startups
  'zerodha.com',
  'investopedia.com',
  'corporatefinanceinstitute.com',
  'startupschool.org',
  'hubspot.com',
  'grow.google',
  // Design, Fashion, Art & Visuals
  'canva.com',
  'behance.net',
  'adobe.com',
  'clo3d.com',
  'lawsofux.com',
  'm3.material.io',
  'artsandculture.google.com',
  // Writing, Journalism, Film & Music
  'owl.purdue.edu',
  'reedsy.com',
  'poynter.org',
  'learningmusic.ableton.com',
  'learningsynths.ableton.com',
  'studiobinder.com',
  // Law, Policy & Civics
  'indiankanoon.org',
  'prsindia.org',
  'constitutionofindia.net',
  'livelaw.in',
  'barandbench.com',
  // Science, Health, Ecology, Food & Sports
  'openwho.org',
  'who.int',
  'nih.gov',
  'cdc.gov',
  'ck12.org',
  'education.nationalgeographic.org',
  'nationalgeographic.org',
  'elearning.fao.org',
  'acsm.org',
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
  'khanacademy.org': 'https://www.khanacademy.org',
  'unity.com': 'https://learn.unity.com',
  'blender.org': 'https://www.blender.org/support/tutorials/',
  'coursera.org': 'https://www.coursera.org',
  'edx.org': 'https://www.edx.org',
  'swayam.gov.in': 'https://swayam.gov.in',
  'nptel.ac.in': 'https://nptel.ac.in',
  'ocw.mit.edu': 'https://ocw.mit.edu',
  'open.edu': 'https://www.open.edu/openlearn/',
  'alison.com': 'https://alison.com',
  'ed.ted.com': 'https://ed.ted.com',
  'zerodha.com': 'https://zerodha.com/varsity/',
  'investopedia.com': 'https://www.investopedia.com',
  'corporatefinanceinstitute.com':
    'https://corporatefinanceinstitute.com/resources/',
  'startupschool.org': 'https://www.startupschool.org',
  'hubspot.com': 'https://academy.hubspot.com',
  'grow.google': 'https://grow.google/intl/en_in/',
  'canva.com': 'https://www.canva.com/designschool/',
  'behance.net': 'https://www.behance.net',
  'adobe.com': 'https://www.adobe.com/learn/',
  'clo3d.com': 'https://support.clo3d.com',
  'lawsofux.com': 'https://lawsofux.com',
  'm3.material.io': 'https://m3.material.io',
  'artsandculture.google.com': 'https://artsandculture.google.com',
  'owl.purdue.edu': 'https://owl.purdue.edu/owl/',
  'reedsy.com': 'https://blog.reedsy.com/learning/',
  'poynter.org': 'https://www.poynter.org',
  'learningmusic.ableton.com': 'https://learningmusic.ableton.com',
  'learningsynths.ableton.com': 'https://learningsynths.ableton.com',
  'studiobinder.com': 'https://www.studiobinder.com/blog/',
  'indiankanoon.org': 'https://indiankanoon.org',
  'prsindia.org': 'https://prsindia.org',
  'constitutionofindia.net': 'https://www.constitutionofindia.net',
  'livelaw.in': 'https://www.livelaw.in',
  'barandbench.com': 'https://www.barandbench.com',
  'openwho.org': 'https://openwho.org',
  'who.int': 'https://www.who.int',
  'nih.gov': 'https://www.ncbi.nlm.nih.gov/books/',
  'cdc.gov': 'https://www.cdc.gov',
  'ck12.org': 'https://www.ck12.org',
  'education.nationalgeographic.org':
    'https://education.nationalgeographic.org',
  'nationalgeographic.org': 'https://www.nationalgeographic.org',
  'elearning.fao.org': 'https://elearning.fao.org',
  'acsm.org': 'https://www.acsm.org',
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

export function sanitizeTrustedResourceUrl(
  rawUrl: unknown,
  fallbackUrl: string = FALLBACK_RESOURCE_URL
): string {
  const cleaned = sanitizeText(rawUrl, 240);
  if (!cleaned) {
    return fallbackUrl;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return fallbackUrl;
    }

    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const matchedDomain = TRUSTED_RESOURCE_DOMAINS.find(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );

    if (!matchedDomain) {
      return fallbackUrl;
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
    return fallbackUrl;
  }
}

export function normalizeWeekObj(
  raw: Record<string, unknown>,
  weekNumber: number,
  isTechnical = true
): RoadmapWeek {
  const skillsRaw = Array.isArray(raw.skills) ? raw.skills : [];
  const projectRaw = (raw.project ?? {}) as Record<string, unknown>;
  const tasksRaw = Array.isArray(raw.tasks) ? raw.tasks : [];
  const fallbackUrl = isTechnical
    ? FALLBACK_RESOURCE_URL
    : NON_TECH_FALLBACK_RESOURCE_URL;
  const showcaseTip = sanitizeText(projectRaw.showcaseTip, 220);
  const rawGithubTip = sanitizeText(projectRaw.githubTip, 220);

  return {
    weekNumber: Number(raw.weekNumber) || weekNumber,
    theme: sanitizeText(raw.theme, 100) || `Week ${weekNumber}`,
    skills: skillsRaw.slice(0, 3).map((s) => {
      const item = (s ?? {}) as Record<string, unknown>;
      return {
        name: sanitizeText(item.name, 70) || 'Core Skill',
        summary: sanitizeText(item.summary, 140),
        resourceName: sanitizeText(item.resourceName, 70) || 'Free Guide',
        resourceUrl: sanitizeTrustedResourceUrl(item.resourceUrl, fallbackUrl),
      };
    }),
    project: {
      title:
        sanitizeText(projectRaw.title, 90) || `Week ${weekNumber} Mini-Project`,
      description: sanitizeText(projectRaw.description, 260),
      githubTip: isTechnical
        ? rawGithubTip ||
          'Push your code with a short README and one screenshot.'
        : '',
      ...(showcaseTip ? { showcaseTip } : {}),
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
