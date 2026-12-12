import type {
  DiscoverAnswers,
  DiscoverOptionChoice,
  DiscoverQuestion,
  QuestionKey,
} from '../types/career';

export const INTEREST_OPTION_CHIPS: DiscoverOptionChoice[] = [
  { emoji: '🔧', label: 'Building & fixing things' },
  { emoji: '💻', label: 'Coding & making apps' },
  { emoji: '📊', label: 'Numbers, data & patterns' },
  { emoji: '💸', label: 'Money, business & startups' },
  { emoji: '🎨', label: 'Drawing, design & visuals' },
  { emoji: '👗', label: 'Fashion, style & beauty' },
  { emoji: '✍️', label: 'Writing, stories & languages' },
  { emoji: '🎬', label: 'Film, music & performing' },
  { emoji: '🎮', label: 'Games & interactive worlds' },
  { emoji: '🤝', label: 'Helping & teaching people' },
  { emoji: '🔬', label: 'Science & how things work' },
  { emoji: '🌿', label: 'Nature, food, travel & animals' },
  { emoji: '⚖️', label: 'Leading, debating, law & public issues' },
  { emoji: '⚽', label: 'Sports, fitness & the outdoors' },
  { emoji: '✨', label: "Something else (I'll type it)" },
  { emoji: '🤔', label: 'Not sure yet', exclusive: true },
];

