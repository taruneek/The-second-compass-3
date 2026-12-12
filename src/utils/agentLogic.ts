import { DISCOVER_QUESTIONS } from '../data/questions';
import type {
  CareerPathSuggestion,
  DiscoverAnswers,
  DoubtEntry,
  RoadmapWeek,
  WeeklyTask,
} from '../types/career';
import { isTechnicalCareerPath } from './pathDomain';

/**
 * Pure helper functions for task completion metrics, checklist toggling,
 * deriving student strengths, and exporting Markdown study logs.
 */

export function getWeekCompletionStats(tasks: WeeklyTask[]): {
  completedCount: number;
  totalTasks: number;
  percent: number;
} {
  const totalTasks = tasks.length;
  const completedCount = tasks.filter((t) => t.done).length;
  const percent =
    totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  return { completedCount, totalTasks, percent };
}

export function getOverallRoadmapStats(roadmap: RoadmapWeek[]): {
  completedCount: number;
  totalTasks: number;
  percent: number;
  weeksCompleted: number;
  totalWeeks: number;
} {
  const totalWeeks = roadmap.length;
  let completedCount = 0;
  let totalTasks = 0;
  let weeksCompleted = 0;

  for (const week of roadmap) {
    const doneInWeek = week.tasks.filter((t) => t.done).length;
    completedCount += doneInWeek;
    totalTasks += week.tasks.length;
    if (week.tasks.length > 0 && doneInWeek === week.tasks.length) {
      weeksCompleted++;
    }
  }

  const percent =
    totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  return {
    completedCount,
    totalTasks,
    percent,
    weeksCompleted,
    totalWeeks,
  };
}

export function toggleTaskInWeek(
  roadmap: RoadmapWeek[],
  weekNumber: number,
  taskId: string
): RoadmapWeek[] {
  return roadmap.map((week) =>
    week.weekNumber === weekNumber
      ? {
          ...week,
          tasks: week.tasks.map((task) =>
            task.id === taskId ? { ...task, done: !task.done } : task
          ),
        }
      : week
  );
}

export function applyAdaptedWeek(
  roadmap: RoadmapWeek[],
  updatedWeek: RoadmapWeek
): RoadmapWeek[] {
  const exists = roadmap.some((w) => w.weekNumber === updatedWeek.weekNumber);
  if (exists) {
    return roadmap.map((w) =>
      w.weekNumber === updatedWeek.weekNumber ? updatedWeek : w
    );
  }
  return [...roadmap, updatedWeek];
}

export function deriveStudentStrengths(answers: DiscoverAnswers): string[] {
  const raw = [
    ...answers.creativeInterests.selected.filter(
      (s) =>
        !s.startsWith('Not sure') &&
        !s.startsWith("Something else (I'll type") &&
        !s.startsWith('Still figuring')
    ),
    ...answers.techSkills.selected.filter(
      (s) =>
        !s.startsWith('Starting completely') && !s.startsWith('Still figuring')
    ),
    ...answers.freeTime.selected.filter((s) => !s.startsWith('Still figuring')),
  ];
  const unique = Array.from(new Set(raw));
  if (unique.length === 0) {
    return ['Curious first-year explorer', 'Open to hands-on learning'];
  }
  return unique.slice(0, 4);
}

export function buildCompassSummaryText(params: {
  answers: DiscoverAnswers;
  displayPath: CareerPathSuggestion;
  activeWeek: RoadmapWeek | null;
  isDemo: boolean;
}): string {
  const { answers, displayPath, activeWeek, isDemo } = params;
  const branchLabel = answers.branch.selected[0] ?? 'First-Year Student';
  const strengths = deriveStudentStrengths(answers);
  const doneCount = activeWeek
    ? activeWeek.tasks.filter((t) => t.done).length
    : 0;

  return [
    'My Compass — Second Compass',
    `Branch: ${branchLabel}${isDemo ? ' (Sample result)' : ''}`,
    `Top Path: ${displayPath.title} (${displayPath.domainLabel})`,
    `Strengths: ${strengths.join(' · ')}`,
    activeWeek
      ? `This Week's Focus (Week ${activeWeek.weekNumber}): ${activeWeek.theme} — Mini-project: ${activeWeek.project.title} (${doneCount}/${activeWeek.tasks.length} done)`
      : `Weekly Time: ${answers.weeklyHours.selected[0] ?? 'Flexible'}`,
    'App: https://secondcompass.app',
  ].join('\n');
}

