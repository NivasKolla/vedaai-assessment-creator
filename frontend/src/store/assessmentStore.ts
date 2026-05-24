import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type {
  AppView,
  AssignmentPayload,
  GeneratedPaper,
  JobState,
  QuestionType,
  SectionConfig,
  ValidationErrors,
} from "@/types";

/* ─────────────────────────────────────────────
   DEFAULT STATE
───────────────────────────────────────────── */
const defaultAssignment: AssignmentPayload = {
  title:         "",
  subject:       "",
  grade:         "",
  dueDate:       "",
  totalMarks:    "",
  instructions:  "",
  questionTypes: [],
  difficulty:    "mixed",
  sections:      [],
  fileContent:   null,
  fileName:      null,
};

const defaultJob: JobState = {
  status:      "idle",
  progress:    0,
  currentStep: "",
  steps:       [],
  jobId:       null,
  wsConnected: false,
  error:       null,
};

/* ─────────────────────────────────────────────
   STORE INTERFACE
───────────────────────────────────────────── */
interface AssessmentStore {
  // State
  view:       AppView;
  assignment: AssignmentPayload;
  job:        JobState;
  paper:      GeneratedPaper | null;
  errors:     ValidationErrors;

  // Assignment actions
  setField:       (key: keyof AssignmentPayload, value: unknown) => void;
  toggleQType:    (qtype: QuestionType) => void;
  addSection:     (section: SectionConfig) => void;
  updateSection:  (idx: number, section: SectionConfig) => void;
  removeSection:  (idx: number) => void;
  setSections:    (sections: SectionConfig[]) => void;
  setFileContent: (content: string, name: string) => void;

  // View actions
  setView:   (view: AppView) => void;

  // Job actions
  setJob:       (job: Partial<JobState>) => void;
  addJobStep:   (label: string) => void;
  resetJob:     () => void;

  // Paper actions
  setPaper:  (paper: GeneratedPaper) => void;

  // Validation
  setErrors:   (errors: ValidationErrors) => void;
  clearErrors: () => void;

  // Reset
  reset: () => void;
}

/* ─────────────────────────────────────────────
   STORE
───────────────────────────────────────────── */
export const useAssessmentStore = create<AssessmentStore>()(
  devtools(
    (set) => ({
      // ── Initial state ──
      view:       "create",
      assignment: defaultAssignment,
      job:        defaultJob,
      paper:      null,
      errors:     {},

      // ── Assignment actions ──
      setField: (key, value) =>
        set(
          (s) => ({ assignment: { ...s.assignment, [key]: value } }),
          false,
          "setField"
        ),

      toggleQType: (qtype) =>
        set(
          (s) => {
            const types = s.assignment.questionTypes;
            const next  = types.includes(qtype)
              ? types.filter((t) => t !== qtype)
              : [...types, qtype];
            return { assignment: { ...s.assignment, questionTypes: next } };
          },
          false,
          "toggleQType"
        ),

      addSection: (section) =>
        set(
          (s) => ({
            assignment: {
              ...s.assignment,
              sections: [...s.assignment.sections, section],
            },
          }),
          false,
          "addSection"
        ),

      updateSection: (idx, section) =>
        set(
          (s) => {
            const sections = [...s.assignment.sections];
            sections[idx]  = section;
            return { assignment: { ...s.assignment, sections } };
          },
          false,
          "updateSection"
        ),

      removeSection: (idx) =>
        set(
          (s) => ({
            assignment: {
              ...s.assignment,
              sections: s.assignment.sections.filter((_, i) => i !== idx),
            },
          }),
          false,
          "removeSection"
        ),

      setSections: (sections) =>
        set(
          (s) => ({ assignment: { ...s.assignment, sections } }),
          false,
          "setSections"
        ),

      setFileContent: (content, name) =>
        set(
          (s) => ({
            assignment: {
              ...s.assignment,
              fileContent: content,
              fileName:    name,
            },
          }),
          false,
          "setFileContent"
        ),

      // ── View ──
      setView: (view) => set({ view }, false, "setView"),

      // ── Job ──
      setJob: (job) =>
        set(
          (s) => ({ job: { ...s.job, ...job } }),
          false,
          "setJob"
        ),

      addJobStep: (label) =>
        set(
          (s) => ({
            job: {
              ...s.job,
              steps: [...s.job.steps, { label, done: true }],
            },
          }),
          false,
          "addJobStep"
        ),

      resetJob: () => set({ job: defaultJob }, false, "resetJob"),

      // ── Paper ──
      setPaper: (paper) => set({ paper }, false, "setPaper"),

      // ── Errors ──
      setErrors:   (errors) => set({ errors }, false, "setErrors"),
      clearErrors: ()       => set({ errors: {} }, false, "clearErrors"),

      // ── Reset ──
      reset: () =>
        set(
          { view: "create", assignment: defaultAssignment, job: defaultJob, paper: null, errors: {} },
          false,
          "reset"
        ),
    }),
    { name: "VedaAI-AssessmentStore" }
  )
);

// Selectors for performance
export const useView       = () => useAssessmentStore((s) => s.view);
export const useAssignment = () => useAssessmentStore((s) => s.assignment);
export const useJob        = () => useAssessmentStore((s) => s.job);
export const usePaper      = () => useAssessmentStore((s) => s.paper);
export const useErrors     = () => useAssessmentStore((s) => s.errors);
