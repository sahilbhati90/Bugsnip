# Bugsnip Lesson Content Format Specification (v1)

This document describes the JSON schema, node types, validation rules, and authoring guidelines for guided chat-style programming lessons in Bugsnip.

---

## 1. File Location & Naming

Lesson content files live inside the backend resources directory:
```
src/main/resources/content/courses/<courseSlug>/<lessonSlug>.json
```

Examples:
- `src/main/resources/content/courses/java/introduction.json`
- `src/main/resources/content/courses/java/variables-and-datatypes.json`

Lessons are version-controlled in git and automatically validated and synchronized into MySQL at application startup.

---

## 2. Top-Level Lesson Structure

Every lesson file must be a JSON object containing:

```json
{
  "schemaVersion": 1,
  "courseSlug": "java",
  "lessonSlug": "introduction",
  "title": "Introduction to Java",
  "displayOrder": 1,
  "published": true,
  "sections": [ ... ],
  "assessment": { ... }
}
```

### Top-Level Fields:
- `schemaVersion` (number, required): Must be `1`.
- `courseSlug` (string, required): Slug of the parent course (e.g. `"java"`).
- `lessonSlug` (string, required): Stable URL slug for the lesson (e.g. `"introduction"`).
- `title` (string, required): Human-readable title of the lesson.
- `displayOrder` (number, required): Positive integer ordering within the course roadmap.
- `published` (boolean, optional): Default `true`. If `false`, neither the lesson outline nor its sections are served by the API.
- `sections` (array, required): Non-empty ordered list of section objects.
- `assessment` (object, optional): Lesson-level final assessment (not counted in "Section X of N").

---

## 3. Section Structure

Each section represents one concept and contains an ordered list of nodes:

```json
{
  "sectionOrder": 1,
  "slug": "what-is-programming",
  "title": "What is programming?",
  "nodes": [ ... ]
}
```

### Section Fields:
- `sectionOrder` (number, required): 1-based sequential order within the lesson.
- `slug` (string, required): Stable slug matching the concept (e.g. `"what-is-programming"`).
- `title` (string, required): Section title displayed in the concept sidebar.
- `nodes` (array, required): Non-empty ordered list of content and interaction nodes.

---

## 4. Node Types

Every node must have:
- `id` (string, required): Stable, unique identifier across the entire lesson.
- `type` (string, required): One of the 6 allowed node types below.

### 4.1 `message`
Represents tutor text bubbles with typewriter/streaming rendering, Markdown formatting, optional split-turn media, and pacing delay.

```json
{
  "id": "node-intro-msg-1",
  "type": "message",
  "speaker": "tutor",
  "text": "Let’s start with an ATM. When you insert a card, it follows instructions.",
  "layout": "right",
  "pauseAfterMs": 1500,
  "media": {
    "type": "image",
    "src": "/lessons/java-introduction/atm-inside.webp",
    "alt": "ATM five-step process diagram",
    "caption": "What happens inside the ATM",
    "width": 1600,
    "height": 1000,
    "zoomable": true
  }
}
```
*Note for Key Takeaways:* The takeaway at the end of each concept is authored as a message node with `speaker: "takeaway"` placed immediately before the `doubt_gate` node.

### 4.2 `media`
Standalone media beat spanning the feed with an automatic observation pause.

```json
{
  "id": "node-intro-media-1",
  "type": "media",
  "media": {
    "type": "image",
    "src": "/lessons/java-introduction/atm-inside.webp",
    "alt": "ATM internals",
    "width": 1600,
    "height": 1000
  }
}
```

### 4.3 `visual`
Interactive and animated component registered in the frontend visual registry.

Allowed `visualType` values:
- `steps`: Step-by-step process list
- `flow`: Directed flowchart sequence
- `code`: Syntax-highlighted code block
- `table`: Summary and comparison table
- `jdk-jre-jvm`: Architecture diagram
- `pipeline`: Multi-stage compilation & execution pipeline
- `annotated-code`: Code snippet with highlighted line annotations
- `myth-fact`: Myth vs fact revelation cards
- `assign`: Variable memory box assignment animation
- `reject`: Type mismatch and compiler error demo
- `boxes`: Multi-variable memory slots

```json
{
  "id": "node-intro-vis-1",
  "type": "visual",
  "visualType": "steps",
  "autoplay": true,
  "props": {
    "items": ["Take a cup", "Boil water", "Add tea leaves"],
    "loop": true,
    "restMs": 1800
  }
}
```

### 4.4 `checkpoint`
Open-ended prompt with student input bar, self-check rubric checklist, sequential hints, and follow-up prompt.
*(Hidden fields `rubric`, `whyItMatters`, `hints`, `followUp` are strictly stripped from section API responses and revealed on-demand).*

