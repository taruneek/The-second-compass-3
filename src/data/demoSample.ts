import type {
  CareerPathSuggestion,
  OpportunityRadarResult,
  RoadmapWeek,
} from '../types/career';

/**
 * Pre-saved sample result for demo student Aarav.
 * Loads instantaneously on "Try demo student" and serves as a graceful
 * fallback when live Gemini calls fail after retries.
 */

export const SAMPLE_CAREER_PATHS: CareerPathSuggestion[] = [
  {
    id: 'ui-ux-frontend-engineering',
    title: 'Design Engineering & Interactive UI',
    domainLabel: 'Creative Tech · Visuals + Code',
    whyItFitsYou:
      'You already make college posters in Figma and sketch characters in lectures, yet you dislike rote exam theory. Design engineering lets you turn visual ideas into real interactive interfaces using your Python and C foundations.',
    skillsNeeded: [
      'HTML & CSS layout craft',
      'Interactive JavaScript',
      'Figma component systems',
      'Motion & micro-interactions',
    ],
    honestChallenge:
      'CSS debugging and cross-browser edge cases can feel tedious, and you still have to keep up with ECE labs while practicing design.',
  },
  {
    id: 'indie-game-dev-prototyping',
    title: 'Indie Game Dev & Interactive Worlds',
    domainLabel: 'Creative Tech · Games + Code',
    whyItFitsYou:
      'You spend free time gaming, modding, and watching indie devlogs while sketching characters on the side. Building tiny playable scenes avoids dry math proofs because you see every line of code move on screen.',
    skillsNeeded: [
      'Godot & GDScript (Python-like)',
      '2D sprite & scene layout',
      'Basic game loop & physics',
      'Playtesting & scope control',
    ],
    honestChallenge:
      'Finishing even a two-minute game takes surprising polish, and entry-level game studio roles in India are scarce compared to web software.',
  },
  {
    id: 'creative-coding-generative-art',
    title: 'Creative Coding & Generative Visuals',
    domainLabel: 'Creative Tech · Art + Algorithms',
    whyItFitsYou:
      'You explicitly imagined coding that feels like crafting rather than memorizing syntax. Creative coding uses small loops from your Python/C background to draw living patterns, audio visuals, and interactive web art.',
    skillsNeeded: [
      'p5.js creative canvas',
      'JavaScript math & motion',
      'Color & generative systems',
      'Interactive mouse/audio inputs',
    ],
    honestChallenge:
      'It is rarely a direct first-year campus placement track on its own, so you pair it with frontend web skills for internships.',
  },
];

