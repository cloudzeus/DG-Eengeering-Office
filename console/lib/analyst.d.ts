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

export type CustomerProposal = { design: string[]; proposalText: string; estimateDays: number; readyPct: number; dbChoice: 'mysql' | 'postgres'; phases: string[] };
export function customerProposal(input: { description: string; analysis: unknown; feedback?: string | null }): Promise<CustomerProposal>;
export function generateMockup(input: { description: string; analysis: any; feedback?: string | null }): Promise<string>;

export type FolderReport = { name: string; business_domain?: string; frameworks?: string[]; external_integrations?: string[]; reusable_components?: ({ name: string; what: string; where?: string } | string)[]; risks?: string[]; notes?: string; architecture?: string; auth?: string; databases?: string[] };
export function analyzeFolder(input: { path: string; name: string }): Promise<FolderReport>;
export function ingestFolderReport(report: FolderReport): Promise<void>;
