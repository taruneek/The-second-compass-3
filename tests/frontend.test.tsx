import { testDom as dom } from './setupDom.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import axe from 'axe-core';
import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';

import App from '../src/App.tsx';
import { AboutPrivacyModal } from '../src/components/AboutPrivacyModal.tsx';
import { AgentChatPanel } from '../src/components/AgentChatPanel.tsx';
import { AskHubView } from '../src/components/AskHubView.tsx';
import { BottomNav } from '../src/components/BottomNav.tsx';
import { CareerAgentDashboard } from '../src/components/CareerAgentDashboard.tsx';
import { ConfirmModal } from '../src/components/ConfirmModal.tsx';
import { DebugPanel } from '../src/components/DebugPanel.tsx';
import { DiscoverFlow } from '../src/components/DiscoverFlow.tsx';
import { DoubtDecoder } from '../src/components/DoubtDecoder.tsx';
import { ErrorBoundary } from '../src/components/ErrorBoundary.tsx';
import { ErrorRetry } from '../src/components/ErrorRetry.tsx';
import { ExploreView } from '../src/components/ExploreView.tsx';
import { HelpfulFeedback } from '../src/components/HelpfulFeedback.tsx';
import { HomeScreen } from '../src/components/HomeScreen.tsx';
import { LoadingState } from '../src/components/LoadingState.tsx';
import { MyCompassCard } from '../src/components/MyCompassCard.tsx';
import { RoadmapView } from '../src/components/RoadmapView.tsx';
import {
  PathCardSkeleton,
  WeekRoadmapSkeleton,
} from '../src/components/SkeletonCards.tsx';
import { SkillGapChecklist } from '../src/components/SkillGapChecklist.tsx';
import { SmartAgentDrawer } from '../src/components/SmartAgentDrawer.tsx';
import { SuggestPaths } from '../src/components/SuggestPaths.tsx';
import { TryItModal } from '../src/components/TryItModal.tsx';
import { WelcomeScreen } from '../src/components/WelcomeScreen.tsx';
import {
  getSampleRoadmapForPath,
  SAMPLE_CAREER_PATHS,
} from '../src/data/demoSample.ts';
import {
  createEmptyAnswers,
  DEMO_STUDENT_ANSWERS,
} from '../src/data/questions.ts';
import { useCompassApp } from '../src/hooks/useCompassApp.ts';
import { useExploreActions } from '../src/hooks/useExploreActions.ts';
import { useTryItActions } from '../src/hooks/useTryItActions.ts';
import { createInitialState } from '../src/services/storage.ts';
import type {
  CareerPathSuggestion,
  RoadmapWeek,
  StudentState,
} from '../src/types/career.ts';

async function assertZeroAxeViolations(
  container: HTMLElement,
  contextLabel: string
) {
  const results = await axe.run(container, {
    runOnly: {
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    },
    rules: {
      // jsdom does not compute visual layout contrast
      'color-contrast': { enabled: false },
    },
  });
  assert.equal(
    results.violations.length,
    0,
    `${contextLabel} had axe violations: ${JSON.stringify(
      results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
      })),
      null,
      2
    )}`
  );
}

test.afterEach(() => {
  cleanup();
  dom.window.localStorage.clear();
});

test('DiscoverFlow completes 8 questions, syncs aria-describedby counter, and passes axe audit', async () => {
  function DiscoverHarness() {
    const [answers, setAnswers] = React.useState(createEmptyAnswers);
    const [idx, setIdx] = React.useState(0);
    const [completed, setCompleted] = React.useState(false);

    return React.createElement(
      'main',
      null,
      completed
        ? React.createElement('p', null, 'Discovery complete')
        : React.createElement(DiscoverFlow, {
            answers,
            currentIndex: idx,
            onChangeIndex: setIdx,
            onUpdateAnswer: (key, selected, note) =>
              setAnswers((prev) => ({ ...prev, [key]: { selected, note } })),
            onComplete: () => setCompleted(true),
            onTryDemo: () => {},
            onOpenAsk: () => {},
          })
    );
  }

  const { container } = render(React.createElement(DiscoverHarness));
  await assertZeroAxeViolations(container, 'DiscoverFlow');

  for (let q = 0; q < 8; q++) {
    const optionBtn = container.querySelectorAll(
      'button[aria-pressed]'
    )[0] as HTMLButtonElement;
    assert.ok(optionBtn, `Question ${q + 1} option exists`);
    fireEvent.click(optionBtn);

    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    assert.ok(
      textarea.getAttribute('aria-describedby'),
      'textarea links hint & counter'
    );
    if (q === 0) {
      fireEvent.change(textarea, { target: { value: 'Loving visual code' } });
      assert.ok(screen.getByText('18/240'));
    }

    const nextBtn =
      q === 7
        ? screen.getByRole('button', { name: /See my 3 career paths/i })
        : screen.getByRole('button', { name: /Continue/i });
    fireEvent.click(nextBtn);
  }

  assert.ok(screen.getByText('Discovery complete'));
});

test('RoadmapView supports ArrowRight, ArrowLeft, Home, End keyboard tab navigation and passes axe audit', async () => {
  const chosenPath = SAMPLE_CAREER_PATHS[0];
  const roadmap = getSampleRoadmapForPath(chosenPath.id);

  const { container } = render(
    React.createElement(
      'main',
      null,
      React.createElement(RoadmapView, {
        chosenPath,
        roadmap,
        loadingWeeks: [],
        failedWeeks: {},
        streamedWeekOneTheme: null,
        isSampleResult: true,
        isLoadingWeekOne: false,
        onRetryWeek: () => {},
        onRefreshLiveRoadmap: () => {},
        onBackToPaths: () => {},
        onOpenAgent: () => {},
      })
    )
  );

  await assertZeroAxeViolations(container, 'RoadmapView');

  const tab1 = screen.getByRole('tab', { name: /Week 1/i });
  const tab2 = screen.getByRole('tab', { name: /Week 2/i });
  const tab4 = screen.getByRole('tab', { name: /Week 4/i });

  tab1.focus();
  fireEvent.keyDown(tab1, { key: 'ArrowRight' });
  assert.equal(tab2.getAttribute('aria-selected'), 'true');
  assert.equal(document.activeElement, tab2);

  fireEvent.keyDown(tab2, { key: 'End' });
  assert.equal(tab4.getAttribute('aria-selected'), 'true');
  assert.equal(document.activeElement, tab4);

  fireEvent.keyDown(tab4, { key: 'Home' });
  assert.equal(tab1.getAttribute('aria-selected'), 'true');
  assert.equal(document.activeElement, tab1);

  fireEvent.keyDown(tab1, { key: 'ArrowLeft' });
  assert.equal(tab4.getAttribute('aria-selected'), 'true');
});

