export type DrillTrackId = 'numpy-100' | 'pandas-100';

export type DrillDifficulty = 'base' | 'mid' | 'olymp';

export interface DrillChapter {
  id: string;
  num: number;
  title: string;
  range: [number, number];
}

export interface DrillSampleCase {
  label: string;
  input: string;
  expected: string;
}

export interface DrillTask {
  id: string;
  num: number;
  chapter: string;
  difficulty: DrillDifficulty;
  title: string;
  prompt: string;
  hint: string;
  explanation: string;
  starterCode: string;
  setupCode?: string;
  testCode: string;
  sampleCases: DrillSampleCase[];
  solutionCode: string;
}

export interface DrillTrackMeta {
  id: DrillTrackId;
  title: string;
  shortTitle: string;
  badge: string;
  subtitle: string;
  packages: ('numpy' | 'pandas')[];
  chapters: DrillChapter[];
  tasks: DrillTask[];
}