export const SAMPLE_ROADMAPS_BY_PATH: Record<string, RoadmapWeek[]> = {
  'ui-ux-frontend-engineering': [
    {
      weekNumber: 1,
      theme: 'From Figma Sketches to Live Web Pages',
      skills: [
        {
          name: 'Semantic HTML & Flexbox',
          summary:
            'Structure clean cards and align layouts predictably without guesswork.',
          resourceName: 'MDN Flexbox Guide',
          resourceUrl:
            'https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Flexbox',
        },
        {
          name: 'Figma Auto-Layout',
          summary: 'Turn poster instincts into reusable, responsive UI frames.',
          resourceName: 'Figma Learn Design',
          resourceUrl: 'https://help.figma.com/hc/en-us/sections/4405269443607',
        },
        {
          name: 'CSS Variables & Color Calm',
          summary:
            'Keep spacing and color palettes consistent across your page.',
          resourceName: 'web.dev Learn CSS',
          resourceUrl: 'https://web.dev/learn/css/',
        },
      ],
      project: {
        title: 'Sketchbook-to-Browser Character Card',
        description:
          'Photograph one of your lecture-notebook sketches, design a clean showcase card in Figma, and build it in HTML/CSS. Focus on crisp spacing and hover tilt.',
        githubTip:
          'Create repo "sketchbook-ui-card" with a screenshot of your Figma frame next to the live browser version in README.md.',
      },
      tasks: [
        {
          id: 'demo-w1-t1',
          label: 'Complete MDN Flexbox basics (30 mins)',
          estimatedTime: '30m',
          done: true,
        },
        {
          id: 'demo-w1-t2',
          label: 'Frame one notebook sketch in Figma auto-layout',
          estimatedTime: '45m',
          done: true,
        },
        {
          id: 'demo-w1-t3',
          label: 'Code the responsive card in HTML & CSS',
          estimatedTime: '75m',
          done: false,
        },
        {
          id: 'demo-w1-t4',
          label: 'Push code + side-by-side screenshot to GitHub',
          estimatedTime: '30m',
          done: false,
        },
      ],
    },
    {
      weekNumber: 2,
      theme: 'Making Interfaces Respond with JavaScript',
      skills: [
        {
          name: 'DOM Events & State',
          summary:
            'Make buttons, filters, and toggles react smoothly to clicks.',
          resourceName: 'JavaScript.info DOM',
          resourceUrl: 'https://javascript.info/document',
        },
        {
          name: 'CSS Transitions & Micro-motion',
          summary: 'Add subtle 150ms tactile feedback that feels natural.',
          resourceName: 'MDN CSS Transitions',
          resourceUrl:
            'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transitions/Using_CSS_transitions',
        },
        {
          name: 'Accessible Keyboard Focus',
          summary:
            'Ensure every interactive button works smoothly via Tab and Enter.',
          resourceName: 'web.dev Learn Accessibility',
          resourceUrl: 'https://web.dev/learn/accessibility/',
        },
      ],
      project: {
        title: 'Interactive Campus Club Poster Generator',
        description:
          'Build a mini web tool where users pick a palette, title, and layout to preview a live club poster. Connects your club poster hobby to real JS logic.',
        githubTip:
          'Name the repo "club-poster-studio" and record a 10-second GIF of theme switching for the top of your README.',
      },
      tasks: [
        {
          id: 'demo-w2-t1',
          label: 'Build 2 click-event exercises from JavaScript.info',
          estimatedTime: '45m',
          done: false,
        },
        {
          id: 'demo-w2-t2',
          label: 'Wire color theme switcher & text preview inputs',
          estimatedTime: '75m',
          done: false,
        },
        {
          id: 'demo-w2-t3',
          label: 'Test Tab navigation and mobile screen width',
          estimatedTime: '30m',
          done: false,
        },
        {
          id: 'demo-w2-t4',
          label: 'Commit poster generator with a GIF in README',
          estimatedTime: '30m',
          done: false,
        },
      ],
    },
    {
      weekNumber: 3,
      theme: 'Component Thinking with React',
      skills: [
        {
          name: 'React Components & Props',
          summary: 'Break UI screens into small reusable building blocks.',
          resourceName: 'React Official Tutorial',
          resourceUrl: 'https://react.dev/learn',
        },
        {
          name: 'State & List Filtering',
          summary:
            'Filter galleries or collections dynamically without page reloads.',
          resourceName: 'React Managing State',
          resourceUrl: 'https://react.dev/learn/managing-state',
        },
        {
          name: 'Tailwind Utility Styling',
          summary: 'Prototype clean layouts rapidly without switching files.',
          resourceName: 'Tailwind CSS Docs',
          resourceUrl:
            'https://tailwindcss.com/docs/styling-with-utility-classes',
        },
      ],
      project: {
        title: 'Indie Devlog & Inspiration Shelf',
        description:
          'Create a filterable visual shelf for your favorite game devlogs and UI breakdowns. Tag items by topic and save favorites in localStorage.',
        githubTip:
          'Repo "devlog-shelf": document why you split Card and FilterBar into separate components in 3 short bullets.',
      },
      tasks: [
        {
          id: 'demo-w3-t1',
          label: 'Finish first 3 sections of React.dev Quick Start',
          estimatedTime: '60m',
          done: false,
        },
        {
          id: 'demo-w3-t2',
          label: 'Build reusable Card & FilterBar components',
          estimatedTime: '75m',
          done: false,
        },
        {
          id: 'demo-w3-t3',
          label: 'Persist bookmarked devlogs in localStorage',
          estimatedTime: '45m',
          done: false,
        },
        {
          id: 'demo-w3-t4',
          label: 'Publish repo & live preview link',
          estimatedTime: '30m',
          done: false,
        },
      ],
    },
    {
      weekNumber: 4,
      theme: 'Polish, Portfolio Story & Reflection',
      skills: [
        {
          name: 'Clean Code & Folder Structure',
          summary:
            'Organize components and data cleanly so others can read your repo.',
          resourceName: 'freeCodeCamp Clean Code',
          resourceUrl: 'https://www.freecodecamp.org/news/',
        },
        {
          name: 'Responsive Mobile Polish',
          summary:
            'Verify thumb targets, font scale, and zero horizontal overflow.',
          resourceName: 'MDN Responsive Design',
          resourceUrl:
            'https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Responsive_Design',
        },
        {
          name: 'Case Study Writing',
          summary:
            'Explain what problem you solved in 4 clear, non-buzzword sentences.',
          resourceName: 'GitHub Docs READMEs',
          resourceUrl:
            'https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes',
        },
      ],
      project: {
        title: 'Personal Mini Design-Engineering Folio',
        description:
          'Combine your Week 1–3 builds into one clean mobile-friendly landing page. Include short notes on what broke and what you learned.',
        githubTip:
          'Pin "first-year-design-folio" on your GitHub profile and include live links to all three mini-projects.',
      },
      tasks: [
        {
          id: 'demo-w4-t1',
          label: 'Audit mobile view (375px) across your 3 mini-builds',
          estimatedTime: '45m',
          done: false,
        },
        {
          id: 'demo-w4-t2',
          label: 'Assemble one clean landing page linking all 3',
          estimatedTime: '90m',
          done: false,
        },
        {
          id: 'demo-w4-t3',
          label: 'Write an honest 4-sentence project README',
          estimatedTime: '30m',
          done: false,
        },
        {
          id: 'demo-w4-t4',
          label: 'Pin the repo on your GitHub profile',
          estimatedTime: '15m',
          done: false,
        },
      ],
    },
  ],
};

