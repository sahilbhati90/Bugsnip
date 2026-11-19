import fs from 'node:fs';
import crypto from 'node:crypto';

// Read .env to get JWT secret
const envContent = fs.readFileSync('.env', 'utf-8');
let jwtSecret = '';
for (const line of envContent.split('\n')) {
  if (line.startsWith('JWT_SECRET=')) {
    jwtSecret = line.split('=')[1].trim();
  }
}
if (!jwtSecret) throw new Error('JWT_SECRET not found in .env');

let keyBytes;
try {
  keyBytes = Buffer.from(jwtSecret, 'base64');
  if (keyBytes.length < 32) keyBytes = Buffer.from(jwtSecret, 'utf-8');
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

const token = createJwt(6, 'autotest1@bugsnip.local', 'Auto Tester');
const BASE_URL = 'http://localhost:8080';

// Known Visual Component Registry from VisualRenderer
const KNOWN_VISUALS = new Set([
  'steps',
  'flow',
  'code',
  'table',
  'jdk-jre-jvm',
  'pipeline',
  'annotated-code',
  'myth-fact',
  'assign',
  'reject',
  'boxes',
]);

// Frontend Node Validator and Sanitizer (identical to frontend/src/lib/lessonApi.ts)
function validateAndSanitizeNode(raw, sectionSlugOrOrder) {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`[lessonApi] Section ${sectionSlugOrOrder}: Invalid non-object node encountered`);
  }

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `fallback-node-${Date.now()}`;
  const type = raw.type;

  switch (type) {
    case 'message': {
      const text = typeof raw.text === 'string' ? raw.text : typeof raw.content === 'string' ? raw.content : '';
      return {
        id,
        type: 'message',
        text: text || '',
        content: text || '',
        speaker: raw.speaker || 'tutor',
        media: raw.media,
        layout: raw.layout,
        pauseAfterMs: typeof raw.pauseAfterMs === 'number' ? raw.pauseAfterMs : undefined,
      };
    }
    case 'visual': {
      const visualType = raw.visualType || raw.visual || 'unknown';
      const props = raw.props || raw.data || {};
      return {
        id,
        type: 'visual',
        visualType,
        props,
        data: props,
        title: raw.title,
        caption: raw.caption,
        alt: raw.alt,
      };
    }
    case 'checkpoint': {
      return {
        id,
        type: 'checkpoint',
        prompt: raw.prompt || '',
        conceptTag: raw.conceptTag,
        minAnswerLength: raw.minAnswerLength,
        maxFollowups: raw.maxFollowups,
      };
    }
    case 'question_mcq': {
      return {
        id,
        type: 'question_mcq',
        prompt: raw.prompt || '',
        options: Array.isArray(raw.options)
          ? raw.options.map((opt) => ({
              id: String(opt.id),
              text: String(opt.text || ''),
            }))
          : [],
      };
    }
    case 'doubt_gate': {
      return {
        id,
        type: 'doubt_gate',
        nextLabel: raw.nextLabel,
        maxTurns: raw.maxTurns,
        chips: Array.isArray(raw.chips)
          ? raw.chips.map((c) => ({
              id: String(c.id),
              label: String(c.label || c.question || ''),
            }))
          : [],
      };
    }
    case 'media': {
      return {
        id,
        type: 'media',
        mediaType: raw.mediaType || 'image',
        url: raw.url || raw.src || '',
        caption: raw.caption,
        alt: raw.alt || '',
        width: raw.width,
        height: raw.height,
      };
    }
    default:
      throw new Error(`[lessonApi] Unknown node type "${type}" in section ${sectionSlugOrOrder}`);
  }
}

