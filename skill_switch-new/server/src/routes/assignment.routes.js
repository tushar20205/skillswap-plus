/* ═══════════════════════════════════════════
   Assignment Routes
   ═══════════════════════════════════════════ */

const express = require('express');
const router = express.Router();

const {
  createAssignment,
  getSessionAssignments,
  getMyAssignments,
  getAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  gradeSubmission,
  submitAssignmentWithFile
} = require('../controllers/assignment.controller');

const { protect, restrictTo } = require('../middleware/auth');
const { assignmentUpload } = require('../middleware/assignmentUpload');
const { validate, validateParams } = require('../middleware/validate');
const {
  createAssignmentSchema,
  updateAssignmentSchema,
  submitAssignmentSchema,
  gradeSubmissionSchema,
  assignmentIdParamSchema,
  gradeSubmissionParamsSchema
} = require('../validators/assignment.validator');

// All routes require authentication
router.use(protect);

router.post('/', restrictTo('mentor', 'admin'), assignmentUpload.single('file'), validate(createAssignmentSchema), createAssignment);
router.get('/session/:sessionId', getSessionAssignments);
router.get('/my-assignments', getMyAssignments);
router.get('/:id', validateParams(assignmentIdParamSchema), getAssignment);
router.patch('/:id', validateParams(assignmentIdParamSchema), restrictTo('mentor', 'admin'), assignmentUpload.single('file'), validate(updateAssignmentSchema), updateAssignment);
router.delete('/:id', validateParams(assignmentIdParamSchema), deleteAssignment);
router.post('/:id/submit', validateParams(assignmentIdParamSchema), validate(submitAssignmentSchema), submitAssignment);
router.post('/:id/submit-file', validateParams(assignmentIdParamSchema), assignmentUpload.single('file'), submitAssignmentWithFile);
router.patch(
  '/:id/submissions/:submissionId/grade',
  validateParams(gradeSubmissionParamsSchema),
  validate(gradeSubmissionSchema),
  gradeSubmission
);

module.exports = router;
