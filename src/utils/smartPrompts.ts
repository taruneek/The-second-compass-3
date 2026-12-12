import type { AppStage } from '../types/career';

export function getSuggestedQuestionsForScreen(params: {
  stage: AppStage;
  activeCareerTitle?: string | null;
  exploredCareerTitle?: string | null;
}): string[] {
  const { stage, activeCareerTitle, exploredCareerTitle } = params;

  if (stage === 'explore') {
    const career = exploredCareerTitle || activeCareerTitle;
    if (career) {
      return [
        `Is ${career} hard to get into as a fresher?`,
        `What is the hardest part of ${career} nobody talks about?`,
        `What does a beginner starter project in ${career} look like?`,
      ];
    }
    return [
      'Which career here is easiest to start in first year?',
      'Do I need special prior skills for these careers?',
      'How do I pick just one career to test first?',
    ];
  }

  if (stage === 'plan' || stage === 'roadmap' || stage === 'agent') {
    return [
      'I missed this week, what now?',
      'Which skill here matters most to learn first?',
      'How do I fit this plan around college exams?',
    ];
  }

  if (stage === 'suggest' || stage === 'discover' || stage === 'welcome') {
    return [
      'How do I choose when everything sounds confusing?',
      'I am starting from scratch—where do I begin?',
      'Does my current stream or branch lock me into one path?',
    ];
  }

  if (stage === 'ask') {
    return [
      'Everyone seems ahead of me—what should I focus on today?',
      'Based on what I tried, what should I explore next?',
      'Give me one 15-minute step I can finish tonight.',
    ];
  }

  // 'home'
  return [
    'What should I do today in 20 minutes?',
    'What do my try-it results say about me?',
    'Should I stick with this career or explore another?',
  ];
}
