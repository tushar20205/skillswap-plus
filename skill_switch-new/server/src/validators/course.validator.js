/* ═══════════════════════════════════════════
   Course Validation Schemas
   ═══════════════════════════════════════════ */

const Joi = require('joi');
const { SKILL_CATEGORIES } = require('../utils/constants');

const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createCourseSchema = Joi.object({
  title: Joi.string().trim().min(3).max(120).required().messages({
    'any.required': 'Title is required',
    'string.min': 'Title must be at least 3 characters'
  }),
  description: Joi.string().trim().min(10).max(3000).required().messages({
    'any.required': 'Description is required',
    'string.min': 'Description must be at least 10 characters'
  }),
  skillCategory: Joi.string().trim().valid(...SKILL_CATEGORIES).required().messages({
    'any.only': `Category must be one of: ${SKILL_CATEGORIES.join(', ')}`,
    'any.required': 'Skill category is required'
  }),
  priceCredits: Joi.number().integer().min(1).max(500).required().messages({
    'number.min': 'Price must be at least 1 credit',
    'any.required': 'Price is required'
  }),
  coverImage: Joi.string().trim().uri().allow('').default(''),
  maxStudents: Joi.number().integer().min(1).max(200).default(20),
  tags: Joi.array().items(Joi.string().trim().min(1).max(30)).max(10).default([]),
  status: Joi.string().valid('draft', 'open').default('open')
});

const updateCourseSchema = Joi.object({
  title: Joi.string().trim().min(3).max(120),
  description: Joi.string().trim().min(10).max(3000),
  skillCategory: Joi.string().trim().valid(...SKILL_CATEGORIES),
  priceCredits: Joi.number().integer().min(1).max(500),
  coverImage: Joi.string().trim().uri().allow(''),
  maxStudents: Joi.number().integer().min(1).max(200),
  tags: Joi.array().items(Joi.string().trim().min(1).max(30)).max(10),
  status: Joi.string().valid('draft', 'open', 'completed', 'cancelled')
}).min(1).messages({ 'object.min': 'Provide at least one field to update' });

const addClassSchema = Joi.object({
  title: Joi.string().trim().min(3).max(100).required().messages({
    'any.required': 'Class title is required'
  }),
  description: Joi.string().trim().max(2000).allow('').default(''),
  date: Joi.date().iso().required().messages({ 'any.required': 'Date is required' }),
  startTime: Joi.string().pattern(timePattern).required().messages({
    'string.pattern.base': 'Start time must be HH:MM (24-hour)',
    'any.required': 'Start time is required'
  }),
  endTime: Joi.string().pattern(timePattern).required().messages({
    'string.pattern.base': 'End time must be HH:MM (24-hour)',
    'any.required': 'End time is required'
  })
});

module.exports = { createCourseSchema, updateCourseSchema, addClassSchema };