test('CareerAgentDashboard handles keyboard week tabs, task toggling, Honest Mode, milestone indicator, and .md export', async () => {
  const chosenPath = SAMPLE_CAREER_PATHS[0];
  const initialRoadmap = getSampleRoadmapForPath(chosenPath.id);

  // Mock URL.createObjectURL / revokeObjectURL and anchor click for Markdown export verification
  const createdBlobs: Blob[] = [];
  let exportedFilename = '';
  const origCreateObjectUrl = URL.createObjectURL;
  const origRevokeObjectUrl = URL.revokeObjectURL;
  URL.createObjectURL = ((blob: Blob) => {
    createdBlobs.push(blob);
    return 'blob:study-log';
  }) as typeof URL.createObjectURL;
  URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
  const origAnchorClick = dom.window.HTMLAnchorElement.prototype.click;
  dom.window.HTMLAnchorElement.prototype.click = function (
    this: HTMLAnchorElement
  ) {
    exportedFilename = this.download;
  };

  function AgentHarness() {
    const [activeWeek, setActiveWeek] = React.useState(1);
    const [honest, setHonest] = React.useState(false);
    const [weeks, setWeeks] = React.useState(initialRoadmap);

    return React.createElement(
      'main',
      null,
      React.createElement(CareerAgentDashboard, {
        answers: DEMO_STUDENT_ANSWERS,
        chosenPath,
        topSuggestedPath: chosenPath,
        isDemo: true,
        isSampleResult: true,
        roadmap: weeks,
        loadingWeeks: [],
        activeWeekNumber: activeWeek,
        honestMode: honest,
        adaptationHistory: [
          {
            id: 'a1',
            fromWeek: 1,
            toWeek: 2,
            completedCount: 2,
            skippedCount: 2,
            reason: 'Scoped down Week 2 for exam balance.',
            honestModeUsed: honest,
            timestamp: '2026-01-01T00:00:00.000Z',
          },
        ],
        chatMessages: [],
        isAdapting: false,
        adaptError: null,
        isChatLoading: false,
        chatError: null,
        onSelectWeek: setActiveWeek,
        onToggleTask: (wk, taskId) => {
          setWeeks((prev) =>
            prev.map((w) =>
              w.weekNumber === wk
                ? {
                    ...w,
                    tasks: w.tasks.map((t) =>
                      t.id === taskId ? { ...t, done: !t.done } : t
                    ),
                  }
                : w
            )
          );
        },
        onToggleHonestMode: () => setHonest((v) => !v),
        onAdaptNextWeek: () => {},
        onRetryAdapt: () => {},
        onSendChat: () => {},
        onRetryChat: () => {},
        onOpenRoadmap: () => {},
      })
    );
  }

  try {
    const { container } = render(React.createElement(AgentHarness));
    await assertZeroAxeViolations(container, 'CareerAgentDashboard');

    // Milestone progress bar rendered
    assert.ok(
      screen.getByRole('progressbar', {
        name: /Overall 4-week roadmap progress/i,
      })
    );

    // Chat aria-describedby character count updates
    const chatBox = screen.getByLabelText(/Ask your AI career agent/i);
    assert.equal(
      chatBox.getAttribute('aria-describedby'),
      'agent-chat-hint agent-chat-count'
    );
    fireEvent.change(chatBox, { target: { value: 'Exam week advice' } });
    assert.ok(screen.getByText('16/600'));

    // Honest mode switch toggles cleanly
    const honestSwitch = screen.getByRole('switch', { name: /Honest mode/i });
    fireEvent.click(honestSwitch);
    assert.equal(honestSwitch.getAttribute('aria-checked'), 'true');
    assert.ok(screen.getByText(/Honest mode active:/i));

    // Task toggle updates counts
    const firstTaskBtn = container.querySelector(
      '#agent-tabpanel ul button'
    ) as HTMLButtonElement;
    const beforePressed = firstTaskBtn.getAttribute('aria-pressed');
    fireEvent.click(firstTaskBtn);
    assert.notEqual(firstTaskBtn.getAttribute('aria-pressed'), beforePressed);

    // Keyboard tab navigation across agent weeks
    const tab1 = screen.getByRole('tab', { name: /Week 1/i });
    const tab2 = screen.getByRole('tab', { name: /Week 2/i });
    tab1.focus();
    fireEvent.keyDown(tab1, { key: 'ArrowRight' });
    assert.equal(tab2.getAttribute('aria-selected'), 'true');
    assert.equal(document.activeElement, tab2);

    // Export Study Log (.md) triggers Blob download
    const exportBtn = screen.getByRole('button', {
      name: /Export Study Log \(\.md\)/i,
    });
    fireEvent.click(exportBtn);
    assert.equal(exportedFilename, 'second-compass-study-log.md');
    assert.equal(createdBlobs.length, 1);
    const mdContent = await createdBlobs[0].text();
    assert.match(mdContent, /# Second Compass — Personal Study Log/);
    assert.ok(mdContent.includes(chosenPath.title));
  } finally {
    URL.createObjectURL = origCreateObjectUrl;
    URL.revokeObjectURL = origRevokeObjectUrl;
    dom.window.HTMLAnchorElement.prototype.click = origAnchorClick;
  }
});

test('DoubtDecoder renders cards, follow-ups, aria-describedby counter, and passes axe audit', async () => {
  const submitted: Array<{
    selectedCards: string[];
    messyText: string;
    followUpQuestion?: string;
  }> = [];
  const sampleDoubt = {
    id: 'd1',
    selectedCards: ["I don't know where to begin"],
    messyText: 'Overwhelmed by DSA talk',
    response: {
      whatYoureReallyAsking: 'Where is a realistic starting line?',
      honestAnswer: 'Begin with one tiny interactive build this week.',
      tinyStepToday: 'Install VS Code and build a single color button.',
      followUps: ['How much DSA in Sem 2?'],
    },
    timestamp: '2026-01-01T00:00:00.000Z',
  };

  const { container } = render(
    React.createElement(
      'main',
      null,
      React.createElement(DoubtDecoder, {
        doubts: [sampleDoubt],
        isLoading: false,
        error: null,
        onSubmitDoubt: (p) => submitted.push(p),
        onRetry: () => {},
      })
    )
  );

  await assertZeroAxeViolations(container, 'DoubtDecoder');

  const textarea = screen.getByLabelText(/Or say it messy/i);
  assert.equal(
    textarea.getAttribute('aria-describedby'),
    'doubt-messy-hint doubt-messy-count'
  );
  fireEvent.change(textarea, { target: { value: 'Feeling stuck' } });
  assert.ok(screen.getByText('13/500'));

  fireEvent.click(
    screen.getByRole('button', { name: /How much DSA in Sem 2\?/i })
  );
  assert.equal(submitted[0].followUpQuestion, 'How much DSA in Sem 2?');
});

test('ConfirmModal, MyCompassCard screenshot modal, and DebugPanel trap Tab/Shift+Tab and restore focus on Escape', async () => {
  function ModalHarness() {
    const [open, setOpen] = React.useState(false);
    return React.createElement(
      'div',
      null,
      React.createElement(
        'button',
        { type: 'button', onClick: () => setOpen(true) },
        'Open reset confirm'
      ),
      React.createElement(ConfirmModal, {
        open,
        title: 'Reset progress?',
        description: 'Everything will be cleared.',
        confirmLabel: 'Confirm reset',
        onConfirm: () => setOpen(false),
        onCancel: () => setOpen(false),
      })
    );
  }

  const { container } = render(React.createElement(ModalHarness));
  const triggerBtn = screen.getByRole('button', { name: 'Open reset confirm' });
  triggerBtn.focus();
  fireEvent.click(triggerBtn);

  const dialog = screen.getByRole('dialog');
  await assertZeroAxeViolations(dialog, 'ConfirmModal');

  const keepBtn = screen.getByRole('button', { name: 'Keep my progress' });
  const confirmBtn = screen.getByRole('button', { name: 'Confirm reset' });
  assert.equal(document.activeElement, keepBtn);

  // Shift+Tab from first button wraps to last button
  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
  assert.equal(document.activeElement, confirmBtn);

  // Tab from last button wraps to first button
  fireEvent.keyDown(document, { key: 'Tab', shiftKey: false });
  assert.equal(document.activeElement, keepBtn);

  // Escape closes and restores focus to trigger button
  fireEvent.keyDown(document, { key: 'Escape' });
  assert.equal(screen.queryByRole('dialog'), null);
  assert.equal(document.activeElement, triggerBtn);

  // Also verify DebugPanel & MyCompassCard expanded modal pass axe & Escape focus restoration
  const { container: cardContainer } = render(
    React.createElement(MyCompassCard, {
      answers: DEMO_STUDENT_ANSWERS,
      chosenPath: SAMPLE_CAREER_PATHS[0],
      topSuggestedPath: SAMPLE_CAREER_PATHS[0],
      roadmap: getSampleRoadmapForPath(SAMPLE_CAREER_PATHS[0].id),
      activeWeekNumber: 1,
      isDemo: true,
      isSampleResult: true,
    })
  );
  const expandBtn = screen.getByRole('button', {
    name: /Open screenshot view/i,
  });
  expandBtn.focus();
  fireEvent.click(expandBtn);
  const cardDialog = screen.getByRole('dialog', {
    name: /Shareable My Compass card/i,
  });
  await assertZeroAxeViolations(cardDialog, 'MyCompassCard Modal');
  fireEvent.keyDown(document, { key: 'Escape' });
  assert.equal(document.activeElement, expandBtn);
  void cardContainer;
  void container;

  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        primaryModel: 'gemini-4-hydrogen',
        featureModels: {},
        thinkingLevel: 'LOW',
        maxConcurrentCalls: 4,
        timeoutSeconds: 45,
        activeGeminiCalls: 0,
        queuedGeminiCalls: 0,
        hasApiKeyConfigured: true,
        nodeEnv: 'test',
      }),
      { status: 200 }
    )) as typeof fetch;

  try {
    const debugWrap = render(
      React.createElement(DebugPanel, { open: true, onClose: () => {} })
    );
    await waitFor(() => screen.getByText(/Primary model:/i));
    await assertZeroAxeViolations(debugWrap.container, 'DebugPanel');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('WelcomeScreen and SuggestPaths pass axe audit, and full App updates document.title & polite announcer', async () => {
  const welcomeRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(WelcomeScreen, {
        onStartDiscover: () => {},
        onTryDemo: () => {},
        onOpenAsk: () => {},
      })
    )
  );
  await assertZeroAxeViolations(welcomeRes.container, 'WelcomeScreen');
  cleanup();

  const suggestRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(SuggestPaths, {
        paths: SAMPLE_CAREER_PATHS,
        chosenPathId: null,
        isDemo: true,
        isSampleResult: true,
        isLoading: false,
        error: null,
        onSelectPath: () => {},
        onEditAnswers: () => {},
        onRegenerate: () => {},
        onOpenRoadmap: () => {},
        onOpenAsk: () => {},
      })
    )
  );
  await assertZeroAxeViolations(suggestRes.container, 'SuggestPaths');
  cleanup();

  const appRes = render(React.createElement(App));
  await waitFor(() => assert.match(document.title, /Second Compass/));
  await assertZeroAxeViolations(appRes.container, 'App Welcome');

  const demoBtn = screen.getAllByRole('button', {
    name: /Try demo student/i,
  })[0];
  fireEvent.click(demoBtn);

  await waitFor(() => {
    assert.match(document.title, /3 Personalized Career Paths/);
  });
  const announcer = appRes.container.querySelector('[aria-live="polite"]');
  assert.ok(announcer);
  assert.match(
    announcer.textContent ?? '',
    /Step 2: Three Career Path Suggestions/
  );
});

