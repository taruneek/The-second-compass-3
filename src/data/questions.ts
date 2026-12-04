import type {
  DiscoverAnswers,
  DiscoverQuestion,
  QuestionKey,
} from '../types/career';

export const DISCOVER_QUESTIONS: DiscoverQuestion[] = [
  {
    key: 'branch',
    stepNumber: 1,
    prompt: 'Which engineering branch are you in?',
    helperText:
      'Pick your current branch, even if you are still figuring out if it fits.',
    multiSelect: false,
    options: [
      'Computer Science (CSE)',
      'Electronics & Comm. (ECE)',
      'AI & Data Science',
      'Information Technology (IT)',
      'Mechanical Engineering',
      'Electrical Engineering',
      'Civil Engineering',
      'Still undecided / First-year common',
    ],
    notePlaceholder: 'Optional: exact specialization or college track...',
  },
  {
    key: 'semester',
    stepNumber: 2,
    prompt: 'What semester are you in right now?',
    helperText:
      'This helps pace your recommendations without overwhelming your classes.',
    multiSelect: false,
    options: [
      'Semester 1 — just settled in',
      'Semester 2 — finishing year one',
      'Bridge / Pre-semester break',
      'Switching focus mid-first-year',
    ],
    notePlaceholder: 'Optional: exams coming up, lab load, etc...',
  },
  {
    key: 'freeTime',
    stepNumber: 3,
    prompt: 'What do you genuinely enjoy doing in your free time?',
    helperText:
      'Select everything that feels natural when nobody is grading you.',
    multiSelect: true,
    options: [
      'Gaming or modding',
      'Tinkering with gadgets or apps',
      'Sketching, photography, or crafts',
      'Exploring music or podcasts',
      'Solving puzzles or brainteasers',
      'Organizing events or helping friends',
      'Binging deep-dive YouTube essays',
    ],
    notePlaceholder: 'Anything specific you lose track of time doing?',
  },
  {
    key: 'creativeInterests',
    stepNumber: 4,
    prompt: 'Which creative outlets catch your attention?',
    helperText:
      'Engineering and creativity overlap more than most syllabi show.',
    multiSelect: true,
    options: [
      'Drawing & illustration',
      'UI / visual & poster design',
      'Music production & sound',
      'Video editing & motion',
      'Game design & storytelling',
      'Creative writing & worldbuilding',
      'Not sure yet — open to exploring',
    ],
    notePlaceholder: 'Any favorite artists, tools, or creative hobbies?',
  },
  {
    key: 'techSkills',
    stepNumber: 5,
    prompt: 'What tech skills have you touched so far?',
    helperText:
      'Zero experience is completely fine—just check whatever feels familiar.',
    multiSelect: true,
    options: [
      'Starting completely from scratch',
      'C or C++ (first-year lab)',
      'Python basics',
      'HTML & CSS',
      'JavaScript',
      'SQL / spreadsheets',
      'Figma / Canva',
      'Arduino / basic circuits',
    ],
    notePlaceholder:
      'Mention any tools, clubs, or tiny things you have tried...',
  },
  {
    key: 'studyDislikes',
    stepNumber: 6,
    prompt: 'What drains your energy about studying?',
    helperText:
      'Knowing what you dislike keeps us from suggesting the wrong path.',
    multiSelect: true,
    options: [
      'Rote memorization for exams',
      'Long theory lectures with zero building',
      'Heavy abstract math proofs',
      'Messy group projects with uneven effort',
      'Unclear instructions with no examples',
      'Staring at blank syntax errors alone',
    ],
    notePlaceholder: 'What makes a subject feel unbearable to you?',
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
    ],
    notePlaceholder:
      'Optional: e.g. "mostly Saturday mornings" or "commute time"...',
  },
  {
    key: 'imaginedWork',
    stepNumber: 8,
    prompt: 'What kind of work do you loosely imagine yourself doing?',
    helperText:
      'No lifelong commitment—just pick what sounds intriguing right now.',
    multiSelect: true,
    options: [
      'Designing & building apps people love',
      'Making interactive games or 3D worlds',
      'Creative coding, shaders, or generative art',
      'Building practical AI tools & assistants',
      'Mixing hardware sensors with visual software',
      'Researching data stories & patterns',
      'Honestly still foggy — surprise me',
    ],
    notePlaceholder: 'Describe a dream project or role in your own words...',
  },
];

export const DOUBT_FEELING_CARDS: string[] = [
  "I feel like I'm in the wrong branch",
  'Everyone else seems ahead of me',
  "I don't even know what I like",
  "I'm scared I'm too late to start",
  'I like art but everyone says engineering is safer',
  "I don't know where to begin",
  'Will my college hurt my chances?',
  'Someone else chose this path for me',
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

export function computeAnswersHash(answers: DiscoverAnswers): string {
  return JSON.stringify(answers);
}

export const DEMO_STUDENT_ANSWERS: DiscoverAnswers = {
  branch: {
    selected: ['Electronics & Comm. (ECE)'],
    note: 'Picked ECE in counselling, though I spend more time on my laptop than breadboards.',
  },
  semester: {
    selected: ['Semester 2 — finishing year one'],
    note: 'Have C lab and basic engineering math right now.',
  },
  freeTime: {
    selected: [
      'Gaming or modding',
      'Sketching, photography, or crafts',
      'Binging deep-dive YouTube essays',
    ],
    note: 'Love watching indie game devlogs and interface breakdowns.',
  },
  creativeInterests: {
    selected: [
      'Drawing & illustration',
      'UI / visual & poster design',
      'Game design & storytelling',
    ],
    note: 'I sketch character concepts in my notebook during boring lectures.',
  },
  techSkills: {
    selected: ['C or C++ (first-year lab)', 'Python basics', 'Figma / Canva'],
    note: 'Did basic Python loops in Class 12 and made college club posters in Figma.',
  },
  studyDislikes: {
    selected: [
      'Rote memorization for exams',
      'Long theory lectures with zero building',
      'Heavy abstract math proofs',
    ],
    note: 'I lose focus fast unless I can actually see what I am making.',
  },
  weeklyHours: {
    selected: ['4–6 hours / week (a few evenings)'],
    note: 'Usually free Tuesday/Thursday evenings and Sunday afternoons.',
  },
  imaginedWork: {
    selected: [
      'Designing & building apps people love',
      'Making interactive games or 3D worlds',
      'Creative coding, shaders, or generative art',
    ],
    note: 'Something visual and interactive where coding feels like crafting, not memorizing syntax.',
  },
};

export const QUESTION_KEYS: QuestionKey[] = [
  'branch',
  'semester',
  'freeTime',
  'creativeInterests',
  'techSkills',
  'studyDislikes',
  'weeklyHours',
  'imaginedWork',
];

export function formatAnswersForPrompt(answers: DiscoverAnswers): string {
  const labels: Record<QuestionKey, string> = {
    branch: 'Engineering Branch',
    semester: 'Current Semester',
    freeTime: 'Free-Time Enjoyments',
    creativeInterests: 'Creative Interests',
    techSkills: 'Existing Tech Skills',
    studyDislikes: 'Dislikes About Studying',
    weeklyHours: 'Weekly Time Budget',
    imaginedWork: 'Imagined Future Work',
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
