import { createEmptyAnswers, QUESTION_KEYS } from '../data/questions';
import type {
  AdaptationRecord,
  AppStage,
  CareerDifficulty,
  CareerPathSuggestion,
  ChatMessage,
  DiscoverAnswers,
  DoubtEntry,
  ExploredCareerDetails,
  OpportunityBookmarkStatus,
  OpportunityItem,
  OpportunityRadarResult,
  OpportunityReadiness,
  OpportunitySourceLink,
  RoadmapWeek,
  SkillStatus,
  StudentState,
  TriedTaskEntry,
  TryItRating,
} from '../types/career';
import {
  safeParseJson,
  sanitizeStringArray,
  sanitizeText,
} from '../utils/sanitize';

const STORAGE_KEY = 'second_compass_state_v1';

const VALID_STAGES = new Set<AppStage>([
  'welcome',
  'home',
  'discover',
  'suggest',
  'explore',
  'plan',
  'roadmap',
  'agent',
  'ask',
]);

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeHttpsUrl(
  raw: unknown,
  fallback = 'https://roadmap.sh'
): string {
  const cleaned = sanitizeText(raw, 240);
  if (!cleaned) {
    return fallback;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

function sanitizeStoredAnswers(raw: unknown): DiscoverAnswers {
  const base = createEmptyAnswers();
  if (!isPlainRecord(raw)) {
    return base;
  }

  for (const key of QUESTION_KEYS) {
    const entry = raw[key];
    if (isPlainRecord(entry)) {
      base[key] = {
        selected: sanitizeStringArray(entry.selected, 10, 100),
        note: sanitizeText(entry.note, 240),
      };
    }
  }
  return base;
}

function sanitizeStoredPath(
  raw: unknown,
  idx: number
): CareerPathSuggestion | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  const title = sanitizeText(raw.title, 100);
  const whyItFitsYou = sanitizeText(raw.whyItFitsYou, 420);
  if (!title || !whyItFitsYou) {
    return null;
  }
  const howToTestThis = sanitizeText(raw.howToTestThis, 240);
  const confidenceNote = sanitizeText(raw.confidenceNote, 240);

  return {
    id: sanitizeText(raw.id, 60) || `path-${idx + 1}`,
    title,
    domainLabel: sanitizeText(raw.domainLabel, 60) || 'Engineering & Tech',
    whyItFitsYou,
    skillsNeeded: sanitizeStringArray(raw.skillsNeeded, 6, 60),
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

function sanitizeStoredWeek(
  raw: unknown,
  fallbackWeek: number
): RoadmapWeek | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  const weekNumRaw = Number(raw.weekNumber);
  const weekNumber =
    Number.isFinite(weekNumRaw) && weekNumRaw >= 1 && weekNumRaw <= 4
      ? Math.round(weekNumRaw)
      : fallbackWeek;
  const theme = sanitizeText(raw.theme, 100) || `Week ${weekNumber}`;

  const rawSkills = Array.isArray(raw.skills) ? raw.skills : [];
  const skills = rawSkills.slice(0, 4).map((s) => {
    const item = isPlainRecord(s) ? s : {};
    return {
      name: sanitizeText(item.name, 70) || 'Core Skill',
      summary: sanitizeText(item.summary, 140),
      resourceName: sanitizeText(item.resourceName, 70) || 'Free Guide',
      resourceUrl: sanitizeHttpsUrl(item.resourceUrl),
    };
  });

  const rawProject = isPlainRecord(raw.project) ? raw.project : {};
  const rawTasks = Array.isArray(raw.tasks) ? raw.tasks : [];
  const tasks = rawTasks.slice(0, 12).map((t, idx) => {
    const item = isPlainRecord(t) ? t : {};
    return {
      id: sanitizeText(item.id, 60) || `w${weekNumber}-t${idx + 1}`,
      label: sanitizeText(item.label, 140) || `Complete step ${idx + 1}`,
      estimatedTime: sanitizeText(item.estimatedTime, 30) || '45m',
      done: Boolean(item.done),
    };
  });

  const adaptationNote = sanitizeText(raw.adaptationNote, 450);

  const showcaseTip = sanitizeText(rawProject.showcaseTip, 220);

  return {
    weekNumber,
    theme,
    skills,
    project: {
      title:
        sanitizeText(rawProject.title, 90) || `Week ${weekNumber} Mini-Project`,
      description: sanitizeText(rawProject.description, 260),
      githubTip: sanitizeText(rawProject.githubTip, 220),
      ...(showcaseTip ? { showcaseTip } : {}),
    },
    tasks,
    ...(adaptationNote ? { adaptationNote } : {}),
    ...(raw.isStarter !== undefined
      ? { isStarter: Boolean(raw.isStarter) }
      : {}),
  };
}

function sanitizeStoredRoadmap(raw: unknown): RoadmapWeek[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .slice(0, 4)
    .map((w, idx) => sanitizeStoredWeek(w, idx + 1))
    .filter((w): w is RoadmapWeek => w !== null);
}

function sanitizeStoredRoadmapsByPathId(
  raw: unknown
): StudentState['roadmapsByPathId'] {
  if (!isPlainRecord(raw)) {
    return {};
  }
  const out: StudentState['roadmapsByPathId'] = {};
  for (const [pathId, entry] of Object.entries(raw).slice(0, 20)) {
    const cleanId = sanitizeText(pathId, 80);
    if (!cleanId || !isPlainRecord(entry)) {
      continue;
    }
    const weeks = sanitizeStoredRoadmap(entry.weeks);
    if (weeks.length > 0) {
      out[cleanId] = {
        answersHash: sanitizeText(entry.answersHash, 120),
        weeks,
      };
    }
  }
  return out;
}

function sanitizeStoredAdaptationHistory(raw: unknown): AdaptationRecord[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .slice(-20)
    .filter(isPlainRecord)
    .map((item, idx) => ({
      id: sanitizeText(item.id, 60) || `adapt-${idx + 1}`,
      fromWeek: Math.max(1, Math.min(4, Number(item.fromWeek) || 1)),
      toWeek: Math.max(1, Math.min(4, Number(item.toWeek) || 2)),
      completedCount: Math.max(0, Number(item.completedCount) || 0),
      skippedCount: Math.max(0, Number(item.skippedCount) || 0),
      reason: sanitizeText(item.reason, 450),
      honestModeUsed: Boolean(item.honestModeUsed),
      timestamp: sanitizeText(item.timestamp, 40),
    }));
}

function sanitizeStoredChatMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .slice(-50)
    .filter(isPlainRecord)
    .map((item, idx) => ({
      id: sanitizeText(item.id, 60) || `msg-${idx + 1}`,
      role: (item.role === 'agent' ? 'agent' : 'user') as 'user' | 'agent',
      content: sanitizeText(item.content, 1200),
      honestMode: Boolean(item.honestMode),
      timestamp: sanitizeText(item.timestamp, 40),
    }))
    .filter((m) => m.content.length > 0);
}

function sanitizeStoredDoubts(raw: unknown): DoubtEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .slice(-20)
    .filter(isPlainRecord)
    .map((item, idx) => {
      const resp = isPlainRecord(item.response) ? item.response : null;
      if (!resp) {
        return null;
      }
      const what = sanitizeText(resp.whatYoureReallyAsking, 340);
      const answer = sanitizeText(resp.honestAnswer, 480);
      const step = sanitizeText(resp.tinyStepToday, 260);
      if (!what || !answer || !step) {
        return null;
      }
      const followUp = sanitizeText(item.followUpQuestion, 240);
      return {
        id: sanitizeText(item.id, 60) || `doubt-${idx + 1}`,
        selectedCards: sanitizeStringArray(item.selectedCards, 8, 120),
        messyText: sanitizeText(item.messyText, 500),
        ...(followUp ? { followUpQuestion: followUp } : {}),
        response: {
          whatYoureReallyAsking: what,
          honestAnswer: answer,
          tinyStepToday: step,
          followUps: sanitizeStringArray(resp.followUps, 3, 140),
        },
        timestamp: sanitizeText(item.timestamp, 40),
      };
    })
    .filter((d): d is DoubtEntry => d !== null);
}