test('useCompassApp runs live path suggestion, roadmap generation, single-week retry, chat, adapt, doubt cache, and start-over', async () => {
  const origFetch = globalThis.fetch;
  const sampleRoadmap = getSampleRoadmapForPath(SAMPLE_CAREER_PATHS[0].id);
  let failWeek2Once = true;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body
      ? (JSON.parse(String(init.body)) as { weekNumber?: number })
      : {};

    if (url.endsWith('/api/suggest-paths-stream')) {
      const streamBody = new ReadableStream({
        start(controller) {
          const enc = new TextEncoder();
          for (const p of SAMPLE_CAREER_PATHS) {
            controller.enqueue(
              enc.encode(
                `event: path\ndata: ${JSON.stringify({ path: p })}\n\n`
              )
            );
          }
          controller.enqueue(
            enc.encode('event: done\ndata: {"count":3,"debugLogs":[]}\n\n')
          );
          controller.close();
        },
      });
      return new Response(streamBody, { status: 200 });
    }

    if (url.endsWith('/api/generate-roadmap-week-stream')) {
      const w1 = { ...sampleRoadmap[0], isStarter: false };
      const streamBody = new ReadableStream({
        start(controller) {
          const enc = new TextEncoder();
          controller.enqueue(
            enc.encode(`event: partial\ndata: {"theme":"${w1.theme}"}\n\n`)
          );
          controller.enqueue(
            enc.encode(
              `event: week\ndata: ${JSON.stringify({ week: w1, debugLogs: [] })}\n\n`
            )
          );
          controller.close();
        },
      });
      return new Response(streamBody, { status: 200 });
    }

    if (url.endsWith('/api/generate-roadmap-week')) {
      const wkNum = Number(body.weekNumber) || 2;
      if (wkNum === 2 && failWeek2Once) {
        failWeek2Once = false;
        return new Response(JSON.stringify({ error: 'Temporary overload' }), {
          status: 503,
        });
      }
      const wk = { ...sampleRoadmap[wkNum - 1], isStarter: false };
      return new Response(JSON.stringify({ week: wk }), { status: 200 });
    }

    if (url.endsWith('/api/adapt-week')) {
      const updated = {
        ...sampleRoadmap[1],
        theme: 'Adapted Live Week 2',
        isStarter: false,
      };
      return new Response(
        JSON.stringify({
          adaptationReason: 'Adjusted after Week 1 review',
          updatedWeek: updated,
        }),
        { status: 200 }
      );
    }

    if (url.endsWith('/api/agent-chat')) {
      return new Response(JSON.stringify({ reply: 'Keep building!' }), {
        status: 200,
      });
    }

    if (url.endsWith('/api/decode-doubt')) {
      return new Response(
        JSON.stringify({
          decoded: {
            whatYoureReallyAsking: 'Can I pace this?',
            honestAnswer: 'Yes, steady beats rushed.',
            tinyStepToday: 'Do one 20-min build.',
            followUps: [],
          },
        }),
        { status: 200 }
      );
    }

    return new Response('{}', { status: 404 });
  }) as typeof fetch;

  try {
    let hookApi: ReturnType<typeof useCompassApp> | null = null;
    function LiveHookHarness() {
      const api = useCompassApp();
      hookApi = api;
      return React.createElement('div', null, api.state.stage);
    }

    render(React.createElement(LiveHookHarness));

    act(() => {
      hookApi!.handleUpdateAnswer('branch', ['CSE'], 'Love design');
    });

    await act(async () => {
      await hookApi!.runSuggestPaths(DEMO_STUDENT_ANSWERS);
    });
    assert.equal(hookApi!.state.suggestedPaths.length, 3);
    assert.equal(hookApi!.state.stage, 'suggest');

    // Second call with same answers uses local cache without re-calling Gemini
    await act(async () => {
      await hookApi!.runSuggestPaths(DEMO_STUDENT_ANSWERS);
    });

    // Step 1: Generating roadmap only fetches Week 1 automatically (lazy Weeks 2-4)
    await act(async () => {
      await hookApi!.runGenerateRoadmap(SAMPLE_CAREER_PATHS[0]);
    });
    assert.equal(hookApi!.state.roadmap.length, 1);
    assert.equal(hookApi!.failedWeeks[2], undefined);

    // Step 2: Opening Week 2 lazily loads Week 2 and surfaces its failure
    await act(async () => {
      await hookApi!.handleSelectWeek(2);
    });
    assert.equal(hookApi!.failedWeeks[2], 'Temporary overload');

    await act(async () => {
      await hookApi!.handleRetrySingleWeek(2);
    });
    assert.equal(hookApi!.failedWeeks[2], undefined);

    // Step 3: Opening Weeks 3 and 4 lazily fetches them
    await act(async () => {
      await hookApi!.handleSelectWeek(3);
      await hookApi!.handleSelectWeek(4);
    });

    // Cached 4-week roadmap hit reuses existing personalized weeks without refetching
    await act(async () => {
      await hookApi!.runGenerateRoadmap(SAMPLE_CAREER_PATHS[0]);
    });
    assert.equal(hookApi!.state.roadmap.length, 4);

    // Toggle task, adapt next week, send chat, decode doubt + cached doubt hit
    act(() => {
      hookApi!.handleToggleTask(1, sampleRoadmap[0].tasks[0].id);
    });

    await act(async () => {
      await hookApi!.handleAdaptNextWeek();
      await hookApi!.handleSendChat('Any exam tips?');
      await hookApi!.handleSubmitDoubt({
        selectedCards: ['Lost'],
        messyText: 'Too much noise',
      });
    });

    assert.equal(hookApi!.state.chatMessages.length, 2);
    assert.equal(hookApi!.state.doubts.length, 1);

    // Identical doubt reuses cached DoubtEntry cleanly
    await act(async () => {
      await hookApi!.handleSubmitDoubt({
        selectedCards: ['Lost'],
        messyText: 'Too much noise',
      });
    });
    assert.equal(hookApi!.state.doubts.length, 1);

    // Error fallback branches (week-1 fail, adapt/chat/doubt errors, then suggest paths fallback to sample)
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: 'Gemini overloaded' }), {
        status: 503,
      })) as typeof fetch;

    await act(async () => {
      await hookApi!.handleAdaptNextWeek();
      await hookApi!.handleSendChat('Still stuck?');
      await hookApi!.handleSubmitDoubt({
        selectedCards: ['Overwhelmed'],
        messyText: 'New doubt on overload',
      });
    });
    assert.ok(hookApi!.adaptError);
    assert.ok(hookApi!.chatError);
    assert.ok(hookApi!.doubtError);

    await act(async () => {
      await hookApi!.runGenerateRoadmap(SAMPLE_CAREER_PATHS[1], true);
    });
    assert.ok(hookApi!.failedWeeks[1]);

    // Restore working mock for Week 1 retry + batch roadmap generation while chosenPath is still selected
    globalThis.fetch = (async (
      input: RequestInfo | URL,
      init?: RequestInit
    ) => {
      const url = String(input);
      const body = init?.body
        ? (JSON.parse(String(init.body)) as { weekNumber?: number })
        : {};
      if (url.endsWith('/api/generate-roadmap-week-stream')) {
        const w1 = { ...sampleRoadmap[0], isStarter: false };
        const streamBody = new ReadableStream({
          start(controller) {
            const enc = new TextEncoder();
            controller.enqueue(
              enc.encode(
                `event: week\ndata: ${JSON.stringify({ week: w1 })}\n\n`
              )
            );
            controller.close();
          },
        });
        return new Response(streamBody, { status: 200 });
      }
      if (url.endsWith('/api/generate-roadmap-week')) {
        const wkNum = Number(body.weekNumber) || 2;
        return new Response(
          JSON.stringify({
            week: { ...sampleRoadmap[wkNum - 1], isStarter: false },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/api/generate-roadmap-batch')) {
        return new Response(
          JSON.stringify({
            weeks: sampleRoadmap.map((w) => ({ ...w, isStarter: false })),
          }),
          { status: 200 }
        );
      }
      return new Response('{}', { status: 404 });
    }) as typeof fetch;

    await act(async () => {
      await hookApi!.handleRetrySingleWeek(1);
    });
    assert.equal(hookApi!.failedWeeks[1], undefined);

    await act(async () => {
      await hookApi!.runGenerateRoadmapBatch(SAMPLE_CAREER_PATHS[2]);
    });
    assert.equal(hookApi!.state.roadmap.length, 4);
    assert.equal(hookApi!.state.chosenPathId, SAMPLE_CAREER_PATHS[2].id);

    // Re-mock 503 to verify runSuggestPaths NEVER silently injects sample paths on live error
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: 'Gemini overloaded' }), {
        status: 503,
      })) as typeof fetch;

    await act(async () => {
      await hookApi!.runSuggestPaths(DEMO_STUDENT_ANSWERS, {
        forceRefresh: true,
      });
    });
    assert.equal(hookApi!.state.isSampleResult, false);
    assert.equal(hookApi!.state.suggestedPaths.length, 0);
    assert.equal(hookApi!.state.chosenPathId, null);
    assert.equal(
      hookApi!.suggestError,
      'Gemini is very busy right now. Your answers are saved, so tap Try again in a moment.'
    );

    act(() => {
      hookApi!.handleConfirmStartOver();
    });
    assert.equal(hookApi!.state.stage, 'welcome');
    assert.equal(hookApi!.state.roadmap.length, 0);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('useCompassApp uses feature-scoped AbortControllers so tab switches keep background tasks alive while re-runs, demo, start-over, and unmount abort', async () => {
  dom.window.localStorage.clear();
  const origFetch = globalThis.fetch;
  const abortedUrls: string[] = [];

  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        abortedUrls.push(url);
        reject(
          new dom.window.DOMException(
            'The operation was aborted.',
            'AbortError'
          )
        );
      });
    });
  }) as typeof fetch;

  try {
    let hookApi: ReturnType<typeof useCompassApp> | null = null;
    function HookHarness() {
      const api = useCompassApp();
      hookApi = api;
      return React.createElement('div', null, api.state.stage);
    }

    const { unmount } = render(React.createElement(HookHarness));
    act(() => {
      hookApi!.handleTryDemo();
    });

    // 1. Switching tabs does NOT abort unrelated background batch or doubt requests
    let batchPromise1: Promise<void>;
    let doubtPromise: Promise<void>;
    act(() => {
      batchPromise1 = hookApi!.runGenerateRoadmapBatch(SAMPLE_CAREER_PATHS[0]);
      doubtPromise = hookApi!.handleSubmitDoubt({
        selectedCards: ['Overwhelmed'],
        messyText: 'Help',
      });
    });
    act(() => {
      hookApi!.handleNavigate('ask');
      hookApi!.handleNavigate('explore');
    });
    assert.equal(abortedUrls.length, 0);

    // 2. Starting a new batch roadmap run aborts the previous batch run; handleTryDemo aborts pending doubt
    let batchPromise2: Promise<void>;
    act(() => {
      batchPromise2 = hookApi!.runGenerateRoadmapBatch(SAMPLE_CAREER_PATHS[1]);
    });
    await batchPromise1!;
    assert.ok(abortedUrls.includes('/api/generate-roadmap-batch'));

    act(() => {
      hookApi!.handleTryDemo();
    });
    await Promise.all([batchPromise2!, doubtPromise!]);
    assert.ok(abortedUrls.includes('/api/decode-doubt'));

    // 3. Unmount aborts active adapt & chat requests
    let adaptPromise: Promise<void>;
    let chatPromise: Promise<void>;
    act(() => {
      adaptPromise = hookApi!.handleAdaptNextWeek();
      chatPromise = hookApi!.handleSendChat('Hello agent');
    });

    unmount();
    await Promise.all([adaptPromise!, chatPromise!]);

    assert.ok(abortedUrls.includes('/api/adapt-week'));
    assert.ok(abortedUrls.includes('/api/agent-chat'));
  } finally {
    globalThis.fetch = origFetch;
    cleanup();
  }
});

