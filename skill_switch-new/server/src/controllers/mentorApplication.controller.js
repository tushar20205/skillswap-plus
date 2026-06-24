/* ═══════════════════════════════════════════
   Mentor Application Controller
   ═══════════════════════════════════════════ */

const MentorApplication = require('../models/MentorApplication');
const { APPLICATION_STATUS } = require('../models/MentorApplication');
const User = require('../models/User');
const Session = require('../models/Session');
const { ROLES, NOTIFICATION_TYPE, PAGINATION, SESSION_STATUS } = require('../utils/constants');
const { createNotification } = require('../services/notification.service');
const { generateMeetingUrl } = require('../utils/meeting');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

/**
 * Schedule an audition demo session for a freshly-approved mentor candidate.
 * 3 days from approval, 30-min slot starting 10:00.
 */
async function scheduleAuditionSession(candidate, application) {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  date.setHours(10, 0, 0, 0);

  const expertise = (application.expertise || 'New Skill').trim();
  const title = `Audition: ${expertise.split(',')[0].trim()} with ${candidate.name}`;

  const session = await Session.create({
    title: title.slice(0, 100),
    description: `Free 30-minute audition session by ${candidate.name}. Attend, learn, and rate the session to help promote this mentor candidate.`,
    skillCategory: 'Other',
    host: candidate._id,
    date,
    scheduledAt: date,
    startTime: '10:00',
    endTime: '10:30',
    duration: 30,
    creditsRequired: 1, // schema min, but session is isFree
    maxParticipants: 10,
    isDemo: true,
    isFree: true,
    auditionFor: candidate._id,
    status: SESSION_STATUS.OPEN
  });

  // Generate meeting URL using session id
  session.meetingUrl = generateMeetingUrl(`audition-${session._id}`);
  await session.save();

  return session;
}

/**
 * POST /api/mentor-applications
 * Submit an application to become a mentor.
 */
const applyForMentor = catchAsync(async (req, res, next) => {
  const applicantId = req.user._id;

  if (req.user.role === ROLES.MENTOR || req.user.role === ROLES.ADMIN) {
    return next(new AppError('You are already a mentor.', 400));
  }
  if (req.user.role === ROLES.MENTOR_CANDIDATE) {
    return next(new AppError('Your application is approved — your audition session is being scheduled.', 400));
  }

  const existingPending = await MentorApplication.findOne({
    applicant: applicantId,
    status: APPLICATION_STATUS.PENDING
  });

  if (existingPending) {
    return next(new AppError('You already have an application under review.', 409));
  }

  const { expertise, experience, portfolio, motivation } = req.body;

  const application = await MentorApplication.create({
    applicant: applicantId,
    expertise,
    experience,
    portfolio,
    motivation
  });

  res.status(201).json({
    status: 'success',
    message: 'Application submitted successfully',
    data: { application }
  });
});

/**
 * GET /api/mentor-applications/me
 * Get the authenticated user's most recent application.
 */
const getMyApplication = catchAsync(async (req, res) => {
  const application = await MentorApplication.findOne({ applicant: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    status: 'success',
    data: { application: application || null }
  });
});

/**
 * GET /api/mentor-applications
 * List all applications (admin only), optionally filtered by status.
 */
const listApplications = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status && Object.values(APPLICATION_STATUS).includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [applications, total] = await Promise.all([
    MentorApplication.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('applicant', 'name email profilePicture role')
      .populate('reviewedBy', 'name')
      .lean(),
    MentorApplication.countDocuments(filter)
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      applications,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    }
  });
});

/**
 * PATCH /api/mentor-applications/:id
 * Approve or reject an application (admin only).
 */
const reviewApplication = catchAsync(async (req, res, next) => {
  const { decision, note } = req.body;

  const application = await MentorApplication.findById(req.params.id).populate('applicant', 'name');
  if (!application) {
    return next(new AppError('Application not found.', 404));
  }

  if (application.status !== APPLICATION_STATUS.PENDING) {
    return next(new AppError('This application has already been reviewed.', 400));
  }

  application.status = decision;
  application.reviewedBy = req.user._id;
  application.reviewNote = note || '';
  application.reviewedAt = new Date();
  await application.save();

  // Promote the user to mentor_candidate on approval (full mentor after audition).
  let auditionSession = null;
  if (decision === APPLICATION_STATUS.APPROVED) {
    const candidate = await User.findByIdAndUpdate(
      application.applicant._id,
      { role: ROLES.MENTOR_CANDIDATE },
      { new: true }
    );
    if (candidate) {
      try {
        auditionSession = await scheduleAuditionSession(candidate, application);
      } catch (err) {
        console.error('[mentorApplication] Failed to schedule audition session:', err.message);
      }
    }
  }

  // Notify the applicant of the outcome.
  const approved = decision === APPLICATION_STATUS.APPROVED;
  await createNotification(
    application.applicant._id,
    NOTIFICATION_TYPE.MENTOR_APPLICATION_UPDATE,
    approved
      ? 'Your application is approved! A free audition session has been scheduled for you. Teach well and earn your mentor badge.'
      : `Your mentor application was not approved.${note ? ` Reviewer note: ${note}` : ''}`,
    approved ? 'verified' : 'info',
    approved ? 'emerald' : 'amber',
    '#/dashboard'
  );

  res.status(200).json({
    status: 'success',
    message: `Application ${decision} successfully`,
    data: { application, auditionSession }
  });
});

module.exports = { applyForMentor, getMyApplication, listApplications, reviewApplication };
