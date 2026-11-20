import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Read .env to get JWT secret
const envContent = fs.readFileSync('.env', 'utf-8');
let jwtSecret = '';
for (const line of envContent.split('\n')) {
  if (line.startsWith('JWT_SECRET=')) {
    jwtSecret = line.split('=')[1].trim();
  }
}

if (!jwtSecret) {
  throw new Error('JWT_SECRET not found in .env');
}

let keyBytes;
try {
  keyBytes = Buffer.from(jwtSecret, 'base64');
  if (keyBytes.length < 32) {
    keyBytes = Buffer.from(jwtSecret, 'utf-8');
  }
} catch {
  keyBytes = Buffer.from(jwtSecret, 'utf-8');
}
if (keyBytes.length < 32) {
  const padded = Buffer.alloc(32);
  keyBytes.copy(padded);
  keyBytes = padded;
}

function createJwt(userId, email, name) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub: String(userId),
      email,
      name,
      iat: now,
      exp: now + 86400,
    })
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', keyBytes)
    .update(`${header}.${payload}`)
    .digest('base64url');

  return `${header}.${payload}.${signature}`;
}

// User 5 & 6 from db for clean test runs
const tokenUser1 = createJwt(1, 'test1@gmail.com', 'Sahil Bhatia');
const tokenUser5 = createJwt(5, 'test3@gmail.com', 'Mohit');
const tokenUser6 = createJwt(6, 'autotest1@bugsnip.local', 'Auto Tester');

const BASE_URL = 'http://localhost:8080';

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Cookie'] = `bugsnip_token=${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  return { status: res.status, data };
}

