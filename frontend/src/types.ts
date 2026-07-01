export type DecisionCategory =
  | 'Career'
  | 'Finance'
  | 'Relocation'
  | 'Family'
  | 'Health'
  | 'Business'
  | 'Other';

export type DecisionStatus = 'draft' | 'active' | 'decided' | 'archived';

export interface Criterion {
  id: string;
  name: string;
  weight: number;
}

export interface Scenario {
  id: string;
  name: string;
  scores: Record<string, number>;
  notes?: string;
}

export interface MoodEntry {
  id: string;
  mood: 1 | 2 | 3 | 4 | 5;
  note: string;
  createdAt: string;
}

export interface OutcomeCheckIn {
  id: string;
  period: '30d' | '90d' | '180d' | '1y' | 'custom';
  actualRegret: number;
  satisfaction: number;
  note: string;
  createdAt: string;
}

export interface Decision {
  id: string;
  title: string;
  context: string;
  category: DecisionCategory;
  status: DecisionStatus;
  criteria: Criterion[];
  scenarios: Scenario[];
  journalEntry: string;
  moodEntries: MoodEntry[];
  outcomeCheckIns: OutcomeCheckIn[];
  chosenScenarioId?: string;
  decidedAt?: string;
  reviewDate?: string;
  predictionSnapshot?: PredictionSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface PredictionSnapshot {
  committedAt: string;
  chosenScenarioId: string;
  chosenScenarioName: string;
  predictedRegret: number;
  bestScenarioId: string;
  bestScenarioName: string;
  bestPredictedRegret: number;
  followedRecommendation: boolean;
}

export interface DecisionSummary {
  id: string;
  title: string;
  category: DecisionCategory;
  status: DecisionStatus;
  updatedAt: string;
  regretScore: number | null;
  progress: number;
  chosenScenarioName?: string;
  reviewDate?: string;
}

export interface RecentReflection {
  decisionId: string;
  decisionTitle: string;
  type: 'mood' | 'journal' | 'outcome';
  preview: string;
  createdAt: string;
}

export interface RegretScoreResult {
  id: string;
  name: string;
  regretScore: number;
  rawTotal: number;
  meanRegret?: number;
  p10?: number;
  p50?: number;
  p90?: number;
}

export interface SensitivityResult {
  name: string;
  impact: number;
  weight: number;
  maxOption: string;
  minOption: string;
}

export interface TradeOffResult {
  name: string;
  gains: { factor: string; diff: number }[];
  losses: { factor: string; diff: number }[];
}

export interface SimulationResult {
  regretScores: RegretScoreResult[];
  bestOptionId: string | null;
  sensitivity: SensitivityResult[];
  tradeOffs: TradeOffResult[];
  monteCarloData: Record<string, { score: number; density: number }[]>;
  runs: number;
  source: 'api' | 'local';
}

export const MOOD_LABELS: Record<MoodEntry['mood'], string> = {
  1: 'Very anxious',
  2: 'Uncertain',
  3: 'Neutral',
  4: 'Hopeful',
  5: 'Clear & calm',
};

export const STATUS_LABELS: Record<DecisionStatus, string> = {
  draft: 'Draft',
  active: 'Active',
  decided: 'Decided',
  archived: 'Archived',
};

export const OUTCOME_PERIODS: { id: OutcomeCheckIn['period']; label: string }[] = [
  { id: '30d', label: '30 days later' },
  { id: '90d', label: '90 days later' },
  { id: '180d', label: '6 months later' },
  { id: '1y', label: '1 year later' },
  { id: 'custom', label: 'Custom check-in' },
];

export type PlanTier = 'free' | 'premium' | 'business';

export interface UserProfile {
  plan: PlanTier;
  displayName: string;
  riskTolerance: 'low' | 'medium' | 'high';
}

export interface UserMemoryEntry {
  id: string;
  fact: string;
  category?: string;
  createdAt: string;
}

export interface BusinessProfile {
  organizationName: string;
  industry: string;
  teamSize: number | null;
  strategicThemes: string[];
  fiscalQuarter: string;
}

export interface AdvisorAction {
  type:
    | 'create_decision'
    | 'add_memory'
    | 'create_initiative'
    | 'link_decision'
    | 'create_decision_with_initiative';
  label: string;
  payload: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  actions?: AdvisorAction[];
  source?: 'llm' | 'local' | 'mock';
}

export type InitiativePriority = 'now' | 'next' | 'later' | 'icebox';
export type InitiativeStatus = 'idea' | 'evaluating' | 'active' | 'done';

export interface StrategicInitiative {
  id: string;
  title: string;
  description: string;
  impact: number;
  effort: number;
  priority: InitiativePriority;
  linkedDecisionId?: string;
  status: InitiativeStatus;
  createdAt: string;
  updatedAt: string;
}

export const PLAN_LABELS: Record<PlanTier, string> = {
  free: 'Free',
  premium: 'Premium',
  business: 'Business',
};

export const PRIORITY_LABELS: Record<InitiativePriority, string> = {
  now: 'Do now',
  next: 'Next',
  later: 'Later',
  icebox: 'Icebox',
};

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'editor' | 'viewer';
}

export interface TeamWorkspace {
  id: string;
  name: string;
  members: TeamMember[];
  sharedDecisionIds: string[];
  createdAt: string;
}

export interface ShareSnapshot {
  token: string;
  decisionId: string;
  title: string;
  payload: string;
  createdAt: string;
  expiresAt?: string;
}

export interface BillingRecord {
  plan: PlanTier;
  sessionId?: string;
  upgradedAt?: string;
  customerEmail?: string;
}
