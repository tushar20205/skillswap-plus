/* ═══════════════════════════════════════════
   Course Model — paid, multi-class bundle
   A learner pays once to enroll; the course holds
   many free "class" sessions (Session.course = this).
   ═══════════════════════════════════════════ */

const mongoose = require('mongoose');

const COURSE_STATUS = {
  DRAFT: 'draft',
  OPEN: 'open',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [3000, 'Description cannot exceed 3000 characters']
    },
    skillCategory: {
      type: String,
      required: [true, 'Skill category is required'],
      trim: true
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Course must have a mentor']
    },
    priceCredits: {
      type: Number,
      required: [true, 'Course price is required'],
      min: [1, 'Price must be at least 1 credit'],
      max: [500, 'Price cannot exceed 500 credits']
    },
    coverImage: {
      type: String,
      default: ''
    },
    tags: [{ type: String, trim: true }],
    maxStudents: {
      type: Number,
      default: 20,
      min: 1,
      max: 200
    },
    status: {
      type: String,
      enum: Object.values(COURSE_STATUS),
      default: COURSE_STATUS.OPEN
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

courseSchema.index({ mentor: 1, status: 1 });
courseSchema.index({ status: 1, createdAt: -1 });
courseSchema.index({ skillCategory: 1 });

const Course = mongoose.model('Course', courseSchema);

module.exports = Course;
module.exports.COURSE_STATUS = COURSE_STATUS;
