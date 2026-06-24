const multer = require('multer');
const AppError = require('../utils/AppError');

const allowedExtensions = new Set([
  '.pdf', '.txt', '.text', '.doc', '.docx', '.zip', '.png', '.jpg', '.jpeg', '.webp'
]);

const fileFilter = (req, file, cb) => {
  const lastDot = file.originalname.lastIndexOf('.');
  if (lastDot === -1) {
    return cb(new AppError('File must have a valid extension.', 400), false);
  }
  const ext = file.originalname.slice(lastDot).toLowerCase();
  if (allowedExtensions.has(ext)) {
    return cb(null, true);
  }
  return cb(new AppError('Only .pdf, .txt, .doc, .docx, .zip, and common images are allowed.', 400), false);
};

const assignmentUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1
  }
});

module.exports = { assignmentUpload };
