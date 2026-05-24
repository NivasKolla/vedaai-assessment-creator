export type QuestionType = "mcq" | "short" | "long" | "truefalse" | "fillblank" | "matchcol";
export type Difficulty   = "easy" | "medium" | "hard" | "mixed";
export type AppView      = "create" | "processing" | "output";
export type JobStatus    = "idle" | "queued" | "processing" | "done" | "failed";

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
  dueDate:       string;
  totalMarks:    number | string;
  instructions:  string;
  questionTypes: QuestionType[];
  difficulty:    Difficulty;
  sections:      SectionConfig[];
  fileContent:   string | null;
  fileName:      string | null;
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

export interface JobState {
  status:      JobStatus;
  progress:    number;
  currentStep: string;
  steps:       { label: string; done: boolean }[];
  jobId:       string | null;
  wsConnected: boolean;
  error:       string | null;
}

export interface ValidationErrors {
  [key: string]: string;
}
