import { useCallback, useRef } from "react";
import { useAssessmentStore } from "@/store/assessmentStore";
import { apiClient } from "@/lib/api";
import { validateAssignment } from "@/lib/validation";

export function useGenerateAssignment() {
  const store      = useAssessmentStore();
  const jobIdRef   = useRef<string | null>(null);

  const generate = useCallback(async (): Promise<string | null> => {
    const { assignment } = useAssessmentStore.getState();

    // Validate
    const errors = validateAssignment(assignment);
    if (Object.keys(errors).length) {
      store.setErrors(errors);
      return null;
    }
    store.clearErrors();

    // Transition to processing
    store.setView("processing");
    store.resetJob();
    store.setJob({ status: "queued", currentStep: "Submitting to server…", progress: 5 });

    try {
      // POST to API → BullMQ enqueues job
      const result = await apiClient.createAssignment(assignment);
      jobIdRef.current = result.jobId;
      store.setJob({ jobId: result.jobId, status: "processing", currentStep: "Job queued — connecting WebSocket…", progress: 10 });
      return result.jobId;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Request failed";
      store.setJob({ status: "failed", error: msg });
      store.setView("create");
      return null;
    }
  }, [store]);

  const regenerate = useCallback(async (sectionId?: string): Promise<string | null> => {
    const { job } = useAssessmentStore.getState();
    if (!job.jobId) return generate();

    store.setView("processing");
    store.resetJob();
    store.setJob({ status: "queued", currentStep: "Queuing regeneration…", progress: 5 });

    try {
      const result = sectionId
        ? await apiClient.createAssignment(useAssessmentStore.getState().assignment)
        : await apiClient.regenerate(job.jobId);

      jobIdRef.current = result.jobId;
      store.setJob({ jobId: result.jobId, status: "processing", progress: 10 });
      return result.jobId;
    } catch (err) {
      store.setJob({ status: "failed", error: (err as Error).message });
      store.setView("create");
      return null;
    }
  }, [generate, store]);

  return { generate, regenerate, jobIdRef };
}
