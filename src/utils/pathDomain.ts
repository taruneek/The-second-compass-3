import type { CareerPathSuggestion } from '../types/career';

const TECHNICAL_GITHUB_PATH_PATTERN =
  /\b(software|coding|code|programmer|developer|frontend|backend|full[- ]?stack|web\s*(dev|app|engineer)|app\s*(dev|builder|engineer)|mobile\s*(app|dev)|javascript|typescript|python|java|c\+\+|react|node|sql|database|data\s*(science|engineer|analytics)|machine\s*learning|deep\s*learning|ai\s*(engineer|developer|app|tool|builder)|cloud|devops|cybersecurity|cyber\s*security|embedded|arduino|iot|vlsi|robotics|godot|unity|shader|creative\s*(coding|tech)|ui\s*engineer|design\s*engineering|bioinformatics|fintech\s*engineer|github|git)\b/i;

/**
 * Returns true when a career path involves coding, software, data engineering,
 * or embedded firmware where a GitHub repository tip genuinely applies.
 * Non-technical paths (fashion, finance, law, design, arts, health, etc.) return false.
 */
export function isTechnicalCareerPath(
  path?: Partial<
    Pick<CareerPathSuggestion, 'id' | 'title' | 'domainLabel' | 'skillsNeeded'>
  > | null
): boolean {
  if (!path) {
    return false;
  }
  const combined = [
    path.id ?? '',
    path.title ?? '',
    path.domainLabel ?? '',
    ...(path.skillsNeeded ?? []),
  ]
    .join(' ')
    .toLowerCase();
  return TECHNICAL_GITHUB_PATH_PATTERN.test(combined);
}
