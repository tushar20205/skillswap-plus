/* ═══════════════════════════════════════════
   Admin Controller — platform-wide overview
   ═══════════════════════════════════════════ */

const User = require('../models/User');
const Session = require('../models/Session');
const CommunityPost = require('../models/CommunityPost');
const MentorApplication = require('../models/MentorApplication');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Transaction = require('../models/Transaction');
const { APPLICATION_STATUS } = require('../models/MentorApplication');
const { ROLES, SESSION_STATUS, TRANSACTION_TYPE } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');

/**
 * GET /api/admin/overview
 * Headline counts for the admin dashboard (admin only).
 */
const getOverview = catchAsync(async (req, res) => {
  const [
    users,
    mentors,
    candidates,
    admins,
    sessions,
    openSessions,
    demoSessions,
    auditionSessions,
    completedSessions,
    pendingApplications,
    posts
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: ROLES.MENTOR }),
    User.countDocuments({ role: ROLES.MENTOR_CANDIDATE }),
    User.countDocuments({ role: ROLES.ADMIN }),
    Session.countDocuments({}),
    Session.countDocuments({ status: SESSION_STATUS.OPEN }),
    Session.countDocuments({ isDemo: true }),
    Session.countDocuments({ auditionFor: { $ne: null }, status: SESSION_STATUS.OPEN }),
    Session.countDocuments({ status: SESSION_STATUS.COMPLETED }),
    MentorApplication.countDocuments({ status: APPLICATION_STATUS.PENDING }),
    CommunityPost.countDocuments({})
  ]);

  // "Learners" = plain users (everyone who isn't a mentor / candidate / admin).
  const learners = Math.max(users - mentors - candidates - admins, 0);

  res.status(200).json({
    status: 'success',
    data: {
      totals: {
        users,
        learners,
        mentors,
        candidates,
        admins,
        sessions,
        openSessions,
        demoSessions,
        auditionSessions,
        completedSessions,
        pendingApplications,
        posts
      }
    }
  });
});

/**
 * GET /api/admin/sessions
 * Every session on the platform, for moderation (admin only).
 */
const listAllSessions = catchAsync(async (req, res) => {
  const sessions = await Session.find({})
    .sort({ createdAt: -1 })
    .populate('host', 'name profilePicture')
    .populate('participants', 'name')
    .lean();

  res.status(200).json({
    status: 'success',
    data: { sessions }
  });
});

/**
 * GET /api/admin/insights
 * Rich platform-wide stats for the Admin Insights page.
 * Hero number + daily signups + top mentors + top courses + credit flow.
 */
