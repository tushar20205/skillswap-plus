/* ═══════════════════════════════════════════
   Assignment Model
   ═══════════════════════════════════════════ */

const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Submission must have a student']
    },
    content: {
      type: String,
      required: [true, 'Submission must have content'],
      maxlength: [10000, 'Content cannot exceed 10000 characters']
    },
    attachments: [
      {
        name: String,
        url: String,
        type: { type: String }
      }
    ],
    submittedAt: {
      type: Date,
      default: Date.now
    },
    grade: {
      type: Number,
      min: [0, 'Grade cannot be less than 0']
    },
    feedback: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['submitted', 'graded', 'returned', 'late'],
      default: 'submitted',
      required: true
    }
  },
  {
    timestamps: true
  }
);

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Assignment title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [5000, 'Description cannot exceed 5000 characters']
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: [true, 'Assignment must belong to a session']
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assignment must have a mentor']
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required']
    },
    maxScore: {
      type: Number,
      default: 100,
      min: [0, 'Max score cannot be negative']
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'closed'],
      default: 'published',
      required: true
    },
    fileUrl: {
      type: String,
      default: ''
    },
    fileName: {
      type: String,
      default: ''
    },
    submissions: [submissionSchema]
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

assignmentSchema.virtual('submissionCount').get(function () {
  return this.submissions ? this.submissions.length : 0;
});

// Indexes
assignmentSchema.index({ session: 1 });
assignmentSchema.index({ mentor: 1 });
assignmentSchema.index({ 'submissions.student': 1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
