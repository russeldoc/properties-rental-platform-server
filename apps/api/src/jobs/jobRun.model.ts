import mongoose from 'mongoose';

const jobRunMongooseSchema = new mongoose.Schema(
  {
    jobName: { type: String, required: true }, // e.g., 'invoice-generation'
    orgId: { type: String, required: true },
    period: { type: String, required: true }, // "YYYY-MM"
    status: { type: String, enum: ['running', 'completed', 'failed'], default: 'running' },
    startedAt: { type: Date, default: Date.now },
    finishedAt: Date,
    error: String,
  },
  { timestamps: true }
);

// Unique index ensures only one run per org/period can be 'running' or 'completed'
jobRunMongooseSchema.index({ jobName: 1, orgId: 1, period: 1 }, { unique: true });

export const JobRunModel = mongoose.model('JobRun', jobRunMongooseSchema);