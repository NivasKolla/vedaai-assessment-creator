import { Schema, Document, model } from "mongoose";
import type { AssignmentPayload, GeneratedPaper } from "../utils/types";

export type JobStatus = "queued" | "processing" | "done" | "failed";

export interface IAssignment extends Document {
  jobId:     string;
  payload:   AssignmentPayload;
  status:    JobStatus;
  progress:  number;
  paper?:    GeneratedPaper;
  error?:    string;
  cacheHit:  boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AssignmentSchema = new Schema<IAssignment>(
  {
    jobId:    { type: String, required: true, unique: true, index: true },
    payload:  { type: Schema.Types.Mixed, required: true },
    status:   { type: String, enum: ["queued","processing","done","failed"], default: "queued" },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    paper:    { type: Schema.Types.Mixed, default: null },
    error:    { type: String, default: null },
    cacheHit: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Index for fast lookups
AssignmentSchema.index({ createdAt: -1 });
AssignmentSchema.index({ status: 1 });

export const Assignment = model<IAssignment>("Assignment", AssignmentSchema);
