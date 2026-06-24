/* ═══════════════════════════════════════════
   Course Controller (thin — logic in course.service)
   ═══════════════════════════════════════════ */

const courseService = require('../services/course.service');
const catchAsync = require('../utils/catchAsync');

const createCourse = catchAsync(async (req, res) => {
  const course = await courseService.createCourse(req.user._id, req.body);
  res.status(201).json({ status: 'success', message: 'Course created.', data: { course } });
});

const getCourses = catchAsync(async (req, res) => {
  const result = await courseService.getCourses(req.query);
  res.status(200).json({ status: 'success', data: result });
});

const getMyCourses = catchAsync(async (req, res) => {
  const result = await courseService.getMyCourses(req.user._id);
  res.status(200).json({ status: 'success', data: result });
});

const getCourseById = catchAsync(async (req, res) => {
  const course = await courseService.getCourseById(req.params.id, req.user?._id);
  res.status(200).json({ status: 'success', data: { course } });
});

const enroll = catchAsync(async (req, res) => {
  const enrollment = await courseService.enroll(req.params.id, req.user._id);
  res.status(200).json({
    status: 'success',
    message: `Enrolled! ${enrollment.creditsReserved} credits are held in escrow until the course is completed.`,
    data: { enrollment }
  });
});

const addClass = catchAsync(async (req, res) => {
  const session = await courseService.addClass(req.params.id, req.user, req.body);
  res.status(201).json({ status: 'success', message: 'Class scheduled.', data: { session } });
});

const removeClass = catchAsync(async (req, res) => {
  await courseService.removeClass(req.params.id, req.params.classId, req.user);
  res.status(200).json({ status: 'success', message: 'Class removed.' });
});

const completeCourse = catchAsync(async (req, res) => {
  const result = await courseService.completeCourse(req.params.id, req.user);
  res.status(200).json({
    status: 'success',
    message: `Course completed. Escrow released for ${result.completed} learner(s).`
  });
});

const updateCourse = catchAsync(async (req, res) => {
  const course = await courseService.updateCourse(req.params.id, req.user, req.body);
  res.status(200).json({ status: 'success', message: 'Course updated.', data: { course } });
});

const deleteCourse = catchAsync(async (req, res) => {
  const result = await courseService.deleteCourse(req.params.id, req.user);
  res.status(200).json({
    status: 'success',
    message: result.refunded ? `Course deleted. ${result.refunded} learner(s) refunded.` : 'Course deleted.'
  });
});

module.exports = {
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
};