test('HomeScreen, ExploreView, TryItModal, SkillGapChecklist, BottomNav, SmartAgentDrawer, and AskHubView render cleanly and pass axe audit', async () => {
  const sampleCareer = SAMPLE_CAREER_PATHS[0];
  const sampleWeeks = getSampleRoadmapForPath(sampleCareer.id);
  const sampleTried = {
    id: 'try-1',
    careerId: 'data-analytics',
    careerTitle: 'Data & Business Analyst',
    taskTitle: 'Clean a messy canteen list',
    prompt: 'Fix duplicates in 4 rows.',
    steps: ['Read list', 'Fix duplicates'],
    userAnswer: 'Merged Chai rows.',
    feedback: 'Clear thinking!',
    whatWorked: 'Spotted duplicate spelling.',
    rating: 'yes' as const,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  // 1. HomeScreen + BottomNav
  let completedTaskCalled = false;
  const homeRes = render(
    React.createElement(
      'div',
      null,
      React.createElement(
        'main',
        null,
        React.createElement(HomeScreen, {
          topCareer: sampleCareer,
          hasQuizMatches: true,
          roadmap: sampleWeeks,
          activeWeekNumber: 1,
          triedTasks: [sampleTried],
          isSampleResult: false,
          onCompleteTask: () => {
            completedTaskCalled = true;
          },
          onStartTryIt: () => {},
          onOpenPlan: () => {},
          onOpenExplore: () => {},
          onOpenMatches: () => {},
          onRetakeQuiz: () => {},
          onOpenTriedEntry: () => {},
        })
      ),
      React.createElement(BottomNav, {
        stage: 'home',
        onNavigate: () => {},
      })
    )
  );
  await assertZeroAxeViolations(homeRes.container, 'HomeScreen + BottomNav');
  assert.ok(screen.getByText(sampleCareer.title));
  assert.ok(screen.getByText(/Do this next/i));
  assert.ok(screen.getByRole('progressbar', { name: /4-week plan progress/i }));
  assert.ok(screen.getByText(/Explore another career/i));
  assert.ok(screen.getByText(/Retake quiz/i));
  assert.ok(screen.getByText(/Enjoyed: Yes/i));
  assert.equal(screen.queryByText(/Hackathons & internships/i), null);
  fireEvent.click(screen.getByRole('button', { name: /Mark this done/i }));
  assert.equal(completedTaskCalled, true);
  cleanup();

  // 2. ExploreView catalog search & detail Reality Check card
  let selectedId = '';
  const exploreCatalogRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(ExploreView, {
        exploredCareersById: {
          'data-analytics': {
            id: 'data-analytics',
            title: 'Data & Business Analyst',
            domainLabel: 'Numbers · Stories',
            dayInTheLife: ['Line 1', 'Line 2', 'Line 3'],
            realityCheck: {
              indiaEntrySalary: '₹4–7 LPA',
              workHours: '40–45 hrs/week',
              difficulty: 'Easy',
              disclaimer: 'Estimates, check before deciding.',
            },
            skillsNeeded: ['Spreadsheets', 'SQL basics'],
            honestChallenge: 'Messy sheets take patience.',
          },
        },
        activeExploredCareerId: null,
        triedTasks: [sampleTried],
        isLoading: false,
        error: null,
        onSelectCareer: (id) => {
          selectedId = id;
        },
        onRetryCareer: () => {},
        onClearSelectedCareer: () => {},
        onStartTryIt: () => {},
        onBuildPlan: () => {},
        onTakeQuiz: () => {},
      })
    )
  );
  await assertZeroAxeViolations(
    exploreCatalogRes.container,
    'ExploreView List'
  );
  const searchBox = screen.getByLabelText(/Search careers/i);
  fireEvent.change(searchBox, { target: { value: 'Game' } });
  assert.ok(screen.getByText('Indie Game Developer'));
  fireEvent.click(screen.getByText('Indie Game Developer'));
  assert.equal(selectedId, 'indie-game-dev');
  cleanup();

  const exploreDetailRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(ExploreView, {
        exploredCareersById: {
          'data-analytics': {
            id: 'data-analytics',
            title: 'Data & Business Analyst',
            domainLabel: 'Numbers · Stories',
            dayInTheLife: ['Line 1', 'Line 2', 'Line 3'],
            realityCheck: {
              indiaEntrySalary: '₹4–7 LPA',
              workHours: '40–45 hrs/week',
              difficulty: 'Easy',
              disclaimer: 'Estimates, check before deciding.',
            },
            skillsNeeded: ['Spreadsheets', 'SQL basics'],
            honestChallenge: 'Messy sheets take patience.',
          },
        },
        activeExploredCareerId: 'data-analytics',
        triedTasks: [sampleTried],
        isLoading: false,
        error: null,
        onSelectCareer: () => {},
        onRetryCareer: () => {},
        onClearSelectedCareer: () => {},
        onStartTryIt: () => {},
        onBuildPlan: () => {},
        onTakeQuiz: () => {},
      })
    )
  );
  await assertZeroAxeViolations(
    exploreDetailRes.container,
    'ExploreView Detail'
  );
  assert.ok(screen.getByText('₹4–7 LPA'));
  assert.ok(screen.getByText(/Estimates, check before deciding/i));
  cleanup();

  // 3. TryItModal accessibility, rating buttons, and Escape close
  let chosenRating = '';
  let modalClosed = false;
  const tryRes = render(
    React.createElement(TryItModal, {
      open: true,
      careerTitle: 'Data & Business Analyst',
      task: {
        careerId: 'data-analytics',
        careerTitle: 'Data & Business Analyst',
        taskTitle: sampleTried.taskTitle,
        prompt: sampleTried.prompt,
        steps: sampleTried.steps,
        examplePlaceholder: 'Write answer...',
      },
      savedEntry: sampleTried,
      isTaskLoading: false,
      taskError: null,
      isFeedbackLoading: false,
      feedbackError: null,
      onRetryLoadTask: () => {},
      onSubmitAnswer: () => {},
      onRetrySubmitAnswer: () => {},
      onSelectRating: (_id, r) => {
        chosenRating = r;
      },
      onClose: () => {
        modalClosed = true;
      },
    })
  );
  await assertZeroAxeViolations(tryRes.container, 'TryItModal');
  fireEvent.click(screen.getByRole('button', { name: 'Meh' }));
  assert.equal(chosenRating, 'meh');
  fireEvent.keyDown(document, { key: 'Escape' });
  assert.equal(modalClosed, true);
  cleanup();

  // 4. SkillGapChecklist + SmartAgentDrawer + AskHubView
  let addedSkill = '';
  const skillRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(SkillGapChecklist, {
        careerTitle: sampleCareer.title,
        skills: ['HTML & CSS flexbox', 'SQL basics'],
        answers: DEMO_STUDENT_ANSWERS,
        statusOverrides: {},
        activeWeekNumber: 1,
        onToggleSkillStatus: () => {},
        onAddSkillToWeek: (s) => {
          addedSkill = s;
          return true;
        },
      })
    )
  );
  await assertZeroAxeViolations(skillRes.container, 'SkillGapChecklist');
  fireEvent.click(
    screen.getByRole('button', { name: /Still to learn · Add to Week 1/i })
  );
  assert.equal(addedSkill, 'SQL basics');
  cleanup();

  const drawerRes = render(
    React.createElement(SmartAgentDrawer, {
      open: true,
      chosenPathTitle: sampleCareer.title,
      suggestedPrompts: ['Q1?', 'Q2?', 'Q3?'],
      honestMode: false,
      chatMessages: [],
      isChatLoading: false,
      chatError: null,
      onToggleHonestMode: () => {},
      onSendChat: () => {},
      onRetryChat: () => {},
      onClose: () => {},
    })
  );
  await assertZeroAxeViolations(drawerRes.container, 'SmartAgentDrawer');
  assert.ok(screen.getByText('Q1?'));
  cleanup();

  const askHubRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(AskHubView, {
        chosenPathTitle: null,
        suggestedPrompts: ['Prompt A', 'Prompt B', 'Prompt C'],
        honestMode: false,
        chatMessages: [],
        isChatLoading: false,
        chatError: null,
        doubts: [],
        doubtLoading: false,
        doubtError: null,
        onToggleHonestMode: () => {},
        onSendChat: () => {},
        onRetryChat: () => {},
        onSubmitDoubt: () => {},
        onRetryDoubt: () => {},
      })
    )
  );
  await assertZeroAxeViolations(askHubRes.container, 'AskHubView');
  cleanup();
});

test('App stage navigation moves keyboard focus to the new view primary heading without stealing initial focus', async () => {
  dom.window.localStorage.clear();
  dom.window.sessionStorage.clear();
  (dom.window.document.body as HTMLElement).focus();

  const appRes = render(React.createElement(App));
  assert.ok(
    screen.getByRole('button', { name: /Begin 8-question check-in/i }),
    'Welcome screen renders'
  );
  // Initial load should not jump focus into h1
  assert.notEqual(document.activeElement?.tagName, 'H1');

  // Navigate to Discover -> focus should land on Discover h1
  fireEvent.click(
    screen.getByRole('button', { name: /Begin 8-question check-in/i })
  );
  await waitFor(() => {
    const active = document.activeElement as HTMLElement | null;
    assert.equal(active?.tagName, 'H1');
    assert.match(active?.textContent ?? '', /Which stream or branch/i);
    assert.equal(active?.tabIndex, -1);
  });

  // Navigate to Ask -> focus should move to Ask h1
  const askNavButtons = screen.getAllByRole('button', { name: /^Ask$/i });
  fireEvent.click(askNavButtons[0]);
  await waitFor(() => {
    const active = document.activeElement as HTMLElement | null;
    assert.equal(active?.tagName, 'H1');
    assert.match(
      active?.textContent ?? '',
      /Get quick answers or sort out messy doubts/i
    );
  });

  appRes.unmount();
  cleanup();
});