```json
{
  "id": "q-total-price",
  "type": "checkpoint",
  "prompt": "What instructions would you give the computer to calculate total price?",
  "conceptTag": "programming-basics",
  "rubric": [
    { "id": "r1", "text": "store or note both prices" },
    { "id": "r2", "text": "add them" },
    { "id": "r3", "text": "display the total" }
  ],
  "whyItMatters": "Programming is breaking a problem into small steps the computer can follow.",
  "hints": [
    "First, where would the computer keep the two prices?",
    "After storing both, what operation gives the total?"
  ],
  "followUp": "Good. If a third product costs ₹200, which step changes?",
  "minAnswerLength": 10,
  "maxFollowups": 1
}
```

### 4.5 `question_mcq`
Multiple choice question with single correct answer and explanatory feedback per option.
*(Option `correct` and `explanation` are strictly stripped from section API responses and verified via the `/check` endpoint).*

```json
{
  "id": "q-java-meaning",
  "type": "question_mcq",
  "prompt": "Which statement best describes Java?",
  "conceptTag": "java-intro",
  "options": [
    {
      "id": "a",
      "text": "Java is an operating system.",
      "correct": false,
      "explanation": "An operating system runs your computer. Java programs run on top of one."
    },
    {
      "id": "b",
      "text": "Java is a high-level, general-purpose programming language.",
      "correct": true,
      "explanation": "Right. It is used to build many kinds of software."
    }
  ]
}
```

### 4.6 `doubt_gate`
Interactive doubt chips presented at the end of each concept before advancing.
*(Scripted answers are stripped from the section API response and fetched on chip tap).*

```json
{
  "id": "node-intro-doubt-gate",
  "type": "doubt_gate",
  "nextLabel": "No doubt, next section",
  "maxTurns": 5,
  "chips": [
    {
      "id": "chip-intro-1",
      "label": "Why can’t I just tell the computer what to do in English?",
      "answer": "English is ambiguous, but a computer needs each instruction to mean exactly one thing."
    }
  ]
}
```

---

## 5. Assessment Object Structure

Stored at the lesson root level for chapters with an end-of-chapter assessment:

```json
{
  "id": "final-assessment",
  "title": "Final assessment",
  "passScore": 7,
  "rules": ["One question at a time", "Short feedback after each answer"],
  "bands": [
    { "min": 9, "label": "Excellent" },
    { "min": 7, "label": "Good" },
    { "min": 0, "label": "Revision recommended" }
  ],
  "questions": [
    {
      "id": "fa-1",
      "type": "mcq",
      "conceptTag": "java-intro",
      "prompt": "Who led the original development of Java?",
      "options": [
        { "id": "a", "text": "James Gosling", "correct": true, "explanation": "Led Sun Microsystems team." },
        { "id": "b", "text": "Dennis Ritchie", "correct": false, "explanation": "Dennis Ritchie created C." }
      ]
    }
  ]
}
```

---

## 6. Complete Minimal Example

```json
{
  "schemaVersion": 1,
  "courseSlug": "java",
  "lessonSlug": "sample-lesson",
  "title": "Sample Lesson",
  "displayOrder": 1,
  "published": true,
  "sections": [
    {
      "sectionOrder": 1,
      "slug": "hello-world",
      "title": "Hello World",
      "nodes": [
        {
          "id": "sample-msg-1",
          "type": "message",
          "speaker": "tutor",
          "text": "Welcome to Java! Let's write our first program."
        },
        {
          "id": "sample-vis-1",
          "type": "visual",
          "visualType": "code",
          "props": {
            "language": "java",
            "code": "System.out.println(\"Hello, World!\");"
          }
        },
        {
          "id": "sample-q-1",
          "type": "question_mcq",
          "prompt": "What does System.out.println do?",
          "conceptTag": "basic-io",
          "options": [
            { "id": "a", "text": "Prints text to console", "correct": true, "explanation": "Correct!" },
            { "id": "b", "text": "Formats hard drive", "correct": false, "explanation": "Incorrect." }
          ]
        },
        {
          "id": "sample-takeaway-1",
          "type": "message",
          "speaker": "takeaway",
          "text": "System.out.println prints a message followed by a newline."
        },
        {
          "id": "sample-gate-1",
          "type": "doubt_gate",
          "nextLabel": "No doubt, next section",
          "maxTurns": 5,
          "chips": [
            {
              "id": "chip-sample-1",
              "label": "Is System a keyword?",
              "answer": "No, System is a built-in class in java.lang."
            }
          ]
        }
      ]
    }
  ]
}
```
