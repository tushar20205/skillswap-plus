/* ═══════════════════════════════════════════
   Faculty Demo Seed
   Run from server/:  node src/seed-demo.js

   Creates 4 named accounts with rich, realistic data:
   - Aarav Sharma   (learner)
   - Priya Iyer     (mentor)
   - Vikram Joshi   (mentor candidate, mid-audition)
   - Rohan Kapoor   (admin)

   ADDITIVE: removes only its own prior artifacts; leaves
   real users / sessions / courses untouched.
   ═══════════════════════════════════════════ */

require('dotenv').config();

const mongoose = require('mongoose');
const env = require('./config/env');

const User = require('./models/User');
const Session = require('./models/Session');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');
const Assignment = require('./models/Assignment');
const Notification = require('./models/Notification');
const Transaction = require('./models/Transaction');
const MentorApplication = require('./models/MentorApplication');
const MentorFeedback = require('./models/MentorFeedback');
const CommunityPost = require('./models/CommunityPost');
const { generateMeetingUrl } = require('./utils/meeting');

const PASSWORD = 'demo1234';

// Clean brutalist-friendly initials avatars via ui-avatars.com (no cartoon faces).
function avatar(name, bg = 'B84915', color = 'fff') {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${bg}&color=${color}&bold=true&size=256&font-size=0.4`;
}

const ACCOUNTS = {
  learner: {
    name: 'Aarav Sharma',
    email: 'aarav@skillswap.demo',
    role: 'user',
    credits: 180,
    bio: 'Engineering student exploring product design and frontend. Loves learning by building real things.',
    skillsWanted: ['React', 'Figma', 'Design', 'Watercolor'],
    profilePicture: avatar('Aarav Sharma', '1a1108', 'f1e5cc')
  },
  mentor: {
    name: 'Priya Iyer',
    email: 'priya@skillswap.demo',
    role: 'mentor',
    credits: 420,
    bio: 'Senior product designer · 8 years shipping consumer apps. Teaching is how I learn twice.',
    skillsOffered: [
      { name: 'Product Design', level: 95 },
      { name: 'Figma', level: 92 },
      { name: 'Design Systems', level: 88 }
    ],
    skillsWanted: ['Public Speaking'],
    rating: 4.7,
    ratingCount: 18,
    stats: { sessionsTaught: 14, sessionsAttended: 2, creditsEarned: 1180, communityPosts: 6 },
    profilePicture: avatar('Priya Iyer', 'B84915', 'fff')
  },
  candidate: {
    name: 'Vikram Joshi',
    email: 'vikram@skillswap.demo',
    role: 'mentor_candidate',
    credits: 220,
    bio: 'Data scientist switching careers into teaching. Currently auditioning to mentor on SkillSwap+.',
    skillsOffered: [
      { name: 'Python for Data Analysis', level: 90 },
      { name: 'SQL', level: 85 }
    ],
    skillsWanted: [],
    profilePicture: avatar('Vikram Joshi', 'FFB627', '1a1108')
  },
  admin: {
    name: 'Rohan Kapoor',
    email: 'rohan@skillswap.demo',
    role: 'admin',
    credits: 999999, // Admin has effectively unlimited — wallet is hidden client-side.
    bio: 'SkillSwap+ platform admin. Keeps the mentor network healthy and the credit economy fair.',
    profilePicture: avatar('Rohan Kapoor', '2d2520', 'f1e5cc')
  }
};

// Additional supporting learners so the marketplace + courses look lived-in.
const SUPPORTING_LEARNERS = [
  { name: 'Ananya Reddy',  email: 'ananya@skillswap.demo'  },
  { name: 'Meera Patel',   email: 'meera@skillswap.demo'   },
  { name: 'Arjun Singh',   email: 'arjun@skillswap.demo'   },
  { name: 'Ishaan Verma',  email: 'ishaan@skillswap.demo'  },
  { name: 'Diya Krishnan', email: 'diya@skillswap.demo'    },
  { name: 'Kabir Mehta',   email: 'kabir@skillswap.demo'   }
];

// Extra verified mentors with real courses — fills the marketplace + Mentor
// Highlights with genuine data (sorted by rating alongside Priya).
const EXTRA_MENTORS = [
  {
    name: 'Rohit Nair',
    email: 'rohit@skillswap.demo',
    credits: 380,
    bio: 'Full-stack engineer · 7 years building web apps at scale. I teach React the way I wish I\'d learned it — by shipping.',
    skillsOffered: [
      { name: 'React', level: 94 },
      { name: 'Node.js', level: 90 },
      { name: 'System Design', level: 85 }
    ],
    rating: 4.8,
    ratingCount: 22,
    sessionsTaught: 19,
    creditsEarned: 920,
    avatarBg: '1f6f5c',
    avatarColor: 'fff',
    courses: [
      {
        title: 'React from Fundamentals to Hooks',
        description: 'Go from "what is JSX" to confidently shipping hook-based components. 3 hands-on classes — build a real app as we go, no copy-paste.',
        skillCategory: 'Programming',
        priceCredits: 30,
        maxStudents: 20,
        tags: ['react', 'javascript', 'frontend'],
        enrollSlice: [0, 3],
        classes: [
          { title: 'Class 1: JSX & Components',  daysOut: -5, time: '19:00' },
          { title: 'Class 2: State & Props',     daysOut: 3,  time: '19:00' },
          { title: 'Class 3: Hooks Deep Dive',   daysOut: 9,  time: '19:00' }
        ]
      }
    ]
  },
  {
    name: 'Sneha Gupta',
    email: 'sneha@skillswap.demo',
    credits: 300,
    bio: 'Growth marketer · scaled two startups from zero. I teach marketing that respects your users and your budget.',
    skillsOffered: [
      { name: 'Digital Marketing', level: 92 },
      { name: 'SEO', level: 88 },
      { name: 'Content Strategy', level: 85 }
    ],
    rating: 4.6,
    ratingCount: 16,
    sessionsTaught: 12,
    creditsEarned: 640,
    avatarBg: '6b4423',
    avatarColor: 'fff',
    courses: [
      {
        title: 'Growth Marketing Playbook',
        description: 'The repeatable system behind real startup growth — positioning, an SEO content engine, and paid acquisition basics. 3 classes, real templates.',
        skillCategory: 'Marketing',
        priceCredits: 28,
        maxStudents: 20,
        tags: ['marketing', 'seo', 'growth'],
        enrollSlice: [3, 6],
        classes: [
          { title: 'Class 1: Positioning & ICP',        daysOut: -4, time: '17:00' },
          { title: 'Class 2: SEO & Content Engine',     daysOut: 5,  time: '17:00' },
          { title: 'Class 3: Paid Acquisition Basics',  daysOut: 11, time: '17:00' }
        ]
      }
    ]
  }
];

const DEMO_EMAILS = [
  ...Object.values(ACCOUNTS).map((a) => a.email),
  ...SUPPORTING_LEARNERS.map((l) => l.email),
  ...EXTRA_MENTORS.map((m) => m.email)
];

// Helper: date offset from now.
const days = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

function timeISO(date, time) {
  const datePart = date.toISOString().split('T')[0];
  return new Date(`${datePart}T${time}:00.000Z`);
}

async function run() {
  await mongoose.connect(env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // ── Clean only our own prior artifacts ──
  const oldUsers = await User.find({ email: { $in: DEMO_EMAILS } }).select('_id');
  const oldIds = oldUsers.map((u) => u._id);
  if (oldIds.length) {
    const oldCourses = await Course.find({ mentor: { $in: oldIds } }).select('_id');
    const oldCourseIds = oldCourses.map((c) => c._id);
    await Promise.all([
      MentorFeedback.deleteMany({ $or: [{ candidate: { $in: oldIds } }, { learner: { $in: oldIds } }] }),
      MentorApplication.deleteMany({ applicant: { $in: oldIds } }),
      Enrollment.deleteMany({ $or: [{ learner: { $in: oldIds } }, { mentor: { $in: oldIds } }, { course: { $in: oldCourseIds } }] }),
      Assignment.deleteMany({ host: { $in: oldIds } }),
      Session.deleteMany({ host: { $in: oldIds } }),
      Course.deleteMany({ _id: { $in: oldCourseIds } }),
      Notification.deleteMany({ user: { $in: oldIds } }),
      Transaction.deleteMany({ user: { $in: oldIds } }),
      CommunityPost.deleteMany({ author: { $in: oldIds } }),
      User.deleteMany({ _id: { $in: oldIds } })
    ]);
    console.log('Removed previous demo artifacts');
  }

  // ── Create the 4 named accounts ──
  const [aarav, priya, vikram, rohan] = await Promise.all([
    User.create({ ...ACCOUNTS.learner,   password: PASSWORD }),
    User.create({ ...ACCOUNTS.mentor,    password: PASSWORD }),
    User.create({ ...ACCOUNTS.candidate, password: PASSWORD }),
    User.create({ ...ACCOUNTS.admin,     password: PASSWORD })
  ]);
  console.log('Created 4 named accounts');

  // ── Supporting learners ──
  const supportingDocs = await Promise.all(SUPPORTING_LEARNERS.map((l) =>
    User.create({
      name: l.name,
      email: l.email,
      password: PASSWORD,
      role: 'user',
      credits: 160 + Math.floor(Math.random() * 80),
      profilePicture: avatar(l.name, 'f1e5cc', '1a1108')
    })
  ));
  console.log(`Created ${supportingDocs.length} supporting learners`);

  const allLearners = [aarav, ...supportingDocs];

  // ═══════════════════════════════════════════════════════
  // PRIYA'S COURSES (with classes + enrollments + assignments)
  // ═══════════════════════════════════════════════════════

  const courseDefs = [
    {
      title: 'Design Systems from Scratch',
      description: 'Build a production-grade design system in Figma. 4 classes covering tokens, components, documentation, and team handoff. By the end you\'ll have a reusable kit you can ship.',
      skillCategory: 'Design',
      priceCredits: 35,
      maxStudents: 20,
      classes: [
        { title: 'Class 1: Tokens & Foundations', daysOut: -7,  time: '18:00' },
        { title: 'Class 2: Atomic Components',    daysOut: -3,  time: '18:00' },
        { title: 'Class 3: Documentation',         daysOut: 2,   time: '18:00' },
        { title: 'Class 4: Team Handoff',          daysOut: 6,   time: '18:00' }
      ]
    },
    {
      title: 'Figma for Engineers',
      description: 'Stop fighting designers. Learn how to read Figma like a developer — components, variants, auto-layout, dev mode. 3 classes, no fluff.',
      skillCategory: 'Design',
      priceCredits: 25,
      maxStudents: 15,
      classes: [
        { title: 'Class 1: Anatomy of a Figma File',   daysOut: 4, time: '20:00' },
        { title: 'Class 2: Auto-Layout for Devs',       daysOut: 8, time: '20:00' },
        { title: 'Class 3: Dev Mode & Hand-off',        daysOut: 12, time: '20:00' }
      ]
    }
  ];

  const priyaCourses = [];
  const priyaFirstClassSessions = []; // First class of each course, used as the assignment target.
  for (const def of courseDefs) {
    const course = await Course.create({
      title: def.title,
      description: def.description,
      skillCategory: def.skillCategory,
      mentor: priya._id,
      priceCredits: def.priceCredits,
      maxStudents: def.maxStudents,
      status: 'open',
      tags: ['design', 'figma']
    });

    let firstSession = null;
    for (const cls of def.classes) {
      const date = days(cls.daysOut);
      const session = await Session.create({
        title: cls.title,
        description: `Class for "${def.title}". Free to attend for enrolled students.`,
        skillCategory: def.skillCategory,
        host: priya._id,
        course: course._id,
        date,
        scheduledAt: timeISO(date, cls.time),
        startTime: cls.time,
        endTime: `${String(Number(cls.time.split(':')[0]) + 1).padStart(2, '0')}:00`,
        duration: 60,
        creditsRequired: 1,
        maxParticipants: def.maxStudents,
        isFree: true,
        status: cls.daysOut < 0 ? 'completed' : 'open',
        meetingUrl: generateMeetingUrl(`class-${course._id}`)
      });
      if (!firstSession) firstSession = session;
    }

    priyaCourses.push(course);
    priyaFirstClassSessions.push(firstSession);
  }
  console.log(`Created ${priyaCourses.length} Priya courses with classes`);

  // ── Enroll learners in Priya's courses (with escrow) ──
  // Course 0 ("Design Systems"): 5 students including Aarav
  // Course 1 ("Figma for Engineers"): 3 students
  const enrollAarav = await Enrollment.create({
    course: priyaCourses[0]._id,
    learner: aarav._id,
    mentor: priya._id,
    creditsReserved: priyaCourses[0].priceCredits,
    status: 'active'
  });
  // Deduct Aarav's credits + ledger entry to match escrow.
  await User.findByIdAndUpdate(aarav._id, { $inc: { credits: -priyaCourses[0].priceCredits } });
  await Transaction.create({
    user: aarav._id,
    type: 'spend',
    amount: priyaCourses[0].priceCredits,
    balance: aarav.credits - priyaCourses[0].priceCredits,
    description: `Enrolled in "${priyaCourses[0].title}"`
  });

  const enrolleesCourse0 = supportingDocs.slice(0, 4);
  for (const learner of enrolleesCourse0) {
    await Enrollment.create({
      course: priyaCourses[0]._id,
      learner: learner._id,
      mentor: priya._id,
      creditsReserved: priyaCourses[0].priceCredits,
      status: 'active'
    });
    await User.findByIdAndUpdate(learner._id, { $inc: { credits: -priyaCourses[0].priceCredits } });
  }

  const enrolleesCourse1 = supportingDocs.slice(2, 5);
  for (const learner of enrolleesCourse1) {
    await Enrollment.create({
      course: priyaCourses[1]._id,
      learner: learner._id,
      mentor: priya._id,
      creditsReserved: priyaCourses[1].priceCredits,
      status: 'active'
    });
    await User.findByIdAndUpdate(learner._id, { $inc: { credits: -priyaCourses[1].priceCredits } });
  }
  console.log('Enrolled learners in Priya\'s courses (escrow held)');

  // Add enrolled learners as participants of the first class session so their
  // course assignments show up in their learner (My Learning) view.
  await Session.findByIdAndUpdate(priyaFirstClassSessions[0]._id, {
    $addToSet: { participants: { $each: [aarav._id, ...enrolleesCourse0.map((u) => u._id)] } }
  });

  // Simulate Priya having already completed one PAST course with a different cohort.
  // We fake the lifetime earnings by creating a "completed" enrollment + earn transaction.
  await Transaction.create({
    user: priya._id,
    type: 'earn',
    amount: 240,
    balance: priya.credits,
    description: 'Course "Intro to Product Design" completed (8 learners @ 30 cr each, escrow released)'
  });
  await Transaction.create({
    user: priya._id,
    type: 'earn',
    amount: 120,
    balance: priya.credits - 120,
    description: 'Course "Figma Fundamentals" completed (4 learners @ 30 cr each)'
  });
  await User.findByIdAndUpdate(priya._id, { $set: { 'stats.creditsEarned': 1180 } });

  // ═══════════════════════════════════════════════════════
  // ADDITIONAL MENTORS + COURSES (real data → fills Mentor Highlights)
  // ═══════════════════════════════════════════════════════

  for (const m of EXTRA_MENTORS) {
    const mentorDoc = await User.create({
      name: m.name,
      email: m.email,
      password: PASSWORD,
      role: 'mentor',
      credits: m.credits,
      bio: m.bio,
      skillsOffered: m.skillsOffered,
      skillsWanted: m.skillsWanted || [],
      rating: m.rating,
      ratingCount: m.ratingCount,
      stats: { sessionsTaught: m.sessionsTaught, sessionsAttended: 0, creditsEarned: m.creditsEarned, communityPosts: 0 },
      profilePicture: avatar(m.name, m.avatarBg, m.avatarColor)
    });

    for (const def of m.courses) {
      const course = await Course.create({
        title: def.title,
        description: def.description,
        skillCategory: def.skillCategory,
        mentor: mentorDoc._id,
        priceCredits: def.priceCredits,
        maxStudents: def.maxStudents,
        status: 'open',
        tags: def.tags
      });

      for (const cls of def.classes) {
        const date = days(cls.daysOut);
        await Session.create({
          title: cls.title,
          description: `Class for "${def.title}". Free to attend for enrolled students.`,
          skillCategory: def.skillCategory,
          host: mentorDoc._id,
          course: course._id,
          date,
          scheduledAt: timeISO(date, cls.time),
          startTime: cls.time,
          endTime: `${String(Number(cls.time.split(':')[0]) + 1).padStart(2, '0')}:00`,
          duration: 60,
          creditsRequired: 1,
          maxParticipants: def.maxStudents,
          isFree: true,
          status: cls.daysOut < 0 ? 'completed' : 'open',
          meetingUrl: generateMeetingUrl(`class-${course._id}`)
        });
      }

      // Enrol a few supporting learners so the course looks lived-in (escrow held).
      const [s, e] = def.enrollSlice || [0, 3];
      for (const learner of supportingDocs.slice(s, e)) {
        await Enrollment.create({
          course: course._id,
          learner: learner._id,
          mentor: mentorDoc._id,
          creditsReserved: course.priceCredits,
          status: 'active'
        });
        await User.findByIdAndUpdate(learner._id, { $inc: { credits: -course.priceCredits } });
      }
    }

    // Lifetime earnings ledger entry for a believable mentor profile.
    if (m.creditsEarned) {
      await Transaction.create({
        user: mentorDoc._id,
        type: 'earn',
        amount: m.creditsEarned,
        balance: mentorDoc.credits,
        description: 'Lifetime teaching earnings (prior completed courses)'
      });
    }
  }
  console.log(`Created ${EXTRA_MENTORS.length} additional mentors with courses`);

  // ═══════════════════════════════════════════════════════
  // ASSIGNMENTS for Priya's first course
  // ═══════════════════════════════════════════════════════

  await Assignment.create({
    title: 'Build your token foundation',
    description: 'Set up a Figma file with color, spacing, and typography tokens. Submit a screenshot of your token sheet.',
    mentor: priya._id,
    session: priyaFirstClassSessions[0]._id,
    dueDate: days(3),
    maxScore: 100,
    status: 'published',
    submissions: [
      // Aarav (the demo learner) has been graded with feedback he can see.
      { student: aarav._id,               content: 'My token sheet — color, spacing & type scales: https://figma.com/file/aarav-tokens', grade: 92, feedback: 'Great token structure — purpose-based naming is spot on. Group your spacing tokens by scale next time.', status: 'graded', submittedAt: days(-2) },
      // Some already submitted (waiting for review), one graded.
      { student: enrolleesCourse0[0]._id, content: 'My token sheet: https://figma.com/file/example-1',                                 status: 'submitted', submittedAt: days(-1) },
      { student: enrolleesCourse0[1]._id, content: 'Tokens organised by purpose: https://figma.com/file/example-2',                    status: 'submitted', submittedAt: days(-1) },
      { student: enrolleesCourse0[2]._id, content: 'Final token sheet: https://figma.com/file/example-3', grade: 90, feedback: 'Clean token naming. Watch your spacing scale.', status: 'graded', submittedAt: days(-3) }
    ]
  });

  await Assignment.create({
    title: 'Design 3 atomic components',
    description: 'Using your tokens, design Button, Input, and Card. Submit your Figma file.',
    mentor: priya._id,
    session: priyaFirstClassSessions[0]._id,
    dueDate: days(10),
    maxScore: 100,
    status: 'published',
    submissions: [
      // Aarav has submitted — awaiting Priya's review (shows in the review queue).
      { student: aarav._id,               content: 'Button, Input & Card built from my tokens: https://figma.com/file/aarav-components', status: 'submitted', submittedAt: days(-1) },
      { student: enrolleesCourse0[0]._id, content: 'My 3 atomic components: https://figma.com/file/example-comp',                          status: 'submitted', submittedAt: days(0)  }
    ]
  });
  console.log('Created 2 assignments with mixed submission states');

  // ═══════════════════════════════════════════════════════
  // VIKRAM (CANDIDATE) — application + audition session + partial feedback
  // ═══════════════════════════════════════════════════════

  const vikramApp = await MentorApplication.create({
    applicant: vikram._id,
    expertise: 'Python for Data Analysis, SQL',
    experience: '5-10 years',
    portfolio: 'https://linkedin.com/in/vikramjoshi-demo',
    motivation: 'Six years at an analytics firm. I love that moment when a junior sees their first query return clean rows. Want to bring that joy to more people.',
    status: 'approved',
    reviewedBy: rohan._id,
    reviewedAt: days(-2),
    reviewNote: 'Strong portfolio. Approved for audition.'
  });

  // Vikram's audition session — 2 days out
  const auditionDate = days(2);
  const auditionSession = await Session.create({
    title: `Audition: Python for Data Analysis with Vikram`,
    description: `Free 30-minute audition session by Vikram Joshi. Attend, learn, and rate the session to help promote this mentor candidate.`,
    skillCategory: 'Data Science',
    host: vikram._id,
    date: auditionDate,
    scheduledAt: timeISO(auditionDate, '10:00'),
    startTime: '10:00',
    endTime: '10:30',
    duration: 30,
    creditsRequired: 1,
    maxParticipants: 10,
    isDemo: true,
    isFree: true,
    auditionFor: vikram._id,
    participants: [aarav._id, ...supportingDocs.slice(0, 3).map((u) => u._id)],
    status: 'open'
  });
  auditionSession.meetingUrl = generateMeetingUrl(`audition-${auditionSession._id}`);
  await auditionSession.save();
  console.log('Created Vikram\'s audition session with 4 attendees');

  // Two early feedbacks (avg 4.5 — needs 1 more 4.0+ to auto-promote)
  await MentorFeedback.create({
    candidate: vikram._id,
    learner: supportingDocs[0]._id,
    session: auditionSession._id,
    rating: 5,
    comments: 'Clear explanations and great pace. Walked through a real notebook end to end.'
  });
  await MentorFeedback.create({
    candidate: vikram._id,
    learner: supportingDocs[1]._id,
    session: auditionSession._id,
    rating: 4,
    comments: 'Decent session overall. Pacing felt a little slow in places.'
  });
  console.log('Added 2 early feedback ratings for Vikram (avg 4.5, needs 1 more to auto-promote)');

  // ═══════════════════════════════════════════════════════
  // PENDING mentor applications for Rohan to review
  // ═══════════════════════════════════════════════════════

  await MentorApplication.create({
    applicant: supportingDocs[5]._id,  // Kabir
    expertise: 'Music Production, Logic Pro',
    experience: '3-5 years',
    portfolio: 'https://soundcloud.com/kabir-demo',
    motivation: 'I produce electronic music as a hobby that paid off. Want to teach beginners the fundamentals — DAWs, mixing, sound design.',
    status: 'pending'
  });
  await MentorApplication.create({
    applicant: supportingDocs[4]._id,  // Diya
    expertise: 'Public Speaking, Presentation Design',
    experience: '5-10 years',
    portfolio: 'https://linkedin.com/in/diya-demo',
    motivation: 'Coached 200+ engineers through technical talks at a previous company. Now I want to do it on my own terms.',
    status: 'pending'
  });
  console.log('Created 2 pending applications for admin review');

  // ═══════════════════════════════════════════════════════
  // LIVE SESSIONS for the demo day — joinable 08:00–18:00.
  // One free walkthrough + two cheap paid single sessions so the
  // paid-join + escrow flow can be shown live to the examiner.
  // ═══════════════════════════════════════════════════════

  const demoDay = days(1); // tomorrow / assessment day — open all day

  // Free walkthrough — anyone can join, no credits.
  await Session.create({
    title: 'Free Demo: How SkillSwap+ Works',
    description: 'A free walkthrough hosted by Rohan. Tour the credit economy, mentor flow, and how to get the most from your first month. Join anytime today.',
    skillCategory: 'Other',
    host: rohan._id,
    date: demoDay,
    scheduledAt: timeISO(demoDay, '08:00'),
    startTime: '08:00',
    endTime: '18:00',
    duration: 480,
    creditsRequired: 1,
    maxParticipants: 20,
    isDemo: true,
    isFree: true,
    participants: [aarav._id],
    status: 'open',
    meetingUrl: 'https://meet.jit.si/skillswap-demo-walkthrough'
  });

  // Two cheap PAID single sessions (escrow demo) — joinable all day.
  const singleSessions = [
    { title: 'Single Session: 1:1 Figma Portfolio Review', desc: 'A focused one-to-one review of your design portfolio with Priya. Bring your work — leave with an action list.', cat: 'Design', cr: 5 },
    { title: 'Single Session: Design Systems Q&A', desc: 'Ask anything about tokens, components and team hand-off. A live single-session clinic with Priya.', cat: 'Design', cr: 8 }
  ];
  for (const ss of singleSessions) {
    const sid = new mongoose.Types.ObjectId();
    await Session.create({
      _id: sid,
      title: ss.title,
      description: ss.desc,
      skillCategory: ss.cat,
      host: priya._id,
      date: demoDay,
      scheduledAt: timeISO(demoDay, '08:00'),
      startTime: '08:00',
      endTime: '18:00',
      duration: 480,
      creditsRequired: ss.cr,
      maxParticipants: 5,
      isDemo: false,
      isFree: false,
      participants: [],
      status: 'open',
      meetingUrl: generateMeetingUrl(`single-${sid}`)
    });
  }
  console.log('Created 1 free walkthrough + 2 paid single sessions (live 08:00–18:00 on demo day)');

  // ═══════════════════════════════════════════════════════
  // COMMUNITY POSTS — make the leaderboard alive
  // ═══════════════════════════════════════════════════════

  const posts = [
    { author: priya._id,            title: 'Three Figma shortcuts that changed how I work',          body: 'After 8 years in Figma I still find shortcuts I wish I knew sooner. My top 3: Cmd+/ for the action bar, Option+drag to clone, and Shift+A to wrap in auto-layout. What\'s yours?', category: 'UI/UX Craft',         upvoteCount: 24 },
    { author: priya._id,            title: 'Token naming is design system 101 — get this right',     body: 'Don\'t name tokens by color (e.g. "blue-500"). Name them by purpose ("color-primary"). Future you will thank present you when the brand redesign hits.',                            category: 'UI/UX Craft',         upvoteCount: 18 },
    { author: aarav._id,            title: 'Just enrolled in my first course here — any tips?',      body: 'Hi all! Engineering student, just discovered SkillSwap+. Enrolled in Priya\'s Design Systems course. Any tips for getting the most from each class?',                              category: 'General Discussion',  upvoteCount: 12 },
    { author: supportingDocs[0]._id, title: 'How I prep for an audition session as a mentor',         body: 'I\'m hosting my mentor audition next week. My plan: pick ONE concept, build a single notebook, walk through it, end with one exercise. Less is more.',                             category: 'Career',              upvoteCount: 9 },
    { author: vikram._id,           title: 'What my first audition session taught me',                body: 'Tomorrow is my audition. Spent the weekend prepping. Realized: I cared more about teaching the *thinking* than the syntax. That\'s the talk I\'m giving.',                        category: 'Career',              upvoteCount: 15 },
    { author: supportingDocs[1]._id, title: 'Watercolor course recommendations?',                     body: 'Looking for a watercolor mentor on the platform. Have searched the marketplace — any names I should look out for?',                                                                category: 'Other',               upvoteCount: 4 }
  ];
  for (const post of posts) {
    await CommunityPost.create({
      author: post.author,
      title: post.title,
      body: post.body,
      category: post.category,
      upvoteCount: post.upvoteCount
    });
  }
  console.log(`Created ${posts.length} community posts with upvotes`);

  // ═══════════════════════════════════════════════════════
  // NOTIFICATIONS for each named user (so the bell isn't empty)
  // ═══════════════════════════════════════════════════════

  await Notification.create({
    user: aarav._id,
    type: 'assignment_update',
    message: 'New assignment in "Design Systems from Scratch": Build your token foundation',
    icon: 'assignment',
    color: 'orange',
    link: '#/assignments'
  });
  await Notification.create({
    user: aarav._id,
    type: 'session',
    message: `Reminder: "Free Demo: How SkillSwap+ Works" starts tomorrow`,
    icon: 'event',
    color: 'blue',
    link: '#/session'
  });
  await Notification.create({
    user: priya._id,
    type: 'session',
    message: '2 new submissions await review in "Build your token foundation"',
    icon: 'grading',
    color: 'orange',
    link: '#/assignments'
  });
  await Notification.create({
    user: vikram._id,
    type: 'mentor_application_update',
    message: 'Your application is approved! A free audition session has been scheduled for you. Teach well!',
    icon: 'verified',
    color: 'emerald',
    link: '#/dashboard'
  });
  await Notification.create({
    user: rohan._id,
    type: 'system',
    message: '2 mentor applications are waiting for review.',
    icon: 'how_to_reg',
    color: 'amber',
    link: '#/admin'
  });

  console.log('\n══════════════════════════════════════════════');
  console.log('  FACULTY DEMO ACCOUNTS  (password: demo1234)');
  console.log('══════════════════════════════════════════════');
  console.log(`  LEARNER    →  ${ACCOUNTS.learner.email}`);
  console.log(`  MENTOR     →  ${ACCOUNTS.mentor.email}`);
  console.log(`  CANDIDATE  →  ${ACCOUNTS.candidate.email}`);
  console.log(`  ADMIN      →  ${ACCOUNTS.admin.email}`);
  console.log('══════════════════════════════════════════════');
  console.log('  Aarav   → enrolled in Design Systems course, has assignment due, in community');
  console.log('  Priya   → 2 active courses, 9+ learners, 1180 lifetime credits, pending submissions');
  console.log('  Vikram  → mid-audition, 2 of 3 ratings (avg 4.5), 1 more to auto-promote');
  console.log('  Rohan   → 2 pending applications, full platform insights');
  console.log('  + Rohit Nair (React, 4.8★) & Sneha Gupta (Marketing, 4.6★) — extra mentors w/ courses');
  console.log('══════════════════════════════════════════════\n');

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
