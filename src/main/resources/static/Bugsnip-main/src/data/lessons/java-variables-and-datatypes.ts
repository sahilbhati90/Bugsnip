import type { Lesson } from '../../components/lesson/types';

export const JAVA_VARIABLES_AND_DATATYPES_LESSON: Lesson = {
  slug: 'variables-and-datatypes',
  title: 'Variables and datatypes',
  courseSlug: 'java',
  courseTitle: 'Java',
  concepts: [
    {
      id: 'what-is-a-variable',
      title: 'What is a variable?',
      intro:
        'Welcome. In this lesson you will learn what variables are and how Java uses datatypes. Three short concepts, then we practise.',
      beats: [
        'Let’s start with a picture. A program has to remember things: a score, a name, a price.',
        'In Java you keep them in variables. Think of a variable as a labelled box in memory.',
        {
          visual: 'assign',
          type: 'int',
          name: 'age',
          value: '21',
        },
        'Read it left to right: int is the type, age is the name, and 21 is the value in the box.',
        'The value can change later. The name and the type stay the same.',
      ],
      doubts: [
        {
          id: 'q-rename-variable',
          question: 'Can I rename a variable later?',
          answer:
            'No. The name is fixed when you declare it. You can change the value, but not the name or the type.',
        },
        {
          id: 'q-why-write-int',
          question: 'Why do we write int?',
          answer:
            'int tells Java what kind of value the box holds, here whole numbers, so Java can reserve the right amount of memory.',
        },
      ],
    },
    {
      id: 'datatypes',
      title: 'Datatypes',
      intro: 'Next concept: Datatypes.',
      beats: [
        'Not every box can hold every kind of value. The type decides what fits.',
        {
          visual: 'table',
          rows: [
            ['int', 'whole numbers', '21'],
            ['double', 'decimal numbers', '8.4'],
            ['boolean', 'true or false', 'true'],
            ['String', 'text', '"Asha"'],
          ],
        },
        {
          visual: 'boxes',
          boxes: [
            { type: 'int', name: 'age', value: '21' },
            { type: 'double', name: 'gpa', value: '8.4' },
            { type: 'String', name: 'name', value: '"Asha"' },
          ],
        },
        'Notice that String starts with a capital S, and text goes inside double quotes. Numbers need no quotes.',
      ],
      doubts: [
        {
          id: 'q-diff-int-double',
          question: 'What is the difference between int and double?',
          answer:
            'int stores whole numbers like 21. double stores numbers with a decimal part, like 8.4. Use int for counting and double for measuring.',
        },
        {
          id: 'q-string-capital-s',
          question: 'Why is String written with a capital S?',
          answer:
            'String is a class, not a basic type like int, and Java class names start with a capital letter.',
        },
      ],
    },
    {
      id: 'type-mismatch',
      title: 'When the type does not fit',
      intro: 'Next concept: When the type does not fit.',
      beats: [
        'Let’s break something on purpose. What happens if we store 99.5 in an int box?',
        {
          visual: 'reject',
          code: 'int price = 99.5;',
          value: '99.5',
          error: 'error: incompatible types: possible lossy conversion from double to int',
        },
        'Java refuses. It will not quietly round 99.5 to 99, because you could lose information without noticing.',
        'The fix is to declare the box with the right type:',
        {
          visual: 'assign',
          type: 'double',
          name: 'price',
          value: '99.5',
        },
        'Rule of thumb: pick the type that matches the value, and Java catches mismatches before the program runs.',
      ],
      doubts: [
        {
          id: 'q-cast-double-to-int',
          question: 'Can I convert a double to an int?',
          answer:
            'Yes, with a cast: int p = (int) 99.5; This cuts off the decimal part and gives 99. You do it on purpose, so Java allows it.',
        },
        {
          id: 'q-why-not-always-double',
          question: 'Why not always use double?',
          answer:
            'int is exact for whole numbers and simpler. double can carry tiny rounding errors, so use the type that fits the job.',
        },
      ],
    },
  ],
  summary: {
    points: [
      'A variable is a labelled box with a type, a name and a value.',
      'The datatype decides what the box can hold.',
      'Java refuses mismatches, so declare the type that fits the value.',
    ],
    closingNote: 'Next up: practice in the IDE (not built yet).',
  },
};
