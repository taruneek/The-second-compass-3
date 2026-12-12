import { sanitizeAnswersPayload, type SanitizedAnswersMap } from './prompts.ts';
import {
  type ChosenPathInput,
  type CanonicalPathKey,
  sanitizeChosenPathInput,
} from './utils/routeHelpers.ts';
import { sanitizeStringArray, sanitizeText } from '../src/utils/sanitize.ts';

export class RequestValidationError extends Error {
  readonly status = 400;

  constructor(message: string) {
    super(message);
    this.name = 'RequestValidationError';
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertOptionalPlainObject(
  value: unknown,
  label: string
): Record<string, unknown> | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!isPlainObject(value)) {
    throw new RequestValidationError(`Invalid ${label} payload.`);
  }
  return value;
}

function assertBoundedString(
  value: unknown,
  label: string,
  maxLength = 1200
): string {
  if (typeof value !== 'string') {
    throw new RequestValidationError(`Invalid ${label} value.`);
  }
  if (value.length > maxLength * 2) {
    throw new RequestValidationError(`${label} exceeds allowed length.`);
  }
  return sanitizeText(value, maxLength);
}

const ALLOWED_ANSWER_KEYS = new Set([
  'branch',
  'semester',
  'freeTime',
  'creativeInterests',
  'techSkills',
  'studyDislikes',
  'weeklyHours',
  'imaginedWork',
]);

function validateStrictAnswers(
  raw: unknown,
  required: true
): SanitizedAnswersMap;
function validateStrictAnswers(
  raw: unknown,
  required: false
): SanitizedAnswersMap | null;
function validateStrictAnswers(
  raw: unknown,
  required: boolean
): SanitizedAnswersMap | null {
  if (raw === undefined || raw === null) {
    if (required) {
      throw new RequestValidationError('Missing student discovery answers.');
    }
    return null;
  }

  if (!isPlainObject(raw)) {
    throw new RequestValidationError('Invalid student discovery answers.');
  }

  const keys = Object.keys(raw);
  if (keys.length > 16) {
    throw new RequestValidationError('Too many discovery answer fields.');
  }

  for (const key of keys) {
    if (!ALLOWED_ANSWER_KEYS.has(key)) {
      throw new RequestValidationError(
        `Unexpected discovery answer field: ${key}.`
      );
    }
    const entry = raw[key];
    if (entry === undefined || entry === null) {
      continue;
    }
    if (!isPlainObject(entry)) {
      throw new RequestValidationError(`Invalid answer entry for ${key}.`);
    }
    if (entry.selected !== undefined) {
      if (
        !Array.isArray(entry.selected) ||
        entry.selected.length > 20 ||
        entry.selected.some((item) => typeof item !== 'string')
      ) {
        throw new RequestValidationError(
          `Invalid selected options for ${key}.`
        );
      }
    }
    if (entry.note !== undefined && typeof entry.note !== 'string') {
      throw new RequestValidationError(`Invalid note for ${key}.`);
    }
  }

  const sanitized = sanitizeAnswersPayload(raw);
  if (!sanitized && required) {
    throw new RequestValidationError('Missing student discovery answers.');
  }
  return sanitized;
}

function validateStrictChosenPath(
  raw: unknown,
  required: true
): CanonicalPathKey;
function validateStrictChosenPath(
  raw: unknown,
  required: false
): CanonicalPathKey | null;
function validateStrictChosenPath(
  raw: unknown,
  required: boolean
): CanonicalPathKey | null {
  if (raw === undefined || raw === null) {
    if (required) {
      throw new RequestValidationError(
        'Missing student profile or chosen career path.'
      );
    }
    return null;
  }

  if (!isPlainObject(raw)) {
    throw new RequestValidationError('Invalid career path payload.');
  }

  if (raw.skillsNeeded !== undefined) {
    if (
      !Array.isArray(raw.skillsNeeded) ||
      raw.skillsNeeded.length > 12 ||
      raw.skillsNeeded.some((item) => typeof item !== 'string')
    ) {
      throw new RequestValidationError('Invalid skills list in career path.');
    }
  }

  const canonical = sanitizeChosenPathInput(raw as ChosenPathInput);
  if (!canonical && required) {
    throw new RequestValidationError(
      'Missing student profile or chosen career path.'
    );
  }
  return canonical;
}

