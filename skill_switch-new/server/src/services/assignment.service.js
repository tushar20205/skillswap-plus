/* ═══════════════════════════════════════════
   Assignment Service — Business Logic
   ═══════════════════════════════════════════ */

const Assignment = require('../models/Assignment');
const Session = require('../models/Session');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { createNotification } = require('./notification.service');
const { NOTIFICATION_TYPE } = require('../utils/constants');
const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
const env = require('../config/env');

/**
 * Create a new assignment.
 * Only the session host (mentor) can create assignments.
 */
const createAssignment = async (userId, data, file) => {
  const { title, description, sessionId, dueDate, maxScore, status } = data;

  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError('Session not found', 404);
  }

  if (session.host.toString() !== userId.toString()) {
    throw new AppError('Only the session host can create assignments', 403);
  }

  let fileUrl = '';
  let fileName = '';

  if (file) {
    const lastDot = file.originalname.lastIndexOf('.');
    const ext = lastDot !== -1 ? file.originalname.slice(lastDot).toLowerCase() : '';
    const uploadDir = path.resolve(env.UPLOAD_DIR);
    const uniqueFileName = `assign-task-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    const filePath = path.join(uploadDir, uniqueFileName);

    if (!filePath.startsWith(`${uploadDir}${path.sep}`)) {
      throw new AppError('Invalid upload path.', 400);
    }

    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(filePath, file.buffer, { flag: 'wx', mode: 0o600 });

    fileUrl = `/uploads/${uniqueFileName}`;
    fileName = file.originalname;
  }

  const assignment = await Assignment.create({
    title,
    description,
    session: sessionId,
    mentor: userId,
    dueDate,
    maxScore,
    status: status || 'published',
    fileUrl,
    fileName
  });

  // Notify all participants about the new assignment if published
  if (assignment.status === 'published' && session.participants && session.participants.length > 0) {
    const notifications = session.participants.map(participantId => 
      createNotification(
        participantId,
        NOTIFICATION_TYPE.ASSIGNMENT_UPDATE,
        `New assignment published for "${session.title}": ${assignment.title}`,
        'assignment',
        'orange',
        `#/assignments`,
        { assignmentId: assignment._id.toString(), sessionId: sessionId.toString() }
      ).catch(err => console.error('Failed to send assignment notification:', err))
    );
    await Promise.all(notifications);
  }

  return assignment;
};

/**
 * Get all assignments for a session, filtering submissions based on user role.
 */
const getSessionAssignments = async (sessionId, userId) => {
  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError('Session not found', 404);
  }

  // Check authorization: User must be host or participant
  const isHost = session.host.toString() === userId.toString();
  const isParticipant = session.participants.some(p => p.toString() === userId.toString());

  if (!isHost && !isParticipant) {
    throw new AppError('You are not authorized to view assignments for this session', 403);
  }

  let assignments = await Assignment.find({ session: sessionId })
    .populate('mentor', 'name profilePicture email')
    .populate({
      path: 'submissions.student',
      select: 'name profilePicture email'
    })
    .sort({ createdAt: -1 });

  // For students, filter out other students' submissions
  if (!isHost) {
    assignments = assignments.map(assignment => {
      const assignmentObj = assignment.toObject({ virtuals: true });
      assignmentObj.submissions = assignmentObj.submissions.filter(
        sub => sub.student && sub.student._id.toString() === userId.toString()
      );
      return assignmentObj;
    });
  }

  return assignments;
};

/**
 * Get all assignments for sessions the user is involved in (hosting or attending).
 */
const getMyAssignments = async (userId) => {
  // Find all sessions where user is host or participant
  const sessions = await Session.find({
    $or: [
      { host: userId },
      { participants: userId }
    ]
  });

  const sessionIds = sessions.map(s => s._id);

  let assignments = await Assignment.find({ session: { $in: sessionIds } })
    .populate('mentor', 'name profilePicture email')
    .populate('session', 'title host participants')
    .populate({
      path: 'submissions.student',
      select: 'name profilePicture email'
    })
    .sort({ createdAt: -1 });

  // For sessions where the user is NOT the host, filter out other students' submissions
  assignments = assignments.map(assignment => {
    const isHost = assignment.session && assignment.session.host && assignment.session.host.toString() === userId.toString();
    const assignmentObj = assignment.toObject({ virtuals: true });
    
    if (!isHost) {
      assignmentObj.submissions = assignmentObj.submissions.filter(
        sub => sub.student && sub.student._id.toString() === userId.toString()
      );
    }
    return assignmentObj;
  });

  return assignments;
};


/**
 * Get a single assignment, filtering submissions based on user role.
 */
