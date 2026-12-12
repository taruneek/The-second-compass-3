/**
 * Dev-only profile comparison script (never imported in production app code).
 *
 * Run with:
 *   npx tsx scripts/comparePathProfiles.ts
 *
 * Runs 5 distinct test student profiles through `generateSuggestedPathsBatch`
 * when GEMINI_API_KEY is available and prints the resulting career paths for
 * side-by-side quality, domain-contrast, and personalization checks.
 */

import 'dotenv/config';
import { getGeminiClient, type GeminiAttemptLog } from '../server/gemini.ts';
import {
  formatAnswersSummary,
  sanitizeAnswersPayload,
  type SanitizedAnswersMap,
} from '../server/prompts.ts';
import {
  buildPathsSystemInstruction,
  generateSuggestedPathsBatch,
  isVagueOrUndecidedProfile,
} from '../server/services/pathsService.ts';
import { computeAnswersHash } from '../src/data/questions.ts';
import type { DiscoverAnswers } from '../src/types/career.ts';

interface ComparisonProfile {
  name: string;
  answers: DiscoverAnswers;
}

const COMPARISON_PROFILES: ComparisonProfile[] = [
  {
    name: '1. Commerce & Finance',
    answers: {
      branch: {
        selected: ['Commerce, Finance & Business (B.Com, BBA, CA)'],
        note: 'Enjoy commerce, stock markets, and unit economics more than physics.',
      },
      creativeInterests: {
        selected: ['Numbers, data & patterns', 'Money, business & startups'],
        note: 'Like turning messy financial numbers into clear charts.',
      },
      semester: {
        selected: ['Semester 1 — just getting started'],
        note: 'Thinking about fintech or analyst paths.',
      },
      techSkills: {
        selected: ['Spreadsheets, budgets, or market research'],
        note: 'Comfortable with Google Sheets formulas and pivot tables.',
      },
      freeTime: {
        selected: [
          'Following startups, markets, sports stats, or public affairs',
          'Reading articles, books, or deep-dive YouTube essays',
        ],
        note: 'Follow startup balance sheets, Zerodha Varsity, and Excel models.',
      },
      studyDislikes: {
        selected: [
          'Long theory lectures with zero real-world examples',
          'Rote memorization just to pass exams',
        ],
        note: 'Prefer real business case studies over dry derivations.',
      },
      weeklyHours: {
        selected: ['4–6 hours / week (a few evenings)'],
        note: '',
      },
      imaginedWork: {
        selected: ['Growing businesses, finance, brands, or new ventures'],
        note: 'Evaluating business metrics, fintech pricing, or venture analysis.',
      },
    },
  },
  {
    name: '2. Fashion & Design (Thrift Note)',
    answers: {
      branch: {
        selected: ['CSE, IT & Software Engineering'],
        note: 'Parents picked CSE, I am drawn to fashion styling, textiles, and visual direction.',
      },
      creativeInterests: {
        selected: ['Fashion, style & beauty', 'Drawing, design & visuals'],
        note: 'I love thrifting and restyling old clothes',
      },
      semester: {
        selected: ['Semester 2 — finishing year one'],
        note: '',
      },
      techSkills: {
        selected: ['Visual design, sketching, Canva or Figma'],
        note: 'Designed merch posters and Instagram layouts for college cultural club.',
      },
      freeTime: {
        selected: [
          'Making, styling, cooking, or fixing things by hand',
          'Creating photos, reels, music, sketches, or playlists',
        ],
        note: 'Make streetwear lookbooks, colour palettes, and Canva moodboards.',
      },
      studyDislikes: {
        selected: [
          'Heavy abstract math or dry equations',
          'Working alone at a screen all day without people',
        ],
        note: 'Backend algorithms feel lifeless to me.',
      },
      weeklyHours: {
        selected: ['4–6 hours / week (a few evenings)'],
        note: '',
      },
      imaginedWork: {
        selected: ['Designing visuals, fashion, media, spaces, or stories'],
        note: 'Sustainable fashion, brand styling, or digital lookbook experiences.',
      },
    },
  },
  {
    name: '3. Hands-On Builder',
    answers: {
      branch: {
        selected: ['Mechanical, Civil & Core Engineering'],
        note: 'Love workshop lab and taking broken appliances apart.',
      },
      creativeInterests: {
        selected: ['Building & fixing things', 'Science & how things work'],
        note: 'Prefer physical prototypes and cardboard mockups over digital slides.',
      },
      semester: {
        selected: ['Semester 2 — finishing year one'],
        note: '',
      },
      techSkills: {
        selected: ['Coding, web basics, Python, or hands-on making'],
        note: 'Blinked LEDs with an ultrasonic sensor on Arduino Uno.',
      },
      freeTime: {
        selected: ['Making, styling, cooking, or fixing things by hand'],
        note: 'Repaired an old bicycle gear shifter and wired a small solar fan.',
      },
      studyDislikes: {
        selected: [
          'Long theory lectures with zero real-world examples',
          'Rote memorization just to pass exams',
        ],
        note: 'Need to hold or test what I build in the real world.',
      },
      weeklyHours: {
        selected: ['7–10 hours / week (solid weekend + weekdays)'],
        note: 'Weekend maker lab hours.',
      },
      imaginedWork: {
        selected: ['Building practical products, devices, or tools hands-on'],
        note: 'Building physical devices, robotics rigs, or field hardware tools.',
      },
    },
  },
  {
    name: '4. Law, Policy & Leadership',
    answers: {
      branch: {
        selected: ['Law & Legal Studies'],
        note: 'Want to coordinate teams and argue real public policy issues.',
      },
      creativeInterests: {
        selected: [
          'Leading, debating, law & public issues',
          'Writing, stories & languages',
          'Helping & teaching people',
        ],
        note: 'Good at simplifying confusing policy topics for classmates.',
      },
      semester: {
        selected: ['Semester 1 — just getting started'],
        note: '',
      },
      techSkills: {
        selected: [
          'Speaking, debating, tutoring, or organizing events',
          'Writing, editing & storytelling',
        ],
        note: 'Led a 12-person debate society orientation team.',
      },
      freeTime: {
        selected: [
          'Talking through ideas, mentoring friends, or volunteering',
          'Following startups, markets, sports stats, or public affairs',
        ],
        note: 'Read PRS India legislative briefs and moderate student panels.',
      },
      studyDislikes: {
        selected: [
          'Working alone at a screen all day without people',
          'Heavy abstract math or dry equations',
        ],
        note: 'Dislike working silently in isolation all day.',
      },
      weeklyHours: {
        selected: ['4–6 hours / week (a few evenings)'],
        note: '',
      },
      imaginedWork: {
        selected: ['Helping people through teaching, health, law, or impact'],
        note: 'Tech policy, public advocacy, or legal research.',
      },
    },
  },
  {
    name: '5. Vague "Still Figuring Out"',
    answers: {
      branch: {
        selected: ['Still figuring out'],
        note: 'honestly still figuring out what I like',
      },
      creativeInterests: {
        selected: ['Not sure yet'],
        note: '',
      },
      semester: {
        selected: ['Semester 1 — just getting started'],
        note: '',
      },
      techSkills: {
        selected: ['Starting completely from scratch'],
        note: '',
      },
      freeTime: {
        selected: ['Still figuring out'],
        note: '',
      },
      studyDislikes: {
        selected: ['Unclear instructions with no concrete examples'],
        note: '',
      },
      weeklyHours: {
        selected: ['2–3 hours / week (light & steady)'],
        note: '',
      },
      imaginedWork: {
        selected: ['Still figuring out — surprise me'],
        note: '',
      },
    },
  },
];

