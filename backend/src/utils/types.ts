export type QuestionType = "mcq" | "short" | "long" | "truefalse" | "fillblank" | "matchcol";
export type Difficulty   = "easy" | "medium" | "hard" | "mixed";

export interface SectionConfig {
  id:         string;
  qtype:      QuestionType;
  count:      number;
  marks:      number;
  difficulty: Difficulty;
}

export interface AssignmentPayload {
  title:         string;
  subject:       string;
  grade:         string;
  dueDate?:      string;
  totalMarks:    number;
  instructions?: string;
  questionTypes: QuestionType[];
  difficulty:    Difficulty;
  sections:      SectionConfig[];
  fileContent?:  string;
  fileName?:     string;
}

export interface Question {
  no:          number;
  text:        string;
  type:        QuestionType;
  difficulty:  "easy" | "medium" | "hard";
  marks:       number;
  options?:    string[];
  answer?:     string;
  matchPairs?: { left: string; right: string }[];
}

export interface PaperSection {
  id:          string;
  title:       string;
  type:        string;
  instruction: string;
  totalMarks:  number;
  questions:   Question[];
}

export interface GeneratedPaper {
  paperTitle:          string;
  subject:             string;
  grade:               string;
  totalMarks:          number;
  duration:            string;
  generalInstructions: string[];
  sections:            PaperSection[];
}
