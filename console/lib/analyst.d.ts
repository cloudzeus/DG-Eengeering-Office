export type ProjectAnalysis = {
  summary: string; architecture: string; dbChoice: string;
  reused: { name: string; why: string }[]; newComponents: string[];
  integrations: string[]; openQuestions: string[]; risks: string[]; confidence: number;
  reuseHits?: { title: string; score: number }[];
};
export function analyzeProject(input: { description: string; feedback?: string | null; prior?: unknown }): Promise<ProjectAnalysis>;

export type Task = { agent: string; title: string; scope: string };
export type TaskPlan = { steps: string[]; files: { path: string; action: string; what: string }[]; reused: string[]; codeSketch: string; risks: string[] };
export function decomposeProject(input: { description: string; analysis: unknown }): Promise<Task[]>;
export function planTask(input: { task: Task; description: string; analysis: ProjectAnalysis }): Promise<TaskPlan>;

export type CompareResult = { component: string; implementations: { where: string; pros: string[]; cons: string[]; score: number }[]; best: string; why: string; recommendation: string };
export function compareComponents(input: { component: string }): Promise<CompareResult>;