// Frontend Message Mapping Logic (identical to frontend/src/components/lesson/LessonPlayer.tsx)
function mapNodeToPlayerMessage(node) {
  if (node.type === 'message') {
    const isTakeaway = node.speaker === 'takeaway';
    const text = node.text || node.content || '';
    return {
      id: `msg-${node.id}`,
      type: 'tutor',
      text,
      media: node.media,
      layout: node.layout,
      pauseAfterMs: node.pauseAfterMs,
      badge: isTakeaway ? 'TAKEAWAY' : undefined,
    };
  } else if (node.type === 'visual') {
    return {
      id: `vis-${node.id}`,
      type: 'visual',
      data: {
        visual: node.visualType,
        ...(node.props || node.data || {}),
        title: node.title,
        caption: node.caption,
        alt: node.alt,
      },
    };
  } else if (node.type === 'checkpoint') {
    return {
      id: `cp-${node.id}`,
      type: 'tutor',
      text: node.prompt,
    };
  } else if (node.type === 'question_mcq') {
    return {
      id: `mcq-${node.id}`,
      type: 'question',
      question: {
        id: node.id,
        type: 'mcq',
        prompt: node.prompt,
        options: node.options.map((o) => ({
          id: o.id,
          text: o.text,
        })),
      },
    };
  } else if (node.type === 'doubt_gate') {
    return {
      id: `gate-${node.id}`,
      type: 'doubt_gate',
      chips: node.chips,
    };
  }
  return null;
}