async function runVerification() {
  console.log('======================================================');
  console.log('Phase 2 Full Verification Suite (11 Checks)');
  console.log('======================================================\n');

  let passedChecks = 0;

  // CHECK 1: Content Parity Check
  console.log('[Check 1] Content parity with prototype TypeScript source...');
  const { execSync } = await import('node:child_process');
  try {
    execSync('node scripts/check-content-parity.mjs', { stdio: 'pipe' });
    console.log('  ✓ Parity check passed with 0 mismatches');
    passedChecks++;
  } catch (err) {
    console.error('  ✗ Parity check failed:', err.message);
  }

  // CHECK 2: Fresh User Start
  console.log('\n[Check 2] Fresh user progress state...');
  const freshRes = await api('/api/lessons/variables-and-datatypes/progress', { token: tokenUser6 });
  if (
    freshRes.status === 200 &&
    (freshRes.data.status === 'NOT_STARTED' || freshRes.data.status === 'IN_PROGRESS') &&
    freshRes.data.currentSectionOrder >= 1
  ) {
    console.log('  ✓ Lesson progress returned valid starting state:', freshRes.data.status);
    passedChecks++;
  } else {
    console.error('  ✗ Fresh user progress unexpected:', freshRes);
  }

  // CHECK 3: Resume on refresh (Idempotent update & fetch)
  console.log('\n[Check 3] Progress update & resume on refresh...');
  const updateRes = await api('/api/lessons/variables-and-datatypes/progress', {
    method: 'PUT',
    token: tokenUser6,
    body: { sectionOrder: 2, nodeId: 'node-datatypes-msg-1' },
  });
  if (
    updateRes.status === 200 &&
    updateRes.data.currentSectionOrder === 2 &&
    updateRes.data.currentNodeId === 'node-datatypes-msg-1' &&
    updateRes.data.status === 'IN_PROGRESS'
  ) {
    console.log('  ✓ Saved section 2, node node-datatypes-msg-1; status is IN_PROGRESS');
    const resumeRes = await api('/api/lessons/variables-and-datatypes/progress', { token: tokenUser6 });
    if (
      resumeRes.status === 200 &&
      resumeRes.data.currentSectionOrder === 2 &&
      resumeRes.data.currentNodeId === 'node-datatypes-msg-1'
    ) {
      console.log('  ✓ Fetched saved progress successfully on refresh');
      passedChecks++;
    } else {
      console.error('  ✗ Resume fetch mismatch:', resumeRes);
    }
  } else {
    console.error('  ✗ Progress update failed:', updateRes);
  }

  // CHECK 4: Multi-device sync
  console.log('\n[Check 4] Multi-device sync...');
  const devARes = await api('/api/lessons/variables-and-datatypes/progress', {
    method: 'PUT',
    token: tokenUser6,
    body: { sectionOrder: 1, nodeId: 'node-what-is-a-variable-msg-1' },
  });
  const devBRes = await api('/api/lessons/variables-and-datatypes/progress', { token: tokenUser6 });
  if (
    devARes.status === 200 &&
    devBRes.status === 200 &&
    devBRes.data.currentNodeId === 'node-what-is-a-variable-msg-1'
  ) {
    console.log('  ✓ Device B immediately reads node saved by Device A');
    passedChecks++;
  } else {
    console.error('  ✗ Multi-device sync failed:', devBRes);
  }

  // CHECK 5: Node ID validation & 400 on invalid node
  console.log('\n[Check 5] Node ID validation & rejection of non-existent node...');
  const invalidNodeRes = await api('/api/lessons/variables-and-datatypes/progress', {
    method: 'PUT',
    token: tokenUser6,
    body: { sectionOrder: 1, nodeId: 'non-existent-node-xyz' },
  });
  if (invalidNodeRes.status === 400) {
    console.log('  ✓ Invalid node correctly rejected with 400 Bad Request');
    passedChecks++;
  } else {
    console.error('  ✗ Expected 400 Bad Request, got:', invalidNodeRes.status);
  }

  // CHECK 6: MCQ retry + Show Answer rule (>= 2 attempts required)
  console.log('\n[Check 6] MCQ retry + Show Answer fallback rule...');
  // Ensure clean attempt slate for user 6 on test question
  try {
    let dbUser = 'root', dbPass = '', dbName = 'bugsnip_db';
    for (const line of envContent.split('\n')) {
      if (line.startsWith('DB_USERNAME=')) dbUser = line.split('=')[1].trim();
      if (line.startsWith('DB_PASSWORD=')) dbPass = line.split('=')[1].trim();
      if (line.startsWith('DB_NAME=')) dbName = line.split('=')[1].trim();
    }
    execSync(`mysql -u "${dbUser}" -p"${dbPass}" "${dbName}" -e "DELETE FROM checkpoint_attempts WHERE user_id = 6 AND node_id = 'q-which-to-install';"`, { stdio: 'ignore' });
  } catch {}
  // Use User 6 and question q-which-to-install (correct answer: 'c')
  const mcq1 = await api('/api/lessons/introduction/mcq/q-which-to-install/check', {
    method: 'POST',
    token: tokenUser6,
    body: { optionId: 'a', showAnswer: false },
  });
  const mcqShowEarly = await api('/api/lessons/introduction/mcq/q-which-to-install/check', {
    method: 'POST',
    token: tokenUser6,
    body: { showAnswer: true },
  });
  const mcq2 = await api('/api/lessons/introduction/mcq/q-which-to-install/check', {
    method: 'POST',
    token: tokenUser6,
    body: { optionId: 'b', showAnswer: false },
  });
  const mcqShowValid = await api('/api/lessons/introduction/mcq/q-which-to-install/check', {
    method: 'POST',
    token: tokenUser6,
    body: { showAnswer: true },
  });

  if (
    mcq1.status === 200 &&
    mcq1.data.correct === false &&
    mcq1.data.correctOptionId === undefined &&
    mcqShowEarly.status === 400 &&
    mcq2.status === 200 &&
    mcqShowValid.status === 200 &&
    mcqShowValid.data.correctOptionId === 'c' &&
    mcqShowValid.data.revealed === true
  ) {
    console.log('  ✓ MCQ attempts counted correctly (attempts:', mcq2.data.attempts, ')');
    console.log('  ✓ Early Show Answer rejected with 400 Bad Request');
    console.log('  ✓ Show Answer with >= 2 attempts revealed correctOptionId:', mcqShowValid.data.correctOptionId);
    passedChecks++;
  } else {
    console.error('  ✗ MCQ Show Answer rule failed:', {
      mcq1: mcq1.data,
      mcqShowEarly: mcqShowEarly.status,
      mcq2: mcq2.data,
      mcqShowValid: mcqShowValid.data,
    });
  }

  // CHECK 7: Doubt / Hints / Checkpoint API without answer leak
  console.log('\n[Check 7] Stripping of answers, rubrics, and hints in section detail...');
  const sec1 = await api('/api/lessons/introduction/sections/1', { token: tokenUser6 });
  const sec2 = await api('/api/lessons/introduction/sections/2', { token: tokenUser6 });
  const nodes1 = sec1.data?.nodes || [];
  const nodes2 = sec2.data?.nodes || [];
  const mcqNode = nodes2.find((n) => n.type === 'question_mcq');
  const cpNode = nodes1.find((n) => n.type === 'checkpoint');
  const gateNode = nodes1.find((n) => n.type === 'doubt_gate');

  const mcqHasNoAnswer = mcqNode && mcqNode.options?.every((o) => o.correct === undefined && o.explanation === undefined);
  const cpHasNoRubric = cpNode && cpNode.rubric === undefined && cpNode.whyItMatters === undefined;
  const gateHasNoAnswer = gateNode?.chips?.every((c) => c.answer === undefined);

  // Check doubt answer retrieval
  const doubtRes = await api('/api/lessons/introduction/doubts/chip-what-is-programming-1', {
    token: tokenUser6,
  });
  // Check reveal endpoint is gated (returns 409 Conflict prior to substantive answer submission)
  const revealGatedRes = await api('/api/lessons/introduction/checkpoints/q-total-price/reveal', {
    token: tokenUser6,
  });
  // Submit substantive answer to checkpoint
  const answerRes = await api('/api/lessons/introduction/checkpoints/q-total-price/answer', {
    method: 'POST',
    token: tokenUser6,
    body: { answer: 'Store both prices in memory, add them together, and display the final total' },
  });
  // Check reveal endpoint returns rubric once answered
  const revealRes = await api('/api/lessons/introduction/checkpoints/q-total-price/reveal', {
    token: tokenUser6,
  });
  // Check hints endpoint returns hints on demand
  const hintsRes = await api('/api/lessons/introduction/checkpoints/q-total-price/hints', {
    token: tokenUser6,
  });

  if (
    cpHasNoRubric &&
    gateHasNoAnswer &&
    doubtRes.status === 200 &&
    doubtRes.data.answer?.length > 0 &&
    revealGatedRes.status === 409 &&
    answerRes.status === 200 &&
    answerRes.data.status === 'SELF_CHECK' &&
    revealRes.status === 200 &&
    revealRes.data.rubric?.length > 0 &&
    hintsRes.status === 200 &&
    hintsRes.data.hints?.length > 0
  ) {
    console.log('  ✓ Section detail strictly sanitizes rubrics and doubt answers');
    console.log('  ✓ Doubt endpoint returns answer on demand');
    console.log('  ✓ Reveal endpoint is gated with 409 Conflict prior to answering');
    console.log('  ✓ Checkpoint answer endpoint accepts substantive answer and returns SELF_CHECK');
    console.log('  ✓ Reveal endpoint returns rubric once answered (' + revealRes.data.rubric.length + ' items)');
    console.log('  ✓ Hints endpoint returns hints on demand (' + hintsRes.data.hints.length + ' hints)');
    passedChecks++;
  } else {
    console.error('  ✗ Answer stripping, reveal gating, or answer submission check failed:', {
      cpHasNoRubric,
      gateHasNoAnswer,
      doubtStatus: doubtRes.status,
      revealGatedStatus: revealGatedRes.status,
      answerStatus: answerRes.status,
      answerOutcome: answerRes.data?.status,
      revealStatus: revealRes.status,
      hintsStatus: hintsRes.status,
    });
  }

  // CHECK 8: Assessment submission & scoring & band calculation
  console.log('\n[Check 8] Assessment submit, bands, and persistence...');
  const assessDetail = await api('/api/lessons/introduction/assessment', { token: tokenUser6 });
  const assessQuestions = assessDetail.data?.questions || [];
  const assessHasNoAnswers = assessQuestions.every((q) =>
    q.options?.every((o) => o.correct === undefined && o.explanation === undefined)
  );

  const answers = {
    'fa-1': 'b',
    'fa-2': 'b',
    'fa-3': 'c',
    'fa-4': 'b',
    'fa-5': 'b',
    'fa-6': 'c',
    'fa-7': 'b',
    'fa-8': 'c',
    'fa-9': 'b',
    'fa-10': 'c',
  };

  const submitRes = await api('/api/lessons/introduction/assessment/submit', {
    method: 'POST',
    token: tokenUser6,
    body: { answers },
  });

  const progressAfterAssess = await api('/api/lessons/introduction/progress', { token: tokenUser6 });

  if (
    assessHasNoAnswers &&
    submitRes.status === 200 &&
    submitRes.data.score === 10 &&
    submitRes.data.passed === true &&
    progressAfterAssess.data.latestAssessment?.score === 10
  ) {
    console.log('  ✓ Assessment questions delivered sanitized');
    console.log('  ✓ Assessment scored 10/10, passed:', submitRes.data.passed, 'band:', submitRes.data.band?.label);
    console.log('  ✓ Assessment saved to assessment_results and reflected in progress');
    passedChecks++;
  } else {
    console.error('  ✗ Assessment submission failed:', submitRes.data);
  }

  // CHECK 9: User Isolation
  console.log('\n[Check 9] User data isolation...');
  // Complete section 1 for User 5
  await api('/api/lessons/introduction/sections/1/complete', { method: 'POST', token: tokenUser5 });
  const user5Prog = await api('/api/lessons/introduction/progress', { token: tokenUser5 });
  const user6Prog = await api('/api/lessons/introduction/progress', { token: tokenUser6 });

  if (
    user5Prog.data.completedSections.includes(1) &&
    !user6Prog.data.completedSections.includes(1)
  ) {
    console.log('  ✓ User 5 has completed section 1');
    console.log('  ✓ User 6 completedSections remains isolated:', user6Prog.data.completedSections);
    passedChecks++;
  } else {
    console.error('  ✗ User isolation violation detected:', {
      user5: user5Prog.data.completedSections,
      user6: user6Prog.data.completedSections,
    });
  }

  // CHECK 10: 401 Unauthorized for Unauthenticated Requests
  console.log('\n[Check 10] 401 Unauthorized protection on progress endpoints...');
  const unauth1 = await api('/api/lessons/introduction/progress');
  const unauth2 = await api('/api/progress/courses/java');
  if (unauth1.status === 401 && unauth2.status === 401) {
    console.log('  ✓ Protected endpoints return 401 for unauthenticated requests');
    passedChecks++;
  } else {
    console.error('  ✗ Expected 401, got:', unauth1.status, unauth2.status);
  }

  // CHECK 11: Course progress overview
  console.log('\n[Check 11] Course progress overview endpoint...');
  const courseProg = await api('/api/progress/courses/java', { token: tokenUser5 });
  if (
    courseProg.status === 200 &&
    courseProg.data.courseSlug === 'java' &&
    courseProg.data.lessons.length === 2 &&
    typeof courseProg.data.lessons[0].progressPercent === 'number'
  ) {
    console.log('  ✓ GET /api/progress/courses/java returns accurate overview:');
    courseProg.data.lessons.forEach((l) => {
      console.log(`    - ${l.title} (${l.lessonSlug}): ${l.status}, ${l.progressPercent}% (${l.completedSections}/${l.totalSections} sections)`);
    });
    passedChecks++;
  } else {
    console.error('  ✗ Course progress overview failed:', courseProg.data);
  }

  console.log('\n======================================================');
  console.log(`Verification Summary: ${passedChecks}/11 Checks Passed`);
  console.log('======================================================');

  if (passedChecks === 11) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runVerification().catch((err) => {
  console.error('Verification error:', err);
  process.exit(1);
});