function sanitizeStoredExploredCareers(
  raw: unknown
): Record<string, ExploredCareerDetails> {
  if (!isPlainRecord(raw)) {
    return {};
  }
  const out: Record<string, ExploredCareerDetails> = {};
  for (const [id, entry] of Object.entries(raw).slice(0, 30)) {
    const cleanId = sanitizeText(id, 80);
    if (!cleanId || !isPlainRecord(entry)) {
      continue;
    }
    const title = sanitizeText(entry.title, 100);
    if (!title) {
      continue;
    }
    const rc = isPlainRecord(entry.realityCheck) ? entry.realityCheck : {};
    const diffRaw = sanitizeText(rc.difficulty, 20);
    const difficulty: CareerDifficulty =
      diffRaw === 'Easy' || diffRaw === 'Hard' ? diffRaw : 'Medium';

    out[cleanId] = {
      id: sanitizeText(entry.id, 80) || cleanId,
      title,
      domainLabel: sanitizeText(entry.domainLabel, 50) || 'Tech',
      dayInTheLife: sanitizeStringArray(entry.dayInTheLife, 3, 180),
      realityCheck: {
        indiaEntrySalary: sanitizeText(rc.indiaEntrySalary, 45) || '₹4–7 LPA',
        workHours: sanitizeText(rc.workHours, 40) || '40–45 hrs/week',
        difficulty,
        disclaimer:
          sanitizeText(rc.disclaimer, 120) ||
          'Estimates, check before deciding.',
      },
      skillsNeeded: sanitizeStringArray(entry.skillsNeeded, 6, 60),
      honestChallenge: sanitizeText(entry.honestChallenge, 240),
    };
  }
  return out;
}

