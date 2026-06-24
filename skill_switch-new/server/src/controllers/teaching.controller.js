/* ═══════════════════════════════════════════
   Teaching Controller — mentor-side insights
   for the /teaching dashboard.
   ═══════════════════════════════════════════ */

const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Session = require('../models/Session');
const Assignment = require('../models/Assignment');
const Transaction = require('../models/Transaction');
const catchAsync = require('../utils/catchAsync');
const { TRANSACTION_TYPE } = require('../utils/constants');

/**
 * GET /api/teaching/insights
 * Per-mentor insights for the Teaching dashboard.
 */
const getMentorInsights = catchAsync(async (req, res) => {
  const mentorId = req.user._id;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    courses,
    enrollmentAgg,
    creditsEarnedAgg,
    activeEscrowAgg,
    recentEarn,
    pendingSubmissions,
    pendingAssignmentsCount,
    completedSessions,
    upcomingSessions
  ] = await Promise.all([
    Course.find({ mentor: mentorId }).select('title status priceCredits maxStudents skillCategory createdAt').lean(),
    Enrollment.aggregate([
      { $match: { mentor: mentorId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          credits: { $sum: '$creditsReserved' }
        }
      }
    ]),
    // Lifetime credits earned via earn-type transactions.
    Transaction.aggregate([
      { $match: { user: mentorId, type: TRANSACTION_TYPE.EARN } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]),
    // Currently held (active) escrow across this mentor's courses.
    Enrollment.aggregate([
      { $match: { mentor: mentorId, status: 'active' } },
      { $group: { _id: null, total: { $sum: '$creditsReserved' } } }
    ]),
    // Earn transactions in last 30 days (for recent activity feed + sparkline).
    Transaction.find({
      user: mentorId,
      type: TRANSACTION_TYPE.EARN,
      createdAt: { $gte: thirtyDaysAgo }
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('relatedUser', 'name profilePicture')
      .lean(),
    // Pending submissions to grade across this mentor's assignments.
    // submissions are embedded in Assignment as an array.
    Assignment.aggregate([
      { $match: { mentor: mentorId } },
      { $unwind: '$submissions' },
      { $match: { 'submissions.status': 'submitted' } },
      { $count: 'count' }
    ]),
    Assignment.countDocuments({ mentor: mentorId }),
    Session.countDocuments({ host: mentorId, status: 'completed' }),
    Session.find({ host: mentorId, status: { $in: ['open', 'full'] } })
      .sort({ date: 1 })
      .limit(3)
      .select('title date startTime course isFree isDemo')
      .lean()
  ]);

  // Per-course enrollment + revenue breakdown.
  const enrollmentsByCourse = await Enrollment.aggregate([
    { $match: { mentor: mentorId } },
    {
      $group: {
        _id: { course: '$course', status: '$status' },
        count: { $sum: 1 },
        credits: { $sum: '$creditsReserved' }
      }
    }
  ]);

  const perCourseMap = new Map();
  enrollmentsByCourse.forEach((row) => {
    const cid = String(row._id.course);
    if (!perCourseMap.has(cid)) perCourseMap.set(cid, { active: 0, completed: 0, refunded: 0, cancelled: 0, completedCredits: 0 });
    const entry = perCourseMap.get(cid);
    entry[row._id.status] = (entry[row._id.status] || 0) + row.count;
    if (row._id.status === 'completed') entry.completedCredits += row.credits;
  });

  const courseBreakdown = courses.map((c) => {
    const m = perCourseMap.get(String(c._id)) || { active: 0, completed: 0, refunded: 0, cancelled: 0, completedCredits: 0 };
    const total = m.active + m.completed + m.refunded + m.cancelled;
    return {
      _id: c._id,
      title: c.title,
      status: c.status,
      skillCategory: c.skillCategory,
      priceCredits: c.priceCredits,
      maxStudents: c.maxStudents,
      enrolledActive: m.active,
      enrolledCompleted: m.completed,
      totalLearners: total,
      revenueReleased: m.completedCredits,
      revenuePending: m.active * c.priceCredits
    };
  });

  // Unique learners taught — distinct learner IDs across this mentor's enrollments.
  const uniqueLearners = await Enrollment.distinct('learner', { mentor: mentorId });

  // Map enrollment aggregate into a quick summary.
  const enrollmentSummary = { active: 0, completed: 0, refunded: 0, cancelled: 0 };
  enrollmentAgg.forEach((row) => {
    enrollmentSummary[row._id] = row.count;
  });

  res.status(200).json({
    status: 'success',
    data: {
      hero: {
        creditsEarnedLifetime: creditsEarnedAgg[0]?.total || 0,
        creditsInEscrow: activeEscrowAgg[0]?.total || 0,
        uniqueLearners: uniqueLearners.length,
        coursesTaught: courses.length
      },
      counters: {
        pendingSubmissions: pendingSubmissions[0]?.count || 0,
        totalAssignments: pendingAssignmentsCount,
        completedSessions,
        activeEnrollments: enrollmentSummary.active,
        completedEnrollments: enrollmentSummary.completed
      },
      courseBreakdown,
      recentEarnActivity: recentEarn,
      upcomingSessions
    }
  });
});

module.exports = { getMentorInsights };
