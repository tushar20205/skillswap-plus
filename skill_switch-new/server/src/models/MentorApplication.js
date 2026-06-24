/* ═══════════════════════════════════════════
   Mentor Application Model
   ═══════════════════════════════════════════ */

const mongoose = require('mongoose');

const APPLICATION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

const EXPERIENCE_OPTIONS = ['1-3 years', '3-5 years', '5-10 years', '10+ years'];

const mentorApplicationSchema = new mongoose.Schema(
  {
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Application must have an applicant']
    },

    expertise: {
      type: String,
      required: [true, 'Areas of expertise are required'],
      trim: true,
      minlength: [2, 'Expertise must be at least 2 characters'],
      maxlength: [200, 'Expertise cannot exceed 200 characters']
    },

    experience: {
      type: String,
      required: [true, 'Years of experience is required'],
      enum: {
        values: EXPERIENCE_OPTIONS,
        message: 'Invalid experience option'
      }
    },

    portfolio: {
      type: String,
      trim: true,
      maxlength: [500, 'Portfolio URL cannot exceed 500 characters'],
      default: ''
    },

    motivation: {
      type: String,
      required: [true, 'Motivation is required'],
      trim: true,
      minlength: [10, 'Please tell us a little more (at least 10 characters)'],
      maxlength: [1000, 'Motivation cannot exceed 1000 characters']
    },

    status: {
      type: String,
      enum: Object.values(APPLICATION_STATUS),
      default: APPLICATION_STATUS.PENDING
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    reviewNote: {
      type: String,
      maxlength: [500, 'Review note cannot exceed 500 characters'],
      default: ''
    },

    reviewedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// ─── Indexes ───────────────────────────────

// Only one PENDING application per applicant at a time.
mentorApplicationSchema.index(
  { applicant: 1 },
  { unique: true, partialFilterExpression: { status: APPLICATION_STATUS.PENDING } }
);
mentorApplicationSchema.index({ applicant: 1, createdAt: -1 });
mentorApplicationSchema.index({ status: 1, createdAt: -1 });

const MentorApplication = mongoose.model('MentorApplication', mentorApplicationSchema);

module.exports = MentorApplication;
module.exports.APPLICATION_STATUS = APPLICATION_STATUS;
module.exports.EXPERIENCE_OPTIONS = EXPERIENCE_OPTIONS;
