const { app, request, registerUser, authHeader } = require('../helpers');
const User = require('../../src/models/User');
const Notification = require('../../src/models/Notification');
const { ROLES, NOTIFICATION_TYPE } = require('../../src/utils/constants');

const validPayload = {
  expertise: 'React, Node.js, System Design',
  experience: '3-5 years',
  portfolio: 'https://example.com/portfolio',
  motivation: 'I have mentored juniors for years and love teaching modern web development.'
};

async function makeAdmin() {
  const admin = await registerUser({ name: 'Admin User' });
  await User.findByIdAndUpdate(admin.id, { role: ROLES.ADMIN });
  return admin;
}

describe('mentor applications', () => {
  test('authenticated user can submit an application', async () => {
    const user = await registerUser();
    const res = await request(app)
      .post('/api/mentor-applications')
      .set(authHeader(user.token))
      .send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.data.application).toMatchObject({
      expertise: validPayload.expertise,
      experience: validPayload.experience,
      status: 'pending'
    });
    expect(res.body.data.application.applicant).toBe(user.id);
  });

  test('unauthenticated submission is rejected', async () => {
    const res = await request(app).post('/api/mentor-applications').send(validPayload);
    expect(res.status).toBe(401);
  });

  test('validation rejects missing/short motivation', async () => {
    const user = await registerUser();
    const res = await request(app)
      .post('/api/mentor-applications')
      .set(authHeader(user.token))
      .send({ ...validPayload, motivation: 'no' });
    expect(res.status).toBe(400);
  });

  test('duplicate pending application is blocked', async () => {
    const user = await registerUser();
    await request(app).post('/api/mentor-applications').set(authHeader(user.token)).send(validPayload);
    const dup = await request(app).post('/api/mentor-applications').set(authHeader(user.token)).send(validPayload);
    expect(dup.status).toBe(409);
  });

  test('GET /me returns the latest application or null', async () => {
    const user = await registerUser();
    const before = await request(app).get('/api/mentor-applications/me').set(authHeader(user.token));
    expect(before.status).toBe(200);
    expect(before.body.data.application).toBeNull();

    await request(app).post('/api/mentor-applications').set(authHeader(user.token)).send(validPayload);
    const after = await request(app).get('/api/mentor-applications/me').set(authHeader(user.token));
    expect(after.body.data.application.status).toBe('pending');
  });

  test('non-admin cannot list applications', async () => {
    const user = await registerUser();
    const res = await request(app).get('/api/mentor-applications').set(authHeader(user.token));
    expect(res.status).toBe(403);
  });

  test('admin approves an application, promotes the user, and notifies them', async () => {
    const user = await registerUser();
    const submit = await request(app)
      .post('/api/mentor-applications')
      .set(authHeader(user.token))
      .send(validPayload);
    const appId = submit.body.data.application._id;

    const admin = await makeAdmin();

    const list = await request(app)
      .get('/api/mentor-applications?status=pending')
      .set(authHeader(admin.token));
    expect(list.status).toBe(200);
    expect(list.body.data.applications.length).toBeGreaterThanOrEqual(1);

    const review = await request(app)
      .patch(`/api/mentor-applications/${appId}`)
      .set(authHeader(admin.token))
      .send({ decision: 'approved', note: 'Great background!' });
    expect(review.status).toBe(200);
    expect(review.body.data.application.status).toBe('approved');

    const promoted = await User.findById(user.id);
    expect(promoted.role).toBe(ROLES.MENTOR);

    const notif = await Notification.findOne({
      user: user.id,
      type: NOTIFICATION_TYPE.MENTOR_APPLICATION_UPDATE
    });
    expect(notif).not.toBeNull();

    // Re-reviewing an already-decided application fails.
    const again = await request(app)
      .patch(`/api/mentor-applications/${appId}`)
      .set(authHeader(admin.token))
      .send({ decision: 'rejected' });
    expect(again.status).toBe(400);
  });

  test('admin can reject an application without promoting the user', async () => {
    const user = await registerUser();
    const submit = await request(app)
      .post('/api/mentor-applications')
      .set(authHeader(user.token))
      .send(validPayload);
    const appId = submit.body.data.application._id;

    const admin = await makeAdmin();
    const review = await request(app)
      .patch(`/api/mentor-applications/${appId}`)
      .set(authHeader(admin.token))
      .send({ decision: 'rejected', note: 'Need more experience.' });
    expect(review.status).toBe(200);
    expect(review.body.data.application.status).toBe('rejected');

    const stillUser = await User.findById(user.id);
    expect(stillUser.role).toBe(ROLES.USER);

    // Rejected applicant can submit a fresh application.
    const reapply = await request(app)
      .post('/api/mentor-applications')
      .set(authHeader(user.token))
      .send(validPayload);
    expect(reapply.status).toBe(201);
  });
});