async function runMapperTests() {
  console.log('======================================================');
  console.log('Frontend Node Mapping & Runtime Validation Test');
  console.log('======================================================\n');

  const lessons = [
    { slug: 'introduction', title: 'Introduction to Java', sections: 9 },
    { slug: 'variables-and-datatypes', title: 'Variables and datatypes', sections: 3 },
  ];

  let totalNodesTested = 0;
  let totalSectionsTested = 0;

  for (const lesson of lessons) {
    console.log(`Testing lesson: ${lesson.title} (${lesson.slug})`);

    for (let secOrder = 1; secOrder <= lesson.sections; secOrder++) {
      const res = await fetch(`${BASE_URL}/api/lessons/${lesson.slug}/sections/${secOrder}`, {
        headers: { Cookie: `bugsnip_token=${token}` },
      });

      if (!res.ok) {
        throw new Error(`Failed to fetch ${lesson.slug} section ${secOrder}: ${res.status}`);
      }

      const sectionDetail = await res.json();
      totalSectionsTested++;

      for (const rawNode of sectionDetail.nodes) {
        totalNodesTested++;
        const nodeLocation = `${lesson.slug}/section-${secOrder}/node-${rawNode.id} (${rawNode.type})`;

        // Step 1: Run through runtime sanitizer
        const sanitized = validateAndSanitizeNode(rawNode, secOrder);
        if (!sanitized) {
          throw new Error(`Sanitizer returned null for ${nodeLocation}`);
        }

        // Step 2: Run through player mapper
        const mappedMsg = mapNodeToPlayerMessage(sanitized);
        if (!mappedMsg) {
          throw new Error(`Mapper returned null for ${nodeLocation}`);
        }

        // Step 3: Detailed assertions per node type
        switch (sanitized.type) {
          case 'message': {
            if (typeof mappedMsg.text !== 'string' || mappedMsg.text.trim().length === 0) {
              throw new Error(`Missing or empty text at ${nodeLocation}`);
            }
            if (mappedMsg.media) {
              if (!mappedMsg.media.src || !mappedMsg.media.src.startsWith('/lessons/')) {
                throw new Error(`Invalid media src "${mappedMsg.media.src}" at ${nodeLocation}`);
              }
              if (!mappedMsg.media.alt || mappedMsg.media.alt.trim().length === 0) {
                throw new Error(`Missing media alt text at ${nodeLocation}`);
              }
            }
            if (mappedMsg.layout && mappedMsg.layout !== 'right' && mappedMsg.layout !== 'left') {
              throw new Error(`Invalid layout "${mappedMsg.layout}" at ${nodeLocation}`);
            }
            break;
          }

          case 'visual': {
            const visualType = mappedMsg.data?.visual;
            if (!KNOWN_VISUALS.has(visualType)) {
              throw new Error(`Unknown visualType "${visualType}" at ${nodeLocation}`);
            }
            // Check required props per visual component
            if (visualType === 'steps' && (!Array.isArray(mappedMsg.data.items) || mappedMsg.data.items.length === 0)) {
              throw new Error(`Visual "steps" missing valid items array at ${nodeLocation}`);
            }
            if (visualType === 'table') {
              if (!Array.isArray(mappedMsg.data.rows) || mappedMsg.data.rows.length === 0) {
                throw new Error(`Visual "table" missing rows at ${nodeLocation}`);
              }
            }
            if (visualType === 'code' && typeof mappedMsg.data.code !== 'string') {
              throw new Error(`Visual "code" missing code string at ${nodeLocation}`);
            }
            if (visualType === 'flow' && (!Array.isArray(mappedMsg.data.nodes) || mappedMsg.data.nodes.length === 0)) {
              throw new Error(`Visual "flow" missing nodes array at ${nodeLocation}`);
            }
            if (visualType === 'pipeline' && (!Array.isArray(mappedMsg.data.stages) || mappedMsg.data.stages.length === 0)) {
              throw new Error(`Visual "pipeline" missing stages array at ${nodeLocation}`);
            }
            if (visualType === 'annotated-code' && (typeof mappedMsg.data.code !== 'string' || !Array.isArray(mappedMsg.data.parts))) {
              throw new Error(`Visual "annotated-code" missing code or parts array at ${nodeLocation}`);
            }
            if (visualType === 'myth-fact' && (!Array.isArray(mappedMsg.data.items) || mappedMsg.data.items.length === 0)) {
              throw new Error(`Visual "myth-fact" missing items array at ${nodeLocation}`);
            }
            if (visualType === 'assign' && (!mappedMsg.data.name || !mappedMsg.data.value)) {
              throw new Error(`Visual "assign" missing name or value at ${nodeLocation}`);
            }
            if (visualType === 'reject' && (!mappedMsg.data.code || !mappedMsg.data.error)) {
              throw new Error(`Visual "reject" missing code or error at ${nodeLocation}`);
            }
            if (visualType === 'boxes' && (!Array.isArray(mappedMsg.data.boxes) || mappedMsg.data.boxes.length === 0)) {
              throw new Error(`Visual "boxes" missing boxes array at ${nodeLocation}`);
            }
            break;
          }

          case 'checkpoint': {
            if (typeof mappedMsg.text !== 'string' || mappedMsg.text.trim().length === 0) {
              throw new Error(`Missing or empty prompt text at ${nodeLocation}`);
            }
            // Verify security: section API must NOT leak rubric, modelAnswer, or whyItMatters in raw node
            if (rawNode.rubric !== undefined || rawNode.modelAnswer !== undefined || rawNode.whyItMatters !== undefined) {
              throw new Error(`Security leak: Checkpoint node leaks rubric at ${nodeLocation}`);
            }
            break;
          }

          case 'question_mcq': {
            const q = mappedMsg.question;
            if (typeof q.prompt !== 'string' || q.prompt.trim().length === 0) {
              throw new Error(`Missing MCQ prompt at ${nodeLocation}`);
            }
            if (!Array.isArray(q.options) || q.options.length < 2) {
              throw new Error(`MCQ has fewer than 2 options at ${nodeLocation}`);
            }
            for (const opt of q.options) {
              if (!opt.id || !opt.text) {
                throw new Error(`MCQ option missing id or text at ${nodeLocation}`);
              }
            }
            // Verify security: section API must NOT leak correct or explanation in options
            for (const opt of rawNode.options || []) {
              if (opt.correct !== undefined || opt.explanation !== undefined) {
                throw new Error(`Security leak: MCQ option leaks answers at ${nodeLocation}`);
              }
            }
            break;
          }

          case 'doubt_gate': {
            if (!Array.isArray(mappedMsg.chips) || mappedMsg.chips.length < 1) {
              throw new Error(`Doubt gate has no chips at ${nodeLocation}`);
            }
            for (const chip of mappedMsg.chips) {
              if (!chip.id || !chip.label) {
                throw new Error(`Doubt chip missing id or label at ${nodeLocation}`);
              }
            }
            // Verify security: section API must NOT leak answers in chips
            for (const chip of rawNode.chips || []) {
              if (chip.answer !== undefined) {
                throw new Error(`Security leak: Doubt chip leaks answer at ${nodeLocation}`);
              }
            }
            break;
          }
        }
      }
      console.log(`  ✓ Section ${secOrder}: ${sectionDetail.nodes.length} nodes verified`);
    }
  }

  console.log(`\nMapper Test PASSED: Verified all ${totalNodesTested} nodes across ${totalSectionsTested} sections from live SANITIZED API!`);
}

runMapperTests().catch((err) => {
  console.error('\nMapper Test FAILED:', err);
  process.exit(1);
});
