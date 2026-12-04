import type {
  CareerPathSuggestion,
  ExploreCareerCatalogItem,
} from '../types/career';

export const EXPLORE_CAREERS_CATALOG: ExploreCareerCatalogItem[] = [
  {
    id: 'ui-ux-design-engineer',
    title: 'UI/UX & Design Engineer',
    domainLabel: 'Design + Frontend',
    shortHook:
      'Turn rough ideas into clean, friendly screens people love using.',
    keywords: ['design', 'figma', 'ui', 'ux', 'css', 'interfaces', 'visual'],
    defaultSkills: [
      'Layout & spacing basics',
      'HTML & CSS flexbox',
      'Wireframing in Figma',
      'Interactive React UI',
    ],
  },
  {
    id: 'frontend-web-dev',
    title: 'Frontend Web Developer',
    domainLabel: 'Web · Visual Code',
    shortHook: 'Build websites and interactive web apps users see and click.',
    keywords: ['web', 'react', 'javascript', 'html', 'css', 'frontend'],
    defaultSkills: [
      'HTML & semantic tags',
      'CSS responsive layouts',
      'JavaScript DOM & fetch',
      'React components',
    ],
  },
  {
    id: 'backend-cloud-dev',
    title: 'Backend & Cloud Developer',
    domainLabel: 'Systems · APIs',
    shortHook: 'Power the servers, databases, and APIs behind every app.',
    keywords: ['backend', 'api', 'server', 'database', 'node', 'python', 'sql'],
    defaultSkills: [
      'REST APIs with Node or Python',
      'SQL & database tables',
      'Auth & input safety',
      'Git & cloud deployment',
    ],
  },
  {
    id: 'ai-product-engineer',
    title: 'AI App & Product Builder',
    domainLabel: 'AI · Real Tools',
    shortHook: 'Connect AI models to real apps that solve everyday problems.',
    keywords: ['ai', 'llm', 'gemini', 'chatbot', 'python', 'automation'],
    defaultSkills: [
      'Structured prompt design',
      'Calling AI APIs safely',
      'JSON data handling',
      'Simple web UI for testing',
    ],
  },
  {
    id: 'data-analytics',
    title: 'Data & Business Analyst',
    domainLabel: 'Numbers · Stories',
    shortHook: 'Clean messy data and spot patterns that help teams decide.',
    keywords: ['data', 'excel', 'sql', 'charts', 'python', 'analytics'],
    defaultSkills: [
      'Spreadsheets & pivot tables',
      'SQL queries & filtering',
      'Cleaning messy CSV data',
      'Clear charts & takeaways',
    ],
  },
  {
    id: 'mobile-app-dev',
    title: 'Mobile App Developer',
    domainLabel: 'Android · iOS',
    shortHook: 'Create pocket-sized apps people tap every day on their phones.',
    keywords: ['mobile', 'android', 'ios', 'flutter', 'react native', 'app'],
    defaultSkills: [
      'Mobile screen navigation',
      'Touch-friendly layouts',
      'Local storage & API calls',
      'Testing on a real phone',
    ],
  },
  {
    id: 'indie-game-dev',
    title: 'Indie Game Developer',
    domainLabel: 'Games · Worlds',
    shortHook: 'Mix storytelling, physics, and code to make playable games.',
    keywords: ['game', 'unity', 'godot', '3d', 'mechanics', 'pixel', 'play'],
    defaultSkills: [
      '2D game loop & movement',
      'Collision & score logic',
      'Game feel & sound cues',
      'Shipping a tiny playable level',
    ],
  },
  {
    id: 'creative-coding',
    title: 'Creative Coding & Interactive Media',
    domainLabel: 'Art + Code',
    shortHook: 'Build generative visuals, music tools, and playful web art.',
    keywords: ['art', 'music', 'p5js', 'canvas', 'animation', 'creative'],
    defaultSkills: [
      'HTML Canvas or p5.js basics',
      'Animation timing loops',
      'Mouse & audio interactivity',
      'Color & motion polish',
    ],
  },
  {
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    domainLabel: 'Security · Defense',
    shortHook: 'Find weak spots in apps and networks before attackers do.',
    keywords: ['security', 'cyber', 'linux', 'network', 'ctf', 'ethical'],
    defaultSkills: [
      'Linux command line basics',
      'How HTTP & web auth work',
      'Spotting common app flaws',
      'Reading logs & alerts',
    ],
  },
  {
    id: 'embedded-iot',
    title: 'Embedded Systems & IoT',
    domainLabel: 'Hardware + Code',
    shortHook: 'Write code that makes sensors, robots, and gadgets come alive.',
    keywords: ['hardware', 'arduino', 'iot', 'ece', 'robotics', 'c', 'sensors'],
    defaultSkills: [
      'C / MicroPython basics',
      'Reading sensor inputs',
      'Wiring safe breadboards',
      'Serial debugging',
    ],
  },
  {
    id: 'product-management',
    title: 'Tech Product Manager',
    domainLabel: 'People · Strategy',
    shortHook: 'Decide what a tech team builds next by talking to users.',
    keywords: [
      'product',
      'pm',
      'users',
      'strategy',
      'roadmap',
      'communication',
    ],
    defaultSkills: [
      'User interviews & problem framing',
      'Writing clear 1-page specs',
      'Prioritizing what to build first',
      'Basic metrics & usability sense',
    ],
  },
  {
    id: 'devrel-tech-content',
    title: 'Developer Content & DevRel',
    domainLabel: 'Teaching + Tech',
    shortHook: 'Explain tricky tech simply through demos, docs, and videos.',
    keywords: ['writing', 'video', 'docs', 'community', 'teaching', 'devrel'],
    defaultSkills: [
      'Clear plain-English writing',
      'Small working code demos',
      'Structuring step-by-step guides',
      'Listening to beginner questions',
    ],
  },
];

export function findCatalogCareer(
  id: string | null | undefined
): ExploreCareerCatalogItem | null {
  if (!id) {
    return null;
  }
  return EXPLORE_CAREERS_CATALOG.find((c) => c.id === id) ?? null;
}

export function catalogItemToCareerPath(
  item: ExploreCareerCatalogItem,
  skillsOverride?: string[],
  honestChallengeOverride?: string
): CareerPathSuggestion {
  return {
    id: item.id,
    title: item.title,
    domainLabel: item.domainLabel,
    whyItFitsYou: item.shortHook,
    skillsNeeded:
      skillsOverride && skillsOverride.length > 0
        ? skillsOverride
        : item.defaultSkills,
    honestChallenge:
      honestChallengeOverride ||
      'Getting your first small project shipped without over-researching takes steady practice.',
  };
}