const getAssignment = async (id, userId) => {
  const assignment = await Assignment.findById(id)
    .populate('mentor', 'name profilePicture email')
    .populate('session', 'title host participants')
    .populate({
      path: 'submissions.student',
      select: 'name profilePicture email'
    });

  if (!assignment) {
    throw new AppError('Assignment not found', 404);
  }

  const session = assignment.session;
  const isHost = session.host.toString() === userId.toString();
  const isParticipant = session.participants.some(p => p.toString() === userId.toString());

  if (!isHost && !isParticipant) {
    throw new AppError('You are not authorized to view this assignment', 403);
  }

  const assignmentObj = assignment.toObject({ virtuals: true });

  // If student, only see their own submission
  if (!isHost) {
    assignmentObj.submissions = assignmentObj.submissions.filter(
      sub => sub.student && sub.student._id.toString() === userId.toString()
    );
  }

  return assignmentObj;
};

const updateAssignment = async (id, userId, data, file) => {
  const assignment = await Assignment.findById(id);
  if (!assignment) {
    throw new AppError('Assignment not found', 404);
  }

  if (assignment.mentor.toString() !== userId.toString()) {
    throw new AppError('Only the mentor can update this assignment', 403);
  }

  const { title, description, dueDate, maxScore, status } = data;

  if (title !== undefined) assignment.title = title;
  if (description !== undefined) assignment.description = description;
  if (dueDate !== undefined) assignment.dueDate = dueDate;
  if (maxScore !== undefined) assignment.maxScore = maxScore;
  if (status !== undefined) assignment.status = status;

  if (file) {
    const lastDot = file.originalname.lastIndexOf('.');
    const ext = lastDot !== -1 ? file.originalname.slice(lastDot).toLowerCase() : '';
    const uploadDir = path.resolve(env.UPLOAD_DIR);
    const uniqueFileName = `assign-task-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    const filePath = path.join(uploadDir, uniqueFileName);

    if (!filePath.startsWith(`${uploadDir}${path.sep}`)) {
      throw new AppError('Invalid upload path.', 400);
    }

    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(filePath, file.buffer, { flag: 'wx', mode: 0o600 });

    assignment.fileUrl = `/uploads/${uniqueFileName}`;
    assignment.fileName = file.originalname;
  }

  await assignment.save();
  return assignment;
};

/**
 * Delete an assignment (mentor only).
 */
const deleteAssignment = async (id, userId) => {
  const assignment = await Assignment.findById(id);
  if (!assignment) {
    throw new AppError('Assignment not found', 404);
  }

  if (assignment.mentor.toString() !== userId.toString()) {
    throw new AppError('Only the mentor can delete this assignment', 403);
  }

  await assignment.deleteOne();
  return { id };
};

/**
 * Submit or update homework (student only).
 */
const submitAssignment = async (assignmentId, userId, data) => {
  const assignment = await Assignment.findById(assignmentId)
    .populate('session', 'title participants');

  if (!assignment) {
    throw new AppError('Assignment not found', 404);
  }

  if (assignment.status === 'closed') {
    throw new AppError('Assignment is closed for submissions', 400);
  }

  const isParticipant = assignment.session.participants.some(p => p.toString() === userId.toString());
  if (!isParticipant) {
    throw new AppError('Only registered session participants can submit homework', 403);
  }

  const { content, attachments } = data;

  // Determine submission status
  const isLate = new Date() > new Date(assignment.dueDate);
  const status = isLate ? 'late' : 'submitted';

  // Check if student already has a submission
  const existingSubIndex = assignment.submissions.findIndex(
    sub => sub.student.toString() === userId.toString()
  );

  if (existingSubIndex >= 0) {
    // Update existing submission (resubmission)
    assignment.submissions[existingSubIndex].content = content;
    assignment.submissions[existingSubIndex].attachments = attachments || [];
    assignment.submissions[existingSubIndex].submittedAt = new Date();
    assignment.submissions[existingSubIndex].status = status;
    // Clear grade/feedback if they resubmit, as it needs to be graded again
    assignment.submissions[existingSubIndex].grade = undefined;
    assignment.submissions[existingSubIndex].feedback = undefined;
  } else {
    // Add new submission
    assignment.submissions.push({
      student: userId,
      content,
      attachments: attachments || [],
      submittedAt: new Date(),
      status
    });
  }

  await assignment.save();

  // Fetch student details for notification message
  const student = await User.findById(userId);
  const studentName = student ? student.name : 'A student';

  // Notify mentor
  await createNotification(
    assignment.mentor,
    NOTIFICATION_TYPE.ASSIGNMENT_UPDATE,
    `${studentName} submitted homework for "${assignment.title}"`,
    'assignment',
    'orange',
    `#/assignments`,
    { assignmentId: assignment._id.toString(), studentId: userId.toString() }
  ).catch(err => console.error('Failed to notify mentor of submission:', err));

  return assignment;
};

/**
 * Grade a student's submission (mentor only).
 */
