/* ═══════════════════════════════════════════
   Course Service — paid multi-class bundles
   Enrollment escrow: reserve on enroll → release to
   mentor on course completion → refund on cancel/delete.
   All credit movement goes through credit.service.
   ═══════════════════════════════════════════ */

const mongoose = require('mongoose');
const Course = require('../models/Course');
const { COURSE_STATUS } = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { ENROLLMENT_STATUS } = require('../models/Enrollment');
const Session = require('../models/Session');
const { SESSION_STATUS, NOTIFICATION_TYPE } = require('../utils/constants');
const AppError = require('../utils/AppError');
const creditService = require('./credit.service');
const sessionService = require('./session.service');
const { createNotification } = require('./notification.service');

function buildScheduledAt(date, startTime) {
  const datePart = new Date(date).toISOString().split('T')[0];
  return new Date(`${datePart}T${startTime}:00.000Z`);
}

async function enrolledCount(courseId) {
  return Enrollment.countDocuments({ course: courseId, status: ENROLLMENT_STATUS.ACTIVE });
}

// ─── CRUD ──────────────────────────────────

async function createCourse(mentorId, data) {
  const course = await Course.create({
    title: data.title,
    description: data.description,
    skillCategory: data.skillCategory,
    mentor: mentorId,
    priceCredits: data.priceCredits,
    coverImage: data.coverImage || '',
    tags: data.tags || [],
    maxStudents: data.maxStudents || 20,
    status: data.status || COURSE_STATUS.OPEN
  });
  await course.populate('mentor', 'name profilePicture rating');
  return course;
}

async function assertOwnerOrAdmin(courseId, user) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError('Course not found.', 404);
  const isOwner = course.mentor.toString() === user._id.toString();
  if (!isOwner && user.role !== 'admin') {
    throw new AppError('Only the course mentor or an admin can do this.', 403);
  }
  return course;
}

async function updateCourse(courseId, user, updates) {
  const course = await assertOwnerOrAdmin(courseId, user);
  const allowed = ['title', 'description', 'skillCategory', 'priceCredits', 'coverImage', 'tags', 'maxStudents', 'status'];
  allowed.forEach((k) => { if (updates[k] !== undefined) course[k] = updates[k]; });
  await course.save();
  await course.populate('mentor', 'name profilePicture rating');
  return course;
}

async function deleteCourse(courseId, user) {
  const course = await assertOwnerOrAdmin(courseId, user);

  // Refund every active enrollment, then remove classes + the course.
  const active = await Enrollment.find({ course: courseId, status: ENROLLMENT_STATUS.ACTIVE });
  for (const enr of active) {
    await refundEnrollment(enr._id, 'Course was removed');
  }
  await Session.deleteMany({ course: courseId });
  await Course.deleteOne({ _id: courseId });
  return { deleted: true, refunded: active.length };
}

// ─── Classes (each class is a free Session under the course) ──

async function addClass(courseId, user, data) {
  const course = await assertOwnerOrAdmin(courseId, user);

  if (data.endTime <= data.startTime) {
    throw new AppError('End time must be after start time.', 400);
  }
  const duration = sessionService.calculateDuration(data.startTime, data.endTime);
  if (duration < 15 || duration > 480) {
    throw new AppError('Class duration must be between 15 minutes and 8 hours.', 400);
  }

  const session = await Session.create({
    title: data.title,
    description: data.description || `${course.title} — class`,
    skillCategory: course.skillCategory,
    host: course.mentor,
    course: course._id,
    date: data.date,
    scheduledAt: buildScheduledAt(data.date, data.startTime),
    startTime: data.startTime,
    endTime: data.endTime,
    duration,
    creditsRequired: 1,   // ignored — classes are free
    isFree: true,
    maxParticipants: course.maxStudents,
    status: SESSION_STATUS.OPEN,
    tags: ['class']
  });
  return session;
}

async function removeClass(courseId, classId, user) {
  await assertOwnerOrAdmin(courseId, user);
  const result = await Session.deleteOne({ _id: classId, course: courseId });
  if (result.deletedCount === 0) throw new AppError('Class not found for this course.', 404);
  return { deleted: true };
}

// ─── Enrollment escrow ─────────────────────