export function buildStudyLogMarkdown(params: {
  answers: DiscoverAnswers;
  chosenPath: CareerPathSuggestion | null;
  roadmap: RoadmapWeek[];
  doubts: DoubtEntry[];
  isSampleResult: boolean;
}): string {
  const { answers, chosenPath, roadmap, doubts, isSampleResult } = params;
  const overall = getOverallRoadmapStats(roadmap);
  const lines: string[] = [
    '# Second Compass — Personal Study Log',
    '',
    `Generated: ${new Date().toISOString().slice(0, 10)}${
      isSampleResult ? ' · Sample result' : ''
    }`,
    '',
    '## 1. Discovery Check-In (8 Answers)',
  ];

  for (const q of DISCOVER_QUESTIONS) {
    const entry = answers[q.key];
    const selectedText =
      entry.selected.length > 0 ? entry.selected.join(', ') : 'Not answered';
    const noteText = entry.note.trim() ? ` — _"${entry.note.trim()}"_` : '';
    lines.push(`- **${q.prompt}** ${selectedText}${noteText}`);
  }

  lines.push('');
  lines.push('## 2. Chosen 4-Week Direction');
  if (chosenPath) {
    lines.push(`- **Path:** ${chosenPath.title} (${chosenPath.domainLabel})`);
    lines.push(`- **Why it fits:** ${chosenPath.whyItFitsYou}`);
    lines.push(`- **Core skills:** ${chosenPath.skillsNeeded.join(', ')}`);
    lines.push(`- **Honest challenge:** ${chosenPath.honestChallenge}`);
  } else {
    lines.push('- No career path selected yet.');
  }

  lines.push('');
  lines.push(
    `## 3. 4-Week Roadmap Progress (${overall.completedCount}/${overall.totalTasks} tasks · ${overall.percent}%)`
  );

  if (roadmap.length === 0) {
    lines.push('- Roadmap not generated yet.');
  } else {
    for (const week of [...roadmap].sort(
      (a, b) => a.weekNumber - b.weekNumber
    )) {
      const weekStats = getWeekCompletionStats(week.tasks);
      lines.push(
        `### Week ${week.weekNumber}: ${week.theme} (${weekStats.completedCount}/${weekStats.totalTasks} done)`
      );
      if (week.adaptationNote) {
        lines.push(`> Agent adaptation: ${week.adaptationNote}`);
      }
      lines.push(
        `- **Mini-project:** ${week.project.title} — ${week.project.description}`
      );
      if (isTechnicalCareerPath(chosenPath) && week.project.githubTip) {
        lines.push(`- **GitHub tip:** ${week.project.githubTip}`);
      } else if (week.project.showcaseTip) {
        lines.push(`- **Showcase tip:** ${week.project.showcaseTip}`);
      }
      lines.push('- **Skills:**');
      for (const s of week.skills) {
        lines.push(
          `  - ${s.name}: ${s.summary} ([${s.resourceName}](${s.resourceUrl}))`
        );
      }
      lines.push('- **Tasks:**');
      for (const t of week.tasks) {
        lines.push(
          `  - [${t.done ? 'x' : ' '}] ${t.label} (${t.estimatedTime})`
        );
      }
      lines.push('');
    }
  }

  lines.push(`## 4. Doubt Decoder Log (${doubts.length})`);
  if (doubts.length === 0) {
    lines.push('- No doubts logged yet.');
  } else {
    for (const d of doubts) {
      lines.push(`- **Core question:** ${d.response.whatYoureReallyAsking}`);
      lines.push(`  - **Honest answer:** ${d.response.honestAnswer}`);
      lines.push(`  - **Tiny step today:** ${d.response.tinyStepToday}`);
    }
  }

  return lines.join('\n');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsLocalDateTime(d: Date): string {
  return (
    `${d.getFullYear()}${padTwo(d.getMonth() + 1)}${padTwo(d.getDate())}` +
    `T${padTwo(d.getHours())}${padTwo(d.getMinutes())}${padTwo(d.getSeconds())}`
  );
}

function formatIcsUtcStamp(d: Date): string {
  return (
    `${d.getUTCFullYear()}${padTwo(d.getUTCMonth() + 1)}${padTwo(d.getUTCDate())}` +
    `T${padTwo(d.getUTCHours())}${padTwo(d.getUTCMinutes())}${padTwo(d.getUTCSeconds())}Z`
  );
}

function parseTaskDurationMinutes(estimatedTime: string): number {
  const lower = estimatedTime.toLowerCase();
  const hrMatch = lower.match(/(\d+(?:\.\d+)?)\s*h/);
  const minMatch = lower.match(/(\d+)\s*m/);
  let minutes = 0;
  if (hrMatch) {
    minutes += Math.round(parseFloat(hrMatch[1]) * 60);
  }
  if (minMatch) {
    minutes += parseInt(minMatch[1], 10);
  }
  if (minutes <= 0) {
    return 45;
  }
  return Math.max(15, Math.min(240, minutes));
}

export function buildWeeklyScheduleIcs(params: {
  chosenPath: CareerPathSuggestion | null;
  week: RoadmapWeek;
  startDate?: Date;
}): string {
  const { chosenPath, week, startDate = new Date() } = params;
  const dtStamp = formatIcsUtcStamp(startDate);
  const pathTitle = chosenPath?.title ?? 'Career Exploration';
  const dayOffsets = [1, 3, 5, 6];

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Second Compass//Weekly Study Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`Second Compass — Week ${week.weekNumber}`)}`,
  ];

  week.tasks.forEach((task, idx) => {
    const offsetDays = idx < dayOffsets.length ? dayOffsets[idx] : idx + 2;
    const eventStart = new Date(startDate.getTime());
    eventStart.setDate(eventStart.getDate() + offsetDays);
    eventStart.setHours(18, 0, 0, 0);

    const durationMins = parseTaskDurationMinutes(task.estimatedTime);
    const eventEnd = new Date(eventStart.getTime() + durationMins * 60_000);

    const summary = `[Week ${week.weekNumber}] ${task.label}`;
    const description = [
      `Path: ${pathTitle}`,
      `Week ${week.weekNumber} Theme: ${week.theme}`,
      `Mini-project: ${week.project.title}`,
      `Estimated time: ${task.estimatedTime}`,
      task.done ? 'Status: Already marked done' : 'Status: Planned focus block',
    ].join('\n');

    lines.push('BEGIN:VEVENT');
    lines.push(
      `UID:second-compass-w${week.weekNumber}-${task.id.replace(/[^a-zA-Z0-9_-]/g, '')}-${idx}@secondcompass.app`
    );
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${formatIcsLocalDateTime(eventStart)}`);
    lines.push(`DTEND:${formatIcsLocalDateTime(eventEnd)}`);
    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(description)}`);
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