export function getSampleRoadmapForPath(pathId: string): RoadmapWeek[] {
  if (SAMPLE_ROADMAPS_BY_PATH[pathId]) {
    return SAMPLE_ROADMAPS_BY_PATH[pathId].map((w) => ({
      ...w,
      tasks: w.tasks.map((t) => ({ ...t })),
    }));
  }
  return SAMPLE_ROADMAPS_BY_PATH['ui-ux-frontend-engineering'].map((w) => ({
    ...w,
    tasks: w.tasks.map((t) => ({ ...t })),
  }));
}

/**
 * Generates an instant ready-made 4-week starter roadmap tailored to the picked path
 * so the student never stares at a blank screen while Gemini personalises Week 1 -> Weeks 2-4.
 */
export function buildStarterRoadmapForPath(
  path: CareerPathSuggestion
): RoadmapWeek[] {
  const lower = `${path.id} ${path.title} ${path.domainLabel}`.toLowerCase();
  const s1 = path.skillsNeeded[0] ?? 'Core fundamentals';
  const s2 = path.skillsNeeded[1] ?? 'Hands-on building';
  const s3 = path.skillsNeeded[2] ?? 'Project structure';
  const s4 = path.skillsNeeded[3] ?? 'Portfolio polish';

  const primaryResource = lower.includes('game')
    ? {
        name: 'GDQuest Godot Guide',
        url: 'https://www.gdquest.com/tutorial/godot/',
      }
    : lower.includes('creative') || lower.includes('art')
      ? { name: 'p5.js Get Started', url: 'https://p5js.org/tutorials/' }
      : lower.includes('ai') || lower.includes('data') || lower.includes('ml')
        ? {
            name: 'Kaggle Learn Python & ML',
            url: 'https://www.kaggle.com/learn',
          }
        : lower.includes('ui') ||
            lower.includes('ux') ||
            lower.includes('design') ||
            lower.includes('web')
          ? {
              name: 'MDN Web Learn',
              url: 'https://developer.mozilla.org/en-US/docs/Learn',
            }
          : { name: 'roadmap.sh Guides', url: 'https://roadmap.sh' };

  const slug =
    path.id.replace(/[^a-z0-9-]+/gi, '-').replace(/^-|-$/g, '') ||
    'starter-track';

  return [
    {
      weekNumber: 1,
      theme: `First Hands-On Win in ${path.domainLabel.split('·')[0].trim()}`,
      isStarter: true,
      skills: [
        {
          name: s1,
          summary: `Build intuition for ${s1.toLowerCase()} through one small working example.`,
          resourceName: primaryResource.name,
          resourceUrl: primaryResource.url,
        },
        {
          name: 'Local Setup & Git Basics',
          summary:
            'Set up your starter folder cleanly and make your first commit.',
          resourceName: 'GitHub Quickstart',
          resourceUrl: 'https://docs.github.com/en/get-started/quickstart',
        },
        {
          name: 'Scoping Small Experiments',
          summary:
            'Keep day-one builds tiny so you finish before exam week hits.',
          resourceName: 'freeCodeCamp Handbook',
          resourceUrl: 'https://www.freecodecamp.org/news/',
        },
      ],
      project: {
        title: `Starter ${path.title.split('&')[0].trim()} Sandbox`,
        description: `Build a tiny 1-screen experiment practicing ${s1.toLowerCase()} in under two hours. Focus on seeing real output work cleanly.`,
        githubTip: `Push to repo "${slug}-week1" with 3 sentences in README.md explaining what you built.`,
      },
      tasks: [
        {
          id: `starter-${slug}-w1-t1`,
          label: `Explore ${primaryResource.name} starter guide`,
          estimatedTime: '35m',
          done: false,
        },
        {
          id: `starter-${slug}-w1-t2`,
          label: `Set up a clean project folder and Git repo`,
          estimatedTime: '25m',
          done: false,
        },
        {
          id: `starter-${slug}-w1-t3`,
          label: `Build your tiny Week 1 sandbox experiment`,
          estimatedTime: '60m',
          done: false,
        },
        {
          id: `starter-${slug}-w1-t4`,
          label: `Commit your code with a screenshot or note`,
          estimatedTime: '20m',
          done: false,
        },
      ],
    },
    {
      weekNumber: 2,
      theme: `Core Practice with ${s2}`,
      isStarter: true,
      skills: [
        {
          name: s2,
          summary: `Connect inputs and logic so your mini-build reacts cleanly.`,
          resourceName: primaryResource.name,
          resourceUrl: primaryResource.url,
        },
        {
          name: 'Debugging Without Panic',
          summary: 'Read console errors step by step instead of guessing.',
          resourceName: 'MDN Debugging Guide',
          resourceUrl:
            'https://developer.mozilla.org/en-US/docs/Learn/Common_questions/Tools_and_setup/What_are_browser_developer_tools',
        },
        {
          name: 'Clean Naming & Structure',
          summary:
            'Split messy files into readable sections you understand later.',
          resourceName: 'roadmap.sh Best Practices',
          resourceUrl: 'https://roadmap.sh',
        },
      ],
      project: {
        title: `Interactive ${s2} Mini-Tool`,
        description: `Upgrade last week's sandbox so users can interact with ${s2.toLowerCase()} directly. Keep the layout simple and reliable.`,
        githubTip: `Add a quick demo screenshot or GIF to "${slug}-week2" README.md.`,
      },
      tasks: [
        {
          id: `starter-${slug}-w2-t1`,
          label: `Practice two short ${s2} exercises`,
          estimatedTime: '45m',
          done: false,
        },
        {
          id: `starter-${slug}-w2-t2`,
          label: `Add interactive behavior to your mini-tool`,
          estimatedTime: '75m',
          done: false,
        },
        {
          id: `starter-${slug}-w2-t3`,
          label: `Test edge cases and clean up variable names`,
          estimatedTime: '30m',
          done: false,
        },
        {
          id: `starter-${slug}-w2-t4`,
          label: `Push Week 2 milestone to GitHub`,
          estimatedTime: '20m',
          done: false,
        },
      ],
    },
    {
      weekNumber: 3,
      theme: `Combining ${s2} & ${s3}`,
      isStarter: true,
      skills: [
        {
          name: s3,
          summary: `Organize reusable pieces so bigger ideas stay manageable.`,
          resourceName: primaryResource.name,
          resourceUrl: primaryResource.url,
        },
        {
          name: 'Handling Real User Input',
          summary: 'Validate inputs and save state smoothly across refreshes.',
          resourceName: 'web.dev Learn Forms',
          resourceUrl: 'https://web.dev/learn/forms/',
        },
        {
          name: 'Small Iteration Loops',
          summary:
            'Ship one working feature at a time instead of rewriting all.',
          resourceName: 'GitHub Docs Workflow',
          resourceUrl:
            'https://docs.github.com/en/get-started/using-git/about-git',
        },
      ],
      project: {
        title: `Real-World ${path.title.split('&')[0].trim()} Mini-App`,
        description: `Build a small useful tool combining ${s2.toLowerCase()} and ${s3.toLowerCase()} for a student workflow. Test it on your phone.`,
        githubTip: `Create "${slug}-mini-app" and document your folder layout in 3 bullet points.`,
      },
      tasks: [
        {
          id: `starter-${slug}-w3-t1`,
          label: `Sketch the 2 core screens or functions on paper`,
          estimatedTime: '30m',
          done: false,
        },
        {
          id: `starter-${slug}-w3-t2`,
          label: `Implement ${s3} building blocks`,
          estimatedTime: '75m',
          done: false,
        },
        {
          id: `starter-${slug}-w3-t3`,
          label: `Test on mobile width and fix rough edges`,
          estimatedTime: '40m',
          done: false,
        },
        {
          id: `starter-${slug}-w3-t4`,
          label: `Commit working mini-app with clear README`,
          estimatedTime: '25m',
          done: false,
        },
      ],
    },
    {
      weekNumber: 4,
      theme: `Polish, ${s4} & Reflection`,
      isStarter: true,
      skills: [
        {
          name: s4,
          summary: `Refine details, spacing, and edge cases until it feels finished.`,
          resourceName: primaryResource.name,
          resourceUrl: primaryResource.url,
        },
        {
          name: 'Clear Technical Writing',
          summary: 'Summarize what you built and learned in plain language.',
          resourceName: 'GitHub About READMEs',
          resourceUrl:
            'https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes',
        },
        {
          name: 'Honest Path Reflection',
          summary: 'Decide if this direction energized you or felt draining.',
          resourceName: 'roadmap.sh',
          resourceUrl: 'https://roadmap.sh',
        },
      ],
      project: {
        title: `Month-One ${path.title.split('&')[0].trim()} Showcase`,
        description: `Polish your Week 3 mini-app into a clean portfolio piece with clear setup instructions. Reflect on what part you enjoyed most.`,
        githubTip: `Pin "${slug}-showcase" on GitHub with live links and 4 honest sentences on what you learned.`,
      },
      tasks: [
        {
          id: `starter-${slug}-w4-t1`,
          label: `Audit and polish rough edges in your mini-app`,
          estimatedTime: '50m',
          done: false,
        },
        {
          id: `starter-${slug}-w4-t2`,
          label: `Write a concise, honest README with screenshots`,
          estimatedTime: '35m',
          done: false,
        },
        {
          id: `starter-${slug}-w4-t3`,
          label: `Pin your favorite repo on GitHub`,
          estimatedTime: '15m',
          done: false,
        },
        {
          id: `starter-${slug}-w4-t4`,
          label: `Note what you liked vs. disliked in your agent`,
          estimatedTime: '20m',
          done: false,
        },
      ],
    },
  ];
}

