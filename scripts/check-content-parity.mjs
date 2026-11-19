import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import esbuild from '../frontend/node_modules/esbuild/lib/main.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadTsChapter(relativeTsPath) {
  const fullPath = path.join(rootDir, relativeTsPath);
  const code = fs.readFileSync(fullPath, 'utf8');
  const res = esbuild.transformSync(code, { loader: 'ts', format: 'cjs' });
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', 'require', res.code);
  fn(mod.exports, mod, (modName) => {
    throw new Error(`Unexpected require of ${modName} in ${relativeTsPath}`);
  });
  return mod.exports.chapter;
}

function loadJsonLesson(relativeJsonPath) {
  const fullPath = path.join(rootDir, relativeJsonPath);
  const raw = fs.readFileSync(fullPath, 'utf8');
  return JSON.parse(raw);
}

function normalizeWs(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/\s+/g, ' ').trim();
}

function deepCompare(a, b, pathStr = '', mismatches = []) {
  if (a === b) return mismatches;
  if (typeof a === 'string' && typeof b === 'string') {
    if (normalizeWs(a) !== normalizeWs(b)) {
      mismatches.push(`${pathStr}: text mismatch:\n  TS:   "${normalizeWs(a)}"\n  JSON: "${normalizeWs(b)}"`);
    }
    return mismatches;
  }
  if (a === null || a === undefined || b === null || b === undefined) {
    if (a !== b) {
      mismatches.push(`${pathStr}: null/undefined mismatch (TS: ${JSON.stringify(a)}, JSON: ${JSON.stringify(b)})`);
    }
    return mismatches;
  }
  if (typeof a !== 'object' || typeof b !== 'object') {
    if (a !== b) {
      mismatches.push(`${pathStr}: primitive mismatch (TS: ${a}, JSON: ${b})`);
    }
    return mismatches;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    mismatches.push(`${pathStr}: array mismatch (TS: ${Array.isArray(a)}, JSON: ${Array.isArray(b)})`);
    return mismatches;
  }
  if (Array.isArray(a)) {
    if (a.length !== b.length) {
      mismatches.push(`${pathStr}: array length mismatch (TS: ${a.length}, JSON: ${b.length})`);
    }
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) {
      deepCompare(a[i], b[i], `${pathStr}[${i}]`, mismatches);
    }
    return mismatches;
  }
  const keysA = Object.keys(a).filter(k => a[k] !== undefined).sort();
  const keysB = Object.keys(b).filter(k => b[k] !== undefined).sort();
  const allKeys = new Set([...keysA, ...keysB]);
  for (const k of allKeys) {
    deepCompare(a[k], b[k], `${pathStr}.${k}`, mismatches);
  }
  return mismatches;
}

