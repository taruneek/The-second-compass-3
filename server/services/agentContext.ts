import {
  CONCISE_BUDGET_RULE,
  formatDoubtsSummary,
  formatFocusedSnapshot,
  PERSONALIZATION_RULE,
  type sanitizeAnswersPayload,
  wrapStudentInput,
} from '../prompts.ts';
import { SAFETY_SYSTEM_RULE } from '../safety.ts';
import { sanitizeText } from '../../src/utils/sanitize.ts';

export interface RawWeekSummaryInput {
  weekNumber?: unknown;
  theme?: unknown;
  tasks?: Array<{ label?: unknown; done?: unknown }>;
}

type ValidatedAnswers = ReturnType<typeof sanitizeAnswersPayload>;

export function buildAdaptWeekPrompt(params: {
  answers: NonNullable<ValidatedAnswers>;
  pathTitle: unknown;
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
  pastDoubts: unknown;
  honestMode: boolean;
}) {
  const tasks = Array.isArray(params.currentWeek.tasks)
    ? params.currentWeek.tasks
    : [];
  const completed = tasks
    .filter((t) => Boolean(t.done))
    .map((t) => wrapStudentInput(t.label, 120))
    .filter(Boolean);
  const skipped = tasks
    .filter((t) => !t.done)
    .map((t) => wrapStudentInput(t.label, 120))
    .filter(Boolean);

  const currentWeekNum = Number(params.currentWeek.weekNumber) || 1;
  const targetWeekNum = params.nextWeek
    ? Number(params.nextWeek.weekNumber) || currentWeekNum + 1
    : currentWeekNum + 1;

  const toneInstruction = params.honestMode
    ? 'HONEST MODE IS ON. Skip soft encouragement—point out skipped work candidly and adjust next week’s scope to match reality.'
    : 'Supportive senior-student mode: warm, pragmatic, zero guilt.';

  const safePathTitle = wrapStudentInput(params.pathTitle, 100);
  const safeCurrentTheme = wrapStudentInput(params.currentWeek.theme, 80);
  const safeNextTheme = params.nextWeek
    ? wrapStudentInput(params.nextWeek.theme, 80)
    : '';
  const safeNextProject = params.nextWeek
    ? wrapStudentInput(params.nextWeek.project?.title, 80)
    : '';

  const contents =
    `Student: ${formatFocusedSnapshot(params.answers)}\n` +
    `Path: ${safePathTitle}\n` +
    `Past doubts:\n${formatDoubtsSummary(params.pastDoubts)}\n` +
    `Finished Week ${currentWeekNum} (${safeCurrentTheme}): ` +
    `Done [${completed.join('; ') || 'None'}] | Skipped [${skipped.join('; ') || 'None'}]\n` +
    (params.nextWeek
      ? `Planned Week ${targetWeekNum}: ${safeNextTheme} | Project: ${safeNextProject}`
      : `Design an adapted Week ${targetWeekNum} continuation plan.`);

  const systemInstruction =
    `You are the AI Career Agent in Second Compass. ${toneInstruction} ${PERSONALIZATION_RULE} ${CONCISE_BUDGET_RULE} ` +
    'Keep mini-projects and learning resources suited to the student’s actual path domain (only use GitHub/repos for coding/software paths; use showcaseTip and portfolios/case studies/mood boards/briefs for non-tech paths). ' +
    'Explain clearly in adaptationReason why next week changed based on done/skipped tasks and past doubts.';

  return { targetWeekNum, contents, systemInstruction };
}

export interface RawTriedTaskInput {
  careerTitle?: unknown;
  taskTitle?: unknown;
  rating?: unknown;
  userAnswer?: unknown;
}

export function formatTriedTasksSummary(rawTried: unknown): string {
  if (!Array.isArray(rawTried) || rawTried.length === 0) {
    return 'None tried yet.';
  }

  return rawTried
    .slice(-5)
    .map((item) => {
      const t = (
        item && typeof item === 'object' ? item : {}
      ) as RawTriedTaskInput;
      const career = wrapStudentInput(t.careerTitle, 60) || 'Career';
      const title = wrapStudentInput(t.taskTitle, 70);
      const ratingRaw = sanitizeText(t.rating, 10).toLowerCase();
      const ratingLabel =
        ratingRaw === 'yes'
          ? 'Enjoyed: Yes'
          : ratingRaw === 'meh'
            ? 'Enjoyed: Meh'
            : ratingRaw === 'no'
              ? 'Enjoyed: No'
              : 'Not rated';
      return `- ${career}${title ? ` (${title})` : ''}: ${ratingLabel}`;
    })
    .join('\n');
}