test('useCompassApp handleAddSkillToWeek returns boolean purely and avoids duplicate tasks', () => {
  dom.window.localStorage.clear();
  let hookApi: ReturnType<typeof useCompassApp> | null = null;
  function HookHarness() {
    const api = useCompassApp();
    hookApi = api;
    return React.createElement('div', null, String(api.state.roadmap.length));
  }

  const { unmount } = render(React.createElement(HookHarness));
  act(() => {
    hookApi!.handleTryDemo();
  });

  const initialCount = hookApi!.state.roadmap[0].tasks.length;
  let firstAdded = false;
  act(() => {
    firstAdded = hookApi!.handleAddSkillToWeek('SQL query joins');
  });
  assert.equal(firstAdded, true);
  assert.equal(hookApi!.state.roadmap[0].tasks.length, initialCount + 1);

  let secondAdded = true;
  act(() => {
    secondAdded = hookApi!.handleAddSkillToWeek('SQL query joins');
  });
  assert.equal(secondAdded, false);
  assert.equal(hookApi!.state.roadmap[0].tasks.length, initialCount + 1);

  unmount();
  cleanup();
});

test('ErrorBoundary, ErrorRetry, LoadingState, SkeletonCards, and HomeScreen empty state render safely and pass axe', async () => {
  let shouldThrow = true;
  let resetCalled = false;
  function Bomb() {
    if (shouldThrow) {
      throw new Error('Boom');
    }
    return React.createElement('p', null, 'Recovered view');
  }

  const origConsoleError = console.error;
  console.error = () => {};
  try {
    const boundaryRes = render(
      React.createElement(ErrorBoundary, {
        onReset: () => {
          resetCalled = true;
        },
        children: React.createElement(Bomb),
      })
    );
    await assertZeroAxeViolations(boundaryRes.container, 'ErrorBoundary');
    assert.ok(screen.getByText(/Something bumped off course/i));
    shouldThrow = false;
    fireEvent.click(
      screen.getByRole('button', { name: /Return to Second Compass/i })
    );
    assert.equal(resetCalled, true);
    assert.ok(screen.getByText('Recovered view'));
    cleanup();
  } finally {
    console.error = origConsoleError;
  }

  let retried = false;
  let secondaryClicked = false;
  const errRetryRes = render(
    React.createElement(ErrorRetry, {
      message: '{"raw": true}',
      onRetry: () => {
        retried = true;
      },
      onSecondaryAction: {
        label: 'Go home',
        onClick: () => {
          secondaryClicked = true;
        },
      },
    })
  );
  await assertZeroAxeViolations(errRetryRes.container, 'ErrorRetry');
  assert.ok(screen.getByText(/Gemini is very busy right now/i));
  fireEvent.click(screen.getByRole('button', { name: /Try again/i }));
  fireEvent.click(screen.getByRole('button', { name: /Go home/i }));
  assert.equal(retried, true);
  assert.equal(secondaryClicked, true);
  cleanup();

  const loadingRes = render(
    React.createElement(LoadingState, {
      title: 'Loading...',
      subtitle: 'Working on it',
      messages: ['Step A'],
    })
  );
  await assertZeroAxeViolations(loadingRes.container, 'LoadingState');
  assert.ok(screen.getByRole('status'));
  cleanup();

  const skelRes = render(
    React.createElement(
      'div',
      null,
      React.createElement(PathCardSkeleton, { index: 0, label: 'Scanning' }),
      React.createElement(WeekRoadmapSkeleton, { weekNumber: 1 })
    )
  );
  await assertZeroAxeViolations(skelRes.container, 'SkeletonCards');
  assert.ok(screen.getByText(/Planning week 1/i));
  cleanup();

  const homeEmptyRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(HomeScreen, {
        topCareer: null,
        hasQuizMatches: false,
        roadmap: [],
        activeWeekNumber: 1,
        triedTasks: [],
        isSampleResult: false,
        onCompleteTask: () => {},
        onStartTryIt: () => {},
        onOpenPlan: () => {},
        onOpenExplore: () => {},
        onOpenMatches: () => {},
        onRetakeQuiz: () => {},
        onOpenTriedEntry: () => {},
      })
    )
  );
  await assertZeroAxeViolations(homeEmptyRes.container, 'HomeScreen Empty');
  assert.ok(screen.getByText(/Your calm career home base/i));
  assert.ok(screen.getByText(/Nothing tried yet/i));
  cleanup();
});

test('useExploreActions and useTryItActions handle live fetch, caching, ratings, and error recovery', async () => {
  const origFetch = globalThis.fetch;
  let fetchCount = 0;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    fetchCount++;
    const url = String(input);
    if (url.endsWith('/api/explore-career')) {
      return new Response(
        JSON.stringify({
          career: {
            id: 'data-analytics',
            title: 'Data & Business Analyst',
            domainLabel: 'Numbers · Stories',
            dayInTheLife: ['Check metrics', 'Clean CSV', 'Share insights'],
            realityCheck: {
              indiaEntrySalary: '₹4–7 LPA',
              workHours: '40–45 hrs/week',
              difficulty: 'Easy',
              disclaimer: 'Estimates, check before deciding.',
            },
            skillsNeeded: ['SQL', 'Spreadsheets'],
            honestChallenge: 'Requires messy sheet patience.',
          },
        }),
        { status: 200 }
      );
    }
    if (url.endsWith('/api/try-it-task')) {
      return new Response(
        JSON.stringify({
          task: {
            careerId: 'data-analytics',
            careerTitle: 'Data & Business Analyst',
            taskTitle: 'Spot canteen errors',
            prompt: 'Find 2 duplicates.',
            steps: ['Read table', 'Note duplicates'],
            examplePlaceholder: 'Your note...',
          },
        }),
        { status: 200 }
      );
    }
    if (url.endsWith('/api/try-it-feedback')) {
      return new Response(
        JSON.stringify({
          feedback: 'Sharp eye!',
          whatWorked: 'You caught duplicate items cleanly.',
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ error: 'Server busy' }), {
      status: 503,
    });
  }) as typeof fetch;

  try {
    let latestState: StudentState = createInitialState();
    let exploreApi: ReturnType<typeof useExploreActions> | null = null;
    let tryItApi: ReturnType<typeof useTryItActions> | null = null;

    function FeatureHarness() {
      const [st, setSt] = React.useState<StudentState>(() =>
        createInitialState()
      );
      latestState = st;
      exploreApi = useExploreActions({
        exploredCareersById: st.exploredCareersById,
        answers: st.answers,
        setState: setSt,
      });
      tryItApi = useTryItActions({
        answers: st.answers,
        triedTasks: st.triedTasks,
        setState: setSt,
      });
      return React.createElement('div', null, st.stage);
    }

    const { unmount } = render(React.createElement(FeatureHarness));

    await act(async () => {
      await exploreApi!.handleSelectExploreCareer('data-analytics');
    });
    assert.equal(fetchCount, 1);
    assert.equal(latestState.activeExploredCareerId, 'data-analytics');
    assert.ok(latestState.exploredCareersById['data-analytics']);

    // Selecting again uses cache without refetching
    await act(async () => {
      await exploreApi!.handleSelectExploreCareer('data-analytics');
    });
    assert.equal(fetchCount, 1);

    act(() => {
      exploreApi!.handleClearExploreCareer();
    });
    assert.equal(latestState.activeExploredCareerId, null);

    // Start try-it task, submit answer, rate it, then open saved entry without extra fetch
    await act(async () => {
      tryItApi!.handleStartTryIt('data-analytics', 'Data & Business Analyst');
    });
    await waitFor(() => {
      assert.ok(tryItApi!.activeTask);
    });
    assert.equal(fetchCount, 2);

    await act(async () => {
      await tryItApi!.handleSubmitTryItAnswer('Merged Chai rows cleanly');
    });
    assert.equal(latestState.triedTasks.length, 1);
    assert.equal(fetchCount, 3);

    const savedId = latestState.triedTasks[0].id;
    act(() => {
      tryItApi!.handleSelectTryItRating(savedId, 'yes');
    });
    assert.equal(latestState.triedTasks[0].rating, 'yes');

    act(() => {
      tryItApi!.closeTryIt();
      tryItApi!.handleOpenSavedTryIt(latestState.triedTasks[0]);
    });
    assert.equal(tryItApi!.tryItOpen, true);
    assert.equal(fetchCount, 3);

    unmount();
  } finally {
    globalThis.fetch = origFetch;
    cleanup();
  }
});

test('WelcomeScreen rotates compass bearing on step hover, removes duplicate disclaimer, and passes axe audit', async () => {
  const { container } = render(
    React.createElement(
      'main',
      null,
      React.createElement(WelcomeScreen, {
        onStartDiscover: () => {},
        onTryDemo: () => {},
        onOpenAsk: () => {},
      })
    )
  );

  await assertZeroAxeViolations(container, 'WelcomeScreen');
  assert.ok(screen.getByText('Sample career preview'));
  assert.ok(screen.getByText('Bearing 38°'));

  const step3Btn = screen
    .getByText('Get a 4-week starter roadmap')
    .closest('button')!;
  fireEvent.mouseEnter(step3Btn);
  assert.ok(screen.getByText('Bearing 212°'));

  fireEvent.mouseLeave(step3Btn);
  assert.ok(screen.getByText('Bearing 38°'));
});