async function main() {
  if (process.env.NODE_ENV === 'production') {
    console.error(
      'comparePathProfiles.ts is dev-only and disabled in production.'
    );
    process.exit(1);
  }

  const hasApiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  console.log('=== Second Compass — 5-Profile Path Comparison ===');
  console.log(
    `Mode: ${hasApiKey ? 'LIVE GEMINI' : 'DRY RUN (GEMINI_API_KEY not set)'}\n`
  );

  for (const profile of COMPARISON_PROFILES) {
    const sanitized = sanitizeAnswersPayload(
      profile.answers
    ) as SanitizedAnswersMap;
    const isVague = isVagueOrUndecidedProfile(sanitized);
    const hash = computeAnswersHash(profile.answers);

    console.log(`--- ${profile.name} ---`);
    console.log(`Hash: ${hash} | Low-confidence exploratory: ${isVague}`);

    if (!hasApiKey) {
      console.log('Prompt summary preview:');
      console.log(formatAnswersSummary(sanitized));
      console.log(
        `System instruction excerpt: ${buildPathsSystemInstruction({ isVague, excludePaths: [] }).slice(0, 220)}...\n`
      );
      continue;
    }

    const debugLogs: GeminiAttemptLog[] = [];
    const client = getGeminiClient();
    const paths = await generateSuggestedPathsBatch({
      ai: client,
      answers: sanitized,
      excludePaths: [],
      clientIp: 'dev-compare-script',
      debugLogs,
    });

    for (const [idx, path] of paths.entries()) {
      console.log(
        `  [${idx + 1}] ${path.title} (${path.domainLabel})${path.isLowConfidence ? ' [Exploratory / Low confidence]' : ''}`
      );
      if (path.confidenceNote) {
        console.log(`      Note: ${path.confidenceNote}`);
      }
      console.log(`      Why:  ${path.whyItFitsYou}`);
      if (path.howToTestThis) {
        console.log(`      Test: ${path.howToTestThis}`);
      }
    }
    console.log('');
  }
}

main().catch((err) => {
  console.error('Comparison script failed:', err);
  process.exit(1);
});
