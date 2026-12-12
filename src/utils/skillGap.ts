import type {
  DiscoverAnswers,
  RoadmapWeek,
  SkillStatus,
} from '../types/career';

export interface SkillGapItem {
  skill: string;
  status: SkillStatus;
  autoMatched: boolean;
}

const TOKEN_MATCHERS: Array<{
  answerKeywords: string[];
  skillKeywords: string[];
}> = [
  {
    answerKeywords: [
      'html',
      'css',
      'websites',
      'design',
      'ui',
      'figma',
      'canva',
      'posters',
      'thumbnails',
      'sketching',
      'visual',
      'fashion',
      'restyling',
      'thrifting',
    ],
    skillKeywords: [
      'html',
      'css',
      'layout',
      'design',
      'figma',
      'canva',
      'ui',
      'wirefram',
      'responsive',
      'visual',
      'mood',
      'brand',
      'styling',
      'typography',
    ],
  },
  {
    answerKeywords: ['python', 'coding', 'web basics'],
    skillKeywords: [
      'python',
      'data',
      'csv',
      'ai',
      'script',
      'micropython',
      'code',
      'coding',
    ],
  },
  {
    answerKeywords: ['c / c++', 'c/c++', 'c or c++', 'java'],
    skillKeywords: ['c ', 'c/', 'c++', 'java', 'logic', 'serial', 'linux'],
  },
  {
    answerKeywords: [
      'video',
      'music',
      'story',
      'writing',
      'editing',
      'photography',
      'stage',
      'film',
      'explaining',
    ],
    skillKeywords: [
      'story',
      'writing',
      'content',
      'video',
      'audio',
      'doc',
      'guide',
      'communicat',
      'edit',
      'script',
      'media',
      'journal',
    ],
  },
  {
    answerKeywords: [
      'sql',
      'spreadsheets',
      'budgets',
      'market research',
      'numbers, data',
      'money, business',
      'finance',
      'excel',
    ],
    skillKeywords: [
      'sql',
      'data',
      'spreadsheet',
      'excel',
      'pivot',
      'chart',
      'metric',
      'finance',
      'budget',
      'pricing',
      'market',
      'unit economics',
    ],
  },
  {
    answerKeywords: [
      'speaking',
      'debating',
      'tutoring',
      'organizing',
      'helping',
      'teaching',
      'law',
      'public issues',
    ],
    skillKeywords: [
      'present',
      'pitch',
      'research',
      'policy',
      'legal',
      'brief',
      'interview',
      'facilitat',
      'teach',
      'community',
    ],
  },
  {
    answerKeywords: ['games'],
    skillKeywords: ['game', '2d', 'collision', 'canvas', 'p5'],
  },
];

export function doesStudentLikelyHaveSkill(
  skill: string,
  answers: DiscoverAnswers
): boolean {
  const skillLower = skill.toLowerCase();
  const studentSignals = [
    ...answers.techSkills.selected,
    answers.techSkills.note,
    ...answers.creativeInterests.selected,
    answers.creativeInterests.note,
    ...answers.freeTime.selected,
  ]
    .filter(
      (val) =>
        !/^(starting completely from scratch|still figuring out|not sure yet)$/i.test(
          val.trim()
        )
    )
    .join(' ')
    .toLowerCase();

  if (!studentSignals.trim()) {
    return false;
  }

  for (const rule of TOKEN_MATCHERS) {
    const hasAnswer = rule.answerKeywords.some((k) =>
      studentSignals.includes(k)
    );
    const matchesSkill = rule.skillKeywords.some((k) => skillLower.includes(k));
    if (hasAnswer && matchesSkill) {
      return true;
    }
  }

  return false;
}

export function buildSkillGapList(params: {
  skills: string[];
  answers: DiscoverAnswers;
  overrides?: Record<string, SkillStatus>;
}): SkillGapItem[] {
  const uniqueSkills = Array.from(
    new Set(params.skills.map((s) => s.trim()).filter(Boolean))
  ).slice(0, 6);

  return uniqueSkills.map((skill) => {
    const autoMatched = doesStudentLikelyHaveSkill(skill, params.answers);
    const override = params.overrides?.[skill];
    return {
      skill,
      autoMatched,
      status: override ?? (autoMatched ? 'have' : 'learn'),
    };
  });
}

export function addSkillPracticeTaskToWeek(
  roadmap: RoadmapWeek[],
  weekNumber: number,
  skillName: string
): { roadmap: RoadmapWeek[]; added: boolean } {
  const cleanSkill = skillName.trim();
  if (!cleanSkill) {
    return { roadmap, added: false };
  }
  const targetLabel = `Practice: ${cleanSkill}`;
  const alreadyExists = roadmap.some(
    (w) =>
      w.weekNumber === weekNumber &&
      w.tasks.some((t) => t.label.toLowerCase() === targetLabel.toLowerCase())
  );

  if (alreadyExists) {
    return { roadmap, added: false };
  }

  let wasAdded = false;
  const nextRoadmap = roadmap.map((w) => {
    if (w.weekNumber !== weekNumber) {
      return w;
    }
    wasAdded = true;
    return {
      ...w,
      tasks: [
        ...w.tasks,
        {
          id: `skill-${weekNumber}-${Date.now()}`,
          label: targetLabel,
          estimatedTime: '30m',
          done: false,
        },
      ],
    };
  });

  return { roadmap: nextRoadmap, added: wasAdded };
}