function validateRoadmapArray(raw: unknown): Array<{
  weekNumber?: unknown;
  theme?: unknown;
  tasks?: Array<{ label?: unknown; done?: unknown }>;
}> {
  if (raw === undefined || raw === null) {
    return [];
  }
  if (!Array.isArray(raw) || raw.length > 8) {
    throw new RequestValidationError('Invalid roadmap payload.');
  }
  return raw.map((item) => {
    if (!isPlainObject(item)) {
      throw new RequestValidationError('Invalid roadmap week entry.');
    }
    if (
      item.tasks !== undefined &&
      (!Array.isArray(item.tasks) || item.tasks.length > 12)
    ) {
      throw new RequestValidationError('Invalid tasks list in roadmap.');
    }
    return item as {
      weekNumber?: unknown;
      theme?: unknown;
      tasks?: Array<{ label?: unknown; done?: unknown }>;
    };
  });
}

function validateBoundedArray(
  raw: unknown,
  label: string,
  maxItems = 20
): unknown[] {
  if (raw === undefined || raw === null) {
    return [];
  }
  if (!Array.isArray(raw) || raw.length > maxItems) {
    throw new RequestValidationError(`Invalid ${label} list.`);
  }
  return raw;
}

export function validateSuggestPathsBody(body: unknown): {
  answers: SanitizedAnswersMap;
  excludePaths: string[];
  forceRefresh: boolean;
} {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError('Missing student discovery answers.');
  }

  if (
    obj.excludePaths !== undefined &&
    (!Array.isArray(obj.excludePaths) ||
      obj.excludePaths.length > 20 ||
      obj.excludePaths.some((item) => typeof item !== 'string'))
  ) {
    throw new RequestValidationError('Invalid excludePaths list.');
  }

  return {
    answers: validateStrictAnswers(obj.answers, true),
    excludePaths: sanitizeStringArray(obj.excludePaths, 15, 140),
    forceRefresh: Boolean(obj.forceRefresh),
  };
}

export function validateRoadmapWeekBody(body: unknown): {
  answers: SanitizedAnswersMap;
  canonicalPath: CanonicalPathKey;
  weekNumber: number;
  weekOneContext: string;
} {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError(
      'Missing student profile or chosen career path.'
    );
  }

  const answers = validateStrictAnswers(obj.answers, true);
  const canonicalPath = validateStrictChosenPath(obj.chosenPath, true);

  let weekNumber = 1;
  if (obj.weekNumber !== undefined) {
    if (
      typeof obj.weekNumber !== 'number' ||
      !Number.isFinite(obj.weekNumber) ||
      obj.weekNumber < 1 ||
      obj.weekNumber > 4
    ) {
      throw new RequestValidationError('Week number must be between 1 and 4.');
    }
    weekNumber = Math.round(obj.weekNumber);
  }

  const weekOneContext =
    obj.weekOneContext !== undefined
      ? assertBoundedString(obj.weekOneContext, 'weekOneContext', 160)
      : '';

  return {
    answers,
    canonicalPath,
    weekNumber,
    weekOneContext,
  };
}

export function validateAdaptWeekBody(body: unknown): {
  answers: SanitizedAnswersMap;
  pathTitle: string;
  currentWeek: {
    weekNumber?: unknown;
    theme?: unknown;
    tasks?: Array<{ label?: unknown; done?: unknown }>;
  };
  nextWeek: {
    weekNumber?: unknown;
    theme?: unknown;
    project?: { title?: unknown };
  } | null;
  pastDoubts: unknown[];
  honestMode: boolean;
} {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError('Missing week data to adapt.');
  }

  const answers = validateStrictAnswers(obj.answers, true);
  const chosenPath = validateStrictChosenPath(obj.chosenPath, true);
  const currentWeekObj = assertOptionalPlainObject(
    obj.currentWeek,
    'currentWeek'
  );
  if (!currentWeekObj) {
    throw new RequestValidationError('Missing week data to adapt.');
  }

  if (
    currentWeekObj.tasks !== undefined &&
    (!Array.isArray(currentWeekObj.tasks) || currentWeekObj.tasks.length > 12)
  ) {
    throw new RequestValidationError('Invalid currentWeek tasks.');
  }

  const nextWeekObj =
    obj.nextWeek === null || obj.nextWeek === undefined
      ? null
      : assertOptionalPlainObject(obj.nextWeek, 'nextWeek');

  return {
    answers,
    pathTitle: chosenPath.title,
    currentWeek: currentWeekObj as {
      weekNumber?: unknown;
      theme?: unknown;
      tasks?: Array<{ label?: unknown; done?: unknown }>;
    },
    nextWeek: nextWeekObj
      ? (nextWeekObj as {
          weekNumber?: unknown;
          theme?: unknown;
          project?: { title?: unknown };
        })
      : null,
    pastDoubts: validateBoundedArray(obj.pastDoubts, 'pastDoubts', 20),
    honestMode: Boolean(obj.honestMode),
  };
}

