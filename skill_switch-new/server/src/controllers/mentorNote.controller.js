/* ═══════════════════════════════════════════
   MentorNote Controller
   ═══════════════════════════════════════════ */

const MentorNote = require('../models/MentorNote');
const { NOTE_TAGS, NOTE_STATUS } = require('../models/MentorNote');
const User = require('../models/User');
const { createNotification } = require('../services/notification.service');
const { NOTIFICATION_TYPE, ROLES } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

/**
 * GET /api/admin/mentors/note-tags
 * Returns the tag taxonomy so the admin UI can render the picker.
 */
const getTagTaxonomy = catchAsync(async (req, res) => {
  res.status(200).json({ status: 'success', data: { tags: NOTE_TAGS } });
});

/**
 * POST /api/admin/mentors/:id/notes
 * Body: { tag, message? }
 */
const createNote = catchAsync(async (req, res, next) => {
  const { tag, message } = req.body;
  if (!tag || !NOTE_TAGS[tag]) {
    return next(new AppError('Invalid tag.', 400));
  }

  const mentor = await User.findById(req.params.id).select('_id name role');
  if (!mentor) return next(new AppError('Mentor not found.', 404));
  if (mentor.role !== ROLES.MENTOR && mentor.role !== ROLES.MENTOR_CANDIDATE) {
    return next(new AppError('Notes can only be sent to mentors or candidates.', 400));
  }

  const note = await MentorNote.create({
    mentor: mentor._id,
    admin: req.user._id,
    tag,
    message: (message || '').trim().slice(0, 500)
  });

  await createNotification(
    mentor._id,
    NOTIFICATION_TYPE.SYSTEM,
    `Admin note: ${NOTE_TAGS[tag].label}`,
    NOTE_TAGS[tag].icon,
    NOTE_TAGS[tag].tone === 'warning' ? 'amber' : NOTE_TAGS[tag].tone === 'good' ? 'emerald' : 'blue',
    '#/teaching'
  );

  res.status(201).json({ status: 'success', data: { note } });
});

/**
 * GET /api/admin/mentors/:id/notes (admin: history of notes)
 */
const listNotesForMentor = catchAsync(async (req, res) => {
  const notes = await MentorNote.find({ mentor: req.params.id })
    .sort({ createdAt: -1 })
    .populate('admin', 'name')
    .lean();
  res.status(200).json({ status: 'success', data: { notes } });
});

/**
 * GET /api/teaching/notes (mentor: their own active notes)
 */
const getMyActiveNotes = catchAsync(async (req, res) => {
  const notes = await MentorNote.find({
    mentor: req.user._id,
    status: NOTE_STATUS.ACTIVE
  })
    .sort({ createdAt: -1 })
    .populate('admin', 'name')
    .lean();
  res.status(200).json({ status: 'success', data: { notes, tags: NOTE_TAGS } });
});

/**
 * PATCH /api/teaching/notes/:id/dismiss (mentor only)
 */
const dismissNote = catchAsync(async (req, res, next) => {
  const note = await MentorNote.findById(req.params.id);
  if (!note) return next(new AppError('Note not found.', 404));
  if (String(note.mentor) !== String(req.user._id)) {
    return next(new AppError('You can only dismiss your own notes.', 403));
  }
  note.status = NOTE_STATUS.DISMISSED;
  note.dismissedAt = new Date();
  await note.save();
  res.status(200).json({ status: 'success', data: { note } });
});

module.exports = {
  getTagTaxonomy,
  createNote,
  listNotesForMentor,
  getMyActiveNotes,
  dismissNote
};
