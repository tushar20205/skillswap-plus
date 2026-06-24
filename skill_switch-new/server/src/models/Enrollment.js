/* ═══════════════════════════════════════════
   Enrollment Model — a learner's paid seat in a course
   Holds the escrowed credits until the course is completed
   (released to mentor) or cancelled/deleted (refunded).
   ═══════════════════════════════════════════ */

const mongoose = require('mongoose');

const ENROLLMENT_STATUS = {
  ACTIVE: 'active',       // escrow held
  COMPLETED: 'completed', // escrow released to mentor
  REFUNDED: 'refunded',   // escrow returned to learner
  CANCELLED: 'cancelled'
};

const enrollmentSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Enrollment must belong to a course']
    },
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Enrollment must have a learner']
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Enrollment must have a mentor']
    },
    creditsReserved: {
      type: Number,
      required: true,
      min: [1, 'Reserved credits must be at least 1']
    },
    status: {
      type: String,
      enum: Object.values(ENROLLMENT_STATUS),
      default: ENROLLMENT_STATUS.ACTIVE,
      required: true
    },
    enrolledAt: { type: Date, default: Date.now },
    completedAt: Date,
    refundedAt: Date
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

enrollmentSchema.index({ learner: 1, status: 1 });
enrollmentSchema.index({ course: 1, status: 1 });
enrollmentSchema.index({ mentor: 1, status: 1 });

// One active enrollment per (learner, course) — mirrors the Booking guard.
enrollmentSchema.index(
  { learner: 1, course: 1 },
  { unique: true, partialFilterExpression: { status: ENROLLMENT_STATUS.ACTIVE } }
);

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

module.exports = Enrollment;
module.exports.ENROLLMENT_STATUS = ENROLLMENT_STATUS;