async function enroll(courseId, learnerId) {
  const dbSession = await mongoose.startSession();
  let enrollment;
  let course;

  try {
    await dbSession.withTransaction(async () => {
      course = await Course.findById(courseId).session(dbSession);
      if (!course) throw new AppError('Course not found.', 404);
      if (course.status !== COURSE_STATUS.OPEN) {
        throw new AppError('This course is not open for enrollment.', 400);
      }
      if (course.mentor.toString() === learnerId.toString()) {
        throw new AppError('You cannot enroll in your own course.', 400);
      }

      const existing = await Enrollment.findOne({
        course: courseId,
        learner: learnerId,
        status: ENROLLMENT_STATUS.ACTIVE
      }).session(dbSession);
      if (existing) throw new AppError('You are already enrolled in this course.', 409);

      const seatsTaken = await Enrollment.countDocuments({
        course: courseId,
        status: ENROLLMENT_STATUS.ACTIVE
      }).session(dbSession);
      if (seatsTaken >= course.maxStudents) {
        throw new AppError('This course is full.', 400);
      }

      const enrollmentId = new mongoose.Types.ObjectId();
      const [created] = await Enrollment.create(
        [{
          _id: enrollmentId,
          course: course._id,
          learner: learnerId,
          mentor: course.mentor,
          creditsReserved: course.priceCredits,
          status: ENROLLMENT_STATUS.ACTIVE
        }],
        { session: dbSession }
      );

      await creditService.reserveCredits(
        learnerId,
        course.priceCredits,
        course._id,
        course.mentor,
        course.title,
        dbSession,
        created._id
      );

      enrollment = created;
    });
  } finally {
    dbSession.endSession();
  }

  await createNotification(
    course.mentor,
    NOTIFICATION_TYPE.CREDIT,
    `A new learner enrolled in your course "${course.title}".`,
    'school',
    'emerald',
    '#/teaching'
  );

  return enrollment;
}

async function completeCourse(courseId, user) {
  const course = await assertOwnerOrAdmin(courseId, user);
  const mentorId = course.mentor;

  const active = await Enrollment.find({ course: courseId, status: ENROLLMENT_STATUS.ACTIVE }).select('_id learner creditsReserved');

  for (const enr of active) {
    const dbSession = await mongoose.startSession();
    try {
      await dbSession.withTransaction(async () => {
        await creditService.releaseReservedCredits(
          mentorId,
          enr.creditsReserved,
          courseId,
          enr.learner,
          course.title,
          dbSession,
          enr._id
        );
        await Enrollment.updateOne(
          { _id: enr._id },
          { $set: { status: ENROLLMENT_STATUS.COMPLETED, completedAt: new Date() } },
          { session: dbSession }
        );
      });
    } finally {
      dbSession.endSession();
    }

    await createNotification(
      enr.learner,
      NOTIFICATION_TYPE.SESSION,
      `The course "${course.title}" was completed. Thanks for learning with us!`,
      'workspace_premium',
      'violet',
      '#/dashboard'
    );
  }

  course.status = COURSE_STATUS.COMPLETED;
  await course.save();

  // Close out the course's class sessions too.
  await Session.updateMany(
    { course: courseId, status: { $in: [SESSION_STATUS.OPEN, SESSION_STATUS.FULL] } },
    { $set: { status: SESSION_STATUS.COMPLETED } }
  );

  return { completed: active.length };
}

async function refundEnrollment(enrollmentId, reason = 'Refunded') {
  const dbSession = await mongoose.startSession();
  let enrollment;
  try {
    await dbSession.withTransaction(async () => {
      enrollment = await Enrollment.findOne({
        _id: enrollmentId,
        status: ENROLLMENT_STATUS.ACTIVE
      }).session(dbSession);
      if (!enrollment) return; // already settled — idempotent

      const course = await Course.findById(enrollment.course).select('title').session(dbSession);

      await creditService.refundReservedCredits(
        enrollment.learner,
        enrollment.creditsReserved,
        enrollment.course,
        enrollment.mentor,
        course ? course.title : 'Course',
        reason,
        dbSession,
        enrollment._id
      );

      await Enrollment.updateOne(
        { _id: enrollment._id },
        { $set: { status: ENROLLMENT_STATUS.REFUNDED, refundedAt: new Date() } },
        { session: dbSession }
      );
    });
  } finally {
    dbSession.endSession();
  }
  return enrollment;
}

// ─── Reads ─────────────────────────────────