export function compareLesson(topicSlug, tsRelativePath, jsonRelativePath) {
  const ts = loadTsChapter(tsRelativePath);
  const json = loadJsonLesson(jsonRelativePath);
  const mismatches = [];

  console.log(`\n======================================================`);
  console.log(`Checking parity for: ${ts.title} (${topicSlug})`);
  console.log(`======================================================`);

  const jsonSlug = json.lessonSlug || json.slug;
  if (topicSlug !== jsonSlug) {
    mismatches.push(`Lesson slug: expected '${topicSlug}', JSON has '${jsonSlug}'`);
  }
  if (normalizeWs(ts.title) !== normalizeWs(json.title)) {
    mismatches.push(`Lesson title: TS '${ts.title}' !== JSON '${json.title}'`);
  }
  if (ts.sections.length !== json.sections.length) {
    mismatches.push(`Sections count: TS has ${ts.sections.length}, JSON has ${json.sections.length}`);
  }

  for (let sIdx = 0; sIdx < Math.min(ts.sections.length, json.sections.length); sIdx++) {
    const tsSec = ts.sections[sIdx];
    const jsonSec = json.sections[sIdx];
    const sPrefix = `Section ${sIdx + 1} (${tsSec.id})`;

    if (tsSec.id !== jsonSec.slug) {
      mismatches.push(`${sPrefix}: slug mismatch: TS '${tsSec.id}' !== JSON '${jsonSec.slug}'`);
    }
    if (normalizeWs(tsSec.title) !== normalizeWs(jsonSec.title)) {
      mismatches.push(`${sPrefix}: title mismatch: TS '${tsSec.title}' !== JSON '${jsonSec.title}'`);
    }

    // Map TS section beats into expected nodes
    const expectedNodes = [];

    for (const b of tsSec.beats) {
      if (typeof b === 'string') {
        expectedNodes.push({
          type: 'message',
          speaker: 'tutor',
          text: b
        });
      } else if (b.text !== undefined) {
        expectedNodes.push({
          type: 'message',
          speaker: 'tutor',
          text: b.text,
          media: b.media || null
        });
      } else if (b.media !== undefined && b.text === undefined) {
        expectedNodes.push({
          type: 'media',
          media: b.media
        });
      } else if (b.visual !== undefined) {
        const { visual, ...restProps } = b;
        expectedNodes.push({
          type: 'visual',
          visualType: visual,
          props: restProps
        });
      } else if (b.question !== undefined) {
        const q = b.question;
        if (q.type === 'open') {
          expectedNodes.push({
            id: q.id,
            type: 'checkpoint',
            prompt: q.prompt,
            conceptTag: q.conceptTag,
            hints: q.rubric?.hints || [],
            whyItMatters: q.rubric?.reason || null,
            rubricItems: (q.rubric?.mustInclude || []).map((t, i) => ({ id: `r${i + 1}`, text: t }))
          });
        } else if (q.type === 'mcq') {
          expectedNodes.push({
            id: q.id,
            type: 'question_mcq',
            prompt: q.prompt,
            conceptTag: q.conceptTag,
            options: q.options.map(o => ({
              id: o.id,
              text: o.text,
              correct: o.correct,
              explanation: o.explanation
            }))
          });
        }
      }
    }

    // Add takeaway node
    if (tsSec.takeaway) {
      expectedNodes.push({
        type: 'message',
        speaker: 'takeaway',
        text: tsSec.takeaway
      });
    }

    // Add doubt_gate node
    if (tsSec.doubts && tsSec.doubts.length > 0) {
      expectedNodes.push({
        type: 'doubt_gate',
        chips: tsSec.doubts.map((d) => ({
          label: d.question,
          answer: d.answer
        }))
      });
    }

    const actualNodes = jsonSec.nodes || [];
    if (expectedNodes.length !== actualNodes.length) {
      mismatches.push(`${sPrefix}: node count mismatch: TS has ${expectedNodes.length} items, JSON has ${actualNodes.length} nodes`);
    }

    for (let nIdx = 0; nIdx < Math.min(expectedNodes.length, actualNodes.length); nIdx++) {
      const exp = expectedNodes[nIdx];
      const act = actualNodes[nIdx];
      const nPrefix = `${sPrefix} Node ${nIdx} [${act.id}]`;

      if (exp.type !== act.type) {
        mismatches.push(`${nPrefix}: type mismatch: TS implies '${exp.type}' !== JSON '${act.type}'`);
        continue;
      }

      if (exp.type === 'message') {
        if (normalizeWs(exp.text) !== normalizeWs(act.text)) {
          mismatches.push(`${nPrefix} message text mismatch:\n  TS:   "${normalizeWs(exp.text)}"\n  JSON: "${normalizeWs(act.text)}"`);
        }
        if (exp.speaker !== act.speaker) {
          mismatches.push(`${nPrefix} speaker mismatch: TS '${exp.speaker}' !== JSON '${act.speaker}'`);
        }
        if (exp.media || act.media) {
          deepCompare(exp.media, act.media, `${nPrefix}.media`, mismatches);
        }
      } else if (exp.type === 'visual') {
        if (exp.visualType !== act.visualType) {
          mismatches.push(`${nPrefix} visualType mismatch: TS '${exp.visualType}' !== JSON '${act.visualType}'`);
        }
        deepCompare(exp.props, act.props, `${nPrefix}.props`, mismatches);
      } else if (exp.type === 'checkpoint') {
        if (exp.id !== act.id) {
          mismatches.push(`${nPrefix} checkpoint ID mismatch: TS '${exp.id}' !== JSON '${act.id}'`);
        }
        if (normalizeWs(exp.prompt) !== normalizeWs(act.prompt)) {
          mismatches.push(`${nPrefix} checkpoint prompt mismatch:\n  TS:   "${normalizeWs(exp.prompt)}"\n  JSON: "${normalizeWs(act.prompt)}"`);
        }
        if (normalizeWs(exp.whyItMatters) !== normalizeWs(act.whyItMatters)) {
          mismatches.push(`${nPrefix} whyItMatters mismatch:\n  TS:   "${normalizeWs(exp.whyItMatters)}"\n  JSON: "${normalizeWs(act.whyItMatters)}"`);
        }
        deepCompare(exp.hints, act.hints || [], `${nPrefix}.hints`, mismatches);

        const actRubric = act.rubric || [];
        if (exp.rubricItems.length !== actRubric.length) {
          mismatches.push(`${nPrefix} rubric items count mismatch: TS ${exp.rubricItems.length} !== JSON ${actRubric.length}`);
        }
        for (let r = 0; r < Math.min(exp.rubricItems.length, actRubric.length); r++) {
          if (normalizeWs(exp.rubricItems[r].text) !== normalizeWs(actRubric[r].text)) {
            mismatches.push(`${nPrefix} rubric item ${r + 1} mismatch:\n  TS:   "${exp.rubricItems[r].text}"\n  JSON: "${actRubric[r].text}"`);
          }
        }
      } else if (exp.type === 'question_mcq') {
        if (exp.id !== act.id) {
          mismatches.push(`${nPrefix} MCQ ID mismatch: TS '${exp.id}' !== JSON '${act.id}'`);
        }
        if (normalizeWs(exp.prompt) !== normalizeWs(act.prompt)) {
          mismatches.push(`${nPrefix} MCQ prompt mismatch:\n  TS:   "${normalizeWs(exp.prompt)}"\n  JSON: "${normalizeWs(act.prompt)}"`);
        }
        const actOptions = act.options || [];
        if (exp.options.length !== actOptions.length) {
          mismatches.push(`${nPrefix} options length mismatch: TS ${exp.options.length} !== JSON ${actOptions.length}`);
        }
        for (let o = 0; o < Math.min(exp.options.length, actOptions.length); o++) {
          const eo = exp.options[o];
          const ao = actOptions[o];
          if (eo.id !== ao.id) mismatches.push(`${nPrefix} option ${o} id mismatch: TS '${eo.id}' !== JSON '${ao.id}'`);
          if (normalizeWs(eo.text) !== normalizeWs(ao.text)) mismatches.push(`${nPrefix} option ${o} text mismatch:\n  TS:   "${eo.text}"\n  JSON: "${ao.text}"`);
          if (eo.correct !== ao.correct) mismatches.push(`${nPrefix} option ${o} correct flag mismatch: TS ${eo.correct} !== JSON ${ao.correct}`);
          if (normalizeWs(eo.explanation) !== normalizeWs(ao.explanation)) mismatches.push(`${nPrefix} option ${o} explanation mismatch:\n  TS:   "${eo.explanation}"\n  JSON: "${ao.explanation}"`);
        }
      } else if (exp.type === 'doubt_gate') {
        const expChips = exp.chips || [];
        const actChips = act.chips || [];
        if (expChips.length !== actChips.length) {
          mismatches.push(`${nPrefix} doubt chips count mismatch: TS ${expChips.length} !== JSON ${actChips.length}`);
        }
        for (let c = 0; c < Math.min(expChips.length, actChips.length); c++) {
          if (normalizeWs(expChips[c].label) !== normalizeWs(actChips[c].label)) {
            mismatches.push(`${nPrefix} chip ${c} label mismatch:\n  TS:   "${expChips[c].label}"\n  JSON: "${actChips[c].label}"`);
          }
          if (normalizeWs(expChips[c].answer) !== normalizeWs(actChips[c].answer)) {
            mismatches.push(`${nPrefix} chip ${c} answer mismatch:\n  TS:   "${expChips[c].answer}"\n  JSON: "${actChips[c].answer}"`);
          }
        }
      }
    }
  }

  // Assessment
  if (ts.assessment || json.assessment) {
    const sPrefix = `Assessment`;
    if (!ts.assessment) mismatches.push(`Assessment exists in JSON but not in TS`);
    else if (!json.assessment) mismatches.push(`Assessment exists in TS but not in JSON`);
    else {
      if (ts.assessment.id !== json.assessment.id) mismatches.push(`${sPrefix} id mismatch: TS '${ts.assessment.id}' !== JSON '${json.assessment.id}'`);
      if (ts.assessment.passScore !== json.assessment.passScore) mismatches.push(`${sPrefix} passScore mismatch: TS ${ts.assessment.passScore} !== JSON ${json.assessment.passScore}`);
      deepCompare(ts.assessment.rules, json.assessment.rules, `${sPrefix}.rules`, mismatches);
      deepCompare(ts.assessment.bands, json.assessment.bands, `${sPrefix}.bands`, mismatches);

      const expQ = (ts.assessment.questions || []).map(q => 'question' in q ? q.question : q);
      const actQ = json.assessment.questions || [];
      if (expQ.length !== actQ.length) mismatches.push(`${sPrefix} questions count mismatch: TS ${expQ.length} !== JSON ${actQ.length}`);

      for (let q = 0; q < Math.min(expQ.length, actQ.length); q++) {
        const eq = expQ[q];
        const aq = actQ[q];
        const qPrefix = `${sPrefix} Question ${q + 1} [${aq.id}]`;

        if (eq.id !== aq.id) mismatches.push(`${qPrefix} id mismatch: TS '${eq.id}' !== JSON '${aq.id}'`);
        if (normalizeWs(eq.prompt) !== normalizeWs(aq.prompt)) mismatches.push(`${qPrefix} prompt mismatch: TS '${eq.prompt}' !== JSON '${aq.prompt}'`);
        if (eq.conceptTag !== aq.conceptTag) mismatches.push(`${qPrefix} conceptTag mismatch: TS '${eq.conceptTag}' !== JSON '${aq.conceptTag}'`);

        const eqOpts = eq.options || [];
        const aqOpts = aq.options || [];
        if (eqOpts.length !== aqOpts.length) mismatches.push(`${qPrefix} options count mismatch: TS ${eqOpts.length} !== JSON ${aqOpts.length}`);
        for (let o = 0; o < Math.min(eqOpts.length, aqOpts.length); o++) {
          const eo = eqOpts[o];
          const ao = aqOpts[o];
          if (eo.id !== ao.id) mismatches.push(`${qPrefix} opt ${o} id mismatch: TS '${eo.id}' !== JSON '${ao.id}'`);
          if (normalizeWs(eo.text) !== normalizeWs(ao.text)) mismatches.push(`${qPrefix} opt ${o} text mismatch:\n  TS:   "${eo.text}"\n  JSON: "${ao.text}"`);
          if (eo.correct !== ao.correct) mismatches.push(`${qPrefix} opt ${o} correct flag mismatch: TS ${eo.correct} !== JSON ${ao.correct}`);
          if (normalizeWs(eo.explanation) !== normalizeWs(ao.explanation)) mismatches.push(`${qPrefix} opt ${o} explanation mismatch:\n  TS:   "${eo.explanation}"\n  JSON: "${ao.explanation}"`);
        }
      }
    }
  }

  if (mismatches.length === 0) {
    console.log(`[PASS] Parity check PASSED with 0 mismatches.`);
  } else {
    console.log(`[FAIL] Parity check FOUND ${mismatches.length} MISMATCHES:`);
    mismatches.forEach((m, i) => console.log(`  ${i + 1}. ${m}`));
  }

  return mismatches;
}

const introMismatches = compareLesson(
  'introduction',
  'frontend/tests/fixtures/lessons/java-introduction.ts',
  'src/main/resources/content/courses/java/introduction.json'
);

const varMismatches = compareLesson(
  'variables-and-datatypes',
  'frontend/tests/fixtures/lessons/java-variables-and-datatypes.ts',
  'src/main/resources/content/courses/java/variables-and-datatypes.json'
);

if (introMismatches.length > 0 || varMismatches.length > 0) {
  process.exit(1);
} else {
  console.log('\nAll lessons are 100% in parity with prototype TypeScript source!');
}
