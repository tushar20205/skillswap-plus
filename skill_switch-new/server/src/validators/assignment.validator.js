/* ═══════════════════════════════════════════
   Assignment Joi Validator
   ═══════════════════════════════════════════ */

const Joi = require('joi');

const objectId = Joi.string().hex().length(24).messages({
  'string.hex': 'Invalid ID format',
  'string.length': 'Invalid ID format'
});

const createAssignmentSchema = Joi.object({
  title: Joi.string().max(200).required().messages({
    'any.required': 'Title is required',
    'string.max': 'Title cannot exceed 200 characters'
  }),
  description: Joi.string().max(5000).required().messages({
    'any.required': 'Description is required',
    'string.max': 'Description cannot exceed 5000 characters'
  }),
  sessionId: objectId.required().messages({
    'any.required': 'Session ID is required'
  }),
  dueDate: Joi.date().iso().required().messages({
    'any.required': 'Due date is required',
    'date.format': 'Due date must be a valid ISO date'
  }),
  maxScore: Joi.number().min(0).default(100).messages({
    'number.min': 'Maximum score cannot be negative'
  }),
  status: Joi.string().valid('draft', 'published', 'closed').default('published')
});

const updateAssignmentSchema = Joi.object({
  title: Joi.string().max(200).messages({
    'string.max': 'Title cannot exceed 200 characters'
  }),
  description: Joi.string().max(5000).messages({
    'string.max': 'Description cannot exceed 5000 characters'
  }),
  dueDate: Joi.date().iso().messages({
    'date.format': 'Due date must be a valid ISO date'
  }),
  maxScore: Joi.number().min(0).messages({
    'number.min': 'Maximum score cannot be negative'
  }),
  status: Joi.string().valid('draft', 'published', 'closed')
});

const submitAssignmentSchema = Joi.object({
  content: Joi.string().max(10000).required().messages({
    'any.required': 'Submission content is required',
    'string.max': 'Content cannot exceed 10000 characters'
  }),
  attachments: Joi.array().items(
    Joi.object({
      name: Joi.string().required(),
      url: Joi.string().uri().required(),
      type: Joi.string().allow('').optional()
    })
  ).optional()
});

const gradeSubmissionSchema = Joi.object({
  decision: Joi.string().valid('completed', 'needs_revision').required().messages({
    'any.required': 'Please mark the submission as completed or needs revision',
    'any.only': 'Decision must be either completed or needs_revision'
  }),
  grade: Joi.number().min(0).optional().allow(null, '').messages({
    'number.min': 'Score cannot be negative'
  }),
  feedback: Joi.string().max(2000).allow('').optional()
});

const assignmentIdParamSchema = Joi.object({
  id: objectId.required().messages({
    'any.required': 'Assignment ID is required'
  })
});

const gradeSubmissionParamsSchema = Joi.object({
  id: objectId.required().messages({
    'any.required': 'Assignment ID is required'
  }),
  submissionId: objectId.required().messages({
    'any.required': 'Submission ID is required'
  })
});

module.exports = {
  createAssignmentSchema,
  updateAssignmentSchema,
  submitAssignmentSchema,
  gradeSubmissionSchema,
  assignmentIdParamSchema,
  gradeSubmissionParamsSchema
};
