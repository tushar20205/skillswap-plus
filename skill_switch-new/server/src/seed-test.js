/* ═══════════════════════════════════════════
   Additive Test Seed — 3 accounts + demo data
   Run from server/:  node src/seed-test.js

   SAFE: does NOT wipe the database. It only removes
   and recreates its own test artifacts (the three
   test accounts and the demo session/assignment),
   leaving all real data untouched.
   ═══════════════════════════════════════════ */

require('dotenv').config();

const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const env = require('./config/env');
const User = require('./models/User');
const Session = require('./models/Session');
const Assignment = require('./models/Assignment');
const Notification = require('./models/Notification');

const PASSWORD = 'Test1234';

const ACCOUNTS = {
  user: { name: 'Tina Learner', email: 'user@test.com', role: 'user', credits: 150,
    bio: 'Test learner account. Enrolled in the demo session to try assignments.' },
  admin: { name: 'Adam Admin', email: 'admin@test.com', role: 'admin', credits: 100,
    bio: 'Test platform administrator account.' },
  mentor: { name: 'Mona Mentor', email: 'mentor@test.com', role: 'mentor', credits: 250,
    bio: 'Test mentor account. Hosts the demo session and sets assignments.',
    skillsOffered: [{ name: 'Frontend Development', level: 90 }, { name: 'UI/UX Design', level: 80 }],
    skillsWanted: ['Public Speaking'] }
};

// Build a tiny but valid one-page PDF (correct xref offsets) so the
// "download task sheet" link serves a real, openable file.
function buildDemoPdf() {
  const objects = [];
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>');
  const content = 'BT /F1 20 Tf 72 720 Td (SkillSwap+ Demo Assignment) Tj '
    + '0 -32 Td /F1 12 Tf (Task: Build a responsive navigation bar in HTML and CSS.) Tj '
    + '0 -18 Td (Deliverables: your code, a screenshot, or a short write-up.) Tj '
    + '0 -18 Td (Submit via Upload Proof. Max score: 100 XP.) Tj ET';
  objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((off) => { pdf += `${String(off).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(pdf, 'binary');
}

async function run() {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const emails = Object.values(ACCOUNTS).map((a) => a.email);

    // ── Clean up ONLY prior runs of this script ──
    const old = await User.find({ email: { $in: emails } }).select('_id');
    const oldIds = old.map((u) => u._id);
    if (oldIds.length) {
      await Promise.all([
        Assignment.deleteMany({ mentor: { $in: oldIds } }),
        Session.deleteMany({ host: { $in: oldIds } }),
        Notification.deleteMany({ user: { $in: oldIds } }),
        User.deleteMany({ _id: { $in: oldIds } })
      ]);
      console.log('🧹 Removed previous test artifacts');
    }

    // ── Create the three accounts (password hashed by pre-save hook) ──
    const mentor = await User.create({ ...ACCOUNTS.mentor, password: PASSWORD });
    const learner = await User.create({ ...ACCOUNTS.user, password: PASSWORD });
    const admin = await User.create({ ...ACCOUNTS.admin, password: PASSWORD });
    console.log('👥 Created 3 test accounts');

    // ── Demo session hosted by the mentor, learner enrolled ──
    const now = new Date();
    const sessionDate = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000); // +2 days
    const datePart = sessionDate.toISOString().split('T')[0];

    const session = await Session.create({
      title: 'Demo: Responsive Navbar Workshop',
      description: 'A demo session for testing assignments. The mentor walks through building a responsive navigation bar, then sets a take-home assignment.',
      skillCategory: 'Programming',
      host: mentor._id,
      date: sessionDate,
      scheduledAt: new Date(`${datePart}T15:00:00.000Z`),
      startTime: '15:00',
      endTime: '16:00',
      duration: 60,
      creditsRequired: 5,
      maxParticipants: 5,
      participants: [learner._id], // learner is enrolled so they can submit
      status: 'open',
      tags: ['demo', 'frontend', 'css']
    });
    console.log('📚 Created demo session (mentor hosts, learner enrolled)');

    // ── Write the PDF task sheet to the uploads dir ──
    const uploadDir = path.resolve(env.UPLOAD_DIR);
    fs.mkdirSync(uploadDir, { recursive: true });
    const fileName = `demo-assignment-${Date.now()}.pdf`;
    fs.writeFileSync(path.join(uploadDir, fileName), buildDemoPdf());

    // ── Demo assignment with the PDF attached ──
    const dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // +7 days
    await Assignment.create({
      title: 'Build a Responsive Navbar',
      description: 'Using HTML and CSS, build a navigation bar that collapses into a hamburger menu on mobile. Submit your code, a screenshot, or a short write-up via "Upload Proof".',
      session: session._id,
      mentor: mentor._id,
      dueDate,
      maxScore: 100,
      status: 'published',
      fileUrl: `/uploads/${fileName}`,
      fileName: 'responsive-navbar-task.pdf'
    });
    console.log('📝 Created demo PDF assignment');

    // Notify the learner (mirrors normal publish behaviour)
    await Notification.create({
      user: learner._id,
      type: 'assignment_update',
      message: 'New assignment published for "Demo: Responsive Navbar Workshop": Build a Responsive Navbar',
      icon: 'assignment',
      color: 'orange',
      link: '#/assignments'
    });

    console.log('\n══════════════════════════════════════════');
    console.log('  TEST LOGINS  (password is the same for all)');
    console.log('══════════════════════════════════════════');
    console.log(`  Password : ${PASSWORD}`);
    console.log('  ------------------------------------------');
    console.log(`  USER   → ${ACCOUNTS.user.email}   (role: user)`);
    console.log(`  MENTOR → ${ACCOUNTS.mentor.email} (role: mentor)`);
    console.log(`  ADMIN  → ${ACCOUNTS.admin.email}  (role: admin)`);
    console.log('══════════════════════════════════════════');
    console.log('  Demo session: "Demo: Responsive Navbar Workshop"');
    console.log('  Demo assignment: "Build a Responsive Navbar" (PDF attached)');
    console.log('  The USER is already enrolled, so they can submit.');
    console.log('══════════════════════════════════════════\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Test seed failed:', err);
    process.exit(1);
  }
}

run();