function sanitizeStoredTriedTasks(raw: unknown): TriedTaskEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .slice(0, 30)
    .filter(isPlainRecord)
    .map((item, idx) => {
      const careerId = sanitizeText(item.careerId, 80);
      const careerTitle = sanitizeText(item.careerTitle, 100);
      const taskTitle = sanitizeText(item.taskTitle, 90);
      if (!careerId || !careerTitle || !taskTitle) {
        return null;
      }
      const ratingRaw = item.rating;
      const rating: TryItRating | null =
        ratingRaw === 'yes' || ratingRaw === 'meh' || ratingRaw === 'no'
          ? ratingRaw
          : null;
      return {
        id: sanitizeText(item.id, 60) || `try-${idx + 1}`,
        careerId,
        careerTitle,
        taskTitle,
        prompt: sanitizeText(item.prompt, 280),
        steps: sanitizeStringArray(item.steps, 4, 160),
        userAnswer: sanitizeText(item.userAnswer, 1000),
        feedback: sanitizeText(item.feedback, 450),
        whatWorked: sanitizeText(item.whatWorked, 220),
        rating,
        updatedAt: sanitizeText(item.updatedAt, 40),
      };
    })
    .filter((t): t is TriedTaskEntry => t !== null);
}

function sanitizeStoredSkillStatusByCareer(
  raw: unknown
): Record<string, Record<string, SkillStatus>> {
  if (!isPlainRecord(raw)) {
    return {};
  }
  const out: Record<string, Record<string, SkillStatus>> = {};
  for (const [careerId, statusMap] of Object.entries(raw).slice(0, 20)) {
    const cleanCareerId = sanitizeText(careerId, 80);
    if (!cleanCareerId || !isPlainRecord(statusMap)) {
      continue;
    }
    const cleanSkills: Record<string, SkillStatus> = {};
    for (const [skill, status] of Object.entries(statusMap).slice(0, 30)) {
      const cleanSkill = sanitizeText(skill, 80);
      if (cleanSkill && (status === 'have' || status === 'learn')) {
        cleanSkills[cleanSkill] = status;
      }
    }
    out[cleanCareerId] = cleanSkills;
  }
  return out;
}