async function getCourses(query = {}) {
  const filter = { status: COURSE_STATUS.OPEN };
  if (query.category) filter.skillCategory = query.category;
  if (query.search) {
    filter.$or = [
      { title: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } },
      { tags: { $regex: query.search, $options: 'i' } }
    ];
  }

  // Bounded read so the marketplace never pulls an unbounded result set.
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 60, 1), 100);
  const courses = await Course.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('mentor', 'name profilePicture rating')
    .lean();

  // Attach class + enrolled counts.
  const ids = courses.map((c) => c._id);
  const [classAgg, enrollAgg] = await Promise.all([
    Session.aggregate([{ $match: { course: { $in: ids } } }, { $group: { _id: '$course', n: { $sum: 1 } } }]),
    Enrollment.aggregate([{ $match: { course: { $in: ids }, status: ENROLLMENT_STATUS.ACTIVE } }, { $group: { _id: '$course', n: { $sum: 1 } } }])
  ]);
  const classMap = new Map(classAgg.map((x) => [String(x._id), x.n]));
  const enrollMap = new Map(enrollAgg.map((x) => [String(x._id), x.n]));
  courses.forEach((c) => {
    c.classCount = classMap.get(String(c._id)) || 0;
    c.enrolledCount = enrollMap.get(String(c._id)) || 0;
  });

  return { courses };
}

async function getCourseById(courseId, userId) {
  const course = await Course.findById(courseId)
    .populate('mentor', 'name profilePicture rating bio')
    .lean();
  if (!course) throw new AppError('Course not found.', 404);

  const [classes, students, myEnrollment] = await Promise.all([
    Session.find({ course: courseId }).sort({ date: 1, startTime: 1 }).lean(),
    Enrollment.find({ course: courseId, status: ENROLLMENT_STATUS.ACTIVE })
      .populate('learner', 'name profilePicture')
      .sort({ enrolledAt: 1 })
      .lean(),
    userId ? Enrollment.findOne({ course: courseId, learner: userId, status: ENROLLMENT_STATUS.ACTIVE }).lean() : null
  ]);

  course.classes = classes;
  course.students = students.map((e) => e.learner).filter(Boolean);
  course.enrolledCount = students.length;
  course.isEnrolled = Boolean(myEnrollment);
  return course;
}

function splitClasses(classes) {
  const now = new Date();
  const upcoming = [];
  const past = [];
  classes.forEach((c) => {
    const end = c.scheduledAt ? new Date(c.scheduledAt) : new Date(c.date);
    (end >= now ? upcoming : past).push(c);
  });
  return { upcoming, past };
}

async function getMyCourses(userId) {
  const [teachingCourses, myEnrollments] = await Promise.all([
    Course.find({ mentor: userId }).sort({ createdAt: -1 }).lean(),
    Enrollment.find({ learner: userId, status: { $in: [ENROLLMENT_STATUS.ACTIVE, ENROLLMENT_STATUS.COMPLETED] } })
      .populate({ path: 'course', populate: { path: 'mentor', select: 'name profilePicture' } })
      .sort({ createdAt: -1 })
      .lean()
  ]);

  // Teaching: attach class + enrolled counts.
  const teachIds = teachingCourses.map((c) => c._id);
  const [classAgg, enrollAgg] = await Promise.all([
    Session.aggregate([{ $match: { course: { $in: teachIds } } }, { $group: { _id: '$course', n: { $sum: 1 } } }]),
    Enrollment.aggregate([{ $match: { course: { $in: teachIds }, status: ENROLLMENT_STATUS.ACTIVE } }, { $group: { _id: '$course', n: { $sum: 1 } } }])
  ]);
  const classMap = new Map(classAgg.map((x) => [String(x._id), x.n]));
  const enrollMap = new Map(enrollAgg.map((x) => [String(x._id), x.n]));
  teachingCourses.forEach((c) => {
    c.classCount = classMap.get(String(c._id)) || 0;
    c.enrolledCount = enrollMap.get(String(c._id)) || 0;
  });

  // Learning: attach the course's classes split past/upcoming.
  const learnCourseIds = myEnrollments.map((e) => e.course?._id).filter(Boolean);
  const classesByCourse = new Map();
  if (learnCourseIds.length) {
    const sessions = await Session.find({ course: { $in: learnCourseIds } }).sort({ date: 1, startTime: 1 }).lean();
    sessions.forEach((s) => {
      const k = String(s.course);
      if (!classesByCourse.has(k)) classesByCourse.set(k, []);
      classesByCourse.get(k).push(s);
    });
  }
  const learning = myEnrollments
    .filter((e) => e.course)
    .map((e) => {
      const classes = classesByCourse.get(String(e.course._id)) || [];
      return {
        enrollmentId: e._id,
        enrollmentStatus: e.status,
        course: e.course,
        ...splitClasses(classes)
      };
    });

  return { teaching: teachingCourses, learning };
}

module.exports = {
  createCourse,
  updateCourse,
  deleteCourse,
  addClass,
  removeClass,
  enroll,
  completeCourse,
  refundEnrollment,
  getCourses,
  getCourseById,
  getMyCourses
};