export function getSampleOpportunitiesForCareer(
  careerTitle: string
): OpportunityRadarResult {
  const safeTitle = careerTitle.trim() || 'Creative Tech & Engineering';
  return {
    careerTitle: safeTitle,
    generatedAt: '2026-12-04T00:00:00.000Z',
    summaryNote: `Sample preview for ${safeTitle}. Tap "Search live openings" to fetch current dates and links using Google Search.`,
    usedLiveSearch: false,
    verifiedSources: [],
    opportunities: [
      {
        id: 'sample-mlh-hackathons',
        title: 'MLH Beginner-Friendly Weekend Hackathons',
        organizer: 'Major League Hacking (MLH)',
        category: 'hackathon',
        timingOrWindow: 'Every weekend · Global',
        mode: 'Online & Campus',
        fitReason: `Great low-pressure way to ship a 1-screen prototype in ${safeTitle} without needing deep DSA or prior hackathon wins.`,
        readiness: 'Apply now',
        firstStep:
          'Pick one 48-hour beginner track on mlh.io and scope a single working demo.',
        honestRealityCheck:
          'You probably will not win first prize on your first try—treat it as a forced weekend sprint to finish a GitHub project.',
        url: 'https://mlh.io/seasons/2026/events',
        isLiveGrounded: false,
      },
      {
        id: 'sample-devfolio-hacks',
        title: 'Devfolio Community & University Hackathons',
        organizer: 'Devfolio',
        category: 'hackathon',
        timingOrWindow: 'Rolling · India & Online',
        mode: 'Online / Hybrid · India',
        fitReason:
          'Active Indian student hackathon hub with beginner tracks, UI/product prizes, and solo or 2-person team matching.',
        readiness: 'Ready after Week 2',
        firstStep:
          'Create a Devfolio profile, upload your Week 1–2 GitHub repo, and filter for online student hackathons.',
        honestRealityCheck:
          'Some flagship hackathons filter by past projects—start with college-hosted online editions where first-years routinely get shortlisted.',
        url: 'https://devfolio.co/hackathons',
        isLiveGrounded: false,
      },
      {
        id: 'sample-gssoc',
        title: 'GirlScript Summer of Code (Beginner Open Source)',
        organizer: 'GirlScript Foundation',
        category: 'opensource',
        timingOrWindow: 'Annual · Usually May–Aug',
        mode: 'Online · Open to 1st Years',
        fitReason:
          'Structured beginner open-source program where first-year students learn Git PRs, UI fixes, and real collaboration with mentors.',
        readiness: 'Ready after Week 2',
        firstStep:
          'Practice opening one clean pull request on a small documentation or UI issue using your Week 1 Git skills.',
        honestRealityCheck:
          'It is unpaid and requires consistent weekly PRs, but gives verifiable open-source proof before sophomore internship season.',
        url: 'https://gssoc.girlscript.tech/',
        isLiveGrounded: false,
      },
      {
        id: 'sample-sih',
        title: 'Smart India Hackathon (College Internal Round)',
        organizer: 'Ministry of Education Innovation Cell',
        category: 'competition',
        timingOrWindow: 'Annual · Aug–Nov',
        mode: 'Campus + National',
        fitReason:
          'Lets you solve real civic or UX problems with a small campus team—especially strong if you contribute frontend, prototyping, or pitch clarity.',
        readiness: 'Build portfolio first',
        firstStep:
          'Ask your college innovation cell or seniors when internal team nominations open and prepare a 3-slide problem mockup.',
        honestRealityCheck:
          'College internal selection is competitive, so joining a team as the UI/prototyping builder is often your smartest first-year entry.',
        url: 'https://www.sih.gov.in/',
        isLiveGrounded: false,
      },
      {
        id: 'sample-firstyear-internship',
        title: 'Early-Stage Startup Micro-Internships & Campus Builds',
        organizer: 'Unstop / Internshala / Campus Incubators',
        category: 'internship',
        timingOrWindow: 'Rolling · 4–8 weeks part-time',
        mode: 'Remote · Part-time',
        fitReason: `Matching your realistic weekly hours, short design-engineering or prototype micro-gigs beat mass-applying to senior SWE roles.`,
        readiness: 'Build portfolio first',
        firstStep:
          'Finish Weeks 1–4 first so you have 2 live GitHub links + screenshots before applying to first-year internships.',
        honestRealityCheck:
          'Most paid tech internships reject 1st-semester resumes automatically. Build 2 small public projects first, then pitch startups or campus labs directly.',
        url: 'https://unstop.com/internships',
        isLiveGrounded: false,
      },
    ],
  };
}
