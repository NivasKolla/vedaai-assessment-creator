import axios from "axios";
import type { AssignmentPayload, GeneratedPaper } from "@/types";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000",
  timeout: 60_000,
  headers: { "Content-Type": "application/json" },
});

export interface CreateJobResponse {
  success: boolean;
  jobId:   string;
  wsUrl:   string;
  message: string;
}

export interface JobStatusResponse {
  success:   boolean;
  jobId:     string;
  status:    string;
  paper:     GeneratedPaper | null;
  error:     string | null;
  createdAt: string;
  updatedAt: string;
}

export const apiClient = {
  /** POST /api/assignments — queue a new generation job */
  createAssignment: async (payload: AssignmentPayload): Promise<CreateJobResponse> => {
    const { data } = await api.post<CreateJobResponse>("/api/assignments", payload);
    return data;
  },

  /** GET /api/assignments/:jobId — poll job status (fallback if WS unavailable) */
  getJobStatus: async (jobId: string): Promise<JobStatusResponse> => {
    const { data } = await api.get<JobStatusResponse>(`/api/assignments/${jobId}`);
    return data;
  },

  /** GET /api/assignments — list recent assignments */
  listAssignments: async () => {
    const { data } = await api.get("/api/assignments");
    return data;
  },

  /** DELETE /api/assignments/:jobId */
  deleteAssignment: async (jobId: string) => {
    const { data } = await api.delete(`/api/assignments/${jobId}`);
    return data;
  },

  /** POST /api/assignments/:jobId/regenerate — re-run generation */
  regenerate: async (jobId: string): Promise<CreateJobResponse> => {
    const { data } = await api.post<CreateJobResponse>(`/api/assignments/${jobId}/regenerate`);
    return data;
  },
};
