/* ═══════════════════════════════════════════
   Course Routes
   ═══════════════════════════════════════════ */

const express = require('express');
const router = express.Router();

const {
  createCourse,
  getCourses,
  getMyCourses,
  getCourseById,
  enroll,
  addClass,
  removeClass,
  completeCourse,
  updateCourse,
  deleteCourse
} = require('../controllers/course.controller');

const { protect, restrictTo } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createCourseSchema, updateCourseSchema, addClassSchema } = require('../validators/course.validator');

router.use(protect);

// Literal paths before parameterized ones.
router.get('/mine', getMyCourses);
router.post('/', restrictTo('mentor', 'admin'), validate(createCourseSchema), createCourse);
router.get('/', getCourses);

router.post('/:id/enroll', enroll);
router.post('/:id/classes', validate(addClassSchema), addClass);
router.delete('/:id/classes/:classId', removeClass);
router.patch('/:id/complete', completeCourse);

router.get('/:id', getCourseById);
router.patch('/:id', validate(updateCourseSchema), updateCourse);
router.delete('/:id', deleteCourse);

module.exports = router;