const gradeSubmission = async (assignmentId, submissionId, userId, data) => {
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    throw new AppError('Assignment not found', 404);
  }

  if (assignment.mentor.toString() !== userId.toString()) {
    throw new AppError('Only the mentor can grade submissions', 403);
  }

  const submission = assignment.submissions.id(submissionId);
  if (!submission) {
    throw new AppError('Submission not found', 404);
  }

  const { grade, feedback, decision } = data;

  // Optional score — only set when the mentor actually provides one.
  const hasGrade = grade !== undefined && grade !== null && grade !== '';
  if (hasGrade) {
    if (grade < 0 || grade > assignment.maxScore) {
      throw new AppError(`Score must be between 0 and the max score of ${assignment.maxScore}`, 400);
    }
    submission.grade = grade;
  }

  if (feedback !== undefined) {
    submission.feedback = feedback;
  }

  // Decision maps onto the submission status:
  //   completed      → 'graded'   (approved/done)
  //   needs_revision → 'returned' (sent back for another attempt)
  const needsRevision = decision === 'needs_revision';
  submission.status = needsRevision ? 'returned' : 'graded';
  await assignment.save();

  // Notify student
  const scoreSuffix = hasGrade ? `: ${grade}/${assignment.maxScore}` : '';
  const message = needsRevision
    ? `Your submission for "${assignment.title}" needs revision. Check the mentor's feedback.`
    : `Your submission for "${assignment.title}" was marked complete${scoreSuffix}.`;

  await createNotification(
    submission.student,
    NOTIFICATION_TYPE.ASSIGNMENT_UPDATE,
    message,
    'assignment',
    needsRevision ? 'orange' : 'green',
    `#/assignments`,
    { assignmentId: assignment._id.toString() }
  ).catch(err => console.error('Failed to notify student of review:', err));

  return assignment;
};

/**
 * Submit homework with file upload (student only).
 */
const submitAssignmentWithFile = async (assignmentId, userId, content, file) => {
  const assignment = await Assignment.findById(assignmentId)
    .populate('session', 'title participants');

  if (!assignment) {
    throw new AppError('Assignment not found', 404);
  }

  if (assignment.status === 'closed') {
    throw new AppError('Assignment is closed for submissions', 400);
  }

  const isParticipant = assignment.session.participants.some(p => p.toString() === userId.toString());
  if (!isParticipant) {
    throw new AppError('Only registered session participants can submit homework', 403);
  }

  if (!file) {
    throw new AppError('Please upload a proof file.', 400);
  }

  // Save the file
  const lastDot = file.originalname.lastIndexOf('.');
  const ext = lastDot !== -1 ? file.originalname.slice(lastDot).toLowerCase() : '';
  const uploadDir = path.resolve(env.UPLOAD_DIR);
  const fileName = `assign-${assignmentId}-${userId}-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  const filePath = path.join(uploadDir, fileName);

  if (!filePath.startsWith(`${uploadDir}${path.sep}`)) {
    throw new AppError('Invalid upload path.', 400);
  }

  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(filePath, file.buffer, { flag: 'wx', mode: 0o600 });

  const fileUrl = `/uploads/${fileName}`;
  const attachment = {
    name: file.originalname,
    url: fileUrl,
    type: 'file'
  };

  // Determine submission status
  const isLate = new Date() > new Date(assignment.dueDate);
  const status = isLate ? 'late' : 'submitted';

  // Check if student already has a submission
  const existingSubIndex = assignment.submissions.findIndex(
    sub => sub.student.toString() === userId.toString()
  );

  const finalContent = content || 'Uploaded proof file.';

  if (existingSubIndex >= 0) {
    // Update existing submission (resubmission)
    assignment.submissions[existingSubIndex].content = finalContent;
    assignment.submissions[existingSubIndex].attachments = [attachment];
    assignment.submissions[existingSubIndex].submittedAt = new Date();
    assignment.submissions[existingSubIndex].status = status;
    // Clear grade/feedback
    assignment.submissions[existingSubIndex].grade = undefined;
    assignment.submissions[existingSubIndex].feedback = undefined;
  } else {
    // Add new submission
    assignment.submissions.push({
      student: userId,
      content: finalContent,
      attachments: [attachment],
      submittedAt: new Date(),
      status
    });
  }

  await assignment.save();

  // Fetch student details for notification message
  const student = await User.findById(userId);
  const studentName = student ? student.name : 'A student';

  // Notify mentor
  await createNotification(
    assignment.mentor,
    NOTIFICATION_TYPE.ASSIGNMENT_UPDATE,
    `${studentName} uploaded assignment proof for "${assignment.title}"`,
    'assignment',
    'orange',
    `#/assignments`,
    { assignmentId: assignment._id.toString(), studentId: userId.toString() }
  ).catch(err => console.error('Failed to notify mentor of submission:', err));

  return assignment;
};

module.exports = {
  createAssignment,
  getSessionAssignments,
  getMyAssignments,
  getAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  gradeSubmission,
  submitAssignmentWithFile
};