test('AgentWeekChecklist displays weekly time budget and celebratory completion banner when all tasks are done', async () => {
  const chosenPath = SAMPLE_CAREER_PATHS[0];
  const week = getSampleRoadmapForPath(chosenPath.id)[0];
  const allDoneWeek = {
    ...week,
    tasks: week.tasks.map((t) => ({ ...t, done: true })),
  };

  const { AgentWeekChecklist } =
    await import('../src/components/AgentWeekChecklist.tsx');

  const { container } = render(
    React.createElement(
      'main',
      null,
      React.createElement(AgentWeekChecklist, {
        roadmap: [allDoneWeek],
        activeWeek: allDoneWeek,
        loadingWeeks: [],
        honestMode: false,
        isAdapting: false,
        adaptError: null,
        latestAdaptation: null,
        onSelectWeek: () => {},
        onToggleTask: () => {},
        onAdaptNextWeek: () => {},
        onRetryAdapt: () => {},
      })
    )
  );

  await assertZeroAxeViolations(container, 'AgentWeekChecklist Complete');
  assert.ok(screen.getByText(/Weekly time budget:/i));
  assert.ok(
    screen.getByText(/Week 1 complete — ready to adapt your next step/i)
  );
});

test('App stage navigation skips hidden/aria-hidden headings and focuses the newly visible heading', async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: 'Offline' }), {
      status: 503,
    })) as typeof fetch;

  try {
    const appRes = render(React.createElement(App));
    await waitFor(() => assert.match(document.title, /Second Compass/));

    // Inject an offscreen hidden heading inside main to verify focus skips it
    const mainEl = appRes.container.querySelector('main')!;
    const hiddenWrapper = document.createElement('div');
    hiddenWrapper.setAttribute('aria-hidden', 'true');
    const hiddenH1 = document.createElement('h1');
    hiddenH1.textContent = 'Hidden offscreen heading';
    hiddenWrapper.appendChild(hiddenH1);
    mainEl.prepend(hiddenWrapper);

    const askBtn = screen.getByRole('button', {
      name: /Open Doubt Decoder/i,
    });
    fireEvent.click(askBtn);

    await waitFor(() => {
      assert.match(document.title, /Ask & Doubt Decoder/);
    });
    await waitFor(() => {
      assert.notEqual(document.activeElement, hiddenH1);
      assert.equal(document.activeElement?.tagName, 'H1');
      assert.match(
        document.activeElement?.textContent ?? '',
        /Get quick answers or sort out messy doubts/i
      );
    });
  } finally {
    globalThis.fetch = origFetch;
    cleanup();
  }
});

test('OpportunitiesPanel renders honest Coming soon placeholder with zero fabricated listings and passes axe audit', async () => {
  const { OpportunitiesPanel } =
    await import('../src/components/OpportunitiesPanel.tsx');

  const { container } = render(
    React.createElement(
      'main',
      null,
      React.createElement(OpportunitiesPanel, {
        careerTitle: 'Creative Technologist & UI Engineer',
      })
    )
  );

  await assertZeroAxeViolations(container, 'OpportunitiesPanel Coming Soon');
  assert.ok(screen.getByText(/Coming soon/i));
  assert.ok(
    screen.getByText(/made-up deadlines, unverified eligibility notes/i)
  );
  assert.equal(screen.queryByText(/MLH Beginner-Friendly/i), null);
  assert.equal(container.querySelectorAll('a[href]').length, 0);
});

test('MyCompassCard downloads JSON backup, restores valid JSON, rejects bad JSON, and passes axe audit', async () => {
  const chosenPath = SAMPLE_CAREER_PATHS[0];
  const roadmap = getSampleRoadmapForPath(chosenPath.id);
  const fullState: StudentState = {
    ...createInitialState(),
    stage: 'plan',
    answers: DEMO_STUDENT_ANSWERS,
    suggestedPaths: SAMPLE_CAREER_PATHS,
    chosenPathId: chosenPath.id,
    roadmap,
    activeWeekNumber: 1,
  };

  const createdBlobs: Blob[] = [];
  let downloadedFilename = '';
  const origCreateObjectUrl = URL.createObjectURL;
  const origRevokeObjectUrl = URL.revokeObjectURL;
  URL.createObjectURL = ((blob: Blob) => {
    createdBlobs.push(blob);
    return 'blob:backup-json';
  }) as typeof URL.createObjectURL;
  URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
  const origAnchorClick = dom.window.HTMLAnchorElement.prototype.click;
  dom.window.HTMLAnchorElement.prototype.click = function (
    this: HTMLAnchorElement
  ) {
    downloadedFilename = this.download;
  };

  let restoredState: StudentState | null = null;
  try {
    const { container } = render(
      React.createElement(
        'main',
        null,
        React.createElement(MyCompassCard, {
          answers: DEMO_STUDENT_ANSWERS,
          chosenPath,
          topSuggestedPath: chosenPath,
          roadmap,
          activeWeekNumber: 1,
          isDemo: true,
          isSampleResult: true,
          fullState,
          onRestoreState: (s) => {
            restoredState = s;
          },
        })
      )
    );

    await assertZeroAxeViolations(container, 'MyCompassCard Backup Controls');

    fireEvent.click(
      screen.getByRole('button', { name: /Save Backup \(\.json\)/i })
    );
    assert.equal(downloadedFilename, 'second-compass-backup.json');
    assert.equal(createdBlobs.length, 1);
    const backupText = await createdBlobs[0].text();
    assert.match(backupText, /"app": "second-compass"/);

    const fileInput = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    assert.ok(fileInput);

    // Invalid JSON upload triggers inline role="alert" error
    const badFile = new dom.window.File(['{invalid'], 'bad.json', {
      type: 'application/json',
    });
    if (typeof badFile.text !== 'function') {
      Object.defineProperty(badFile, 'text', {
        value: async () => '{invalid',
      });
    }
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    await waitFor(() => {
      assert.ok(screen.getByRole('alert'));
    });
    assert.equal(restoredState, null);

    // Valid JSON backup upload invokes onRestoreState with sanitized state
    const validFile = new dom.window.File([backupText], 'backup.json', {
      type: 'application/json',
    });
    if (typeof validFile.text !== 'function') {
      Object.defineProperty(validFile, 'text', {
        value: async () => backupText,
      });
    }
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    await waitFor(() => {
      assert.ok(restoredState);
    });
    assert.equal(restoredState!.chosenPathId, chosenPath.id);
  } finally {
    URL.createObjectURL = origCreateObjectUrl;
    URL.revokeObjectURL = origRevokeObjectUrl;
    dom.window.HTMLAnchorElement.prototype.click = origAnchorClick;
  }
});

test('CareerAgentDashboard downloads Weekly Schedule (.ics) for the active week', async () => {
  const chosenPath = SAMPLE_CAREER_PATHS[0];
  const roadmap = getSampleRoadmapForPath(chosenPath.id);
  const createdBlobs: Blob[] = [];
  let exportedFilename = '';

  const origCreateObjectUrl = URL.createObjectURL;
  const origRevokeObjectUrl = URL.revokeObjectURL;
  URL.createObjectURL = ((blob: Blob) => {
    createdBlobs.push(blob);
    return 'blob:ics-file';
  }) as typeof URL.createObjectURL;
  URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
  const origAnchorClick = dom.window.HTMLAnchorElement.prototype.click;
  dom.window.HTMLAnchorElement.prototype.click = function (
    this: HTMLAnchorElement
  ) {
    exportedFilename = this.download;
  };

  try {
    render(
      React.createElement(
        'main',
        null,
        React.createElement(CareerAgentDashboard, {
          answers: DEMO_STUDENT_ANSWERS,
          chosenPath,
          topSuggestedPath: chosenPath,
          isDemo: true,
          isSampleResult: true,
          roadmap,
          loadingWeeks: [],
          activeWeekNumber: 1,
          honestMode: false,
          adaptationHistory: [],
          chatMessages: [],
          isAdapting: false,
          adaptError: null,
          isChatLoading: false,
          chatError: null,
          onSelectWeek: () => {},
          onToggleTask: () => {},
          onToggleHonestMode: () => {},
          onAdaptNextWeek: () => {},
          onRetryAdapt: () => {},
          onSendChat: () => {},
          onRetryChat: () => {},
          onOpenRoadmap: () => {},
        })
      )
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: /Download Weekly Schedule \(\.ics\)/i,
      })
    );
    assert.equal(exportedFilename, 'second-compass-week-1.ics');
    assert.equal(createdBlobs.length, 1);
    const icsText = await createdBlobs[0].text();
    assert.match(icsText, /BEGIN:VCALENDAR/);
    assert.match(icsText, /BEGIN:VEVENT/);
    assert.match(icsText, /END:VCALENDAR/);
  } finally {
    URL.createObjectURL = origCreateObjectUrl;
    URL.revokeObjectURL = origRevokeObjectUrl;
    dom.window.HTMLAnchorElement.prototype.click = origAnchorClick;
  }
});

test('SuggestPaths stays unselected, displays exploratory confidence note & 15-min test, and passes axe audit', async () => {
  const exploratoryPaths = SAMPLE_CAREER_PATHS.map((p, idx) => ({
    ...p,
    id: `exp-${idx + 1}`,
    title: `Exploratory Direction ${idx + 1}`,
    howToTestThis: `Do a 15-minute trial exercise for Direction ${idx + 1}.`,
    isLowConfidence: true,
    confidenceNote:
      'Certainty is low because your answers point in several directions — treat these as quick experiments.',
  }));

  let selectedTitle = '';
  let showDifferentCalled = false;

  const { container } = render(
    React.createElement(
      'main',
      null,
      React.createElement(SuggestPaths, {
        paths: exploratoryPaths,
        chosenPathId: null,
        isDemo: false,
        isSampleResult: false,
        isLoading: false,
        error: null,
        onSelectPath: (p) => {
          selectedTitle = p.title;
        },
        onEditAnswers: () => {},
        onRegenerate: () => {
          showDifferentCalled = true;
        },
        onOpenRoadmap: () => {},
        onOpenAsk: () => {},
      })
    )
  );

  await assertZeroAxeViolations(container, 'SuggestPaths Exploratory');
  assert.ok(
    screen.getByText(
      /Exploratory mode · Low confidence based on broad answers/i
    )
  );
  assert.equal(screen.getAllByText(/How to find out if this fits/i).length, 3);
  assert.ok(screen.getByText(/Do a 15-minute trial exercise for Direction 1/i));

  const chooseButtons = screen.getAllByRole('button', {
    name: /Choose this path/i,
  });
  assert.equal(chooseButtons.length, 3);
  fireEvent.click(chooseButtons[1]);
  assert.equal(selectedTitle, 'Exploratory Direction 2');

  const diffBtn = screen.getByRole('button', {
    name: /None of these fit, show me 3 different ones/i,
  });
  fireEvent.click(diffBtn);
  assert.equal(showDifferentCalled, true);
});