function sanitizeStoredOpportunityItem(
  raw: unknown,
  idx: number
): OpportunityItem | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  const title = sanitizeText(raw.title, 120);
  const fitReason = sanitizeText(raw.fitReason, 320);
  if (!title || !fitReason) {
    return null;
  }

  const catRaw = sanitizeText(raw.category, 20);
  const category: OpportunityItem['category'] =
    catRaw === 'hackathon' ||
    catRaw === 'internship' ||
    catRaw === 'opensource' ||
    catRaw === 'competition'
      ? catRaw
      : 'hackathon';

  const readyRaw = sanitizeText(raw.readiness, 40);
  const readiness: OpportunityReadiness =
    readyRaw === 'Apply now' ||
    readyRaw === 'Ready after Week 2' ||
    readyRaw === 'Build portfolio first'
      ? readyRaw
      : 'Ready after Week 2';

  return {
    id: sanitizeText(raw.id, 70) || `opp-${idx + 1}`,
    title,
    organizer: sanitizeText(raw.organizer, 90) || 'Community / Tech Partner',
    category,
    timingOrWindow: sanitizeText(raw.timingOrWindow, 70) || 'Rolling / Annual',
    mode: sanitizeText(raw.mode, 60) || 'Online',
    fitReason,
    readiness,
    firstStep:
      sanitizeText(raw.firstStep, 220) ||
      'Check eligibility and bookmark the portal.',
    honestRealityCheck:
      sanitizeText(raw.honestRealityCheck, 240) ||
      'Great for building portfolio proof even as a first-year student.',
    url: sanitizeHttpsUrl(raw.url, 'https://devfolio.co'),
    isLiveGrounded: Boolean(raw.isLiveGrounded),
  };
}

function sanitizeStoredOpportunitiesByKey(
  raw: unknown
): Record<string, OpportunityRadarResult> {
  if (!isPlainRecord(raw)) {
    return {};
  }
  const out: Record<string, OpportunityRadarResult> = {};
  for (const [key, entry] of Object.entries(raw).slice(0, 20)) {
    const cleanKey = sanitizeText(key, 100);
    if (!cleanKey || !isPlainRecord(entry)) {
      continue;
    }
    const rawItems = Array.isArray(entry.opportunities)
      ? entry.opportunities
      : [];
    const opportunities = rawItems
      .slice(0, 10)
      .map((item, idx) => sanitizeStoredOpportunityItem(item, idx))
      .filter((item): item is OpportunityItem => item !== null);
    if (opportunities.length === 0) {
      continue;
    }

    const rawSources = Array.isArray(entry.verifiedSources)
      ? entry.verifiedSources
      : [];
    const verifiedSources: OpportunitySourceLink[] = rawSources
      .slice(0, 8)
      .filter(isPlainRecord)
      .map((src) => ({
        title: sanitizeText(src.title, 100) || 'Verified web source',
        url: sanitizeHttpsUrl(src.url, ''),
      }))
      .filter((src) => src.url.length > 0);

    out[cleanKey] = {
      careerTitle: sanitizeText(entry.careerTitle, 100) || 'Your Career Path',
      generatedAt: sanitizeText(entry.generatedAt, 40),
      summaryNote: sanitizeText(entry.summaryNote, 280),
      opportunities,
      verifiedSources,
      usedLiveSearch: Boolean(entry.usedLiveSearch),
    };
  }
  return out;
}