const getInsights = catchAsync(async (req, res) => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    // Credit pools
    creditsAgg,
    escrowAgg,
    weeklyEarnAgg,
    // Signups grouped by day
    signupsByDay,
    // Top mentors by lifetime earnings
    topMentors,
    // Top courses by enrollment
    topCoursesByEnrollment,
    // Headline counts
    totalUsers,
    totalMentors,
    totalCandidates,
    totalCourses,
    totalEnrollments,
    activeEnrollments
  ] = await Promise.all([
    // Total credits in circulation = sum of all user balances.
    User.aggregate([{ $group: { _id: null, total: { $sum: '$credits' } } }]),
    // Credits held in escrow = sum of creditsReserved in active enrollments.
    Enrollment.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, total: { $sum: '$creditsReserved' } } }
    ]),
    // Earned + spent in last 7 days from transaction ledger.
    Transaction.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: '$type',
          total: { $sum: { $abs: '$amount' } }
        }
      }
    ]),
    // Signups per day for last 30 days.
    User.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    // Top 5 mentors by stats.creditsEarned.
    User.find({ role: ROLES.MENTOR })
      .sort({ 'stats.creditsEarned': -1 })
      .limit(5)
      .select('name profilePicture stats')
      .lean(),
    // Top 5 courses by enrollment count (only counting active + completed).
    Enrollment.aggregate([
      { $match: { status: { $in: ['active', 'completed'] } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'courses',
          localField: '_id',
          foreignField: '_id',
          as: 'course'
        }
      },
      { $unwind: '$course' },
      {
        $lookup: {
          from: 'users',
          localField: 'course.mentor',
          foreignField: '_id',
          as: 'mentor'
        }
      },
      { $unwind: { path: '$mentor', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          count: 1,
          title: '$course.title',
          priceCredits: '$course.priceCredits',
          skillCategory: '$course.skillCategory',
          mentorName: '$mentor.name'
        }
      }
    ]),
    User.countDocuments({}),
    User.countDocuments({ role: ROLES.MENTOR }),
    User.countDocuments({ role: ROLES.MENTOR_CANDIDATE }),
    Course.countDocuments({}),
    Enrollment.countDocuments({}),
    Enrollment.countDocuments({ status: 'active' })
  ]);

  // Build a continuous 30-day signup series (fill gaps with 0).
  const signupMap = new Map(signupsByDay.map((d) => [d._id, d.count]));
  const signupSeries = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    signupSeries.push({ date: key, count: signupMap.get(key) || 0 });
  }

  const weeklyEarn = (weeklyEarnAgg.find((t) => t._id === TRANSACTION_TYPE.EARN)?.total) || 0;
  const weeklySpend = (weeklyEarnAgg.find((t) => t._id === TRANSACTION_TYPE.SPEND)?.total) || 0;

  res.status(200).json({
    status: 'success',
    data: {
      hero: {
        creditsInCirculation: creditsAgg[0]?.total || 0,
        creditsInEscrow: escrowAgg[0]?.total || 0,
        weeklyEarn,
        weeklySpend
      },
      headline: {
        totalUsers,
        totalMentors,
        totalCandidates,
        totalCourses,
        totalEnrollments,
        activeEnrollments
      },
      signupSeries,
      topMentors,
      topCoursesByEnrollment
    }
  });
});

/**
 * GET /api/admin/mentors
 * Detailed per-mentor stats for the admin Mentors tab.
 * Each row: courses, unique learners, lifetime credits earned,
 * escrow held, recent activity timestamp, avg course rating.
 */
const listMentorsWithStats = catchAsync(async (req, res) => {
  const mentors = await User.find({ role: ROLES.MENTOR })
    .select('name email profilePicture rating ratingCount stats bio skillsOffered createdAt')
    .lean();

  const result = await Promise.all(mentors.map(async (m) => {
    const [courses, enrollAgg, escrowAgg, recentEarn, completedSessions] = await Promise.all([
      Course.countDocuments({ mentor: m._id }),
      Enrollment.aggregate([
        { $match: { mentor: m._id } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]),
      Enrollment.aggregate([
        { $match: { mentor: m._id, status: 'active' } },
        { $group: { _id: null, total: { $sum: '$creditsReserved' } } }
      ]),
      Transaction.findOne({ user: m._id, type: TRANSACTION_TYPE.EARN }).sort({ createdAt: -1 }).select('createdAt').lean(),
      Session.countDocuments({ host: m._id, status: 'completed' })
    ]);

    const enrollSummary = { active: 0, completed: 0, refunded: 0, cancelled: 0 };
    enrollAgg.forEach((row) => { enrollSummary[row._id] = row.count; });

    const uniqueLearners = await Enrollment.distinct('learner', { mentor: m._id });

    return {
      _id: m._id,
      name: m.name,
      email: m.email,
      profilePicture: m.profilePicture,
      bio: m.bio,
      skillsOffered: m.skillsOffered || [],
      joinedAt: m.createdAt,
      rating: m.rating || 0,
      ratingCount: m.ratingCount || 0,
      stats: {
        courses,
        uniqueLearners: uniqueLearners.length,
        activeEnrollments: enrollSummary.active,
        completedEnrollments: enrollSummary.completed,
        completedSessions,
        creditsEarnedLifetime: m.stats?.creditsEarned || 0,
        creditsInEscrow: escrowAgg[0]?.total || 0
      },
      lastEarnedAt: recentEarn?.createdAt || null
    };
  }));

  // Sort by lifetime credits earned (most impactful first).
  result.sort((a, b) => (b.stats.creditsEarnedLifetime || 0) - (a.stats.creditsEarnedLifetime || 0));

  res.status(200).json({
    status: 'success',
    data: { mentors: result }
  });
});

module.exports = { getOverview, listAllSessions, getInsights, listMentorsWithStats };
