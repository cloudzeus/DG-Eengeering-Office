export type ProjectAnalysis = {
  summary: string; architecture: string; dbChoice: string;
  reused: { name: string; why: string; source?: string }[]; newComponents: string[];
  integrations: string[]; openQuestions: string[]; risks: string[]; confidence: number;
  recallId?: string | null;
  reuseHits?: { title: string; score: number }[];
};
export function analyzeProject(input: { description: string; feedback?: string | null; prior?: unknown; scope?: string | null }): Promise<ProjectAnalysis>;

export type Task = { agent: string; title: string; scope: string };
export type TaskPlan = { steps: string[]; files: { path: string; action: string; what: string }[]; reused: string[]; codeSketch: string; risks: string[] };
export function decomposeProject(input: { description: string; analysis: unknown }): Promise<Task[]>;
export function planTask(input: { task: Task; description: string; analysis: ProjectAnalysis; qa?: string; scope?: string | null }): Promise<TaskPlan & { recallId: string | null }>;

export type CompareResult = { component: string; implementations: { where: string; pros: string[]; cons: string[]; score: number }[]; best: string; why: string; recommendation: string };
export function compareComponents(input: { component: string }): Promise<CompareResult>;

export type CustomerProposal = { design: string[]; proposalText: string; estimateDays: number; readyPct: number; dbChoice: 'mysql' | 'postgres'; phases: string[]; readyParts: { skill: string; name: string; tested: boolean; picked: boolean }[]; offers: { skill: string; text: string; picked: boolean }[]; appendix: { part: string; what: string; where: string }[] };
export function customerProposal(input: { description: string; analysis: unknown; feedback?: string | null }): Promise<CustomerProposal>;
export function generateMockup(input: { description: string; analysis: any; feedback?: string | null }): Promise<string>;

export type FolderReport = { name: string; business_domain?: string; frameworks?: string[]; external_integrations?: string[]; reusable_components?: ({ name: string; what: string; where?: string } | string)[]; risks?: string[]; notes?: string; architecture?: string; auth?: string; databases?: string[] };
export function analyzeFolder(input: { path: string; name: string }): Promise<FolderReport>;
export function ingestFolderReport(report: FolderReport): Promise<void>;

export type ProposedTask = { title: string; who: string; why: string };
export type ConversationSummary = { title: string; summary: string; decisions: string[]; actions: ProposedTask[]; topics: string[]; mentions: string[] };
export function summarizeConversation(input: { title?: string; when?: string; speakers?: string[]; text: string }): Promise<ConversationSummary>;
export function suggestNextStep(input: { c: import('./case').CaseView; actions: import('./case-core.mjs').CaseAction[]; files?: string; notes?: { at: string; text: string }[]; chosen?: string | null }): Promise<unknown>;
