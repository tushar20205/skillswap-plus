/* ═══════════════════════════════════════════
   Database Seed Script
   Run: npm run seed
   ═══════════════════════════════════════════ */

require('dotenv').config();

const mongoose = require('mongoose');
const env = require('./config/env');
const User = require('./models/User');
const Session = require('./models/Session');
const Transaction = require('./models/Transaction');
const Review = require('./models/Review');
const Notification = require('./models/Notification');
const CommunityPost = require('./models/CommunityPost');
const Comment = require('./models/Comment');
const Vote = require('./models/Vote');
const Assignment = require('./models/Assignment');

const seedDB = async () => {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log('✅ Connected to MongoDB for seeding');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Session.deleteMany({}),
      Transaction.deleteMany({}),
      Review.deleteMany({}),
      Notification.deleteMany({}),
      CommunityPost.deleteMany({}),
      Comment.deleteMany({}),
      Vote.deleteMany({}),
      Assignment.deleteMany({})
    ]);
    console.log('🗑️  Cleared existing data');

    // Plaintext password — the User model's pre('save') hook hashes it once on create.
    // (Do NOT pre-hash here, or User.create's save middleware double-hashes it.)
    const seedPassword = 'password123';

    // Create users
    const users = await User.create([
      {
        name: 'Alex Rivera',
        email: 'alex@skillswap.plus',
        password: seedPassword,
        bio: 'Full-stack developer with a passion for teaching React and UI design.',
        skillsOffered: [
          { name: 'React', level: 90 },
          { name: 'UI/UX Design', level: 85 },
          { name: 'TypeScript', level: 80 }
        ],
        skillsWanted: ['Machine Learning', 'Rust', 'Public Speaking'],
        credits: 250,
        rating: 4.8,
        ratingCount: 12,
        role: 'mentor'
      },
      {
        name: 'Sarah Chen',
        email: 'sarah@skillswap.plus',
        password: seedPassword,
        bio: 'AI researcher and Python enthusiast. Love breaking down complex topics.',
        skillsOffered: [
          { name: 'Python', level: 95 },
          { name: 'Machine Learning', level: 88 },
          { name: 'Data Science', level: 82 }
        ],
        skillsWanted: ['React', 'UI/UX Design', 'Public Speaking'],
        credits: 180,
        rating: 4.9,
        ratingCount: 18,
        role: 'mentor'
      },
      {
        name: 'Marcus Thorne',
        email: 'marcus@skillswap.plus',
        password: seedPassword,
        bio: 'Performance-obsessed frontend engineer. Let me help you ship faster apps.',
        skillsOffered: [
          { name: 'React', level: 92 },
          { name: 'JavaScript', level: 88 },
          { name: 'Performance Optimization', level: 90 }
        ],
        skillsWanted: ['Python', 'Docker', 'Kubernetes'],
        credits: 120,
        rating: 4.6,
        ratingCount: 8
      },
      {
        name: 'Priya Sharma',
        email: 'priya@skillswap.plus',
        password: seedPassword,
        bio: 'UX designer turned public speaking coach. Communication is key!',
        skillsOffered: [
          { name: 'Public Speaking', level: 95 },
          { name: 'UX Research', level: 80 },
          { name: 'Leadership', level: 85 }
        ],
        skillsWanted: ['Python', 'Data Science', 'Photography'],
        credits: 90,
        rating: 4.7,
        ratingCount: 10
      },
      {
        name: 'Jordan Lee',
        email: 'jordan@skillswap.plus',
        password: seedPassword,
        bio: 'New to SkillSwap+! Eager to learn and share photography skills.',
        skillsOffered: [
          { name: 'Photography', level: 75 },
          { name: 'Lightroom', level: 70 }
        ],
        skillsWanted: ['React', 'JavaScript', 'UI/UX Design'],
        credits: 10
      },
      {
        name: 'Admin',
        email: 'admin@skillswap.plus',
        password: seedPassword,
        bio: 'SkillSwap+ platform administrator.',
        credits: 100,
        role: 'admin'
      }
    ]);

    console.log(`👥 Created ${users.length} users`);

    // Create sessions
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const scheduledAt = (date, time) => {
      const datePart = new Date(date).toISOString().split('T')[0];
      return new Date(`${datePart}T${time}:00.000Z`);
    };

    const sessions = await Session.create([
      {
        title: 'Demo Session: Introduction to React & State',
        description: 'This is a public, open demo session. Join to try out the video call room, Jitsi meeting tools, and see how live peer sessions work!',
        skillCategory: 'Programming',
        host: users[1]._id,
        date: tomorrow,
        scheduledAt: scheduledAt(tomorrow, '14:00'),
        startTime: '14:00',
        endTime: '15:00',
        duration: 60,
        creditsRequired: 1,
        maxParticipants: 10,
        tags: ['React', 'Demo', 'State'],
        isDemo: true,
        status: 'open'
      },
      {
        title: 'Advanced Prompt Engineering',
        description: 'Learn to craft effective prompts for modern LLMs like GPT-4 and Gemini. We will cover chain-of-thought, few-shot learning, and structured output techniques.',
        skillCategory: 'Programming',
        host: users[1]._id,
        date: tomorrow,
        scheduledAt: scheduledAt(tomorrow, '15:00'),
        startTime: '15:00',
        endTime: '16:30',
        duration: 90,
        creditsRequired: 12,
        maxParticipants: 5,
        tags: ['AI', 'GPT', 'Prompt Engineering']
      },
      {
        title: 'React Performance Mastery',
        description: 'Deep dive into React.memo, useMemo, useCallback, code splitting, and profiling tools to make your apps blazingly fast.',
        skillCategory: 'Programming',
        host: users[2]._id,
        date: nextWeek,
        scheduledAt: scheduledAt(nextWeek, '10:00'),
        startTime: '10:00',
        endTime: '11:30',
        duration: 90,
        creditsRequired: 8,
        maxParticipants: 3,
        tags: ['React', 'Performance', 'Frontend']
      },
      {
        title: 'Public Speaking 101',
        description: 'Overcome stage fright and learn the fundamentals of persuasive speaking. Small group, supportive environment.',
        skillCategory: 'Public Speaking',
        host: users[3]._id,
        date: tomorrow,
        scheduledAt: scheduledAt(tomorrow, '18:00'),
        startTime: '18:00',
        endTime: '19:00',
        duration: 60,
        creditsRequired: 5,
        maxParticipants: 8,
        tags: ['Public Speaking', 'Communication', 'Soft Skills']
      },
      {
        title: 'UI/UX Design Fundamentals',
        description: 'From wireframes to high-fidelity mockups. Learn Figma best practices and design thinking methodology.',
        skillCategory: 'Design',
        host: users[0]._id,
        date: nextWeek,
        scheduledAt: scheduledAt(nextWeek, '14:00'),
        startTime: '14:00',
        endTime: '15:30',
        duration: 90,
        creditsRequired: 10,
        maxParticipants: 4,
        tags: ['Design', 'Figma', 'UX']
      }
    ]);

    console.log(`📚 Created ${sessions.length} sessions`);

    // Create assignments for the demo session
    const demoSession = sessions.find(s => s.isDemo);
    const seededAssignments = await Assignment.create([
      {
        title: 'Practice Assignment: Create a Counter Component',
        description: 'Read the instructions and build a simple counter component in React using useState hook. Share your solution link (e.g. CodeSandbox, GitHub) or upload a screenshot.',
        session: demoSession._id,
        mentor: demoSession.host,
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        maxScore: 100,
        status: 'published'
      },
      {
        title: 'Theory Quiz: Virtual DOM Concept',
        description: 'Explain in your own words what the Virtual DOM is and how React updates it. Focus on reconciliation and diffing algorithms.',
        session: demoSession._id,
        mentor: demoSession.host,
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
        maxScore: 50,
        status: 'published'
      }
    ]);
    console.log(`📝 Created ${seededAssignments.length} demo assignments`);

    // Create some transactions for Alex
    await Transaction.create([
      {
        user: users[0]._id,
        type: 'earn',
        amount: 10,
        balance: 260,
        description: 'Earned 10 credits for teaching: "UI/UX Basics"',
        relatedUser: users[4]._id
      },
      {
        user: users[0]._id,
        type: 'spend',
        amount: -12,
        balance: 248,
        description: 'Spent 12 credits for session: "Advanced ML with Python"',
        relatedUser: users[1]._id
      },
      {
        user: users[0]._id,
        type: 'bonus',
        amount: 5,
        balance: 253,
        description: 'Streak bonus: 5-day teaching streak!'
      }
    ]);

    console.log('💳 Created sample transactions');

    // Create welcome notifications for all users
    for (const user of users) {
      await Notification.create({
        user: user._id,
        type: 'system',
        message: `Welcome to SkillSwap+, ${user.name}! Start by browsing sessions or creating your own.`,
        icon: 'celebration',
        color: 'emerald'
      });
    }

    console.log('🔔 Created welcome notifications');

    // ─── Community posts, discussions & votes ───
    // Indices: 0 Alex (mentor), 1 Sarah (mentor), 2 Marcus, 3 Priya, 4 Jordan, 5 Admin
    const idx = (i) => users[i]._id;
    const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);

    const communitySeed = [
      {
        author: 2, ageHours: 4, upvotes: 27, category: 'Frontend Masters',
        title: 'Why does my useEffect run twice on mount in React 18?',
        body: 'I just upgraded a project to React 18 and noticed my data-fetching useEffect fires twice on the initial mount in development. Is this a bug, or am I doing something wrong? It is messing with my analytics events.',
        tags: ['react', 'hooks', 'react18'],
        comments: [
          {
            author: 1, upvotes: 19, solution: true,
            body: 'Not a bug! React 18 Strict Mode intentionally double-invokes effects in development to help you catch missing cleanup functions. It does NOT happen in production. Make sure your effect returns a cleanup, and keep side-effects like analytics idempotent.',
            replies: [
              { author: 2, upvotes: 5, body: 'That makes total sense. Adding a cleanup fixed the duplicate listeners. Thank you, Sarah!' },
              { author: 0, upvotes: 3, body: 'To add: if you truly need a once-only effect such as a fetch, an AbortController in the cleanup is the cleanest pattern.' }
            ]
          },
          { author: 4, upvotes: 4, body: 'I hit this last week and thought I was losing my mind. Disabling Strict Mode hides it but you lose the safety net, so better to write proper cleanups.' }
        ]
      },
      {
        author: 3, ageHours: 6, upvotes: 14, category: 'Soft Skills',
        title: 'How do you calm nerves before hosting a live session?',
        body: 'I am hosting my first public-speaking session next week and I am genuinely nervous. For the experienced mentors here, what actually helps in the last ten minutes before going live?',
        tags: ['public-speaking', 'confidence', 'soft-skills'],
        comments: [
          { author: 1, upvotes: 8, body: 'Reframe the adrenaline as excitement rather than fear; physiologically they are nearly identical. Then do a 90-second box-breathing cycle. And remember the audience genuinely wants you to succeed.' },
          { author: 0, upvotes: 5, body: 'Have your first 60 seconds scripted word-for-word. Once you are past the opening, momentum carries you the rest of the way.' }
        ]
      },
      {
        author: 3, ageHours: 28, upvotes: 21, category: 'UI/UX Craft',
        title: 'Best way to hand off Figma designs to developers?',
        body: 'I keep getting feedback that my Figma files are hard to implement. Spacing is inconsistent and devs cannot tell which components are reusable. What does a clean, dev-friendly handoff actually look like?',
        tags: ['figma', 'design', 'handoff'],
        comments: [
          {
            author: 0, upvotes: 14, solution: true,
            body: 'Three things changed everything for my teams: (1) use Auto Layout everywhere so spacing is encoded, not eyeballed; (2) build a real component library with named variants; (3) annotate intent, not pixels. Devs can read pixels, they need to know resize behavior and edge cases.',
            replies: [
              { author: 3, upvotes: 4, body: 'Auto Layout was the missing piece for me. I re-did one screen and the dev shipped it in half the time.' }
            ]
          },
          { author: 1, upvotes: 5, body: 'Also worth adding a short Loom walkthrough for complex flows. A two-minute video saves a dozen Slack messages.' }
        ]
      },
      {
        author: 1, ageHours: 50, upvotes: 33, category: 'Product Strategy',
        title: 'How small should an MVP actually be? My rule of thumb',
        body: 'After shipping a few products, my rule is simple: an MVP should be almost embarrassing to launch but still solve ONE problem end-to-end. If you are proud of it on day one, you over-built. Curious how others scope theirs.',
        tags: ['mvp', 'product', 'strategy'],
        comments: [
          { author: 2, upvotes: 7, body: 'Strongly agree. We wasted two months polishing settings screens nobody used. We should have shipped the core loop and watched what broke.' },
          {
            author: 3, upvotes: 4,
            body: 'How do you decide which single problem to keep when every stakeholder wants their feature first?',
            replies: [
              { author: 1, upvotes: 6, body: 'Tie every feature to the one metric that proves core value. If it does not move that metric, it is post-MVP. That makes the no objective instead of political.' }
            ]
          }
        ]
      },
      {
        author: 4, ageHours: 74, upvotes: 18, category: 'Career',
        title: 'Transitioning from customer support to frontend dev — realistic?',
        body: 'I have been in customer support for three years and have been learning HTML, CSS and JS at night. Is it realistic to break into a junior frontend role in 6 to 9 months, and what should I prioritize to stand out?',
        tags: ['career', 'frontend', 'junior'],
        comments: [
          {
            author: 0, upvotes: 11, solution: true,
            body: 'Absolutely realistic. Prioritize in this order: solid JS fundamentals, one framework deep (React is the safest for jobs), and two or three polished projects that solve real problems. Your support background is a hidden superpower because empathy and communication are rare in junior devs.',
            replies: [
              { author: 4, upvotes: 3, body: 'This is genuinely motivating, thank you. Going all-in on React and shipping a real project this month.' }
            ]
          },
          { author: 1, upvotes: 6, body: 'Contribute one meaningful PR to an open-source project too. It shows you can navigate a real codebase, which interviewers love to see.' }
        ]
      },
      {
        author: 0, ageHours: 120, upvotes: 41, category: 'General Discussion',
        title: 'Introduce yourself! What are you teaching and learning?',
        body: 'New here? Drop a quick intro: what skill you can teach, and what you want to learn next. It is a great way to find your first swap partner.',
        tags: ['introductions', 'welcome', 'community'],
        comments: [
          { author: 2, upvotes: 6, body: 'Marcus here, full-stack. Happy to help with React and DevOps. I want to get sharper at system design.' },
          { author: 3, upvotes: 5, body: 'Priya, product and public speaking. Looking to pick up basic data analysis next.' },
          {
            author: 4, upvotes: 4,
            body: 'Jordan here, photography and Lightroom. Trying to learn frontend so I can build my own portfolio site.',
            replies: [
              { author: 0, upvotes: 3, body: 'Welcome Jordan! Photography plus frontend is a great combo for a standout portfolio. Ping me for a React intro swap.' }
            ]
          }
        ]
      }
    ];

    let postsCreated = 0;
    let commentsCreated = 0;
    for (const pd of communitySeed) {
      const post = await CommunityPost.create({
        author: idx(pd.author),
        title: pd.title,
        body: pd.body,
        category: pd.category,
        tags: pd.tags,
        upvoteCount: pd.upvotes
      });
      postsCreated += 1;

      let commentCount = 0;
      let solvedId = null;
      for (const cd of pd.comments) {
        const top = await Comment.create({
          post: post._id,
          author: idx(cd.author),
          body: cd.body,
          upvoteCount: cd.upvotes || 0,
          isSolution: !!cd.solution
        });
        commentCount += 1;
        commentsCreated += 1;
        if (cd.solution) solvedId = top._id;

        let replyCount = 0;
        for (const rd of (cd.replies || [])) {
          await Comment.create({
            post: post._id,
            author: idx(rd.author),
            parentComment: top._id,
            body: rd.body,
            upvoteCount: rd.upvotes || 0
          });
          commentCount += 1;
          commentsCreated += 1;
          replyCount += 1;
        }
        if (replyCount) await Comment.updateOne({ _id: top._id }, { replyCount });
      }

      const update = { commentCount };
      if (solvedId) update.solvedComment = solvedId;
      await CommunityPost.updateOne({ _id: post._id }, update);
      // Stagger creation time so the feed looks organic during the demo.
      await CommunityPost.updateOne({ _id: post._id }, { $set: { createdAt: hoursAgo(pd.ageHours) } }, { timestamps: false });
    }

    console.log(`💬 Created ${postsCreated} community posts with ${commentsCreated} comments`);

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📋 Test accounts (all use password: password123):');
    users.forEach((u) => {
      console.log(`   ${u.email} — ${u.name} (${u.credits} credits)`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seedDB();
