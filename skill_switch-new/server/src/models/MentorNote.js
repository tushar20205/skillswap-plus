/* ═══════════════════════════════════════════
   MentorNote Model
   Standardized admin → mentor feedback / nudges.
   Tags are a fixed taxonomy so notes are skimmable.
   ═══════════════════════════════════════════ */

const mongoose = require('mongoose');

const NOTE_TAGS = {
  positive_feedback:        { label: 'Positive feedback',         tone: 'good',    icon: 'celebration' },
  high_performer:           { label: 'High performer',            tone: 'good',    icon: 'verified' },
  low_completion_rate:      { label: 'Low completion rate',       tone: 'warning', icon: 'trending_down' },
  sessions_running_long:    { label: 'Sessions running long',     tone: 'warning', icon: 'schedule' },
  session_quality_concern:  { label: 'Session quality concern',   tone: 'warning', icon: 'report_problem' },
  check_in_needed:          { label: 'Check-in requested',        tone: 'info',    icon: 'forum' },
  profile_incomplete:       { label: 'Profile needs polish',      tone: 'info',    icon: 'badge' },
  custom:                   { label: 'Custom note',               tone: 'info',    icon: 'edit_note' }
};

const NOTE_STATUS = {
  ACTIVE: 'active',
  DISMISSED: 'dismissed'
};

const mentorNoteSchema = new mongoose.Schema(
  {
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    tag: {
      type: String,
      enum: Object.keys(NOTE_TAGS),
      required: true
    },
    message: {
      type: String,
      maxlength: [500, 'Note cannot exceed 500 characters'],
      default: ''
    },
    status: {
      type: String,
      enum: Object.values(NOTE_STATUS),
      default: NOTE_STATUS.ACTIVE
    },
    dismissedAt: Date
  },
  { timestamps: true }
);

mentorNoteSchema.index({ mentor: 1, status: 1, createdAt: -1 });

const MentorNote = mongoose.model('MentorNote', mentorNoteSchema);

module.exports = MentorNote;
module.exports.NOTE_TAGS = NOTE_TAGS;
module.exports.NOTE_STATUS = NOTE_STATUS;
