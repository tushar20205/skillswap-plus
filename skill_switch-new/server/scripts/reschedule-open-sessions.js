/* One-off maintenance: move every OPEN, standalone (non-course) session that
   is dated in the past onto the demo day, so nothing shows as "over" and all
   are joinable during the assessment. Keeps each session's start time.
   Run from server/:  node scripts/reschedule-open-sessions.js               */

require('dotenv').config();
const mongoose = require('mongoose');
const env = require('../src/config/env');
const Session = require('../src/models/Session');

const demoDay = new Date(Date.now() + 24 * 60 * 60 * 1000); // tomorrow = assessment day
// Anything dated before the START of the demo day should move onto it.
const demoDayStart = new Date(); demoDayStart.setHours(0, 0, 0, 0); demoDayStart.setDate(demoDayStart.getDate() + 1);

function timeISO(date, time) {
  const datePart = date.toISOString().split('T')[0];
  return new Date(`${datePart}T${(time || '09:00')}:00.000Z`);
}

(async () => {
  await mongoose.connect(env.MONGODB_URI);
  console.log('Connected. Rescheduling open standalone sessions dated before today…');

  const sessions = await Session.find({
    status: 'open',
    $or: [{ course: { $exists: false } }, { course: null }]
  }).select('_id title date startTime endTime');

  let moved = 0;
  for (const s of sessions) {
    if (new Date(s.date) >= demoDayStart) continue; // already on/after the demo day — leave it
    await Session.updateOne(
      { _id: s._id },
      { $set: { date: demoDay, scheduledAt: timeISO(demoDay, s.startTime) } }
    );
    moved++;
    console.log(`  → ${s.title}  (${s.startTime}-${s.endTime})`);
  }

  console.log(`\nRescheduled ${moved} session(s) to ${demoDay.toISOString().split('T')[0]}.`);
  await mongoose.disconnect();
})().catch((e) => { console.error('Failed:', e.message); process.exit(1); });