export const DISCOVER_QUESTIONS: DiscoverQuestion[] = [
  {
    key: 'branch',
    stepNumber: 1,
    prompt: 'Which stream or branch are you in right now?',
    helperText:
      'Engineering is our starting point, and every college stream or first-year track fits here.',
    multiSelect: false,
    options: [
      'CSE, IT & Software Engineering',
      'ECE, Electrical & Hardware Engineering',
      'Mechanical, Civil & Core Engineering',
      'AI, Data Science & Robotics',
      'Commerce, Finance & Business (B.Com, BBA, CA)',
      'Science & Biotech (B.Sc, Math, Life Sciences)',
      'Arts, Humanities & Social Sciences',
      'Design, Fashion, Media & Architecture',
      'Health, Medicine & Allied Sciences',
      'Law & Legal Studies',
      'Other (type it)',
      'Still figuring out',
    ],
    notePlaceholder:
      'Optional: type your exact stream, specialization, or college track...',
  },
  {
    key: 'creativeInterests',
    stepNumber: 2,
    prompt: 'What do you enjoy doing or thinking about? Pick up to 3.',
    helperText:
      'Choose up to 3 pills that feel genuinely you—or type your own right below.',
    multiSelect: true,
    maxSelections: 3,
    layout: 'chips',
    options: INTEREST_OPTION_CHIPS.map((c) => c.label),
    optionChips: INTEREST_OPTION_CHIPS,
    noteLabel:
      "Something more specific? Type it here, e.g. 'I love thrifting and restyling old clothes'.",
    notePlaceholder:
      "e.g. 'I love thrifting and restyling old clothes' — English, Hinglish, or Indian languages mixed with English all work.",
    noteHint:
      'Optional · Your typed note carries the strongest weight when matching paths.',
  },
  {
    key: 'semester',
    stepNumber: 3,
    prompt: 'Where are you in your college journey right now?',
    helperText:
      'This helps pace your recommendations without overwhelming your classes or exams.',
    multiSelect: false,
    options: [
      'Semester 1 — just getting started',
      'Semester 2 — finishing year one',
      'Second year or mid-degree',
      'Pre-college / Bridge break',
      'Switching streams or rethinking direction',
      'Still figuring out',
    ],
    notePlaceholder:
      'Optional: upcoming exams, studio deadlines, or classes...',
  },
  {
    key: 'techSkills',
    stepNumber: 4,
    prompt: 'What strengths or tools have you already tried?',
    helperText:
      'Starting from scratch is completely fine—check anything that feels familiar.',
    multiSelect: true,
    options: [
      'Starting completely from scratch',
      'Writing, editing & storytelling',
      'Visual design, sketching, Canva or Figma',
      'Video, photography, music or stage craft',
      'Spreadsheets, budgets, or market research',
      'Speaking, debating, tutoring, or organizing events',
      'Coding, web basics, Python, or hands-on making',
      'Still figuring out',
    ],
    notePlaceholder:
      'Optional: any tools, clubs, competitions, or things friends ask your help with...',
  },
  {
    key: 'freeTime',
    stepNumber: 5,
    prompt: 'What do you naturally enjoy in your free time?',
    helperText: 'Pick what pulls you in when nobody is grading you.',
    multiSelect: true,
    options: [
      'Making, styling, cooking, or fixing things by hand',
      'Reading articles, books, or deep-dive YouTube essays',
      'Creating photos, reels, music, sketches, or playlists',
      'Talking through ideas, mentoring friends, or volunteering',
      'Following startups, markets, sports stats, or public affairs',
      'Playing games, solving puzzles, or trying new apps',
      'Still figuring out',
    ],
    notePlaceholder: 'Optional: anything you lose track of time doing...',
  },
  {
    key: 'studyDislikes',
    stepNumber: 6,
    prompt: 'What drains your energy about studying?',
    helperText:
      'Knowing what drains you keeps us from suggesting the wrong path.',
    multiSelect: true,
    options: [
      'Rote memorization just to pass exams',
      'Long theory lectures with zero real-world examples',
      'Heavy abstract math or dry equations',
      'Messy group assignments with uneven effort',
      'Unclear instructions with no concrete examples',
      'Working alone at a screen all day without people',
      'Still figuring out',
    ],
    notePlaceholder:
      'Optional: what makes a subject or assignment feel unbearable to you?',
  },
  {
    key: 'weeklyHours',
    stepNumber: 7,
    prompt: 'How many hours a week can you spare outside classes?',
    helperText: 'Be realistic—3 focused hours beat 15 hours of burnout.',
    multiSelect: false,
    options: [
      '2–3 hours / week (light & steady)',
      '4–6 hours / week (a few evenings)',
      '7–10 hours / week (solid weekend + weekdays)',
      '10+ hours / week (deep dive mode)',
      'Still figuring out',
    ],
    notePlaceholder:
      'Optional: e.g. "mostly Saturday mornings" or "commute time"...',
  },
  {
    key: 'imaginedWork',
    stepNumber: 8,
    prompt: 'How do you want your future work to feel?',
    helperText:
      'No lifelong commitment—just pick what sounds energizing right now.',
    multiSelect: true,
    options: [
      'Building practical products, devices, or tools hands-on',
      'Designing visuals, fashion, media, spaces, or stories',
      'Helping people through teaching, health, law, or impact',
      'Growing businesses, finance, brands, or new ventures',
      'Exploring research, data patterns, science, or policy',
      'Mixing my stream with an unexpected creative or tech twist',
      'Still figuring out — surprise me',
    ],
    notePlaceholder:
      'Optional: describe a dream project, role, or workday in your own words...',
  },
];

export const DOUBT_FEELING_CARDS: string[] = [
  "I feel like I'm in the wrong stream",
  'Everyone else seems ahead of me',
  "I don't even know what I like",
  "I'm scared I'm too late to start",
  'I love a creative field but everyone pushes a "safer" track',
  "I don't know where to begin",
  'Will my college hurt my chances?',
  'Someone else chose this degree for me',
];

export function createEmptyAnswers(): DiscoverAnswers {
  return {
    branch: { selected: [], note: '' },
    semester: { selected: [], note: '' },
    freeTime: { selected: [], note: '' },
    creativeInterests: { selected: [], note: '' },
    techSkills: { selected: [], note: '' },
    studyDislikes: { selected: [], note: '' },
    weeklyHours: { selected: [], note: '' },
    imaginedWork: { selected: [], note: '' },
  };
}

function normalizeHashText(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().replace(/\s+/g, ' ');
}