function sanitizeStoredOpportunityBookmarks(
  rawIds: unknown,
  rawStatusMap: unknown
): {
  savedOpportunityIds: string[];
  opportunityStatusById: Record<string, OpportunityBookmarkStatus>;
} {
  const statusMap: Record<string, OpportunityBookmarkStatus> = {};

  if (isPlainRecord(rawStatusMap)) {
    for (const [oppId, status] of Object.entries(rawStatusMap).slice(0, 60)) {
      const cleanId = sanitizeText(oppId, 70);
      if (cleanId && (status === 'saved' || status === 'applied')) {
        statusMap[cleanId] = status;
      }
    }
  }

  for (const id of sanitizeStringArray(rawIds, 60, 70)) {
    if (!statusMap[id]) {
      statusMap[id] = 'saved';
    }
  }

  return {
    savedOpportunityIds: Object.keys(statusMap),
    opportunityStatusById: statusMap,
  };
}

export function createInitialState(): StudentState {
  return {
    stage: 'welcome',
    isDemo: false,
    isSampleResult: false,
    currentQuestionIndex: 0,
    answers: createEmptyAnswers(),
    pathsAnswersHash: null,
    suggestedPaths: [],
    chosenPathId: null,
    roadmapsByPathId: {},
    roadmap: [],
    activeWeekNumber: 1,
    honestMode: false,
    adaptationHistory: [],
    chatMessages: [],
    doubts: [],
    exploredCareersById: {},
    activeExploredCareerId: null,
    triedTasks: [],
    skillStatusByCareer: {},
    opportunitiesByKey: {},
    savedOpportunityIds: [],
    opportunityStatusById: {},
  };
}

export function hasSavedProgress(state: StudentState): boolean {
  return (
    state.suggestedPaths.length > 0 ||
    state.chosenPathId !== null ||
    state.roadmap.length > 0 ||
    state.triedTasks.length > 0 ||
    Object.keys(state.exploredCareersById).length > 0 ||
    state.doubts.length > 0 ||
    state.savedOpportunityIds.length > 0
  );
}

export function loadStudentState(
  storage: StorageLike | null = getDefaultStorage()
): StudentState {
  try {
    if (!storage) {
      return createInitialState();
    }
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }

    const parsed = safeParseJson<Record<string, unknown> | null>(raw, null);
    if (!isPlainRecord(parsed)) {
      return createInitialState();
    }

    const base = createInitialState();
    const rawStage = typeof parsed.stage === 'string' ? parsed.stage : '';
    const stage: AppStage = VALID_STAGES.has(rawStage as AppStage)
      ? (rawStage as AppStage)
      : 'welcome';

    const rawQIndex = Number(parsed.currentQuestionIndex);
    const currentQuestionIndex = Number.isFinite(rawQIndex)
      ? Math.max(0, Math.min(QUESTION_KEYS.length - 1, Math.round(rawQIndex)))
      : 0;

    const rawWeekNum = Number(parsed.activeWeekNumber);
    const activeWeekNumber = Number.isFinite(rawWeekNum)
      ? Math.max(1, Math.min(4, Math.round(rawWeekNum)))
      : 1;

    const suggestedPaths = Array.isArray(parsed.suggestedPaths)
      ? parsed.suggestedPaths
          .slice(0, 5)
          .map((p, idx) => sanitizeStoredPath(p, idx))
          .filter((p): p is CareerPathSuggestion => p !== null)
      : [];

    const chosenPathId =
      typeof parsed.chosenPathId === 'string'
        ? sanitizeText(parsed.chosenPathId, 80) || null
        : null;

    const activeExploredCareerId =
      typeof parsed.activeExploredCareerId === 'string'
        ? sanitizeText(parsed.activeExploredCareerId, 80) || null
        : null;

    const bookmarks = sanitizeStoredOpportunityBookmarks(
      parsed.savedOpportunityIds,
      parsed.opportunityStatusById
    );

    const merged: StudentState = {
      ...base,
      stage,
      isDemo: Boolean(parsed.isDemo),
      isSampleResult: Boolean(parsed.isSampleResult),
      currentQuestionIndex,
      answers: sanitizeStoredAnswers(parsed.answers),
      pathsAnswersHash:
        typeof parsed.pathsAnswersHash === 'string'
          ? sanitizeText(parsed.pathsAnswersHash, 120) || null
          : null,
      suggestedPaths,
      chosenPathId,
      roadmapsByPathId: sanitizeStoredRoadmapsByPathId(parsed.roadmapsByPathId),
      roadmap: sanitizeStoredRoadmap(parsed.roadmap),
      activeWeekNumber,
      honestMode: Boolean(parsed.honestMode),
      adaptationHistory: sanitizeStoredAdaptationHistory(
        parsed.adaptationHistory
      ),
      chatMessages: sanitizeStoredChatMessages(parsed.chatMessages),
      doubts: sanitizeStoredDoubts(parsed.doubts),
      exploredCareersById: sanitizeStoredExploredCareers(
        parsed.exploredCareersById
      ),
      activeExploredCareerId,
      triedTasks: sanitizeStoredTriedTasks(parsed.triedTasks),
      skillStatusByCareer: sanitizeStoredSkillStatusByCareer(
        parsed.skillStatusByCareer
      ),
      opportunitiesByKey: sanitizeStoredOpportunitiesByKey(
        parsed.opportunitiesByKey
      ),
      savedOpportunityIds: bookmarks.savedOpportunityIds,
      opportunityStatusById: bookmarks.opportunityStatusById,
    };

    if (
      merged.stage === 'agent' &&
      (!merged.chosenPathId || merged.roadmap.length === 0)
    ) {
      merged.stage = merged.suggestedPaths.length > 0 ? 'suggest' : 'welcome';
    } else if (merged.stage === 'roadmap' && merged.roadmap.length === 0) {
      merged.stage = merged.suggestedPaths.length > 0 ? 'suggest' : 'welcome';
    } else if (
      merged.stage === 'suggest' &&
      merged.suggestedPaths.length === 0
    ) {
      merged.stage = 'discover';
    } else if (merged.stage === 'welcome' && hasSavedProgress(merged)) {
      merged.stage = 'home';
    }

    return merged;
  } catch {
    return createInitialState();
  }
}