export function validateAgentChatBody(body: unknown) {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError(
      'Please enter a message for your career agent.'
    );
  }

  const rawMessage =
    typeof obj.message === 'string' ? sanitizeText(obj.message, 600) : '';
  if (!rawMessage) {
    throw new RequestValidationError(
      'Please enter a message for your career agent.'
    );
  }

  const chosenPathObj =
    obj.chosenPath === null || obj.chosenPath === undefined
      ? null
      : assertOptionalPlainObject(obj.chosenPath, 'chosenPath');

  const screenContextObj = assertOptionalPlainObject(
    obj.screenContext,
    'screenContext'
  );

  const activeWeekNumber =
    typeof obj.activeWeekNumber === 'number' &&
    Number.isFinite(obj.activeWeekNumber)
      ? Math.min(4, Math.max(1, Math.round(obj.activeWeekNumber)))
      : 1;

  return {
    answers: validateStrictAnswers(obj.answers, false),
    chosenPath: chosenPathObj
      ? {
          title: chosenPathObj.title,
          domainLabel: chosenPathObj.domainLabel,
          honestChallenge: chosenPathObj.honestChallenge,
        }
      : null,
    roadmap: validateRoadmapArray(obj.roadmap),
    activeWeekNumber,
    adaptationHistory: validateBoundedArray(
      obj.adaptationHistory,
      'adaptationHistory',
      20
    ),
    pastDoubts: validateBoundedArray(obj.pastDoubts, 'pastDoubts', 20),
    triedTasks: validateBoundedArray(obj.triedTasks, 'triedTasks', 20),
    screenContext: screenContextObj
      ? {
          stage: screenContextObj.stage,
          exploredCareerTitle: screenContextObj.exploredCareerTitle,
        }
      : undefined,
    honestMode: Boolean(obj.honestMode),
    chatHistory: validateBoundedArray(obj.chatHistory, 'chatHistory', 30),
    rawMessage,
  };
}

export function validateDecodeDoubtBody(body: unknown) {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError(
      'Tap at least one feeling card or write a few words about what is on your mind.'
    );
  }

  if (
    obj.selectedCards !== undefined &&
    (!Array.isArray(obj.selectedCards) ||
      obj.selectedCards.length > 12 ||
      obj.selectedCards.some((c) => typeof c !== 'string'))
  ) {
    throw new RequestValidationError('Invalid selectedCards payload.');
  }

  const selectedCards = sanitizeStringArray(obj.selectedCards, 8, 120);
  const messyText =
    obj.messyText !== undefined
      ? assertBoundedString(obj.messyText, 'messyText', 500)
      : '';
  const followUpQuestion =
    obj.followUpQuestion !== undefined
      ? assertBoundedString(obj.followUpQuestion, 'followUpQuestion', 240)
      : '';

  if (selectedCards.length === 0 && !messyText && !followUpQuestion) {
    throw new RequestValidationError(
      'Tap at least one feeling card or write a few words about what is on your mind.'
    );
  }

  const chosenPathObj =
    obj.chosenPath === null || obj.chosenPath === undefined
      ? null
      : assertOptionalPlainObject(obj.chosenPath, 'chosenPath');

  return {
    selectedCards,
    messyText,
    followUpQuestion,
    answers: validateStrictAnswers(obj.answers, false),
    chosenPathTitle:
      typeof chosenPathObj?.title === 'string'
        ? sanitizeText(chosenPathObj.title, 100)
        : '',
    roadmap: validateRoadmapArray(obj.roadmap),
    pastDoubts: validateBoundedArray(obj.pastDoubts, 'pastDoubts', 20),
  };
}

export function validateExploreCareerBody(body: unknown) {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError('Please choose a career to explore.');
  }

  const careerId =
    typeof obj.careerId === 'string' ? sanitizeText(obj.careerId, 80) : '';
  const careerTitle =
    typeof obj.careerTitle === 'string'
      ? sanitizeText(obj.careerTitle, 100)
      : '';

  if (!careerId || !careerTitle) {
    throw new RequestValidationError('Please choose a career to explore.');
  }

  const domainLabel =
    obj.domainLabel !== undefined
      ? assertBoundedString(obj.domainLabel, 'domainLabel', 60)
      : '';

  return {
    careerId,
    careerTitle,
    domainLabel,
    answers: validateStrictAnswers(obj.answers, false),
  };
}

export function validateTryItTaskBody(body: unknown) {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError(
      'Please choose a career before starting a Try-it task.'
    );
  }

  const careerId =
    typeof obj.careerId === 'string' ? sanitizeText(obj.careerId, 80) : '';
  const careerTitle =
    typeof obj.careerTitle === 'string'
      ? sanitizeText(obj.careerTitle, 100)
      : '';

  if (!careerId || !careerTitle) {
    throw new RequestValidationError(
      'Please choose a career before starting a Try-it task.'
    );
  }

  return {
    careerId,
    careerTitle,
    answers: validateStrictAnswers(obj.answers, false),
  };
}

