import type { AssignmentPayload, ValidationErrors } from "@/types";

export function validateAssignment(a: AssignmentPayload): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!a.title?.trim())
    errors.title = "Assignment title is required";

  if (!a.subject)
    errors.subject = "Please select a subject";

  if (!a.grade)
    errors.grade = "Please select a grade / level";

  if (!a.totalMarks || Number(a.totalMarks) <= 0)
    errors.totalMarks = "Total marks must be greater than 0";

  if (a.questionTypes.length === 0)
    errors.qtypes = "Select at least one question type";

  if (a.sections.length === 0)
    errors.sections = "Add at least one section";
  else {
    const badCount  = a.sections.some((s) => !s.count || Number(s.count) <= 0);
    const badMarks  = a.sections.some((s) => !s.marks || Number(s.marks) <= 0);
    if (badCount) errors.sections = "All sections must have a question count greater than 0";
    else if (badMarks) errors.sections = "All sections must have marks greater than 0";
  }

  return errors;
}