export function buildAgentChatPrompts(params: {
  answers: ValidatedAnswers;
  chosenPath?: {
    title?: unknown;
    domainLabel?: unknown;
    honestChallenge?: unknown;
  } | null;
  roadmap: RawWeekSummaryInput[];
  activeWeekNumber: number;
  adaptationHistory: unknown[];
  pastDoubts: unknown;
  triedTasks?: unknown;
  screenContext?: {
    stage?: unknown;
    exploredCareerTitle?: unknown;
  };
  honestMode: boolean;
  chatHistory: unknown[];
  rawMessage: string;
}) {
  const activeWeek = params.roadmap.find(
    (w) => Number(w.weekNumber) === params.activeWeekNumber
  );
  const activeTasksText = Array.isArray(activeWeek?.tasks)
    ? activeWeek.tasks
        .slice(0, 5)
        .map(
          (t) =>
            `${t.done ? '[done]' : '[todo]'} ${wrapStudentInput(t.label, 90)}`
        )
        .join('; ')
    : 'No tasks yet.';

  const progressLine =
    params.roadmap.length > 0
      ? params.roadmap
          .slice(0, 4)
          .map((w) => {
            const tasks = Array.isArray(w.tasks) ? w.tasks : [];
            const done = tasks.filter((t) => Boolean(t.done)).length;
            return `W${Number(w.weekNumber) || 1}:${done}/${tasks.length}`;
          })
          .join(', ')
      : 'No 4-week plan started yet.';

  const latestAdaptation = params.adaptationHistory.slice(-1)[0] as
    { fromWeek?: unknown; toWeek?: unknown; reason?: unknown } | undefined;
  const adaptationLine = latestAdaptation
    ? `W${Number(latestAdaptation.fromWeek)}->W${Number(latestAdaptation.toWeek)}: ${wrapStudentInput(latestAdaptation.reason, 180)}`
    : 'None';

  const toneRules = params.honestMode
    ? 'HONEST MODE IS ON. Give frank, direct feedback instead of soft cheerleading.'
    : 'MODE: Warm, casual supportive senior student. Use plain everyday words and zero jargon.';

  const historyText = params.chatHistory
    .slice(-4)
    .map((m) => {
      const item = (m && typeof m === 'object' ? m : {}) as {
        role?: unknown;
        content?: unknown;
      };
      return item.role === 'user'
        ? `Student: ${wrapStudentInput(item.content, 240)}`
        : `Agent: ${sanitizeText(item.content, 240)}`;
    })
    .join('\n');

  const pathTitle = wrapStudentInput(params.chosenPath?.title, 100);
  const pathDomain = wrapStudentInput(params.chosenPath?.domainLabel, 50);
  const pathChallenge = wrapStudentInput(
    params.chosenPath?.honestChallenge,
    180
  );
  const rawStage = sanitizeText(params.screenContext?.stage, 30).toLowerCase();
  const allowedStages = new Set([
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
  const screenStage = allowedStages.has(rawStage) ? rawStage : 'home';
  const exploredTitle = wrapStudentInput(
    params.screenContext?.exploredCareerTitle,
    80
  );
  const activeWeekTheme = wrapStudentInput(activeWeek?.theme, 80);

  const systemInstruction =
    `You are the personal AI Career Agent in Second Compass.\n` +
    `${toneRules} ${PERSONALIZATION_RULE}\n` +
    `${SAFETY_SYSTEM_RULE}\n` +
    `STRICT LENGTH & CLARITY RULE: Reply in UNDER 120 words total. Give at most ONE clear next step.\n` +
    `Current screen: ${screenStage}${exploredTitle ? ` (viewing ${exploredTitle})` : ''}\n` +
    `Student: ${formatFocusedSnapshot(params.answers)}\n` +
    `Active career: ${pathTitle ? `${pathTitle} (${pathDomain})` : 'None chosen yet'}\n` +
    (pathChallenge ? `Hard part: ${pathChallenge}\n` : '') +
    `Week ${params.activeWeekNumber} (${activeWeekTheme || 'Not started'}): ${activeTasksText}\n` +
    `4-week progress: ${progressLine} | Latest adapt: ${adaptationLine}\n` +
    `Careers tried (15-min tasks & ratings):\n${formatTriedTasksSummary(params.triedTasks)}\n` +
    `Recent doubts:\n${formatDoubtsSummary(params.pastDoubts)}`;

  const delimitedMessage = wrapStudentInput(params.rawMessage, 600);
  const fullPrompt = historyText
    ? `Recent turns:\n${historyText}\n\nStudent: ${delimitedMessage}`
    : `Student: ${delimitedMessage}`;

  return { systemInstruction, fullPrompt };
}
