import { v4 as uuidv4 } from 'uuid';
import type { Decision, DecisionCategory } from '../types';

export interface DecisionTemplate {
  id: string;
  title: string;
  category: DecisionCategory;
  description: string;
  context: string;
  criteria: { name: string; weight: number }[];
  scenarios: { name: string; scores: number[] }[];
}

export const DECISION_TEMPLATES: DecisionTemplate[] = [
  {
    id: 'job-change',
    title: 'Stay vs. Leave Current Job',
    category: 'Career',
    description: 'Compare staying put against a new role or career pivot.',
    context: 'Weigh financial upside, growth, and work-life balance before committing.',
    criteria: [
      { name: 'Financial Upside', weight: 4 },
      { name: 'Work-Life Balance', weight: 5 },
      { name: 'Long-term Growth', weight: 4 },
      { name: 'Autonomy', weight: 3 },
    ],
    scenarios: [
      { name: 'Stay in Current Role', scores: [5, 8, 4, 3] },
      { name: 'Accept New Offer', scores: [8, 4, 9, 7] },
      { name: 'Take Sabbatical', scores: [2, 9, 6, 8] },
    ],
  },
  {
    id: 'buy-rent',
    title: 'Buy vs. Rent vs. Invest',
    category: 'Finance',
    description: 'Model housing choices with long-term financial and lifestyle impact.',
    context: 'Consider liquidity, lifestyle flexibility, and wealth accumulation over 5–10 years.',
    criteria: [
      { name: 'Net Worth Growth', weight: 5 },
      { name: 'Lifestyle Flexibility', weight: 4 },
      { name: 'Stability / Roots', weight: 3 },
      { name: 'Monthly Cash Flow', weight: 4 },
    ],
    scenarios: [
      { name: 'Buy Property', scores: [7, 3, 9, 4] },
      { name: 'Rent + Invest Difference', scores: [8, 8, 4, 7] },
      { name: 'Rent + Aggressive Investing', scores: [9, 9, 2, 6] },
    ],
  },
  {
    id: 'relocation',
    title: 'Relocate for Opportunity',
    category: 'Relocation',
    description: 'Evaluate moving cities or countries for career or lifestyle.',
    context: 'Factor in cost of living, social network, and career trajectory.',
    criteria: [
      { name: 'Career Opportunity', weight: 5 },
      { name: 'Cost of Living Fit', weight: 4 },
      { name: 'Social / Family Proximity', weight: 4 },
      { name: 'Quality of Life', weight: 5 },
    ],
    scenarios: [
      { name: 'Stay Put', scores: [5, 7, 9, 7] },
      { name: 'Move to New City', scores: [9, 5, 3, 8] },
      { name: 'Remote + Travel Base', scores: [7, 6, 6, 9] },
    ],
  },
  {
    id: 'side-business',
    title: 'Start a Side Business',
    category: 'Business',
    description: 'Weigh entrepreneurial risk against steady employment.',
    context: 'Model upside, time investment, and regret of never trying.',
    criteria: [
      { name: 'Financial Upside', weight: 5 },
      { name: 'Time / Energy Cost', weight: 4 },
      { name: 'Personal Fulfillment', weight: 5 },
      { name: 'Risk Tolerance Fit', weight: 3 },
    ],
    scenarios: [
      { name: 'Keep Day Job Only', scores: [4, 9, 4, 9] },
      { name: 'Side Project (Nights/Weekends)', scores: [7, 5, 8, 6] },
      { name: 'Go Full-Time Founder', scores: [9, 2, 9, 3] },
    ],
  },
  {
    id: 'family-timing',
    title: 'Family Timing: Kids & Career',
    category: 'Family',
    description: 'Weigh starting a family against career momentum and financial readiness.',
    context: 'Consider timing, support network, and long-term fulfillment.',
    criteria: [
      { name: 'Career Momentum', weight: 4 },
      { name: 'Financial Readiness', weight: 5 },
      { name: 'Relationship Strength', weight: 5 },
      { name: 'Personal Readiness', weight: 5 },
    ],
    scenarios: [
      { name: 'Wait 2–3 Years', scores: [8, 7, 6, 4] },
      { name: 'Start Now', scores: [4, 5, 8, 8] },
      { name: 'Pause Career First', scores: [3, 6, 9, 9] },
    ],
  },
  {
    id: 'health-lifestyle',
    title: 'Major Lifestyle / Health Change',
    category: 'Health',
    description: 'Evaluate a significant health or lifestyle shift (fitness, burnout recovery, habits).',
    context: 'Balance short-term disruption against long-term wellbeing.',
    criteria: [
      { name: 'Long-term Health', weight: 5 },
      { name: 'Energy & Focus', weight: 5 },
      { name: 'Social / Work Impact', weight: 3 },
      { name: 'Sustainability', weight: 4 },
    ],
    scenarios: [
      { name: 'Gradual Change', scores: [7, 6, 8, 9] },
      { name: 'Intensive Program', scores: [9, 8, 4, 5] },
      { name: 'Status Quo', scores: [3, 4, 9, 3] },
    ],
  },
  {
    id: 'early-retirement',
    title: 'Early Retirement / FIRE',
    category: 'Finance',
    description: 'Model leaving the workforce early versus continuing to accumulate.',
    context: 'Factor in runway, lifestyle design, and identity beyond work.',
    criteria: [
      { name: 'Financial Security', weight: 5 },
      { name: 'Life Freedom', weight: 5 },
      { name: 'Purpose & Identity', weight: 4 },
      { name: 'Healthcare / Risk', weight: 4 },
    ],
    scenarios: [
      { name: 'Retire Now', scores: [5, 9, 6, 4] },
      { name: 'Work 3 More Years', scores: [8, 6, 7, 8] },
      { name: 'Part-Time / Coast', scores: [7, 8, 8, 7] },
    ],
  },
];

export function createDecisionFromTemplate(template: DecisionTemplate): Decision {
  const now = new Date().toISOString();
  const criteria = template.criteria.map(c => ({
    id: uuidv4(),
    name: c.name,
    weight: c.weight,
  }));

  const scenarios = template.scenarios.map(s => ({
    id: uuidv4(),
    name: s.name,
    scores: criteria.reduce<Record<string, number>>((acc, c, i) => {
      acc[c.id] = s.scores[i] ?? 5;
      return acc;
    }, {}),
  }));

  return {
    id: uuidv4(),
    title: template.title,
    context: template.context,
    category: template.category,
    status: 'draft',
    criteria,
    scenarios,
    journalEntry: '',
    moodEntries: [],
    outcomeCheckIns: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createBlankDecision(category: DecisionCategory = 'Other'): Decision {
  const now = new Date().toISOString();
  const c1 = { id: uuidv4(), name: 'Financial Upside', weight: 4 };
  const c2 = { id: uuidv4(), name: 'Work-Life Balance', weight: 5 };
  const c3 = { id: uuidv4(), name: 'Long-term Growth', weight: 3 };

  return {
    id: uuidv4(),
    title: 'Untitled Decision',
    context: '',
    category,
    status: 'draft',
    criteria: [c1, c2, c3],
    scenarios: [
      {
        id: uuidv4(),
        name: 'Option A',
        scores: { [c1.id]: 5, [c2.id]: 7, [c3.id]: 4 },
      },
      {
        id: uuidv4(),
        name: 'Option B',
        scores: { [c1.id]: 8, [c2.id]: 4, [c3.id]: 8 },
      },
    ],
    journalEntry: '',
    moodEntries: [],
    outcomeCheckIns: [],
    createdAt: now,
    updatedAt: now,
  };
}