export function saveStudentState(
  state: StudentState,
  storage: StorageLike | null = getDefaultStorage()
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearStudentState(
  storage: StorageLike | null = getDefaultStorage()
): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

const BACKUP_RECOGNIZED_KEYS = [
  'answers',
  'suggestedPaths',
  'roadmap',
  'doubts',
  'triedTasks',
  'exploredCareersById',
  'savedOpportunityIds',
  'opportunityStatusById',
  'stage',
];

export function serializeStudentStateBackup(state: StudentState): string {
  return JSON.stringify(
    {
      app: 'second-compass',
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

export function parseBackupStudentState(rawJson: string): {
  state: StudentState | null;
  error: string | null;
} {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    return { state: null, error: 'Selected backup file is empty.' };
  }
  if (rawJson.length > 750_000) {
    return { state: null, error: 'Backup file is too large to restore.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      state: null,
      error: 'That file is not valid Second Compass JSON.',
    };
  }

  if (!isPlainRecord(parsed)) {
    return { state: null, error: 'Backup JSON must be an object.' };
  }

  if (parsed.app !== undefined && parsed.app !== 'second-compass') {
    return {
      state: null,
      error: 'This JSON file is not a Second Compass backup.',
    };
  }

  const candidate = isPlainRecord(parsed.state) ? parsed.state : parsed;
  const hasRecognizedShape = BACKUP_RECOGNIZED_KEYS.some((key) =>
    Object.prototype.hasOwnProperty.call(candidate, key)
  );
  if (!hasRecognizedShape) {
    return {
      state: null,
      error: 'Backup file does not contain Second Compass progress fields.',
    };
  }

  const memStore = new Map<string, string>();
  memStore.set(STORAGE_KEY, JSON.stringify(candidate));
  const memStorage: StorageLike = {
    getItem: (key: string) => memStore.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memStore.set(key, value);
    },
    removeItem: (key: string) => {
      memStore.delete(key);
    },
  };

  const sanitized = loadStudentState(memStorage);
  return { state: sanitized, error: null };
}
