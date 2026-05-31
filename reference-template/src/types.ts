export interface Question {
  id: number;
  title: string;
  options: {
    text: string;
    // can shift score of core type (1-9) or subtype dimension (sp, so, sx)
    scoreShift: {
      type?: number; // 1 to 9
      instinct?: 'sp' | 'so' | 'sx';
    };
  }[];
}

export interface PersonalityType {
  code: string; // e.g., '1sp', '3so'
  coreType: number; // 1 to 9
  instinct: 'sp' | 'so' | 'sx';
  name: string; // e.g., "完美之主"
  subtitle: string; // e.g., "担忧完美"
  animal: string; // e.g., "蜜蜂", "狐狸"
  emoji: string; // e.g., "🐝"
  keywords: string[]; // e.g., ["细节控", "责任感", "容易焦虑"]
  summary: string; // High-level description
  details: string[]; // Bullets of details
  potentialProblems: string[]; // Drawbacks
  matchTypes: string[]; // compatible personality codes
  top5Matches: { code: string; name: string; score: number }[]; // top match percentages
}

export interface TestRecord {
  id: string;
  timestamp: number;
  answers: { [qId: number]: number }; // questionId -> chosen index
  resultCode: string; // e.g. "3so"
  scores: {
    types: { [typeNum: number]: number };
    instincts: { sp: number; so: number; sx: number };
  };
}
