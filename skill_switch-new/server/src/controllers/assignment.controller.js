/* ═══════════════════════════════════════════
   Assignment Controller
   ═══════════════════════════════════════════ */

const assignmentService = require('../services/assignment.service');
const catchAsync = require('../utils/catchAsync');
const { logSecurityEvent } = require('../utils/security');

const createAssignment = catchAsync(async (req, res) => {
  const assignment = await assignmentService.createAssignment(req.user._id, req.body, req.file);
  logSecurityEvent('assignment.create', req, { assignmentId: String(assignment._id), sessionId: req.body.sessionId });

  res.status(201).json({
    status: 'success',
    data: { assignment }
  });
});

const getSessionAssignments = catchAsync(async (req, res) => {
  const assignments = await assignmentService.getSessionAssignments(req.params.sessionId, req.user._id);

  res.status(200).json({
    status: 'success',
    data: { assignments }
  });
});

const getMyAssignments = catchAsync(async (req, res) => {
  const assignments = await assignmentService.getMyAssignments(req.user._id);

  res.status(200).json({
    status: 'success',
    data: { assignments }
  });
});

const getAssignment = catchAsync(async (req, res) => {
  const assignment = await assignmentService.getAssignment(req.params.id, req.user._id);

  res.status(200).json({
    status: 'success',
    data: { assignment }
  });
});

const updateAssignment = catchAsync(async (req, res) => {
  const assignment = await assignmentService.updateAssignment(req.params.id, req.user._id, req.body, req.file);
  logSecurityEvent('assignment.update', req, { assignmentId: req.params.id });

  res.status(200).json({
    status: 'success',
    data: { assignment }
  });
});

const deleteAssignment = catchAsync(async (req, res) => {
  const result = await assignmentService.deleteAssignment(req.params.id, req.user._id);
  logSecurityEvent('assignment.delete', req, { assignmentId: req.params.id });

  res.status(200).json({
    status: 'success',
    data: result
  });
});

const submitAssignment = catchAsync(async (req, res) => {
  const assignment = await assignmentService.submitAssignment(req.params.id, req.user._id, req.body);
  logSecurityEvent('assignment.submit', req, { assignmentId: req.params.id });

  res.status(200).json({
    status: 'success',
    data: { assignment }
  });
});

const gradeSubmission = catchAsync(async (req, res) => {
  const assignment = await assignmentService.gradeSubmission(
    req.params.id,
    req.params.submissionId,
    req.user._id,
    req.body
  );
  logSecurityEvent('assignment.grade', req, {
    assignmentId: req.params.id,
    submissionId: req.params.submissionId
  });

  res.status(200).json({
    status: 'success',
    data: { assignment }
  });
});

const submitAssignmentWithFile = catchAsync(async (req, res) => {
  const assignment = await assignmentService.submitAssignmentWithFile(
    req.params.id,
    req.user._id,
    req.body.content,
    req.file
  );
  logSecurityEvent('assignment.submitFile', req, { assignmentId: req.params.id });

  res.status(200).json({
    status: 'success',
    data: { assignment }
  });
});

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
