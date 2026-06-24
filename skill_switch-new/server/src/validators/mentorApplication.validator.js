/* ═══════════════════════════════════════════
   Mentor Application Validation Schemas
   ═══════════════════════════════════════════ */

const Joi = require('joi');
const { APPLICATION_STATUS, EXPERIENCE_OPTIONS } = require('../models/MentorApplication');

const applyMentorSchema = Joi.object({
  expertise: Joi.string().trim().min(2).max(200).required()
    .messages({
      'any.required': 'Areas of expertise are required',
      'string.empty': 'Areas of expertise are required',
      'string.min': 'Expertise must be at least 2 characters',
      'string.max': 'Expertise cannot exceed 200 characters'
    }),

  experience: Joi.string().valid(...EXPERIENCE_OPTIONS).required()
    .messages({
      'any.required': 'Years of experience is required',
      'any.only': 'Please choose a valid experience option'
    }),

  portfolio: Joi.string().trim().uri().max(500).allow('').default('')
    .messages({
      'string.uri': 'Portfolio must be a valid URL',
      'string.max': 'Portfolio URL cannot exceed 500 characters'
    }),

  motivation: Joi.string().trim().min(10).max(1000).required()
    .messages({
      'any.required': 'Please tell us why you want to mentor',
      'string.empty': 'Please tell us why you want to mentor',
      'string.min': 'Please tell us a little more (at least 10 characters)',
      'string.max': 'Motivation cannot exceed 1000 characters'
    })
});

const reviewApplicationSchema = Joi.object({
  decision: Joi.string().valid(APPLICATION_STATUS.APPROVED, APPLICATION_STATUS.REJECTED).required()
    .messages({
      'any.required': 'A decision is required',
      'any.only': 'Decision must be either approved or rejected'
    }),

  note: Joi.string().trim().max(500).allow('').default('')
    .messages({
      'string.max': 'Review note cannot exceed 500 characters'
    })
});

module.exports = { applyMentorSchema, reviewApplicationSchema };
