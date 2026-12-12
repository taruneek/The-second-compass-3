export type QuestionKey =
  | 'branch'
  | 'semester'
  | 'freeTime'
  | 'creativeInterests'
  | 'techSkills'
  | 'studyDislikes'
  | 'weeklyHours'
  | 'imaginedWork';

export interface QuestionResponse {
  selected: string[];
  note: string;
}

export type DiscoverAnswers = Record<QuestionKey, QuestionResponse>;

export interface DiscoverOptionChoice {
  label: string;
  emoji?: string;
  exclusive?: boolean;
}

export interface DiscoverQuestion {
  key: QuestionKey;
  stepNumber: number;
  prompt: string;
  helperText: string;
  multiSelect: boolean;
  maxSelections?: number;
  layout?: 'grid' | 'chips';
  options: string[];
  optionChips?: DiscoverOptionChoice[];
  noteLabel?: string;
  notePlaceholder: string;
  noteHint?: string;
}

export interface CareerPathSuggestion {
  id: string;
  title: string;
  domainLabel: string;
  whyItFitsYou: string;
  skillsNeeded: string[];
  honestChallenge: string;
  howToTestThis?: string;
  isLowConfidence?: boolean;
  confidenceNote?: string;
}

export type CareerDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface CareerRealityCheck {
  indiaEntrySalary: string;
  workHours: string;
  difficulty: CareerDifficulty;
  disclaimer: string;
}

export interface ExploreCareerCatalogItem {
  id: string;
  title: string;
  domainLabel: string;
  shortHook: string;
  keywords: string[];
  defaultSkills: string[];
}

export interface ExploredCareerDetails {
  id: string;
  title: string;
  domainLabel: string;
  dayInTheLife: string[];
  realityCheck: CareerRealityCheck;
  skillsNeeded: string[];
  honestChallenge: string;
}

export type TryItRating = 'yes' | 'meh' | 'no';

export interface TryItTaskPayload {
  careerId: string;
  careerTitle: string;
  taskTitle: string;
  prompt: string;
  steps: string[];
  examplePlaceholder: string;
}

export interface TriedTaskEntry {
  id: string;
  careerId: string;
  careerTitle: string;
  taskTitle: string;
  prompt: string;
  steps: string[];
  userAnswer: string;
  feedback: string;
  whatWorked: string;
  rating: TryItRating | null;
  updatedAt: string;
}

export type SkillStatus = 'have' | 'learn';

export interface RoadmapSkill {
  name: string;
  summary: string;
  resourceName: string;
  resourceUrl: string;
}

export interface RoadmapProject {
  title: string;
  description: string;
  githubTip: string;
  showcaseTip?: string;
}

export interface WeeklyTask {
  id: string;
  label: string;
  estimatedTime: string;
  done: boolean;
}

export interface RoadmapWeek {
  weekNumber: number;
  theme: string;
  skills: RoadmapSkill[];
  project: RoadmapProject;
  tasks: WeeklyTask[];
  adaptationNote?: string;
  isStarter?: boolean;
}

export interface GeminiCallAttemptLog {
  id: string;
  feature: string;
  model: string;
  status: number;
  durationSec: number;
  attempt: number;
  rawError: string;
  ok: boolean;
  timestamp: string;
}

export interface AdaptationRecord {
  id: string;
  fromWeek: number;
  toWeek: number;
  completedCount: number;
  skippedCount: number;
  reason: string;
  honestModeUsed: boolean;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  honestMode: boolean;
  timestamp: string;
}

export interface DoubtDecodedResponse {
  whatYoureReallyAsking: string;
  honestAnswer: string;
  tinyStepToday: string;
  followUps: string[];
}

export interface DoubtEntry {
  id: string;
  selectedCards: string[];
  messyText: string;
  followUpQuestion?: string;
  response: DoubtDecodedResponse;
  timestamp: string;
}

export type OpportunityCategory =
  'all' | 'hackathon' | 'internship' | 'opensource' | 'competition';

export type OpportunityReadiness =
  'Apply now' | 'Ready after Week 2' | 'Build portfolio first';

export type OpportunityBookmarkStatus = 'saved' | 'applied';

export interface OpportunitySourceLink {
  title: string;
  url: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category: Exclude<OpportunityCategory, 'all'>;
  timingOrWindow: string;
  mode: string;
  fitReason: string;
  readiness: OpportunityReadiness;
  firstStep: string;
  honestRealityCheck: string;
  url: string;
  isLiveGrounded: boolean;
}

export interface OpportunityRadarResult {
  careerTitle: string;
  generatedAt: string;
  summaryNote: string;
  opportunities: OpportunityItem[];
  verifiedSources: OpportunitySourceLink[];
  usedLiveSearch: boolean;
}

export type AppStage =
  | 'welcome'
  | 'home'
  | 'discover'
  | 'suggest'
  | 'explore'
  | 'plan'
  | 'roadmap'
  | 'agent'
  | 'ask';

export interface StudentState {
  stage: AppStage;
  isDemo: boolean;
  isSampleResult: boolean;
  currentQuestionIndex: number;
  answers: DiscoverAnswers;
  pathsAnswersHash: string | null;
  suggestedPaths: CareerPathSuggestion[];
  chosenPathId: string | null;
  roadmapsByPathId: Record<
    string,
    { answersHash: string; weeks: RoadmapWeek[] }
  >;
  roadmap: RoadmapWeek[];
  activeWeekNumber: number;
  honestMode: boolean;
  adaptationHistory: AdaptationRecord[];
  chatMessages: ChatMessage[];
  doubts: DoubtEntry[];
  exploredCareersById: Record<string, ExploredCareerDetails>;
  activeExploredCareerId: string | null;
  triedTasks: TriedTaskEntry[];
  skillStatusByCareer: Record<string, Record<string, SkillStatus>>;
  opportunitiesByKey: Record<string, OpportunityRadarResult>;
  savedOpportunityIds: string[];
  opportunityStatusById: Record<string, OpportunityBookmarkStatus>;
}
