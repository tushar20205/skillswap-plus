/* ═══════════════════════════════════════════
   Session Service — Business Logic
   ═══════════════════════════════════════════ */

const Session = require('../models/Session');
const Assignment = require('../models/Assignment');
const AppError = require('../utils/AppError');
const { SESSION_STATUS, REQUEST_STATUS } = require('../utils/constants');

/**
 * Detect time conflicts for a user on a given date.
 * Returns conflicting sessions if any exist.
 */
const detectTimeConflict = async (userId, date, startTime, endTime) => {
  // Parse date to start/end of day
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  // Find sessions on the same day the user is part of (as host or participant)
  const sessions = await Session.find({
    date: { $gte: dayStart, $lte: dayEnd },
    status: { $in: [SESSION_STATUS.OPEN, SESSION_STATUS.FULL, SESSION_STATUS.IN_PROGRESS] },
    $or: [
      { host: userId },
      { participants: userId }
    ]
  }).lean();

  // Check for time overlap
  const conflicts = sessions.filter((s) => {
    return startTime < s.endTime && endTime > s.startTime;
  });

  return conflicts;
};

/**
 * Get filtered and paginated sessions.
 */
const getFilteredSessions = async (query) => {
  const {
    page = 1,
    limit = 10,
    category,
    status = SESSION_STATUS.OPEN,
    search,
    isDemo,
    sortBy = 'date',
    order = 'asc'
  } = query;

  const filter = { status };

  if (category) {
    filter.skillCategory = category;
  }

  if (isDemo !== undefined) {
    filter.isDemo = isDemo;
  }

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } }
    ];
  }

  const sort = {};
  const sortField = sortBy === 'credits' ? 'creditsRequired' : sortBy;
  sort[sortField] = order === 'desc' ? -1 : 1;

  const skip = (page - 1) * limit;

  const [sessions, total] = await Promise.all([
    Session.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('host', 'name profilePicture rating skillsOffered')
      .populate('participants', 'name profilePicture')
      .lean(),
    Session.countDocuments(filter)
  ]);

  return {
    sessions,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

/**
 * Calculate session duration in minutes from time strings.
 */
const calculateDuration = (startTime, endTime) => {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  return (eh * 60 + em) - (sh * 60 + sm);
};

function buildScheduledAt(date, startTime) {
  const datePart = new Date(date).toISOString().split('T')[0];
  return new Date(`${datePart}T${startTime}:00.000Z`);
}

/**
 * Update a session (host or admin). The validator has already whitelisted fields.
 * Recomputes derived fields (duration, scheduledAt) when timing changes.
 */
const updateSession = async (sessionId, updates) => {
  const session = await Session.findById(sessionId);
  if (!session) throw new AppError('Session not found.', 404);

  Object.assign(session, updates);

  const startTime = updates.startTime || session.startTime;
  const endTime = updates.endTime || session.endTime;

  if (endTime <= startTime) {
    throw new AppError('End time must be after start time.', 400);
  }

  if (updates.startTime || updates.endTime) {
    session.duration = calculateDuration(startTime, endTime);
  }
  if (updates.date || updates.startTime) {
    session.scheduledAt = buildScheduledAt(session.date, startTime);
  }

  await session.save();
  await session.populate('host', 'name profilePicture rating');
  return session;
};

/**
 * Delete a session. Refunds any active (pending/accepted) escrow bookings to the
 * learners first, then removes related assignments and the session itself.
 * `bookingService` is required lazily to avoid a require cycle.
 */
const deleteSession = async (sessionId) => {
  const session = await Session.findById(sessionId);
  if (!session) throw new AppError('Session not found.', 404);

  const bookingService = require('./booking.service');
  const Booking = require('../models/Booking');
  const { BOOKING_STATUS } = Booking;

  const activeBookings = await Booking.find({
    session: sessionId,
    status: { $in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED] }
  }).select('_id').lean();

  // Cancel as the host (mentor) so reserved credits are refunded to each learner.
  for (const b of activeBookings) {
    await bookingService.cancelBooking(b._id, session.host);
  }

  await Assignment.deleteMany({ session: sessionId });
  await Session.deleteOne({ _id: sessionId });

  return { deleted: true, refundedBookings: activeBookings.length };
};

module.exports = {
  detectTimeConflict,
  getFilteredSessions,
  calculateDuration,
  updateSession,
  deleteSession
};