test('useCompassApp sends excludePaths on regeneration and never auto-selects a path', async () => {
  dom.window.localStorage.clear();
  const origFetch = globalThis.fetch;
  const capturedBodies: Array<{
    excludePaths?: string[];
    forceRefresh?: boolean;
  }> = [];

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}')) as {
      excludePaths?: string[];
      forceRefresh?: boolean;
    };
    capturedBodies.push(body);
    const batchOffset = capturedBodies.length;
    const paths = SAMPLE_CAREER_PATHS.map((p, idx) => ({
      ...p,
      id: `batch-${batchOffset}-${idx + 1}`,
      title: `Batch ${batchOffset} Path ${idx + 1}`,
    }));
    const streamBody = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        for (const p of paths) {
          controller.enqueue(
            enc.encode(`event: path\ndata: ${JSON.stringify({ path: p })}\n\n`)
          );
        }
        controller.enqueue(
          enc.encode('event: done\ndata: {"count":3,"debugLogs":[]}\n\n')
        );
        controller.close();
      },
    });
    return new Response(streamBody, { status: 200 });
  }) as typeof fetch;

  try {
    let hookApi: ReturnType<typeof useCompassApp> | null = null;
    function Harness() {
      const api = useCompassApp();
      hookApi = api;
      return React.createElement('div', null, api.state.stage);
    }

    const { unmount } = render(React.createElement(Harness));

    await act(async () => {
      await hookApi!.runSuggestPaths(DEMO_STUDENT_ANSWERS);
    });

    assert.equal(hookApi!.state.stage, 'suggest');
    assert.equal(hookApi!.state.chosenPathId, null);
    assert.equal(hookApi!.state.roadmap.length, 0);
    assert.deepEqual(capturedBodies[0].excludePaths ?? [], []);

    const firstExcludedLabels = hookApi!.state.suggestedPaths.map(
      (p) => `${p.title} (${p.domainLabel})`
    );
    await act(async () => {
      await hookApi!.runSuggestPaths(DEMO_STUDENT_ANSWERS, {
        forceRefresh: true,
        excludePaths: firstExcludedLabels,
      });
    });

    assert.equal(hookApi!.state.stage, 'suggest');
    assert.equal(hookApi!.state.chosenPathId, null);
    assert.deepEqual(capturedBodies[1].excludePaths, firstExcludedLabels);
    assert.equal(hookApi!.state.suggestedPaths[0].title, 'Batch 2 Path 1');

    unmount();
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('App footer About & Privacy button opens modal, passes axe audit, and restores focus on Escape', async () => {
  dom.window.localStorage.clear();
  const appRes = render(React.createElement(App));
  await waitFor(() => assert.match(document.title, /Second Compass/));

  const aboutBtn = screen.getByRole('button', { name: /About & Privacy/i });
  aboutBtn.focus();
  fireEvent.click(aboutBtn);

  const dialog = screen.getByRole('dialog', { name: /About & Privacy/i });
  await assertZeroAxeViolations(dialog, 'AboutPrivacyModal');
  assert.ok(screen.getByText(/What stays on your device/i));
  assert.ok(screen.getByText(/Estimates & deadline verification/i));

  fireEvent.keyDown(document, { key: 'Escape' });
  assert.equal(screen.queryByRole('dialog'), null);
  assert.equal(document.activeElement, aboutBtn);

  appRes.unmount();
  cleanup();
});

test('useCompassApp handleAddSkillToWeek prevents duplicate tasks when called twice in the same act tick', () => {
  dom.window.localStorage.clear();
  let hookApi: ReturnType<typeof useCompassApp> | null = null;
  function HookHarness() {
    const api = useCompassApp();
    hookApi = api;
    return React.createElement('div', null, String(api.state.roadmap.length));
  }

  const { unmount } = render(React.createElement(HookHarness));
  act(() => {
    hookApi!.handleTryDemo();
  });

  const initialCount = hookApi!.state.roadmap[0].tasks.length;
  let firstCall = false;
  let secondCall = true;
  act(() => {
    firstCall = hookApi!.handleAddSkillToWeek('TypeScript interfaces');
    secondCall = hookApi!.handleAddSkillToWeek('TypeScript interfaces');
  });

  assert.equal(firstCall, true);
  assert.equal(secondCall, false);
  assert.equal(hookApi!.state.roadmap[0].tasks.length, initialCount + 1);

  // Confirm reset syncs latestStateRef immediately so adding after reset returns false (no roadmap)
  let afterReset = true;
  act(() => {
    hookApi!.handleConfirmStartOver();
    afterReset = hookApi!.handleAddSkillToWeek('TypeScript interfaces');
  });
  assert.equal(afterReset, false);

  unmount();
  cleanup();
});

test('HelpfulFeedback submits thumbs rating + optional note cleanly and passes axe audit', async () => {
  const originalFetch = globalThis.fetch;
  const sentPayloads: Array<Record<string, unknown>> = [];

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    sentPayloads.push(JSON.parse(String(init?.body ?? '{}')));
    return new Response(JSON.stringify({ ok: true }), { status: 201 });
  }) as typeof fetch;

  try {
    const { container } = render(
      React.createElement(
        'main',
        null,
        React.createElement(HelpfulFeedback, {
          targetType: 'path',
          targetId: 'creative-tech',
          label: 'Is this path match helpful?',
        })
      )
    );

    await assertZeroAxeViolations(container, 'HelpfulFeedback initial');

    const upBtn = screen.getByRole('button', {
      name: /Helpful \(thumbs up\)/i,
    });
    fireEvent.click(upBtn);
    await waitFor(() =>
      assert.equal(upBtn.getAttribute('aria-pressed'), 'true')
    );

    const noteInput = screen.getByLabelText(/Optional note/i);
    fireEvent.change(noteInput, {
      target: { value: 'Matched my weekend hobbies!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send feedback/i }));

    await waitFor(() =>
      assert.ok(screen.getByText(/your feedback helps improve/i))
    );
    assert.equal(sentPayloads.length, 2);
    assert.equal(sentPayloads[1].comment, 'Matched my weekend hobbies!');
    await assertZeroAxeViolations(container, 'HelpfulFeedback submitted');
  } finally {
    globalThis.fetch = originalFetch;
    cleanup();
  }
});

test('AboutPrivacyModal displays Draft privacy notice, Export/Import/Delete data actions, and general feedback', async () => {
  let deleted = false;
  let exportedFile = '';
  const origCreateUrl = URL.createObjectURL;
  const origRevokeUrl = URL.revokeObjectURL;
  const origAnchorClick = dom.window.HTMLAnchorElement.prototype.click;

  URL.createObjectURL = (() => 'blob:export') as typeof URL.createObjectURL;
  URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
  dom.window.HTMLAnchorElement.prototype.click = function (
    this: HTMLAnchorElement
  ) {
    exportedFile = this.download;
  };

  try {
    const state = createInitialState();
    const { container } = render(
      React.createElement(AboutPrivacyModal, {
        open: true,
        onClose: () => {},
        fullState: state,
        onImportState: () => {},
        onDeleteData: () => {
          deleted = true;
        },
      })
    );

    assert.ok(screen.getByText(/Draft — needs legal review/i));
    await assertZeroAxeViolations(container, 'AboutPrivacyModal full');

    fireEvent.click(screen.getByRole('button', { name: /Export my data/i }));
    assert.equal(exportedFile, 'second-compass-backup.json');

    fireEvent.click(screen.getByRole('button', { name: /Delete my data/i }));
    fireEvent.click(screen.getByRole('button', { name: /Yes, delete all/i }));
    assert.equal(deleted, true);
  } finally {
    URL.createObjectURL = origCreateUrl;
    URL.revokeObjectURL = origRevokeUrl;
    dom.window.HTMLAnchorElement.prototype.click = origAnchorClick;
    cleanup();
  }
});

test('App renders 404 NotFoundView on unknown paths, returns to app root on click, and passes axe audit', async () => {
  dom.window.localStorage.clear();
  dom.window.history.pushState({}, '', '/non-existent-page');

  const appRes = render(React.createElement(App));
  await waitFor(() => assert.match(document.title, /Page not found \(404\)/));
  assert.ok(
    screen.getByRole('heading', { name: /This route isn't on the map/i })
  );
  await assertZeroAxeViolations(appRes.container, 'NotFoundView');

  fireEvent.click(
    screen.getByRole('button', { name: /Back to Second Compass/i })
  );
  await waitFor(() => assert.equal(dom.window.location.pathname, '/'));
  assert.ok(screen.getByText(/Not sure where your degree/i));

  appRes.unmount();
  cleanup();
});

test('ErrorBoundary recovers via Reset & Start Over and ErrorRetry invokes retry and secondary callbacks', async () => {
  let retried = false;
  let secondaryClicked = false;

  const { container } = render(
    React.createElement(
      'main',
      null,
      React.createElement(ErrorRetry, {
        message: 'Temporary issue loading roadmap.',
        onRetry: () => {
          retried = true;
        },
        onSecondaryAction: {
          label: 'Use sample',
          onClick: () => {
            secondaryClicked = true;
          },
        },
      })
    )
  );

  await assertZeroAxeViolations(container, 'ErrorRetry');
  fireEvent.click(screen.getByRole('button', { name: /Try again/i }));
  fireEvent.click(screen.getByRole('button', { name: /Use sample/i }));
  assert.equal(retried, true);
  assert.equal(secondaryClicked, true);
  cleanup();

  // ErrorBoundary catches render exception cleanly
  const origConsoleError = console.error;
  console.error = () => {};
  let resetCalled = false;

  function Boom(): React.ReactElement {
    throw new Error('Synthetic render crash');
  }

  try {
    render(
      React.createElement(ErrorBoundary, {
        onReset: () => {
          resetCalled = true;
        },
        children: React.createElement(Boom),
      })
    );
    assert.ok(screen.getByText(/Something bumped off course/i));
    fireEvent.click(
      screen.getByRole('button', { name: /Return to Second Compass/i })
    );
    assert.equal(resetCalled, true);
  } finally {
    console.error = origConsoleError;
    cleanup();
  }
});

test('ErrorRetry, RoadmapView, SuggestPaths, and AgentChatPanel disable active retries and show slow-wait status', () => {
  const errRetryRes = render(
    React.createElement(ErrorRetry, {
      message: 'Temporary issue loading paths.',
      isRetrying: true,
      onRetry: () => {},
    })
  );
  const retryBtn = screen.getByRole('button', {
    name: /Retrying\.\.\./i,
  }) as HTMLButtonElement;
  assert.equal(retryBtn.disabled, true);
  errRetryRes.unmount();

  const roadmapRes = render(
    React.createElement(RoadmapView, {
      chosenPath: SAMPLE_CAREER_PATHS[0],
      roadmap: [getSampleRoadmapForPath(SAMPLE_CAREER_PATHS[0].id)[0]],
      loadingWeeks: [2],
      failedWeeks: { 2: 'Gemini is busy.' },
      streamedWeekOneTheme: null,
      isSampleResult: false,
      isLoadingWeekOne: false,
      activeWeekNumber: 2,
      slowWaitThresholdSec: 0,
      onSelectWeek: () => {},
      onRetryWeek: () => {},
      onRefreshLiveRoadmap: () => {},
      onBackToPaths: () => {},
      onOpenAgent: () => {},
    })
  );
  assert.ok(
    screen.getByText(/Still working, Gemini is busy/i),
    'RoadmapView should show slow-wait progress text when threshold is reached'
  );
  assert.ok(
    screen.getAllByText(/Tap to load/i).length >= 2,
    'Unloaded Week 3 and Week 4 tabs should show Tap to load'
  );
  const weekRetryBtn = screen.getByRole('button', {
    name: /Retrying\.\.\./i,
  }) as HTMLButtonElement;
  assert.equal(weekRetryBtn.disabled, true);
  roadmapRes.unmount();

  const suggestRes = render(
    React.createElement(SuggestPaths, {
      paths: [],
      chosenPathId: null,
      isDemo: false,
      isSampleResult: false,
      isLoading: true,
      error: null,
      slowWaitThresholdSec: 0,
      onSelectPath: () => {},
      onEditAnswers: () => {},
      onRegenerate: () => {},
      onOpenRoadmap: () => {},
      onOpenAsk: () => {},
    })
  );
  assert.ok(
    screen.getByText(/Still working, Gemini is busy/i),
    'SuggestPaths should show slow-wait progress text when threshold is reached'
  );
  suggestRes.unmount();

  const chatRes = render(
    React.createElement(AgentChatPanel, {
      chosenPathTitle: SAMPLE_CAREER_PATHS[0].title,
      honestMode: false,
      chatMessages: [],
      isChatLoading: true,
      chatError: 'Request failed',
      onToggleHonestMode: () => {},
      onSendChat: () => {},
      onRetryChat: () => {},
    })
  );
  const chatRetryBtn = screen.getByRole('button', {
    name: /Retrying\.\.\./i,
  }) as HTMLButtonElement;
  assert.equal(chatRetryBtn.disabled, true);
  chatRes.unmount();
  cleanup();
});

test('Part D: WelcomeScreen inclusive copy, Question 2 compact emoji chips (max 3 + counter + note), and conditional GitHub tip', async () => {
  // 1. WelcomeScreen welcomes all streams while keeping engineering default
  const welcomeRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(WelcomeScreen, {
        onStartDiscover: () => {},
        onTryDemo: () => {},
        onOpenAsk: () => {},
      })
    )
  );
  await assertZeroAxeViolations(welcomeRes.container, 'Part D WelcomeScreen');
  assert.ok(
    screen.getByText(/Built for first-year engineering & college students/i)
  );
  assert.ok(screen.getByText(/commerce and business/i));
  assert.ok(screen.getByText(/fashion and media/i));
  cleanup();

  // 2. DiscoverFlow Question 2 renders wrapping pill chips capped at 3 via real DiscoverFlow logic
  function InteractiveDiscoverHarness() {
    const [answers, setAnswers] = React.useState(createEmptyAnswers());
    const [step, setStep] = React.useState(1); // Start directly on Q2 (creativeInterests)

    return React.createElement(DiscoverFlow, {
      answers,
      currentIndex: step,
      onChangeIndex: setStep,
      onUpdateAnswer: (key, selected, note) => {
        setAnswers((prev) => ({
          ...prev,
          [key]: { selected, note },
        }));
      },
      onComplete: () => {},
      onTryDemo: () => {},
      onOpenAsk: () => {},
    });
  }

  const discoverRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(InteractiveDiscoverHarness)
    )
  );
  await assertZeroAxeViolations(discoverRes.container, 'DiscoverFlow Q2 Chips');

  assert.ok(
    screen.getByRole('heading', {
      name: /What do you enjoy doing or thinking about\? Pick up to 3\./i,
    })
  );
  assert.ok(screen.getByText('0 of 3'));

  const fashionChip = screen.getByRole('button', {
    name: /Fashion, style & beauty/i,
  });
  const writingChip = screen.getByRole('button', {
    name: /Writing, stories & languages/i,
  });
  const businessChip = screen.getByRole('button', {
    name: /Money, business & startups/i,
  });
  const codingChip = screen.getByRole('button', {
    name: /Coding & making apps/i,
  });

  // Compact pill class check
  assert.equal(fashionChip.className.includes('rounded-full'), true);

  fireEvent.click(fashionChip);
  fireEvent.click(writingChip);
  assert.ok(screen.getByText('2 of 3'));

  fireEvent.click(businessChip);
  assert.ok(screen.getByText('3 of 3'));

  // 4th selection is blocked cleanly
  fireEvent.click(codingChip);
  assert.equal(codingChip.getAttribute('aria-pressed'), 'false');
  assert.ok(screen.getByText('3 of 3'));

  // Special exclusive chip "Not sure yet" resets topic pills
  const notSureChip = screen.getByRole('button', { name: /Not sure yet/i });
  fireEvent.click(notSureChip);
  assert.equal(notSureChip.getAttribute('aria-pressed'), 'true');
  assert.equal(fashionChip.getAttribute('aria-pressed'), 'false');

  // Note field accepts Hinglish / informal note
  const noteInput = screen.getByLabelText(
    /Something more specific\? Type it here/i
  ) as HTMLTextAreaElement;
  fireEvent.change(noteInput, {
    target: {
      value: 'Main campus me thrifting aur old clothes restyle karta hoon',
    },
  });
  assert.match(noteInput.value, /thrifting/);
  cleanup();

  // 3. RoadmapView shows GitHub tip ONLY on technical paths
  const fashionPath: CareerPathSuggestion = {
    id: 'sustainable-fashion-strategist',
    title: 'Sustainable Fashion & Brand Strategist',
    domainLabel: 'Fashion · Sustainability + Merchandising',
    whyItFitsYou: 'Combines your love of thrifting with brand storytelling.',
    skillsNeeded: ['Garment upcycling', 'Moodboard craft', 'Brand pricing'],
    honestChallenge: 'Early fashion roles require strong portfolio proof.',
  };
  const nonTechWeek: RoadmapWeek = {
    weekNumber: 1,
    theme: 'Thrift capsule moodboard',
    skills: [
      {
        name: 'Visual Moodboards',
        summary: 'Organize fabric and silhouette references.',
        resourceName: 'Canva Design School',
        resourceUrl: 'https://www.canva.com/designschool/',
      },
    ],
    project: {
      title: '3-look upcycled denim mini lookbook',
      description: 'Restyle one old denim piece and photograph 3 angles.',
      githubTip: '',
      showcaseTip:
        'Export a 4-slide PDF lookbook or Canva portfolio card to share.',
    },
    tasks: [
      {
        id: 'f1',
        label: 'Collect 5 upcycling photo references',
        estimatedTime: '45m',
        done: false,
      },
    ],
  };

  const nonTechRoadmapRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(RoadmapView, {
        chosenPath: fashionPath,
        roadmap: [nonTechWeek],
        loadingWeeks: [],
        failedWeeks: {},
        streamedWeekOneTheme: null,
        isSampleResult: false,
        isLoadingWeekOne: false,
        activeWeekNumber: 1,
        onSelectWeek: () => {},
        onRetryWeek: () => {},
        onRefreshLiveRoadmap: () => {},
        onBackToPaths: () => {},
        onOpenAgent: () => {},
      })
    )
  );
  await assertZeroAxeViolations(
    nonTechRoadmapRes.container,
    'Non-tech RoadmapView'
  );
  assert.equal(screen.queryByText(/Put this on GitHub/i), null);
  assert.ok(screen.getByText(/How to showcase this/i));
  assert.ok(screen.getByText(/4-slide PDF lookbook/i));
  cleanup();

  const techRoadmapRes = render(
    React.createElement(
      'main',
      null,
      React.createElement(RoadmapView, {
        chosenPath: SAMPLE_CAREER_PATHS[0],
        roadmap: [getSampleRoadmapForPath(SAMPLE_CAREER_PATHS[0].id)[0]],
        loadingWeeks: [],
        failedWeeks: {},
        streamedWeekOneTheme: null,
        isSampleResult: false,
        isLoadingWeekOne: false,
        activeWeekNumber: 1,
        onSelectWeek: () => {},
        onRetryWeek: () => {},
        onRefreshLiveRoadmap: () => {},
        onBackToPaths: () => {},
        onOpenAgent: () => {},
      })
    )
  );
  assert.ok(screen.getByText(/Put this on GitHub/i));
  techRoadmapRes.unmount();
  cleanup();
});
