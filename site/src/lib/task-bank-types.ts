export type TopicId =
  | 'ml-basics'
  | 'features-tasks'
  | 'linreg'
  | 'linalg'
  | 'calculus'
  | 'prob-stats'
  | 'trees-dl'
  | 'olymp'
  | 'python-da';

export type TaskDifficulty = 'base' | 'mid' | 'olymp';
export type TaskKind = 'choice' | 'numeric' | 'code';

export interface CodeSampleCase {
  label: string;
  input: string;
  expected: string;
}

export interface CodeTaskConfig {
  packages?: ('numpy' | 'pandas')[];
  starterCode: string;
  setupCode?: string;
  testCode: string;
  sampleCases?: CodeSampleCase[];
  solutionCode: string;
}
export type TaskSourceGroup = 'author' | 'course' | 'vsosh' | 'nto' | 'ioai' | 'other-olymp';

export interface TopicMeta {
  id: TopicId;
  title: string;
  shortTitle: string;
  description: string;
  lessonKeys: string[];
}

export interface BankTask {
  id: string;
  topic: TopicId;
  difficulty: TaskDifficulty;
  kind: TaskKind;
  title: string;
  prompt: string;
  options?: string[];
  correct?: number;
  answer?: number;
  tolerance?: number;
  unit?: string;
  hint: string;
  explanation: string;
  source: string;
  sourceGroup: TaskSourceGroup;
  lesson?: {
    course: string;
    slug: string;
    label: string;
  };
  code?: CodeTaskConfig;
}