function fnv1a32(input: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function canonicalizeAnswersForHash(answers: DiscoverAnswers): string {
  return QUESTION_KEYS.map((key) => {
    const entry = answers?.[key];
    const selected = Array.isArray(entry?.selected)
      ? Array.from(
          new Set(
            entry.selected
              .map((item) => normalizeHashText(item))
              .filter(Boolean)
          )
        ).sort()
      : [];
    const note = normalizeHashText(entry?.note);
    return `${key}:${JSON.stringify(selected)}:${JSON.stringify(note)}`;
  }).join('|');
}

export function computeAnswersHash(answers: DiscoverAnswers): string {
  const canonical = canonicalizeAnswersForHash(answers);
  const h1 = fnv1a32(canonical, 0x811c9dc5);
  const h2 = fnv1a32(`s2:${canonical}`, 0x9e3779b1);
  const h3 = fnv1a32(
    `s3:${canonical.split('').reverse().join('')}`,
    0x85ebca6b
  );
  const h4 = fnv1a32(`len:${canonical.length}:${canonical}`, 0xc2b2ae35);
  return `v2-${h1}${h2}${h3}${h4}`;
}

export const DEMO_STUDENT_ANSWERS: DiscoverAnswers = {
  branch: {
    selected: ['ECE, Electrical & Hardware Engineering'],
    note: 'Picked ECE in counselling, though I spend more time on my laptop than breadboards.',
  },
  creativeInterests: {
    selected: [
      'Coding & making apps',
      'Drawing, design & visuals',
      'Games & interactive worlds',
    ],
    note: 'I sketch character concepts in my notebook during boring lectures.',
  },
  semester: {
    selected: ['Semester 2 — finishing year one'],
    note: 'Have C lab and basic engineering math right now.',
  },
  techSkills: {
    selected: [
      'Visual design, sketching, Canva or Figma',
      'Coding, web basics, Python, or hands-on making',
    ],
    note: 'Did basic Python loops in Class 12 and made college club posters in Figma.',
  },
  freeTime: {
    selected: [
      'Playing games, solving puzzles, or trying new apps',
      'Creating photos, reels, music, sketches, or playlists',
      'Reading articles, books, or deep-dive YouTube essays',
    ],
    note: 'Love watching indie game devlogs and interface breakdowns.',
  },
  studyDislikes: {
    selected: [
      'Rote memorization just to pass exams',
      'Long theory lectures with zero real-world examples',
      'Heavy abstract math or dry equations',
    ],
    note: 'I lose focus fast unless I can actually see what I am making.',
  },
  weeklyHours: {
    selected: ['4–6 hours / week (a few evenings)'],
    note: 'Usually free Tuesday/Thursday evenings and Sunday afternoons.',
  },
  imaginedWork: {
    selected: [
      'Building practical products, devices, or tools hands-on',
      'Designing visuals, fashion, media, spaces, or stories',
      'Mixing my stream with an unexpected creative or tech twist',
    ],
    note: 'Something visual and interactive where coding feels like crafting, not memorizing syntax.',
  },
};

export const QUESTION_KEYS: QuestionKey[] = [
  'branch',
  'creativeInterests',
  'semester',
  'techSkills',
  'freeTime',
  'studyDislikes',
  'weeklyHours',
  'imaginedWork',
];

export function formatAnswersForPrompt(answers: DiscoverAnswers): string {
  const labels: Record<QuestionKey, string> = {
    branch: 'Stream / Branch',
    creativeInterests: 'Interests (up to 3 + note)',
    semester: 'College Stage',
    techSkills: 'Strengths & Tried Skills',
    freeTime: 'Free-Time Enjoyments',
    studyDislikes: 'Dislikes About Studying',
    weeklyHours: 'Weekly Time Budget',
    imaginedWork: 'Desired Work Style',
  };

  return QUESTION_KEYS.map((key) => {
    const entry = answers[key];
    const chosen =
      entry.selected.length > 0 ? entry.selected.join(', ') : 'Not specified';
    const note = entry.note.trim()
      ? ` | Student note: "${entry.note.trim()}"`
      : '';
    return `- ${labels[key]}: ${chosen}${note}`;
  }).join('\n');
}
