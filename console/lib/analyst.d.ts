export type ProjectAnalysis = {
  summary: string; architecture: string; dbChoice: string;
  reused: { name: string; why: string }[]; newComponents: string[];
  integrations: string[]; openQuestions: string[]; risks: string[]; confidence: number;
  reuseHits?: { title: string; score: number }[];
};
export function analyzeProject(input: { description: string; feedback?: string | null; prior?: unknown }): Promise<ProjectAnalysis>;