export function validateTryItFeedbackBody(body: unknown) {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError(
      'Please write a short attempt before submitting.'
    );
  }

  const careerTitle =
    typeof obj.careerTitle === 'string'
      ? sanitizeText(obj.careerTitle, 100)
      : '';
  const userAnswer =
    typeof obj.userAnswer === 'string'
      ? sanitizeText(obj.userAnswer, 1000)
      : '';

  if (!careerTitle || !userAnswer) {
    throw new RequestValidationError(
      'Please write a short attempt before submitting.'
    );
  }

  const taskTitle =
    obj.taskTitle !== undefined
      ? assertBoundedString(obj.taskTitle, 'taskTitle', 100)
      : '';
  const prompt =
    obj.prompt !== undefined
      ? assertBoundedString(obj.prompt, 'prompt', 300)
      : '';

  return {
    careerTitle,
    taskTitle,
    prompt,
    userAnswer,
  };
}

const VALID_OPPORTUNITY_CATEGORIES = new Set([
  'all',
  'hackathon',
  'internship',
  'opensource',
  'competition',
]);

export function validateOpportunitiesBody(body: unknown) {
  const obj = assertOptionalPlainObject(body, 'request');
  if (!obj) {
    throw new RequestValidationError(
      'Missing career or student details to search for opportunities.'
    );
  }

  const chosenPath = validateStrictChosenPath(obj.chosenPath, false);
  const answers = validateStrictAnswers(obj.answers, false);
  const rawCareerTitle =
    typeof obj.careerTitle === 'string'
      ? sanitizeText(obj.careerTitle, 100)
      : '';

  const careerTitle = chosenPath?.title || rawCareerTitle;
  if (!careerTitle && !answers) {
    throw new RequestValidationError(
      'Pick a career path or complete the check-in first to find matched opportunities.'
    );
  }

  const categoryRaw =
    typeof obj.category === 'string'
      ? sanitizeText(obj.category, 24).toLowerCase()
      : 'all';
  const category = VALID_OPPORTUNITY_CATEGORIES.has(categoryRaw)
    ? (categoryRaw as
        'all' | 'hackathon' | 'internship' | 'opensource' | 'competition')
    : 'all';

  if (
    obj.roadmapSkills !== undefined &&
    (!Array.isArray(obj.roadmapSkills) ||
      obj.roadmapSkills.length > 16 ||
      obj.roadmapSkills.some((item) => typeof item !== 'string'))
  ) {
    throw new RequestValidationError('Invalid roadmapSkills list.');
  }

  const roadmapSkills = sanitizeStringArray(obj.roadmapSkills, 12, 60);
  const locationHint =
    obj.locationHint !== undefined
      ? assertBoundedString(obj.locationHint, 'locationHint', 80)
      : 'India / Global Remote';

  return {
    careerTitle: careerTitle || 'First-Year College Exploration',
    chosenPath,
    answers,
    category,
    roadmapSkills,
    locationHint: locationHint || 'India / Global Remote',
    forceRefresh: Boolean(obj.forceRefresh),
  };
}

const VALID_FEEDBACK_TARGETS = new Set([
  'path',
  'roadmap_week',
  'doubt',
  'app',
]);

export type FeedbackTargetType = 'path' | 'roadmap_week' | 'doubt' | 'app';
export type FeedbackRating = 'up' | 'down';

export function validateFeedbackBody(body: unknown): {
  targetType: FeedbackTargetType;
  targetId: string;
  rating: FeedbackRating;
  comment: string;
} {
  const obj = assertOptionalPlainObject(body, 'feedback');
  if (!obj) {
    throw new RequestValidationError('Invalid feedback payload.');
  }

  const targetTypeRaw =
    typeof obj.targetType === 'string'
      ? sanitizeText(obj.targetType, 30).toLowerCase()
      : '';
  if (!VALID_FEEDBACK_TARGETS.has(targetTypeRaw)) {
    throw new RequestValidationError('Invalid feedback targetType.');
  }

  const ratingRaw =
    typeof obj.rating === 'string'
      ? sanitizeText(obj.rating, 10).toLowerCase()
      : '';
  if (ratingRaw !== 'up' && ratingRaw !== 'down') {
    throw new RequestValidationError('Rating must be "up" or "down".');
  }

  const targetId =
    obj.targetId !== undefined
      ? assertBoundedString(obj.targetId, 'targetId', 100)
      : 'general';
  const comment =
    obj.comment !== undefined
      ? assertBoundedString(obj.comment, 'comment', 280)
      : '';

  return {
    targetType: targetTypeRaw as FeedbackTargetType,
    targetId: targetId || 'general',
    rating: ratingRaw,
    comment,
  };
}
