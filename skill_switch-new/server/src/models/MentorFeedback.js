/* ═══════════════════════════════════════════
   MentorFeedback Model
   Learner-submitted rating of a mentor candidate's
   audition session. Drives auto-promotion to mentor.
   ═══════════════════════════════════════════ */

const mongoose = require('mongoose');

const mentorFeedbackSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true
    },

    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5']
    },

    comments: {
      type: String,
      trim: true,
      maxlength: [500, 'Comments cannot exceed 500 characters'],
      default: ''
    }
  },
  {
    timestamps: true
  }
);

// One feedback per (learner, session) pair — no double-rating.
mentorFeedbackSchema.index({ learner: 1, session: 1 }, { unique: true });
mentorFeedbackSchema.index({ candidate: 1, createdAt: -1 });

const MentorFeedback = mongoose.model('MentorFeedback', mentorFeedbackSchema);

module.exports = MentorFeedback;
