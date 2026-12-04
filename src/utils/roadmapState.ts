import { buildStarterRoadmapForPath } from '../data/demoSample';
import type {
  CareerPathSuggestion,
  RoadmapWeek,
  StudentState,
} from '../types/career';

const ROADMAP_WEEK_NUMBERS = [1, 2, 3, 4] as const;

export function mergeRoadmapWeeks(
  existingWeeks: RoadmapWeek[],
  incomingWeek: RoadmapWeek
): RoadmapWeek[] {
  return [
    ...existingWeeks.filter((w) => w.weekNumber !== incomingWeek.weekNumber),
    incomingWeek,
  ].sort((a, b) => a.weekNumber - b.weekNumber);
}

export function cacheLiveWeeksForPath(
  roadmapsByPathId: StudentState['roadmapsByPathId'],
  pathId: string,
  answersHash: string,
  incomingWeek: RoadmapWeek
): StudentState['roadmapsByPathId'] {
  const existingCached = roadmapsByPathId[pathId];
  const cachedLive =
    existingCached && existingCached.answersHash === answersHash
      ? existingCached.weeks.filter((w) => !w.isStarter)
      : [];

  return {
    ...roadmapsByPathId,
    [pathId]: {
      answersHash,
      weeks: mergeRoadmapWeeks(cachedLive, incomingWeek),
    },
  };
}

export function applyGeneratedWeekToState(
  prev: StudentState,
  pathId: string,
  answersHash: string,
  generatedWeek: RoadmapWeek,
  fallbackDisplayWeeks: RoadmapWeek[] = []
): StudentState {
  const currentWeeks =
    prev.chosenPathId === pathId ? prev.roadmap : fallbackDisplayWeeks;

  return {
    ...prev,
    roadmap:
      prev.chosenPathId === pathId
        ? mergeRoadmapWeeks(currentWeeks, generatedWeek)
        : prev.roadmap,
    roadmapsByPathId: cacheLiveWeeksForPath(
      prev.roadmapsByPathId,
      pathId,
      answersHash,
      generatedWeek
    ),
  };
}

export function getMissingWeekNumbers(weeks: RoadmapWeek[]): number[] {
  return ROADMAP_WEEK_NUMBERS.filter((num) => {
    const match = weeks.find((item) => item.weekNumber === num);
    return !match || Boolean(match.isStarter);
  });
}

export function buildWeekOneContext(week: RoadmapWeek | undefined): string {
  return week && !week.isStarter ? `${week.theme} (${week.project.title})` : '';
}

export function resolveCachedRoadmapForPath(
  roadmapsByPathId: StudentState['roadmapsByPathId'],
  path: CareerPathSuggestion,
  answersHash: string,
  forceRefresh: boolean
) {
  const cached = !forceRefresh ? roadmapsByPathId[path.id] : undefined;
  const liveCached =
    cached && cached.answersHash === answersHash
      ? cached.weeks.filter((w) => !w.isStarter)
      : [];
  const cachedWeek1 = liveCached.find((w) => w.weekNumber === 1) ?? null;
  const missingWeeks = [2, 3, 4].filter(
    (num) => !liveCached.some((w) => w.weekNumber === num)
  );
  const immediateRoadmap: RoadmapWeek[] = buildStarterRoadmapForPath(path)
    .map((s) => liveCached.find((w) => w.weekNumber === s.weekNumber) ?? s)
    .sort((a, b) => a.weekNumber - b.weekNumber);

  return {
    liveCached,
    cachedWeek1,
    missingWeeks,
    immediateRoadmap,
    isFullyCached: Boolean(cachedWeek1) && missingWeeks.length === 0,
  };
}
