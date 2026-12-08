import type {
  Chapter,
  CurriculumItemKind,
  CurriculumLesson,
  CurriculumReviewSection,
} from '../types/index.ts';

export interface SharedQuestionEnrichment {
  prompt?: string;
  explanation?: string;
  itemKind: CurriculumItemKind;
  lessonOrder?: number;
  lessonTitle?: string;
}

export interface QureoSharedArabicLevel {
  num: number;
  curriculumLevelCode: number;
  title: string;
  chapterKind: 'lessons' | 'comprehension_check';
  lessons: CurriculumLesson[];
  reviewSection: CurriculumReviewSection;
  questionMeta: Record<string, SharedQuestionEnrichment>;
}

export const QUREO_JAVA_SHARED_AR_AUDIT = {
  "levelsCount": 42,
  "lessonsCount": 124,
  "lessonExercisesCount": 450,
  "matchedExistingQuestionsCount": 254,
  "unmatchedOrExtraPdfReviewCount": 12,
  "existingSharedQuestionsCount": 260
} as const;

export const QUREO_JAVA_SHARED_LEVELS_AR: QureoSharedArabicLevel[] = [
  {
    "num": 1,
    "curriculumLevelCode": 90001,
    "title": "مقدمة",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "ما هي البرمجة؟ (١)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": ")انضم إلى ريكي في محادثة! أجب عن أسئلة ريكي(.\nلنلعب على الكمبيوتر لاحقًا!\nأريد أن ألعب به!",
            "answer": "البرمجة تتيح لك إنشاء الألعاب والمواقع والتطبيقات وغيرها. نعلم عليها صح"
          }
        ]
      },
      {
        "order": 2,
        "title": "ما هي البرمجة؟ (٢)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "كم عدد لغات البرمجة الموجودة في العالم؟",
            "answer": "أكثر من 100نوع",
            "explanation": "تحقّق مما تعلمته في هذا الدرس. تحقق من البنود أدناه واضغط على زر \"فهمت\"\nنعلم صح على الثلاث نقاط"
          }
        ]
      },
      {
        "order": 3,
        "title": "كيفية استخدام المحرر",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل.\nconsole.log(\"Hello\");",
            "answer": "console.log(\"Hello\");",
            "code": true,
            "explanation": "نكتب هذا الكود\nثم تشغيل الكود"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل.\nconsole.log(\"Good morning\");",
            "answer": "console.log(\"Good morning\");",
            "code": true,
            "explanation": "نكتب هذا الكود\nثم تشغيل الكود\nتحقّق مما تعلمته في هذا الدرس. تحقق من البنود أدناه واضغط على زر \"فهمت\"\nنعلم صح على الثلاث نقاط"
          }
        ]
      },
      {
        "order": 4,
        "title": "وحدة التحكم",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "ماذا تُسمى الشاشة السوداء التي تكتب فيها برنامجك؟",
            "answer": "المحرر"
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل.\nconsole.log(\"Good evening\");",
            "answer": "console.log(\"Good evening\");",
            "code": true,
            "explanation": "نكتب هذا الكود\nتشغيل الكود"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 اعرض في وحدة التحكم \"Good night\"",
            "answer": "console.log(\"Good night\");",
            "code": true,
            "explanation": "نكتب هذا الكود\nتشغيل الكود"
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "ابحث عن الأخطاء في برنامجك.\nبمجرد أن تجد الخطأ، اضغط على \"تشغيل الكود\".\nنضغط تشغيل الكود\nفي هذاالسؤال لا تقم بعمل اي شئ وأكمل ..",
            "answer": ""
          },
          {
            "order": 5,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\nاعرض .في وحدة التحكم \"Good luck\"",
            "answer": "console.log(\"Good luck\")",
            "code": true,
            "explanation": "نكتب هذا الكود\nتشغيل الكود"
          }
        ]
      },
      {
        "order": 5,
        "title": "تعليق",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "تشغيل الكود"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "لنعدّل السطر الأول ليصبح نفس البرنامج كما في الأسفل:\n//When executed, the text is output to the console.",
            "answer": "//When executed, the text is output to the console.\nconsole.log(\"Hello\");",
            "code": true,
            "explanation": "نكتب الكود بهذا الشكل"
          }
        ]
      },
      {
        "order": 6,
        "title": "التعليق خارج البرنامج",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 ضع تعليقًا بالجملة\n\"Greetings for the day\".",
            "answer": "//Greetings for the day.\nconsole.log(\"Good morning\");\nconsole.log(\"Hello\");\nconsole.log(\"Good evening\");",
            "code": true,
            "explanation": "نكتب الكود بهذا الشكل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "لنعدّل السطر الثاني ليصبح نفس البرنامج كما في الأسفل:\n//console.log(\"Apple\");",
            "answer": "console.log(\"Eggs\");\n//console.log(\"Apple\");\nconsole.log(\"Milk\");",
            "code": true,
            "explanation": "نكتب الكود ليصبح هكذا"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "عدّل برنامجك كما يلي:\n.1 علّق البرنامج الذي يعرض .في وحدة التحكم \"Fish\"",
            "answer": "console.log(\"Lion\");\n//console.log(\"Fish\");\nconsole.log(\"Elephant\");\nconsole.log(\"Giraffe\");",
            "code": true,
            "explanation": "سؤال: هل يبدو كل شي جيدا حتي الان\nنعم ممتاز"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة الم ستوى الأول",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الم ستوى الأول",
        "prompt": "اختر البرنامج الصحيح لعرض .في وحدة التحكم \"Hello\""
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الم ستوى الأول",
        "prompt": "أنشئ برنامجك كما يلي:\nاعرض .في وحدة التحكم \"Good morning\""
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الم ستوى الأول",
        "prompt": "أنشئ برنامجك كما يلي:\nاعرض .في وحدة التحكم \"Programming\""
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الم ستوى الأول",
        "prompt": "أنشئ برنامجك كما يلي:\nاعرض .في وحدة التحكم \"Hello\""
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الم ستوى الأول",
        "prompt": "يرجى اختيار الطريقة الصحيحة لكتابة التعليق."
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الم ستوى الأول",
        "prompt": "علّق البرنامج بحيث تكون المخرجات كما يلي:\nHello.\nMy name is\nCody."
      }
    }
  },
  {
    "num": 2,
    "curriculumLevelCode": 90002,
    "title": "الحسابات والنصوص",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "كيف نعرض في وحدة التحكم",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "هل تتذكر البرنامج الذي يطبع الأحرف في وحدة التحكم ) ؟Console (\nبالطبع",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 اعرض .في وحدة التحكم \"Let's calculate.\"",
            "answer": "console.log(\"Let's calculate.\");",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل:\nconsole.log(\"1+1\");",
            "answer": "console.log(\"1+1\");",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "لنعدّل البرنامج ليصبح نفس ما يلي:\nconsole.log(1+1);",
            "answer": "console.log(1+1);",
            "code": true
          },
          {
            "order": 5,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 اجعل الكمبيوتر يحسب .ويعرض نتيجة الحساب في وحدة التحكم 1400+3600",
            "answer": "console.log(1400+3600);",
            "code": true
          }
        ]
      },
      {
        "order": 2,
        "title": "طرق الحساب",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\nاجعل الكمبيوتر يحسب .ويعرض نتيجة الحساب في وحدة التحكم 432+345",
            "answer": "console.log(432+345);",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\nاجعل الكمبيوتر يحسب .ويعرض نتيجة الحساب في وحدة التحكم 100-50",
            "answer": "console.log(100 -50);",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\nاجعل الكمبيوتر يحسب .ويعرض نتيجة الحساب في وحدة التحكم 6×5",
            "answer": "console.log(5*6);",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\nاجعل الكمبيوتر يحسب .ويعرض نتيجة الحساب في وحدة التحكم 5÷10",
            "answer": "console.log(10/5);",
            "code": true
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 اجعل الكمبيوتر يحسب .ويعرض نتيجة الحساب في وحدة التحكم 10000000000 × 10000000000",
            "answer": "console.log(10000000000*10000000000);",
            "code": true
          }
        ]
      },
      {
        "order": 3,
        "title": "التجميع (١)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.\nوحدة النقود المستخدمة في الدرس هي \"codycoins\" .",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل.\nوحدة النقود المستخدمة في الدرس هي \"codycoins\"",
            "answer": "+ +\nconsole.log(\"Set of 2 coffees \" + (250 * 2) + \" codycoins\");",
            "code": true,
            "explanation": "المطلوب هنا نكتب في النواقص علامتي\nليصبح الكود"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل.\nوحدة النقود المستخدمة في الدرس هي \"codycoins\" .\nconsole.log(\"Set of 2 coffees \" + (250 * 2) + \" codycoins\");",
            "answer": "(250 * 2)",
            "explanation": "المطلوب في النواقص كتابه"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": ""
          }
        ]
      },
      {
        "order": 4,
        "title": "التجميع (٢)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أكمل السطر الثاني من البرنامج كما في الأسفل:\nconsole.log(\"Set of 2 coffees \" + (250 * 2) + \" codycoins\");\nconsole.log(\"Set of 3 coffees \" + (250 * 3) + \" codycoins\");",
            "answer": "+ (250 * 3) +",
            "explanation": "في النواقص كتابه"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أكمل البرنامج كما في الأسفل:\nconsole.log(\"One muffin \" + (320 * 1) + \" codycoins\");",
            "answer": "+ (320 * 1) +",
            "explanation": "كتابة النواقص"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 اعرض .في وحدة التحكم \"Two muffins 640 codycoins\"\n)ولكن اجعل الكمبيوتر يحسب .))صيغة حساب سعر المافن × عدد المافن( ليظهر 2 640 × 320",
            "answer": "\" + (320 * 2) + \"",
            "explanation": "في النواقص كتابه"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثاني",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني",
        "prompt": "اختر البرنامج الصحيح لعرض نتيجة حساب .في وحدة التحكم 50+100"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني",
        "prompt": "اختر الرمز الصحيح للقسمة المستخدم في البرنامج."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني",
        "prompt": "اجعل الكمبيوتر يحسب\n19+40\nويعرض نتيجة الحساب في وحدة التحكم."
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني",
        "prompt": "اجعل الكمبيوتر يحسب\n7-2\nويعرض نتيجة الحساب في وحدة التحكم."
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني",
        "prompt": "اجعل الكمبيوتر يحسب\n15 ÷ 5\nويعرض نتيجة الحساب في وحدة التحكم."
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني",
        "prompt": "اختر البرنامج الصحيح لعرض .في وحدة التحكم \"Today is the 17th. 7 days ago was the 10th.\""
      },
      "6": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني",
        "prompt": "اجعل الكمبيوتر يحسب\n2*5\nويعرض\n.في وحدة التحكم \"The answer is 10.\"",
        "explanation": "نعدل الكود ليصبح بهذا الشكل"
      }
    }
  },
  {
    "num": 3,
    "curriculumLevelCode": 90003,
    "title": "المتغيرات",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "الإعلانات والإسنادات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا لعرض قيمة المتغيّر .في وحدة التحكم fish\nأدخل نفس البرنامج كما في الأسفل.\nconsole.log(fish);",
            "answer": "console.log(fish);\nlet fish;\nfish = 0;\nfish = fish + 3;\nfish = fish + 7;\nconsole.log(fish);",
            "code": true,
            "explanation": "نضيف الكود في السطر الناقص\nليصبح الكود هكذا"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يعرض .في وحدة التحكم \"fish\"\nأدخل نفس البرنامج كما في الأسفل.\nconsole.log(\"fish\");",
            "answer": "console.log(\"fish\");\nlet fish;\nfish = 0;\nfish = fish + 3;\nfish = fish + 7;\nconsole.log(\"fish\");",
            "code": true,
            "explanation": "ليصبح"
          }
        ]
      },
      {
        "order": 2,
        "title": "تدريب على المتغيّرات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أعلن المتغيّر ، fish + 12ثم أسند له ، fish + 8وأسند له 0، ثم أسند له ،fish\nوأنشئ برنامجًا لعرض قيمة المتغيّر في وحدة التحكم.\nأدخل نفس البرنامج كما في الأسفل.\nlet fish;\nfish = 0;\nfish = fish + 8;\nfish = fish + 12;\nconsole.log(fish);",
            "answer": "let fish;\nfish = 0;\nfish = fish + 8;\nfish = fish + 12;\nconsole.log(fish);",
            "code": true,
            "explanation": "نكتب الكود كما هو"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 أعلن المتغيّر apple\n.2 أسند 0إلى المتغيّر apple\n.3 أسند قيمة 5مضافة إلى apple\n.4 أسند قيمة 8مضافة إلى apple\n.5 اعرض قيمة في وحدة التحكم apple",
            "answer": "let apple;\napple = 0;\napple = apple + 5;\napple = apple + 8;\nconsole.log(apple);",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 أعلن المتغيّر allowance\n.2 أسند 700إلى allowance\n.3 أسند 1500إلى allowance\n.4 اعرض قيمة في وحدة التحكم allowance",
            "answer": "let allowance;\nallowance = 700;\nallowance = allowance + 1500;\nconsole.log(allowance);",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثالث",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث",
        "prompt": "اختر البرنامج الصحيح لإعلان المتغيّر score ."
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث",
        "prompt": "اختر البرنامج الصحيح لعرض قيمة المتغيّر .في وحدة التحكم score\nتم بالفعل إعلان المتغيّر .وإسناد قيمة له score"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث",
        "prompt": "أنشئ برنامجك كما يلي:\n.1 أعلن المتغيّر number\nملاحظة: إذا ضغطت على \"Run Code\"، فلن يكون هناك أي مخرجات في وحدة التحكم.\nلذلك، بعد الإعلان، اضغط على \"Answer\" ."
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث",
        "prompt": "في السطر الثاني، أدخل البرنامج الذي أنشأته كما يلي:\n.1 أسند 100إلى المتغيّر number\nملاحظة: إذا ضغطت على \"Run Code\"، فلن يكون هناك أي مخرجات في وحدة التحكم .\nلذلك، بعد الإسناد، اضغط على \"Answer\" .",
        "explanation": "نضيف هذا السطر\nليصبح الكود"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث",
        "prompt": "في السطر الثالث، أدخل البرنامج الذي أنشأته كما يلي:\n.1 اعرض قيمة المتغيّر في وحدة التحكم number\nأنشئ برنامجًا لعرض قيمة .في وحدة التحكم number",
        "explanation": "نضيف هذا السطر\nليصبح الكود هكذا"
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث",
        "prompt": "بعد السطر الثالث، أدخل البرنامج الذي أنشأته كما يلي:\n.1 أسند قيمة المتغيّر مضافًا إليها number 10\n.2 اعرض قيمة المتغيّر .في وحدة التحكم number",
        "explanation": "اضافة السطرين للكود\nليصبح هكذا"
      }
    }
  },
  {
    "num": 4,
    "curriculumLevelCode": 90004,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة من 1 إلى 3",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اكتب الجملة كتعليق Write the program on the line below .\n.2 اطبع consoleفي الـ \"Good evening\"",
            "answer": "//Write the program on the line below.\nconsole.log(\"Good evening\");",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اطبع console .في الـ \"Bread and coffee for 350 codycoins\"\n)لاحظ أن الرقم 350يجب أن يُحسب بواسطة الكمبيوتر كـ (.)سعر الخبز والقهوة 200+150 )",
            "answer": "+ (200 + 150) +\nconsole.log(\"Bread and coffee for \" + (200 + 150) + \" codycoins\");",
            "code": true,
            "explanation": "نكتب في النواقص\nليصبح شكل الكود هكذا"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 أعلن المتغيّر num\n.2 أسند القيمة 2إلى num\n.3 أسند قيمة مضافًا إليها num 8\n.4 اطبع قيمة console .في الـ num",
            "answer": "let num;\nnum = 2;\nnum = num + 8;\nconsole.log(num);",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل اختبار المستوىالرابع",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوىالرابع",
        "prompt": "اختر البرنامج الصحيح لإخراج console .على الـ \"Hello\""
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوىالرابع",
        "prompt": "لإخراج console .على الـ \"Hello\""
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوىالرابع",
        "prompt": "أنشئ برنامجك كما يلي\nغيّر .إلى تعليق \"Leave this text.\"\nملاحظة: عند تنفيذ البرنامج سيُخرج \"Make the first line a comment.\"",
        "explanation": "اضافه شارتتين مايلين قبل اول سطر ليصبح الكود هكذا"
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوىالرابع",
        "prompt": "اختر البرنامج الصحيح الذي يجعل الحاسوب يحسب console .ويُخرج نتيجة العملية الحسابية على الـ \"5+7\""
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوىالرابع",
        "prompt": "اختر الرمز الصحيح للضرب المستخدم في البرنامج."
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوىالرابع",
        "prompt": "دع الحاسوب يحسب console .على الـ \"The answer is 15.\"ويُخرج \"3*5\""
      },
      "6": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوىالرابع",
        "prompt": "اختر التصريح الصحيح number . (للمتغير declaration ("
      },
      "7": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوىالرابع",
        "prompt": "أنشئ برنامجك كما يلي\n.1 صرّح عن المتغيّر num.\n.2 أسند القيمة 5إلى num\n.3 أخرج قيمة consoleعلى الـ num"
      }
    }
  },
  {
    "num": 5,
    "curriculumLevelCode": 90005,
    "title": "جملة if",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "كيفية كتابة المتغيّرات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي\n.1 صرّح عن المتغيّر fish\n.2 أسند 0إلى المتغيّر fish\n.3 اطبع قيمة المتغيّر في وحدة التحكم fish",
            "answer": "let fish;\nfish = 0;\nconsole.log(fish);",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل برنامجك كما يلي\nlet fish = 0;\nconsole.log(fish);",
            "answer": "let fish = 0;\nconsole.log(fish);",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي\n.1 صرّح عن المتغيّر .وأسنِد له القيمة apple 0\n.2 أسنِد القيمة 10مضافة إلى المتغيّر apple .\n.3 اطبع قيمة المتغيّر .في وحدة التحكم apple\nمع ذلك، يجب أن يُكتب البرنامج كاملاً في ثلاث أسطر.\n)يجب كتابة التصريح والإسناد الأولي في سطر واحد(.",
            "answer": "let apple = 0;\napple = apple + 10;\nconsole.log(apple);",
            "code": true
          }
        ]
      },
      {
        "order": 2,
        "title": "جملة if",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": ")أجب عن سؤال ريكي!(\nأي المواد واثق فيها؟\n•العلوم",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": ""
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "اسند 80للمتغيّر على \"Increased allowance!\"يساوي 100، أنشئ برنامجًا يخرج scienceوإذا كان المتغيّر ، science\n.وحدة التحكم\nأدخل البرنامج كما يلي.\n.1 اسند 80للمتغيّر science",
            "answer": "نكتب رقم 80في المكان الفارغ"
          }
        ]
      },
      {
        "order": 3,
        "title": "تدريب على if statement",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يخرج على وحدة التحكم .يساوي science 100إذا كان المتغيّر \"Increased allowance!\"\nأدخل نفس البرنامج كما يلي.\nif (science == 100){console.log(\"Increased allowance!\");}",
            "answer": "if (science == 100)",
            "code": true,
            "explanation": "نكتب في المكان الفارغ"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يخرج على وحدة التحكم .يساوي science 100إذا كان المتغيّر \"Increased allowance!\"\nأدخل البرنامج كما يلي.\nif (science == 100){console.log(\"Increased allowance!\");}",
            "answer": "{console.log(\"Increased allowance!\");}",
            "code": true,
            "explanation": "نكتب في المكان الفارغ"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يخرج على وحدة التحكم .يساوي science 100إذا كان المتغيّر \"Increased allowance!\"\nأدخل البرنامج كما يلي.\nlet science = 100;\nif (science == 100){console.log(\"Increased allowance!\");}",
            "answer": "let science = 100;\nif (science == 100){console.log(\"Increased allowance!\");}",
            "code": true,
            "explanation": "نكتب هذا الكود"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 صرّح بالمتغيّر وأسند له science 100\n.2 إذا كان المتغيّر \"Increased allowance!\"يساوي 100، أخرج science",
            "answer": "let science = 100;\nif (science == 100){console.log(\"Increased allowance!\");}",
            "code": true
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 صرّح بالمتغيّر وأسند له math 100\n.2 إذا كان المتغيّر \"Get a reward\"يساوي 100، أخرج math",
            "answer": "let math = 100;\nif (math == 100){console.log(\"Get a reward\");}",
            "code": true
          }
        ]
      },
      {
        "order": 4,
        "title": "كيفية عمل if statements",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "الحل نضغط تشغيل الكود بدون اي تعديل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "الحل نضغط تشغيل الكود بدون اي تعديل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "هل سيُخرج البرنامج التالي ؟ \"false\"أم \"true\"\nlet math = 80;\nconsole.log(math == 80);",
            "answer": "true"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الخامس",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس",
        "prompt": "أنشئ برنامجك كما يلي.\n.1 أعلن المتغيّر .وأسند له القيمة num 5\n.2 اطبع قيمة المتغيّر .في وحدة التحكم num\nمع ذلك، يجب أن يُكتب البرنامج كاملاً في سطرين )يُكتب التصريح وإسناد القيمة الأولية في سطر واحد(.\n)يجب أن يُكتب التصريح وإسناد القيمة الأولية في سطر واحد(."
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس",
        "prompt": "اختر برنامجًا يقول: \"إذا ~، إذن \". ________"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس",
        "prompt": "اختر عبارة الشرط \"قيمة المتغيّر .\"تساوي num 50"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس",
        "prompt": "أنشئ برنامجك كما يلي\n.1 أعلن المتغيّر .وأسند له num 100\n.2 إذا كان المتغيّر \"Correct\" .يساوي 100، اطبع num"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس",
        "prompt": "يرجى اختيار نتيجة إخراج البرنامج التالي.\nlet num = 200;\nconsole.log(num == 100)"
      }
    }
  },
  {
    "num": 6,
    "curriculumLevelCode": 90006,
    "title": "جمل if - else",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "جملة if-else",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": ")أجب عن سؤال ريكي!(\nالنتيجة ستظهر قريبًا، هل أنت واثق؟\n•أنا واثق",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n)1( صرّح عن المتغير .وأسند له القيمة science 100\n)2( إذا كان المتغير \"Increased allowance!\"يساوي 100، أخرج science",
            "answer": "let science = 100;\nif (science == 100){console.log(\"Increased allowance!\");}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أسند 80إلى المتغير .يساوي science 100إذا كان المتغير \"Increased allowance!\"وأخرج science\nإذا لم يكن \"Weeding the garden\" .يساوي 100، يخرج البرنامج science\nأدخل نفس البرنامج كما في الأسفل.\nelse {console.log(\"Weeding the garden\");}",
            "answer": "else {console.log(\"Weeding the garden\");}\nlet science = 80;\nif (science == 100){console.log(\"Increased allowance!\");}\nelse {console.log(\"Weeding the garden\");}",
            "code": true,
            "explanation": "نضيف هذا السطر في المكان المخصص له\nليصبح الكود هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n)1( إذا لم تكن قيمة المتغير \"No reward\" .تساوي 100، أخرج math",
            "answer": "else {console.log(\"No reward\");}\nlet math = 80;\nif (math == 100){console.log(\"Get reward\");}\nelse {console.log(\"No reward\");}",
            "code": true,
            "explanation": "نضيف هذا السطر في المكان المخصص له\nليصبح الكود هكذا"
          }
        ]
      },
      {
        "order": 2,
        "title": "تدريب على جمل if-else",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يخرج \"I still have some.\"يساوي 0، وإلا يخرج eggإذا كان المتغير \"Let's go buy some.\"\nأدخل نفس البرنامج كما في الأسفل.\nlet egg = 10;\nif (egg == 0){console.log(\"Let's go buy some.\");}\nelse {console.log(\"I still have some.\");}",
            "answer": "if (egg == 0)\nelse\nlet egg = 10;\nif (egg == 0){console.log(\"Let's go buy some.\");}\nelse {console.log(\"I still have some.\");}",
            "code": true,
            "explanation": "نكتب النواقص في المكان المخصص لها\nليصبح الشكل النهائي هكذا"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n)1( صرّح عن المتغير .وأسند له القيمة num 777\n)2( إذا كان المتغير \"lucky\" .يساوي 777، أخرج num\n)3( إذا لم يكن كذلك، أخرج \"better luck next time\" .",
            "answer": "let num = 777;\nif (num == 777){console.log(\"lucky\");}\nelse {console.log(\"better luck next time\");}",
            "code": true
          }
        ]
      },
      {
        "order": 3,
        "title": "المعامل (١)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط تشغيل بدون اي تعديل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يخرج \"No homework!\" .أقل من أو تساوي 50، وإلا mathإذا كانت قيمة المتغير \"Add homework\"\nلنعدّل البرنامج ليكون كما في الأسفل.\nif (math <= 50){console.log(\"Add homework\");}",
            "answer": "let math = 30;\nif (math <= 50){console.log(\"Add homework\");}\nelse {console.log(\"No homework!\");}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n)1( إذا كانت قيمة المتغير \"fail\" .وإلا ، \"pass\"أكبر من أو تساوي 70، أخرج word",
            "answer": "word >= 70\nlet word = 60;\nif (word >= 70){console.log(\"pass\");}\nelse {console.log(\"fail\");}",
            "code": true,
            "explanation": "نكتب في النواقص\nليكون الشكل النهائي للكود هكذا"
          }
        ]
      },
      {
        "order": 4,
        "title": "المعامل (٢)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n)1( إذا كانت قيمة المتغير \"Cannot ride\" .وإلا ، \"Can ride\"أكبر من 130، أخرج height",
            "answer": "height > 130\nlet height = 91;\nif (height > 130){console.log(\"Can ride\");}\nelse {console.log(\"Cannot ride\");}",
            "code": true,
            "explanation": "نكتب في النواقص\nليكون الكود النهائي هكذا"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n)1( إذا كانت قيمة المتغير \"Can ride\" .وإلا ، \"Cannot ride\"أقل من 80، يخرج البرنامج height\nالإخراج",
            "answer": "height < 80\nlet height = 91;\nif (height < 80){console.log(\"Cannot ride\");}\nelse {console.log(\"Can ride\");}",
            "code": true,
            "explanation": "نكتب في النواقص\nالكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يخرج \"Entry allowed\" .أقل من أو يساوي 16، وإلا ageإذا كان المتغير \"No entry\"\nأدخل نفس البرنامج كما في الأسفل.\nlet age = 15;\nif (age <= 16){console.log(\"No entry\");}\nelse {console.log(\"Entry allowed\");}",
            "answer": "let age = 15;\nif (age <= 16){console.log(\"No entry\");}\nelse {console.log(\"Entry allowed\");}",
            "code": true,
            "explanation": "نكتب الكود هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n)1( صرّح عن المتغير .وأسند له age 15\n)2( إذا كان المتغير \"Cannot jump\" .أكبر من أو يساوي 60، أخرج age\n)3( إذا لم يكن كذلك، أخرج \"Can jump\" .",
            "answer": "let age = 15;\nif (age >= 60){console.log(\"Cannot jump\");}\nelse {console.log(\"Can jump\");}",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى السادس",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس",
        "prompt": "اختر برنامجًا يقول إذا كان الشرط ~ فافعل B.وإلا فافعل ،A"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس",
        "prompt": "أنشئ برنامجك كما يلي.\n١( صرّح عن المتغيّر .وأسنِد له القيمة num 5\n٢( إذا كان المتغيّر \"Win\" .يساوي 10، أخرج num\n٣( وإلا، أخرج \"Lose\" ."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس",
        "prompt": "اختر برنامجًا يحتوي على التعبير الشرطي \"قيمة المتغيّر .\"أصغر من أو تساوي num 80"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس",
        "prompt": "اختر برنامجًا يحتوي على الشرط \"قيمة المتغيّر .\"أكبر من num 30"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس",
        "prompt": "أنشئ برنامجك كما يلي.\n١( إذا كانت قيمة المتغيّر \"Fail\" .؛ وإلا أخرج \"Pass\"أكبر من أو تساوي 60، أخرج score\nرجاءً لا تحذف البرنامج المكتوب مسبقًا، وأدخل فقط جزء التعبير الشرطي.",
        "explanation": "نكتب في النواقص\nشكل الكود النهائي"
      }
    }
  },
  {
    "num": 7,
    "curriculumLevelCode": 90007,
    "title": "Else if",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "جمل else if",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "في السطر الثالث، أدخل نفس البرنامج كما في الأسفل.\nelse if (num == 2){console.log(\"Pair of tickets to the aquarium\");}",
            "answer": "else if (num == 2){console.log(\"Pair of tickets to the aquarium\");}\nlet num = 2;\nif (num == 1){console.log(\"New bicycle\");}\nelse if (num == 2){console.log(\"Pair of tickets to the aquarium\");}",
            "code": true,
            "explanation": "نكتب هذا الكود في السطر الثالث بعد السطرين المكتوبين\nليصبح الشكل النهائي هكذا"
          }
        ]
      },
      {
        "order": 2,
        "title": "تدريب على else if (1)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "إذا كانت قيمة المتغيّر هي 2، يعرض البرنامج numوإذا لم يكن كذلك وكانت قيمة ، \"New bicycle\" هي 1، يعرض البرنامج num\n.في وحدة التحكم \"Pair of tickets to the aquarium\"\nفي السطر الرابع، أدخل برنامجك كما يلي.\nإذا لم يكن كذلك، وإذا كانت قيمة المتغيّر \"10 bags of potato chips\" . هي 3 ، اعرض num",
            "answer": "let num = 3;\nif (num == 1){console.log(\"New bicycle\");}\nelse if (num == 2){console.log(\"Pair of tickets to the aquarium\");}\nelse if (num == 3){console.log(\"10 bags of potato chips\");}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "إذا كان المتغيّر هي 2أو 3، يعرض البرنامج numوإذا لم يكن كذلك وكانت قيمة ، \"New bicycle\"يساوي 1، يعرض البرنامج num\n.في وحدة التحكم على التوالي\nفي السطر الخامس، أدخل برنامجك كما يلي.\nإذا لم يكن كذلك، وإذا كانت قيمة المتغيّر \"Illustrated book of sea creatures\" . هي 4 ، اعرض num",
            "answer": "let num = 4;\nif (num == 1){console.log(\"New bicycle\");}\nelse if (num == 2){console.log(\"Pair of tickets to the aquarium\");}\nelse if (num == 3){console.log(\"10 bags of potato chips\");}\nelse if (num == 4){console.log(\"Illustrated book of sea creatures\");}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "إذا كان المتغيّر وإذا لم يكن كذلك، فقد أنشأت برنامجًا لعرض المخرجات في وحدة التحكم إذا \"New bicycle\" ...يساوي 1، إذن num\n.تساوي 2أو 3أو 4على التوالي numكانت قيمة المتغيّر\nفي السطر السادس، أدخل برنامجك كما يلي.\nاعرض .إذا لم يتحقق أي تعبير شرطي \"Stickers\"\nملاحظة: تم بالفعل كتابة برنامج لإسناد 10إلى المتغيّر num.",
            "answer": "let num = 10;\nif (num == 1){console.log(\"New bicycle\");}\nelse if (num == 2){console.log(\"Pair of tickets to the aquarium\");}\nelse if (num == 3){console.log(\"10 bags of potato chips\");}\nelse if (num == 4){console.log(\"Illustrated book of sea creatures\");}\nelse{console.log(\"Stickers\");}",
            "code": true
          }
        ]
      },
      {
        "order": 3,
        "title": "تدريب على else if (2)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يعرض و ،أكبر من أو يساوي people 3إذا كان المتغيّر \"20% off\" ، people = 2إذا كان المتغيّر \"10% off\"\nو.في غير ذلك \"retail price\"\nأدخل نفس البرنامج كما في الأسفل.\nlet people = 3;\nif (people == 2){console.log(\"10% off\");}\nelse if (people >= 3){console.log(\"20% off\");}else {console.log(\"retail price\");}",
            "answer": "let people = 3;\nif (people == 2){console.log(\"10% off\");}\nelse if (people >= 3){console.log(\"20% off\");}\nelse {console.log(\"retail price\");}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يعرض \"I'm almost out of ويعرض ، egg = 0إذا كان المتغيّر \"I have to go buy more eggs\"\n.أكبر من egg 3إذا كانت قيمة \"I still have eggs\"إذا لم يكن كذلك، ويعرض eggs\"\nأنشئ برنامجك كما يلي.\nإذا كان المتغيّر \"I'm almost out of eggs\" .أصغر من أو يساوي 3، اعرض egg",
            "answer": "else if (egg <= 3){console.log(\"I'm almost out of eggs\");}\nlet egg = 2;\nif (egg == 0){console.log(\"I have to go buy more eggs\");}\nelse if (egg <= 3){console.log(\"I'm almost out of eggs\");}\nelse {console.log(\"I still have eggs\");}",
            "code": true,
            "explanation": "الشكل النهائي للكود"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "عند تشغيل هذا البرنامج، ما النتيجة التي ستحصل عليها؟",
            "answer": "تم عرض \"Less than or equal to 10\" ."
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": ""
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى السابع",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع",
        "prompt": "اختر برنامجًا يقول \"If ~, do A; if not, do B.\""
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع",
        "prompt": "في السطر الثالث، أدخل البرنامج الذي أنشأته كما يلي.\n.1 إذا لم يكن كذلك، وإذا كانت قيمة المتغيّر \"Two\" . هي 2، اعرض num",
        "explanation": "المطلوب اضافه هذا السطر الثالث\nليصبح الكود النهائي"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع",
        "prompt": "في السطر الثالث، أدخل البرنامج الذي أنشأته كما يلي.\n.1 إذا لم يكن كذلك، وإذا كانت قيمة المتغيّر \"Pass\" .أكبر من أو تساوي 80 ، اعرض score",
        "explanation": "اضافة السطر الثالث\nليصبح الكود النهائي"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع",
        "prompt": "اختر نتيجة المخرجات للبرنامج التالي.\nlet score = 62;\nif (score == 100){console.log(\"Perfect score\");}\nelse if (score >= 80){console.log(\"So close\");}\nelse if (score >= 60){console.log(\"Pass\");}"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع",
        "prompt": "أنشئ برنامجك كما يلي.\n.1 أعلن المتغيّر .وأسند له egg 5\n.2 إذا كان المتغيّر \"No stock\" .يساوي 0 ، اعرض egg\n.3 إذا لم يكن كذلك، وإذا كان المتغيّر \"Low stock\" .أقل من أو يساوي 3 ، اعرض egg\n.4 إذا لم يكن كذلك، اعرض \"In stock\" ."
      }
    }
  },
  {
    "num": 8,
    "curriculumLevelCode": 90008,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة من الفصل 5 إلى 7",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 أعلن المتغيّر .وأسند له (100في سطر واحدscience )\n.2 إذا كانت قيمة \"The reward is a cake\" .هي 100 ، اعرض science",
            "answer": "let science = 100;\nif (science == 100){console.log(\"The reward is a cake\");}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "هل سيعرض البرنامج التالي ؟ \"false\"أم \"true\"\nlet science = 80;\nconsole.log(science == 60);",
            "answer": "false"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "إذا كانت قيمة المتغيّر \"The reward is a cake\" . هي 100، سيعرض البرنامج science\nفي السطر الثالث، أدخل برنامجك كما يلي:\n.1 اعرض .إذا لم يتحقق التعبير الشرطي \"No reward\"",
            "answer": "let science = 80;\nif (science == 100){console.log(\"The reward is a cake\");}\nelse {console.log(\"No reward\");}",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "أنشئ برنامجًا يعرض \"No homework\" .أصغر من أو تساوي 50، وإلا يعرض testإذا كانت قيمة المتغيّر \"Homework\"\nأنشئ برنامجك كما يلي:\n.1 إذا كانت قيمة المتغيّر \"Homework\" .أصغر من أو تساوي 50، اعرض test",
            "answer": "if (test <= 50){console.log(\"Homework\");}\nlet test = 30;\nif (test <= 50){console.log(\"Homework\");}else {console.log(\"No homework\");}",
            "code": true,
            "explanation": "نكتب السطر الثاني هكذا\nليصبح الكود كامل هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 أعلن المتغيّر .وأسند له test 77\n.2 إذا كان المتغيّر \"Perfect score\" . اعرض ، test = 100\n.3 وإلا، إذا كان المتغيّر \"Pass\" . اعرض ، 75 ≥ test\n.4 إذا لم يتحقق الشرط، اعرض \"Make -up exam\" .",
            "answer": "let test = 77;\nif (test == 100){console.log(\"Perfect score\");}\nelse if (test >= 75){console.log(\"Pass\");}\nelse{console.log(\"Make -up exam\");}",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثامن",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن",
        "prompt": "أنشئ برنامجك كما يلي:\n)1( صرّح عن المتغيّر .وأعطه القيمة num 7\n)2( إذا كان المتغيّر \"Correct\" .يساوي 7، اطبع num"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن",
        "prompt": "اختر نتيجة الإخراج للبرنامج التالي:\nlet num = 10;\nconsole.log(num == 10);"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن",
        "prompt": "في السطر الثاني، أدخل البرنامج الذي أنشأته كما يلي:\n)1( إذا كانت قيمة المتغيّر \"Fail\" .وإلا اطبع ، \"Pass\"أكبر من أو تساوي 60، اطبع score\nملاحظة: أدخل فقط العبارة الشرطية.",
        "explanation": "نكتب في المكان الفارغ\nليصبح الكود هكذا"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن",
        "prompt": "اختر برنامجًا بالعبارة الشرطية: \"قيمة المتغيّر .\"أصغر من num 20"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن",
        "prompt": "أنشئ برنامجك كما يلي:\n)1( صرّح عن المتغيّر .وأعطه القيمة num 100\n)2( إذا كان المتغيّر \"correct\" .يساوي 100، اطبع num\n)3( إذا لم يكن كذلك، اطبع \"miss\" ."
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن",
        "prompt": "اختر نتيجة الإخراج للبرنامج التالي:\nlet score = 92;\nif (score == 100){console.log(\"Perfect score\");}\nelse if (score >= 80){console.log(\"So close\");}\nelse if (score >= 60){console.log(\"Pass\");}"
      },
      "6": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن",
        "prompt": "أنشئ برنامجًا كما يلي:\n)1( إذا كان المتغيّر \"A\".أصغر من أو يساوي 3، اطبع num\n)2( إذا لم يكن كذلك، وإذا كان \"B\".أكبر من أو يساوي 6، اطبع num\n)3( إذا لم يكن كذلك، اطبع \"C\".",
        "explanation": "نكتب النواقص في الاسطر هكذا بالترتيب\nليصبح شكل الكود النهائي"
      }
    }
  },
  {
    "num": 9,
    "curriculumLevelCode": 90009,
    "title": "العامل المنطقي",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "المعاملات المنطقية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يطبع .أكبر من أو يساوي fee 3000أكبر من أو يساوي 2والمتغيّر numberOfPeopleإذا كان المتغيّر \"20% off\"\nأدخل نفس البرنامج كما هو موضح أدناه.\nnumberOfPeople >= 2 && fee >= 3000",
            "answer": "numberOfPeople >= 2 && fee >= 3000\nlet numberOfPeople = 3;\nlet fee = 3500;\nif (numberOfPeople >= 2 && fee >= 3000){console.log(\"20% off\");}",
            "code": true,
            "explanation": "نكتب الكود التالي في المكان الناقص\nليصبح الكود النهائي هكذا"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يطبع .أكبر من أو يساوي fee 3000أكبر من أو يساوي 2والمتغيّر numberOfPeopleإذا كان المتغيّر \"20% off\"\nأدخل نفس البرنامج كما هو موضح أدناه.\nnumberOfPeople >= 2 && fee >= 3000",
            "answer": "numberOfPeople >= 2 && fee >= 3000\nlet numberOfPeople = 3;\nlet fee = 3500;\nif (numberOfPeople >= 2 && fee >= 3000){console.log(\"20% off\");}",
            "code": true,
            "explanation": "نكتب الكود التالي في المكان الناقص\nشكل الكود النهائي"
          }
        ]
      },
      {
        "order": 2,
        "title": "استخدام العوامل المنطقية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "\"الشرط 1؟\"&\"لكن ماذا تُسمّى علامة ، \"Condition 1 && Condition 2\"الشرط \"2 يُكتب هكذا and",
            "answer": "ampersand"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "\"الشرط 1؟\"|\"لكن ماذا تُسمّى علامة ، \"Condition 1 || Condition 2\"الشرط \"2 يُكتب هكذا or",
            "answer": "Vertical bar"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اعلن المتغير .وأسند له numberOfPeople 2\n.2 اعلن المتغير .وأسند له fee 3500\n.3 إذا كان المتغير \"Freeأكبر من أو يساوي 3000، يتم إخراج feeأكبر من أو يساوي 2وكان المتغير numberOfPeople\n.إلى وحدة التحكم mug\"",
            "answer": "let numberOfPeople = 2;\nlet fee = 3500;\nif (numberOfPeople >= 2 && fee >= 3000){console.log(\"Free mug\");}",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اعلن المتغير .وأسند له age 15\n.2 إذا كان المتغير .إلى وحدة التحكم \"30% off\"أقل من أو يساوي 12أو أكبر من أو يساوي 65، يتم إخراج age",
            "answer": "let age = 15;\nif (age <= 12 || age >= 65){console.log(\"30% off\");}",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى التاسع",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع",
        "prompt": "اختر برنامجًا يعني \"A and B\" ."
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع",
        "prompt": "اختر برنامجًا يعني \"A or B\" ."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع",
        "prompt": "الرجاء اختيار نتيجة الإخراج عند تنفيذ البرنامج التالي.\nlet age = 20;\nif (age <= 18 || age >= 60){console.log(\"20% OFF\");}\nelse{console.log(\"Regular Price\");}"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع",
        "prompt": "الرجاء إنشاء برنامج كما يلي.\n.1 إذا كان المتغيّر \"Condition met\" .يساوي 10، اطبعbيساوي 5أوa\nملاحظة: أدخل التعبير الشرطي فقط.",
        "explanation": "المطلوب نكتب في المكان المخصص للاجابه\nليصبح الكود النهائي هكذا"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع",
        "prompt": "الرجاء إنشاء برنامج كما يلي.\n.1 إذا كان المتغيّر \"Condition met\" .أكبر من أو يساوي 3، اطبعbأكبر من أو يساوي 2وa\nملاحظة: أدخل التعبير الشرطي فقط",
        "explanation": "المطلوب نكتب في المكان المخصص للاجابه\nليصبح الكود النهائي"
      }
    }
  },
  {
    "num": 10,
    "curriculumLevelCode": 90010,
    "title": "العملية التكرارية",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "كسر السطر (في البرنامج)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو موضّح أدناه بعد السطر الثالث.\nif (numberOfPeople >= 2 && fee >= 3000) { console.log(\"Free mug\"); }",
            "answer": "if (numberOfPeople >= 2 && fee >= 3000) { console.log(\"Free mug\"); }\nlet numberOfPeople = 2;\nlet fee = 3500;\nif (numberOfPeople >= 2 && fee >= 3000) { console.log(\"Free mug\"); }",
            "code": true,
            "explanation": "كتابه الكود التالي في السطر الثالث\nليصبح الكود النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو موضّح أدناه بعد السطر الخامس.\nelse if (numberOfPeople >= 2 || fee >= 3000) { console.log(\"Complimentary cookie\"); }",
            "answer": "else if (numberOfPeople >= 2 || fee >= 3000) {console.log(\"Complimentary cookie\");}\nlet numberOfPeople = 2;\nlet fee = 3500;\nif (numberOfPeople >= 2 && fee >= 3000) {\nconsole.log(\"Free mug\");\n} else if (numberOfPeople >= 2 || fee >= 3000) {\nconsole.log(\"Complimentary cookie\");\n}",
            "code": true,
            "explanation": "كتابه السطر الخامس هكذا\nليصبح الكود النهائي"
          }
        ]
      },
      {
        "order": 2,
        "title": "العملية التكرارية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": ")قلها في عقلك 10مرات!( حرير، حرير، حرير...\nماذا تشرب البقرة؟\nماء",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "اضغط تشغيل الكود"
          }
        ]
      },
      {
        "order": 3,
        "title": "تدريب على for (1)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا يطبع كلمة .عشر مرات \"silk\"\nأدخل نفس البرنامج كما هو مبيّن أدناه.\n( let count = 0; count < 10; count = count + 1 )",
            "answer": "( let count = 0; count < 10; count = count + 1 )\nfor ( let count = 0; count < 10; count = count + 1 )\n{\nconsole.log(\"silk\");\n}",
            "code": true,
            "explanation": "كتابه هذا الكود في المكان المخصص الناقص\nليصبح الكود النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اطبع كلمة )console (.عشر مرات في وحدة التحكم \"deer\"\n.2 يجب أن يكون البرنامج مكوّنًا من 3أسطر.\n.3 اسم المتغيّر يجب أن يكون count .",
            "answer": "for (let count = 0; count < 10; count = count + 1) {\nconsole.log(\"deer\");\n}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اطبع .عشر مرات في وحدة التحكم \"campus\"\n.2 يجب أن يكون البرنامج كله مكوّناً من 3أسطر.\n.3 اسم المتغيّر يجب أن يكون count .",
            "answer": "for (let count = 0; count < 10; count = count + 1) {\nconsole.log(\"campus\");\n}",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "كامبَس: campas ... :كامبَس: campas ,كامبَسcampas ,\nماذا تستخدم لقياس الزوايا؟",
            "answer": "Protractor"
          }
        ]
      },
      {
        "order": 4,
        "title": "الزيادة (Increment)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اطبع .عشر مرات في وحدة التحكم \"campus\"\n•يجب أن يكون اسم المتغيّر count .",
            "answer": "let count = 0; count < 10; count = count + 1\nfor (let count = 0; count < 10; count = count + 1) {\nconsole.log(\"campus\");\n}",
            "code": true,
            "explanation": "المطلوب يكتب في المكان الناقص الكود التالي\nليصبح شكل الكود النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنا أُنشئ برنامجًا يَعرض .عشر مرات في وحدة التحكم \"campus\"\nأدخل نفس البرنامج كما هو مبيَّن أدناه.\nlet count = 0; count < 10; count++",
            "answer": "let count = 0; count < 10; count++\nfor (let count = 0; count < 10; count++) {\nconsole.log(\"campus\");\n}",
            "code": true,
            "explanation": "يكتب في المكان الناقص الكود التالي\nشكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو مبيَّن أدناه.\nfor (let i = 0; i < 10; i++) { console.log(\"genius\"); }",
            "answer": "for (let i = 0; i < 10; i++) { console.log(\"genius\"); }",
            "code": true
          }
        ]
      },
      {
        "order": 5,
        "title": "تدريب (2)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو مبيَّن أدناه.\nfor (let i = 0; i < 3; i++) { console.log(\"Red lorry, yellow lorry\"); }",
            "answer": "for (let i = 0; i < 3; i++) { console.log(\"Red lorry, yellow lorry\"); }",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو مبيَّن أدناه.\nfor (let i = 1; i < 3; i++) { console.log(\"Red lorry, yellow lorry\"); }",
            "answer": "for (let i = 1; i < 3; i++) { console.log(\"Red lorry, yellow lorry\"); }",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اعرض .مئة مرة في وحدة التحكم \"Red lorry, yellow lorry\"\n.2 يجب أن يتكوّن البرنامج بالكامل من 3أسطر.\n.3 اسم المتغيّر يجب أن يكون i.\n.4 استخدم عامل الزيادة increment operator (. (",
            "answer": "for (let i = 0; i < 100; i++) {\nconsole.log(\"Red lorry, yellow lorry\");\n}",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى العاشر",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى العاشر",
        "prompt": "اختر أول شيء ستكتبه في برنامج يمثّل \"إخراج الكلمة .\"إلى وحدة التحكم 10مرات متتالية apple"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى العاشر",
        "prompt": "اختر البرنامج الصحيح لإضافة 1إلى المتغيّر i."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى العاشر",
        "prompt": "يرجى اختيار الإجابة الصحيحة للبرنامج الذي يكرّر العملية المحدّدة 10مرات."
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى العاشر",
        "prompt": "أنشئ برنامجك كما يلي.\n.1 أخرج .إلى وحدة التحكم 5مرات \"Hello\"\nملاحظة: اسم المتغيّر .وأعطه القيمة 0في البدايةi\nملاحظة: استخدم عامل الزيادة increment operator (.(",
        "explanation": "يكتب في المكان المخصص الكود التالي\nليصبح الشكل النهائي للكود"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى العاشر",
        "prompt": "أنشئ برنامجك كما يلي.\n.1 أخرج .إلى وحدة التحكم 7مرات \"Hello\"\nملاحظة: اسم المتغيّر .وأعطه القيمة 0في البدايةi\nملاحظة: استخدم عامل الزيادة increment operator (.("
      }
    }
  },
  {
    "num": 11,
    "curriculumLevelCode": 90011,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة من 9 إلى 10",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 صرّح عن المتغير .وأعطه القيمة age 15\n.2 صرّح عن المتغير .وأعطه القيمة numberOfPeople 7\n.3 إذا كان المتغير أكبر من أو يساوي 5، اطبع على وحدة التحكم numberOfPeopleأقل من أو يساوي 18وكان المتغير age\n\"Student group discount\" .",
            "answer": "let age = 15;\nlet numberOfPeople = 7;\nif (age <= 18 && numberOfPeople >= 5) {\nconsole.log(\"Student group discount\");\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 صرّح عن المتغير .وأعطه القيمة age 15\n.2 إذا كان المتغير \"Discounts available\" .أقل من أو يساوي 15أو أكبر من أو يساوي 70، اطبع على وحدة التحكم age",
            "answer": "let age = 15;\nif (age <= 15 || age >= 70) {\nconsole.log(\"Discounts available\");\n}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اطبع .عشر مرات على وحدة التحكم \"Good morning\"\nملاحظة: يجب أن يكون البرنامج كله في ثلاث سطور.\nملاحظة: يكون اسم المتغير i.\nملاحظة: استخدم معامل الزيادة.",
            "answer": "for (let i = 0; i < 10; i++) {\nconsole.log(\"Good morning\");\n}",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 اطبع .خمس مرات على وحدة التحكم \"Go for it\"\nملاحظة: يجب أن يكون البرنامج كله ثلاث سطور.\nملاحظة: يكون اسم المتغير i.\nملاحظة: استخدم معامل الزيادة.",
            "answer": "for (let i = 0; i < 5; i++) {\nconsole.log(\"Go for it\");\n}",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة واختبار المستوى الحادي عشر",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى الحادي عشر",
        "prompt": "اختر البرنامج الذي يعني B\". \"أوA"
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى الحادي عشر",
        "prompt": "الرجاء اختيار ناتج تشغيل البرنامج أقل من أو يساوي\nlet num = 9;\nif (num <= 3 || num >= 7) {console.log(\"A\");}\nelse{console.log(\"B\");}"
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى الحادي عشر",
        "prompt": "اختر البرنامج الصحيح لإضافة 1إلى المتغير i."
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى الحادي عشر",
        "prompt": "اختر الإجابة الصحيحة للبرنامج الذي يكرر المعالجة 10مرات."
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى الحادي عشر",
        "prompt": "الرجاء اختيار ناتج تشغيل البرنامج أقل من أو يساوي\nfor (let i = 0; i < 2; i++) {\nconsole.log(\"Hello\");\n};"
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى الحادي عشر",
        "prompt": "اكتب برنامجك كما يلي أقل من أو يساوي\n.1 اطبع .عشر مرات في وحدة التحكم \"Good morning\"\nملاحظة: اسم المتغير هو .وعيّن له القيمة 0في البدايةi\nملاحظة: استخدم معامل الزيادة increment operator (.("
      },
      "6": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى الحادي عشر",
        "prompt": "اكتب برنامجك كما يلي أقل من أو يساوي\n.1 إذا كان المتغير \"Condition met\" .أكبر من أو يساوي 3، اطبعbأكبر من أو يساوي 2وa\nملاحظة: أدخل التعبير الشرطي فقط.",
        "explanation": "نكتب الكود في المكان الناقص المخصص له\nليصبح شكل الكود النهائي"
      },
      "7": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى الحادي عشر",
        "prompt": "اكتب برنامجك كما يلي أقل من أو يساوي\n.1 اطبع .ثلاث مرات على وحدة التحكم \"Hello\"\nملاحظة: اسم المتغير يجب أن يكون .وقم بإسناد 0له في البدايةi\nملاحظة: استخدم عامل الزيادة increment operator (.(",
        "explanation": "نكتب الكود في المكان الناقص المخصص له\nالمربع الاول نكتب\nالمربع التاني نكتب\nليصبح الكود النهائي هكذا"
      }
    }
  },
  {
    "num": 12,
    "curriculumLevelCode": 90012,
    "title": "الدالة (1)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "ما هي الدالة؟",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل.\nconsole.log(Math.round(9.8));\nconsole.log(Math.round(10.3));\nconsole.log(Math.round(9.2));",
            "answer": "9.8\n10.3\n9.2\nconsole.log(Math.round(9.8));\nconsole.log(Math.round(10.3));\nconsole.log(Math.round(9.2));",
            "code": true,
            "explanation": "تعبئه الاماكن الفارغه بالنواقص\nاول مربع\nثاني مربع\nثالث مربع\nالشكل النهائي للكود"
          }
        ]
      },
      {
        "order": 2,
        "title": "ممارسة استخدام الدوال",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل.\nconsole.log(Math.round(10.6));",
            "answer": "console.log(Math.round(10.6));",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 قرّب العدد 9.7باستخدام الدالة )console (.واطبعه في وحدة التحكم Math.round",
            "answer": "console.log(Math.round(9.7));",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو موضّح أدناه.\nconsole.log(Math.max(5,10,50));",
            "answer": "console.log(Math.max(5,10,50));",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو موضّح أدناه.\nconsole.log(Math.min(5,10,50));",
            "answer": "console.log(Math.min(5,10,50));",
            "code": true
          }
        ]
      },
      {
        "order": 3,
        "title": "ما هي الدالة؟",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "دعنا نشغّل البرنامج دون تعديله.",
            "answer": "نضغط تشغيل الكود فقط"
          }
        ]
      },
      {
        "order": 4,
        "title": "ممارسة استخدام الدوال (2)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "أي نوع من البيتزا تريد؟\nبيتزا المأكولات البحرية",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو موضح أدناه.\nfunction split3(total) { }",
            "answer": "function split3(total) { }",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو موضح أدناه.\nlet result = total / 3;",
            "answer": "let result = total / 3;\nfunction split3(total) {\nlet result = total / 3;",
            "code": true,
            "explanation": "كتابه الكود في المكان الناقص في السطر الثاني\nشكل الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو موضح أدناه.\nreturn result;",
            "answer": "return result;\nfunction split3(total) {\nlet result = total / 3;\nreturn result;\n}",
            "code": true,
            "explanation": "كتابه الكود في السطر الثالث المكان المخصص له\nشكل الكود النهائي"
          },
          {
            "order": 5,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما هو موضح أدناه.\nconsole.log(split3(2800));",
            "answer": "console.log(split3(2800));\nfunction split3(total) {\nlet result = total / 3;\nreturn result;\n}\nconsole.log(split3(2800));",
            "code": true,
            "explanation": "كتابه الكود التالي في السطر الخامس المكان المخصص له\nشكل الكود النهائي"
          }
        ]
      },
      {
        "order": 5,
        "title": "ممارسة استخدام الدوال (٣)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "ما نوع المعالجة التي تريد أن يقوم بها ؟ Mr. 5 Split the Cost\nأريد أن يقسم المجموع على خمسة.",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 أنشئ دالة باسم total .وبوسيط باسم split5",
            "answer": "function split5(total)",
            "code": true,
            "explanation": "نكتب في السطر الاول"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ دالة باسم total .وبوسيط باسم split5\nأنشئ برنامجك كما يلي:\n.1 صرّح عن المتغيّر total / 5 .واكتب فيه صيغة الحساب result",
            "answer": "let result = total / 5;\nfunction split5(total) {\nlet result = total / 5;\n}",
            "code": true,
            "explanation": "نكتب في السطر الثاني\nشكل الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ دالة باسم total .وبوسيط باسم split5\nأنشئ برنامجك كما يلي:\n.1 أعد قيمة المتغيّر result .",
            "answer": "return result;\nfunction split5(total) {\nlet result = total / 5;\nreturn result;\n}",
            "code": true,
            "explanation": "نكتب في السطر الثالث\nالكود النهائي كامل"
          },
          {
            "order": 5,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ دالة باسم total .وبوسيط باسم split5\nأنشئ برنامجك كما يلي:\n.1 مرّر الوسيط 12500إلى الدالة .وأخرج الناتج في وحدة التحكم split5",
            "answer": "console.log(split5(12500));\nfunction split5(total) {\nlet result = total / 5;\nreturn result;\n}\nconsole.log(split5(12500));",
            "code": true,
            "explanation": "نكتب في السطر الاخير المخصص\nالكود النهائي كامل"
          },
          {
            "order": 6,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 أنشئ دالة باسم num.ووسيط باسم calc5",
            "answer": "function calc5(num)",
            "code": true,
            "explanation": "نكتب في اول سطر"
          },
          {
            "order": 7,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "أنشئ دالة باسم num.ووسيط باسم calc5\nفي السطر الثاني، أدخل البرنامج الذي أنشأته كما يلي:\n.1 صرّح عن المتغير num * 5وأسنِد إليه صيغة الحساب result",
            "answer": "let result = num * 5;\nfunction calc5(num) {\nlet result = num * 5;\n}",
            "code": true,
            "explanation": "نكتب الكود في السطر الثاني\nالكود الكامل"
          },
          {
            "order": 8,
            "title": "السؤال السابع",
            "kind": "lesson",
            "prompt": "أنشئ دالة باسم num.ووسيط باسم calc5\nفي السطر الثالث، أدخل البرنامج الذي أنشأته كما يلي:\n.1 أعد قيمة المتغير result",
            "answer": "return result;\nfunction calc5(num) {\nlet result = num * 5;\nreturn result;\n}",
            "code": true,
            "explanation": "في السطر الثالث يكتب هذا الكود\nشكل الكود النهائي"
          },
          {
            "order": 9,
            "title": "السؤال الثامن",
            "kind": "lesson",
            "prompt": "أنشئ دالة باسم num.ووسيط باسم calc5\nفي السطر الخامس، أدخل البرنامج الذي أنشأته كما يلي:\n.1 مرّر الوسيط 10إلى الدالة .وأخرجه في وحدة التحكم calc5",
            "answer": "console.log(calc5(10));\nfunction calc5(num) {\nlet result = num * 5;\nreturn result;\n}\nconsole.log(calc5(10));",
            "code": true,
            "explanation": "في السطر الخامس يكتب هذا الكود\nشكل الكود النهائي"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثاني عشر",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني عشر",
        "prompt": "اختر البرنامج الصحيح لإنشاء دالة يكون اسمها num.واسم معاملها calc"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني عشر",
        "prompt": "اختر الدالة الصحيحة للتقريب."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني عشر",
        "prompt": "يرجى تحديد ناتج تشغيل البرنامج التالي:\nconsole.log(Math.max(20,40,60));"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني عشر",
        "prompt": "يرجى تحديد الإجابة الصحيحة التي ستُعرض في وحدة التحكم نتيجة تشغيل البرنامج التالي:\nfunction calc(num) {\nlet result = num * 3;\nreturn result; }\n}\nconsole.log(calc(5));"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني عشر",
        "prompt": "الرجاء إضافة برنامج يستدعي الدالة calc.\nضع 3كقيمة للمعامل.",
        "explanation": "نكتب في المكان المخصص\nليكون الشكل النهائي للكود"
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني عشر",
        "prompt": "الرجاء إضافة برنامج يعيد قيمة المتغيّر .إلى البرنامج الموصوف result",
        "explanation": "نكتب في المكان المخصص في السطر الثالث\nليصبح شكل الكود النهائي"
      }
    }
  },
  {
    "num": 13,
    "curriculumLevelCode": 90013,
    "title": "الدالة (2)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الدوال",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "ما هو الإخراج عند تشغيل هذا البرنامج؟\nconsole.log(Math.round(10.4));",
            "answer": "10"
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل.\nconsole.log(Math.max(5,50));",
            "answer": "console.log(Math.max(5,50));",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "لننشئ البرنامج التالي.\n.1 أخرج القيمتين الأدنى بين 5و50إلى وحدة التحكم باستخدام الدالة Math.min .",
            "answer": "console.log(Math.min(5,50));",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ دالة تجمع قيمتين عدديتين.\nأنشئ البرنامج التالي.\n.1 أنشئ دالة باسم num2و num1وأسماء الوسيطات sum\n.2 أسند resultإلى المتغير num1 + num2\n.3 أرجع المتغير result\nملاحظة: البرنامج المراد استدعاؤه يُدخل في قسم \"لنجرّب\" التالي.",
            "answer": "function sum(num1, num2) {\nlet result = num1 + num2;\nreturn result;\n}",
            "code": true
          },
          {
            "order": 5,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ دالة تجمع قيمتين عدديتين.\nأنشئ البرنامج التالي.\n.1 مرر الوسيطين 10و20إلى الدالة واستدعها للإخراج إلى وحدة التحكم sum",
            "answer": "console.log(sum(10, 20));\nfunction sum(num1, num2) {\nlet result = num1 + num2;\nreturn result;\n}\nconsole.log(sum(10, 20));",
            "code": true,
            "explanation": "نكتب في السطر الخامس الكود التالي\nليكون شكل الكود النهائي هكذا"
          }
        ]
      },
      {
        "order": 2,
        "title": "قطع الكسر",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.اضغط علي تشغيل الكود فقط",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما في الأسفل\nconsole.log(Math.round(10.5));\nconsole.log(Math.floor(10.5));",
            "answer": "console.log(Math.round(10.5));\nconsole.log(Math.floor(10.5));",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 مرر الوسيط 7.8إلى الدالة وأخرج إلى وحدة التحكم Math.floor",
            "answer": "console.log(Math.floor(7.8));",
            "code": true
          }
        ]
      },
      {
        "order": 3,
        "title": "كيفية إنشاء أعداد عشوائية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "اضغط فقط علي تشغيل الكود"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل البرنامج كما يلي.\nconsole.log(Math.random());",
            "answer": "console.log(Math.random());",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل البرنامج كما يلي\nMath.random() >= 0.5",
            "answer": "Math.random() >= 0.5\nif (Math.random() >= 0.5) { console.log(\"Lucky today\");} else { console.log(\"Unlucky\ntoday\");",
            "code": true,
            "explanation": "نكتب في السطر الاول في المكان المخصص\nليكون الكود النهائي\nكيف كان حظك اليوم؟\nظهر عندي الناتج “ Lucky today”"
          }
        ]
      },
      {
        "order": 4,
        "title": "تدريب على استخدام الدوال",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 استدع الدالة وأخرج إلى وحدة التحكم Math.random\nِ",
            "answer": "console.log(Math.random());",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\nconsole.log(Math.random() * 10);",
            "answer": "Math.random() * 10\nconsole.log(Math.random() * 10);",
            "code": true,
            "explanation": "يكتب في المكان المخصص\nليكون شكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\nconsole.log(Math.floor(Math.random() * 10));",
            "answer": "Math.floor\nconsole.log(Math.floor(Math.random() * 10));",
            "code": true,
            "explanation": "يكتب في المكان المخصص\nليكون الكود النهائي"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثالث عشر",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث عشر",
        "prompt": "اختر البرنامج الصحيح لإخراج القيم العشوائية."
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث عشر",
        "prompt": "اختر الدالة الصحيحة لقطع الكسور العشرية."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث عشر",
        "prompt": "\"اختر ناتج تشغيل البرنامج التالي.\nconsole.log(Math.floor(7.7));"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث عشر",
        "prompt": "\"أدخل البرنامج كما يلي.\n.1 استخدم الدالة للتقريب لـ 5.5وأخرج الناتج إلى وحدة التحكم.\n.2 استخدم الدالة للتقريب إلى أسفل للعدد 8.8إلى أقرب عدد صحيح وأخرج الناتج إلى وحدة التحكم.\nملاحظة: استخدم الدالتين Math.round .\"و Math.floor"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث عشر",
        "prompt": "أنشئ برنامجًا يقوم بإخراج \"حظ ممتاز\" إذا كانت القيمة العشوائية أكبر من أو تساوي 0.5، وإخراج \"حظ سيئ\" في غير ذلك.\nاستخدم الدالة .كانت القيمة العشوائية أكبر من أو تساوي if 0.5وأدخل عبارة الشرط Math.random()",
        "explanation": "يكتب في السطر الاول في المكان المخصص\nليكون الكود النهائي"
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث عشر",
        "prompt": "أنشئ برنامجًا يعيد عددًا صحيحًا عشوائيًا كما يلي:\n.1 استخدم الدالة .لإرجاع قيمة عددية عشوائية Math.random\n.2 اضرب القيمة العشوائية الناتجة في .10\n.3 استخدم الدالة . لإرجاع عدد صحيح Math.floor\nملاحظة: يجب أن يكون البرنامج في سطر واحد.",
        "explanation": "يكتب في المكان المخصص الكود التالي\nليكون الكود النهائي"
      }
    }
  },
  {
    "num": 14,
    "curriculumLevelCode": 90014,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة من الفصلين 12 إلى 13",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "أنشئ البرنامج كما يلي.\n.1 قرّب 5.7باستخدام الدالة console .وأخرج النتيجة في الـ Math.round",
            "answer": "console.log(Math.round(5.7));",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "أنشئ البرنامج كما يلي.\n.1 مرِّر الوسيط 5.5إلى الدالة console .وأخرج النتيجة في الـ Math.round\n.2 مرِّر الوسيط 5.5إلى الدالة console .وأخرج النتيجة في الـ Math.floor",
            "answer": "console.log(Math.round(5.5));\nconsole.log(Math.floor(5.5));",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "أنشئ البرنامج كما يلي.\n.1 مرِّر الوسيطين 10و 20إلى الدالة console .وأخرج النتيجة في الـ Math.max\n.2 مرِّر الوسيطين 10و 20إلى الدالة console .وأخرج النتيجة في الـ Math.min",
            "answer": "console.log(Math.max(10,20));\nconsole.log(Math.min(10,20));",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "أنشئ البرنامج كما يلي.\n.1 استدع الدالة console .وأخرج النتيجة في الـ Math.random\nِ",
            "answer": "console.log(Math.random());",
            "code": true
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "أنشئ دالة بحيث عند تمرير المبلغ الكلي لها تُرجع القيمة مقسومة على .4\nأنشئ البرنامج كما يلي:\n.1 أنشئ دالة باسم total .واسم وسيطها split4\n.2 صرّح عن متغير باسم total / 4 .وأسند إليه المعادلة result\n.3 أرجع قيمة المتغير result .\n.4 مرّر الوسيط 1200إلى الدالة console .وأخرج النتيجة في الـ split4",
            "answer": "function split4(total) {\nlet result = total / 4;\nreturn result;\n}\nconsole.log(split4(1200));",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل اختبار المستوى الرابع عشر",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوى الرابع عشر",
        "prompt": "اختر الدالة الصحيحة للتقريب."
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوى الرابع عشر",
        "prompt": "\"اختر ناتج تشغيل البرنامج التالي.\nconsole.log(Math.max(10,50,100));"
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوى الرابع عشر",
        "prompt": "اختر البرنامج الصحيح لإخراج القيم العددية العشوائية."
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوى الرابع عشر",
        "prompt": "\"اختر ناتج تشغيل البرنامج التالي.\nconsole.log(Math.floor(12.8));"
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوى الرابع عشر",
        "prompt": "أنشئ برنامجًا يعيد عددًا صحيحًا عشوائيًا كما يلي.\n.1 استخدم الدالة .لإرجاع قيمة عددية عشوائية Math.random\n.2 اضرب القيمة العددية العشوائية المُعادة في .10\n.3 استخدم الدالة . لإرجاع عدد صحيح Math.floor\nملاحظة: البرنامج في سطر واحد.",
        "explanation": "يكتب الكود التالي في المكان المخصص\nشكل الكود كامل"
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوى الرابع عشر",
        "prompt": "اختر البرنامج الصحيح لإنشاء دالة يكون اسمها numواسم الوسيط sum"
      },
      "6": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوى الرابع عشر",
        "prompt": "أضف برنامجًا يُرجع قيمة المتغيّر .إلى البرنامج الموصوف result",
        "explanation": "يكتب في السطر الثالث\nشكل الكود النهائي"
      },
      "7": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار المستوى الرابع عشر",
        "prompt": "أضف برنامجًا يستدعي الدالة calc.\nأدخل 7كوسيط.",
        "explanation": "يكتب في السطر الخامس في المكان المخصص\nليكون شكل الكود النهائي"
      }
    }
  },
  {
    "num": 15,
    "curriculumLevelCode": 90015,
    "title": "الأنواع",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "إسناد الأحرف",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 صرّح عن المتغير .وأسند له القيمة fee 1000",
            "answer": "let fee = 1000;\nlet fee = 1000;\nif (fee == 1000) {\nconsole.log(\"50 codycoins off\");\n}",
            "code": true,
            "explanation": "نكتب في السطر الاول\nشكل الكود النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 صرّح عن المتغير \"1000 codycoins\" .وأسند له القيمة fee",
            "answer": "let fee = \"1000 codycoins\";\nlet fee = \"1000 codycoins\";\nif (fee == \"1000 codycoins\") {\nconsole.log(\"50 codycoins off\");\n}",
            "code": true,
            "explanation": "نكتب في السطر الاول\nليكون شكل الكود النهائي"
          }
        ]
      },
      {
        "order": 2,
        "title": "أنواع البيانات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "ما نوع البرنامج التالي؟\nconsole.log(\"Good morning.\");\nسلسلة نصية",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "ما نوع البرنامج التالي؟\nconsole.log(10);\nالقيمة العددية",
            "answer": ""
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "ما نوع البرنامج التالي؟\nconsole.log(\"5+7\");\nسلسلة نصية",
            "answer": ""
          }
        ]
      },
      {
        "order": 3,
        "title": "تحديد النوع",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "اضغط تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "اضغط تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما يلي.\nconsole.log(typeof 500);\nconsole.log(typeof \"500 codycoins\");",
            "answer": "console.log(typeof 500);\nconsole.log(typeof \"500 codycoins\");",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 على الكمبيوتر أن يحدد نوع البيانات لـ .ويخرج النتيجة إلى الكونسول \"100\"",
            "answer": "console.log(typeof \"100\");",
            "code": true
          }
        ]
      },
      {
        "order": 4,
        "title": "مقارنة القيم والأنواع",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "اضغط تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "اضغط تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما يلي.\nconsole.log(1 === 1);",
            "answer": "1 === 1\nconsole.log(1 === 1);",
            "code": true,
            "explanation": "نكتب الناقص في الكود\nشكل الكود كامل"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "ما النتيجة التي تعتقد أنها ستظهر عند تشغيل البرنامج التالي؟\n)انتبه لعدد علامات .)=\nconsole.log(100 == \"100\");",
            "answer": "true"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "ما النتيجة التي تعتقد أنها ستظهر عند تشغيل البرنامج التالي؟\n)انتبه لعدد علامات .)=\nconsole.log(100 === 500);",
            "answer": "false"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "ما النتيجة التي تعتقد أنها ستظهر عند تشغيل البرنامج التالي؟\n)انتبه لعدد علامات .)=\nconsole.log(\"Good morning\" === \"Good morning\");",
            "answer": "true"
          },
          {
            "order": 7,
            "title": "السؤال السابع",
            "kind": "lesson",
            "prompt": "ما النتيجة التي تعتقد أنها ستظهر عند تشغيل البرنامج التالي؟\n)انتبه لعدد علامات .)=\nconsole.log(\"Good morning\" === \"Good night\");",
            "answer": "false"
          }
        ]
      },
      {
        "order": 5,
        "title": "التحويل بين الأنواع",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "اضغط تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\nconsole.log(Number(\"10\"));\nconsole.log(String(500));",
            "answer": "console.log(Number(\"10\"));\nconsole.log(String(500));",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الخامس عشر",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس عشر",
        "prompt": "اختر نوع البيانات الصحيح أدناه.\nconsole.log(\"50+30\");"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس عشر",
        "prompt": "اختر البرنامج الصحيح الذي يُخرج string **. **"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس عشر",
        "prompt": "اختر ناتج تنفيذ البرنامج التالي.\nconsole.log(100 === 500);"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس عشر",
        "prompt": "اختر ناتج تنفيذ البرنامج التالي.\nconsole.log(Number(\"Hello\"));"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس عشر",
        "prompt": "أنشئ برنامجك كما يلي.\n.1 حدد نوع البيانات لـ ` .في الحاسوب واطبعه في وحدة التحكم \"7\"`"
      }
    }
  },
  {
    "num": 16,
    "curriculumLevelCode": 90016,
    "title": "المصفوفة",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "ما هي المصفوفة؟",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "اضغط علي تشغيل الكود فقط"
          }
        ]
      },
      {
        "order": 2,
        "title": "ممارسة المصفوفات (1)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\nlet tempList = [36, 36, 26, 27, 28, 33, 36];",
            "answer": "let tempList = [36, 36, 26, 27, 28, 33, 36];",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل البرنامج كما يلي.\nconsole.log(tempList[2]);",
            "answer": "console.log(tempList[2]);\nlet tempList = [36, 36, 26, 27, 28, 33, 36];\nconsole.log(tempList[2]);",
            "code": true,
            "explanation": "نكتب في السطر الثاني الكود التالي\nشكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 استخرج 33المسندة إلى المتغير .وأخرجها إلى وحدة التحكم tempList",
            "answer": "console.log(tempList[5]);\nlet tempList = [36, 36, 26, 27, 28, 33, 36];\nconsole.log(tempList[5]);",
            "code": true,
            "explanation": "نكتب في السطر الثاني الكود التالي\nشكل الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 أخرج قيمة المتغير .إلى وحدة التحكم tempList",
            "answer": "console.log(tempList);\nlet tempList = [36, 36, 26, 27, 28, 33, 36];\nconsole.log(tempList);",
            "code": true,
            "explanation": "نكتب الكود التالي في السطر الثاني\nشكل الكود النهائي"
          }
        ]
      },
      {
        "order": 3,
        "title": "المصفوفات وجمل for",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\nlet tempList = [36, 36, 26, 27, 28, 33, 36];",
            "answer": "let tempList = [36, 36, 26, 27, 28, 33, 36];",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما يلي.\nlet total = 0;\nfor(let i = 0; i < 7; i++){\ntotal = total + tempList[i];\n}\nconsole.log(total);",
            "answer": "let total = 0;\nfor(let i = 0; i < 7; i++){\ntotal = total + tempList[i];\n}\nconsole.log(total);\nlet tempList = [36, 36, 26, 27, 28, 33, 36];\nlet total = 0;\nfor(let i = 0; i < 7; i++){\ntotal = total + tempList[i];\n}\nconsole.log(total);",
            "code": true,
            "explanation": "نكتب الكود من السطر الثاني ونترك السطر الاول كما هو\nشكل الكود النهائي كامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل نفس البرنامج كما يلي.\nconsole.log(total / 7);",
            "answer": "total / 7\nlet tempList = [36, 36, 26, 27, 28, 33, 36];\nlet total = 0;\nfor(let i = 0; i < 7; i++){\ntotal = total + tempList[i];\n}\nconsole.log(total / 7);",
            "code": true,
            "explanation": "نضع الكود في اخر سطر في المكان المخصص له\nشكل الكود النهائي"
          }
        ]
      },
      {
        "order": 4,
        "title": "ممارسة المصفوفات (2)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "المسافات المقطوعة هي 5كم، 2كم، 4كم، 1كم، 3كم، و3كم.\nأنشئ برنامجك كما يلي.\n.1 أسند مصفوفة إلى المتغير runLogs .\nملاحظة: أدخل القيم العددية للمسافات في المصفوفة.",
            "answer": "let runLogs = [5, 2, 4, 1, 3, 3];",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا لحساب متوسط مسافة الجري.\nأدخل نفس البرنامج كما يلي في السطور 2إلى .5\nlet total = 0;\nfor (let i = 0; i < 6; i++) {\ntotal = total + runLogs[i];\n}",
            "answer": "let total = 0;\nfor (let i = 0; i < 6; i++) {\ntotal = total + runLogs[i];\n}\nlet runLogs = [5, 2, 4, 1, 3, 3];\nlet total = 0;\nfor (let i = 0; i < 6; i++) {\ntotal = total + runLogs[i];\n}\nconsole.log(total);",
            "code": true,
            "explanation": "كتابه الكود التالي من السطر الثاني الي الخامس وترك باقي السطور كما هي\nالشكل النهائي للكود"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا لحساب متوسط مسافة الجري.\nأدخل البرنامج كما يلي.\nconsole.log(total / 6);",
            "answer": "console.log(total / 6);\nlet runLogs = [5, 2, 4, 1, 3, 3];\nlet total = 0;\nfor (let i = 0; i < 6; i++) {\ntotal = total + runLogs[i];\n}\nconsole.log(total / 6);",
            "code": true,
            "explanation": "كتابه الكود التالي في السطر السادس\nشكل الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا لحساب متوسط عدد الخطوات خلال مدة 6أيام.\nأنشئ برنامجك كما يلي.\nملاحظة: أنشئه بعد السطر الثاني.\n.1 صرّح عن المتغير .وأسند إليه total 0\n.2 كرر .ست مرات total = total + steps[i]\n.3 أخرج إلى وحدة التحكم القيمة العددية الناتجة من قسمة المتغير على عدد الأيام tota",
            "answer": "let total = 0;\nfor (let i = 0; i < 6; i++) {\ntotal = total + steps[i];\n}\nconsole.log(total / 6);\nlet steps = [16000, 12000, 14605, 9920, 13805, 14500];\nlet total = 0;\nfor (let i = 0; i < 6; i++) {\ntotal = total + steps[i];\n}\nconsole.log(total / 6);",
            "code": true,
            "explanation": "نكتب من السطر الثاني الكود التالي\nشكل الكود النهائي"
          }
        ]
      },
      {
        "order": 5,
        "title": "طول المصفوفة",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 أضف قيمًا إلى المصفوفة\nملاحظة: القيم المطلوب إضافتها30 :، 28، 29",
            "answer": "30, 28, 29\nlet tempList = [36, 36, 26, 27, 28, 33, 36, 30, 28, 29];",
            "code": true,
            "explanation": "اضافة الارقام بهذا الشكل في المكان المطلوب\nالشكل النهائي للكود"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\nconsole.log(tempList.length);",
            "answer": "console.log(tempList.length);\nlet tempList = [36, 36, 26, 27, 28, 33, 36, 30, 28, 29];\nconsole.log(tempList.length);",
            "code": true,
            "explanation": "اضافة الكود في السطر الثاني\nشكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي.\n.1 أخرج طول المصفوفة إلى وحدة التحكم",
            "answer": "console.log(tempList.length);\nlet tempList = [36, 36, 26, 27, 28, 33, 36, 30, 28, 29, 26, 30, 31, 28];\nconsole.log(tempList.length);",
            "code": true,
            "explanation": "اضافة الكود التالي في السطر الثاني\nالشكل النهائي للكود"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى السادس عشر",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس عشر",
        "prompt": "ضع القيم التالية في المصفوفة.\n5، 10، 15\nملاحظة: لن يتم إخراج أي شيء عند التنفيذ.",
        "explanation": "يكتب ماداخل الاقواس وهذا الشكل النهائي للكود"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس عشر",
        "prompt": "اختر ناتج تنفيذ البرنامج التالي.\nlet num = [5, 10, 15, 20, 25];\nconsole.log(num[2]);"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس عشر",
        "prompt": "اطبع جميع القيم في المصفوفة على وحدة التحكم.\nملاحظة: لا تدخل القيم مباشرة.\nملاحظة: لا تحذف البرنامج المكتوب، بل أضف البرنامج داخل console.log .",
        "explanation": "الكتابه في المكان المخصص\nليكون الشكل النهائي للكود"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس عشر",
        "prompt": "اختر ناتج تنفيذ البرنامج التالي.\nlet num = [1, 2, 3];\nlet sum = 0;\nfor (let i = 0; i < 3; i++) {\nsum = sum + num[i];\n}\nconsole.log(sum);"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس عشر",
        "prompt": "اطبع طول المصفوفة على وحدة التحكم.\nملاحظة: لا تدخل القيمة العددية للطول مباشرة.",
        "explanation": "نكتب في المكان المخصص\nليكون شكل الكود النهائي"
      }
    }
  },
  {
    "num": 17,
    "curriculumLevelCode": 90017,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة من 15 إلى 16",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "أدخل نفس البرنامج كما هو موضح أدناه.\nconsole.log(typeof 500);\nconsole.log(typeof \"500codycoins\");",
            "answer": "console.log(typeof 500);\nconsole.log(typeof \"500codycoins\");",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "أدخل نفس البرنامج كما هو موضح أدناه.\nconsole.log(1 === \"1\");",
            "answer": "console.log(1 === \"1\");",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "أدخل البرنامج كما يلي.\nconsole.log(Number(\"5\"));\nconsole.log(String(10));",
            "answer": "console.log(Number(\"5\"));\nconsole.log(String(10));",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "درجة الحرارة هي 10°، 15°، 13°، 16°، 14°، 12°، و 17°.\nأدخل نفس البرنامج كما هو موضح أدناه.",
            "answer": "let tempList = [10, 15, 13, 16, 14, 12, 17];\nconsole.log(tempList[2]);",
            "code": true
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "درجة الحرارة هي 5°، 8°، 7°، 10°، 6°، و 9°.\nأنشئ برنامجك كما يلي.\n.1 أسند مصفوفة إلى المتغير tempList .\nملاحظة: ضع القيم العددية للحرارة في المصفوفة.",
            "answer": "let tempList = [5, 8, 7, 10, 6, 9];",
            "code": true
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "review",
            "prompt": "أنشئ برنامجًا لإخراج متوسط درجة الحرارة خلال فترة 6أيام.\nأنشئ برنامجك كما يلي.\n.1 صرّح عن متغير .وأسند إليه total 0\n.2 كرّر . ست مرات total = total + tempList[i]\n.3 اطبع على وحدة التحكم القيمة العددية الناتجة عن قسمة .على عدد الأيام total",
            "answer": "let total = 0;\nfor (let i = 0; i < 6; i++) {\ntotal = total + tempList[i];\n}\nconsole.log(total / 6);\nlet tempList = [5, 8, 7, 10, 6, 9];\nlet total = 0;\nfor (let i = 0; i < 6; i++) {\ntotal = total + tempList[i];\n}\nconsole.log(total / 6);",
            "code": true,
            "explanation": "اكتب من السطر الثاني بعد السطر الاول المكتوب الكود التالي\nليصبح شكل الكود النهائي"
          },
          {
            "order": 7,
            "title": "السؤال السابع",
            "kind": "review",
            "prompt": "أنشئ برنامجًا لإخراج عدد القيم في المصفوفة.\nأدخل البرنامج كما يلي.\n.1 اطبع طول المصفوفة على وحدة التحكم.",
            "answer": "tempList.length\nlet tempList = [5, 8, 7, 10, 6, 9, 10, 7, 6, 11, 13, 8, 8, 7];\nconsole.log(tempList.length);",
            "code": true,
            "explanation": "اكتب في السطر الثاني المكان المخصص للكتابه\nليصبح شكل الكود النهائي"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى السابع عشر",
      "kind": "review",
      "matchedQuestionIndices": [],
      "extraExercises": [
        {
          "order": 1,
          "title": "السؤال الأول",
          "kind": "review",
          "prompt": "اختر نوع البيانات الصحيح أدناه.\nconsole.log(\"11\");",
          "answer": "String"
        },
        {
          "order": 2,
          "title": "السؤال الثاني",
          "kind": "review",
          "prompt": "اختر البرنامج الصحيح الذي يُخرج \"string\" .",
          "answer": "console.log(typeof \"50\");",
          "code": true
        },
        {
          "order": 3,
          "title": "السؤال الثالث",
          "kind": "review",
          "prompt": "اختر ناتج تنفيذ البرنامج التالي.\nconsole.log(200 === 20);",
          "answer": "false"
        },
        {
          "order": 4,
          "title": "السؤال الرابع",
          "kind": "review",
          "prompt": "اختر ناتج تنفيذ البرنامج التالي.\nconsole.log(Number(\"value\"));",
          "answer": "NaN"
        },
        {
          "order": 5,
          "title": "السؤال الخامس",
          "kind": "review",
          "prompt": "أنشئ البرنامج كما يلي:\n.1 الحاسوب يحدد نوع البيانات 100ويطبعه في وحدة التحكم.",
          "answer": "console.log(typeof 100)",
          "code": true
        },
        {
          "order": 6,
          "title": "السؤال السادس",
          "kind": "review",
          "prompt": "ضع القيم التالية في المصفوفة:\n10, 50, 100, 150\nلن يظهر أي مخرجات عند التنفيذ.",
          "answer": "10, 50, 100, 150\nlet num = [10, 50, 100, 150 ];",
          "code": true,
          "explanation": "نكتب بين القوسين المكتوبين\nليكون الشكل النهائي للكود"
        },
        {
          "order": 7,
          "title": "السؤال السابع",
          "kind": "review",
          "prompt": "اختر ناتج تنفيذ البرنامج التالي.\nlet num = [5, 10, 15, 20, 25];\nconsole.log(num[3]);",
          "answer": "20"
        },
        {
          "order": 8,
          "title": "السؤال الثامن",
          "kind": "review",
          "prompt": "اطبع جميع القيم في المصفوفة إلى وحدة التحكم.\nلا تدخل القيم مباشرة.\nلا تحذف البرنامج المكتوب، بل أضف برنامجًا في console.log .",
          "answer": "num\nlet num = [2, 4, 6, 8, 10];\nconsole.log(num);",
          "code": true,
          "explanation": "نكتب في المكان المخصص في السطر الثاني بين القوسين\nليصبح شكل الكود النهائي"
        },
        {
          "order": 9,
          "title": "السؤال التاسع",
          "kind": "review",
          "prompt": "اختر ناتج تنفيذ البرنامج التالي.\nlet num = [2, 4, 6];\nlet sum = 0;\nfor (let i = 0; i < 3; i++) {\nsum = sum + num[i];\n}\nconsole.log(sum);",
          "answer": "12"
        },
        {
          "order": 10,
          "title": "السؤال العاشر",
          "kind": "review",
          "prompt": "اطبع طول المصفوفة إلى وحدة التحكم.\nلا تدخل الطول العددي مباشرة.",
          "answer": "num.length\nlet num = [2, 4, 6, 8, 10];\nconsole.log(num.length );",
          "code": true,
          "explanation": "نكتب في السطر الثاني بين القوسين\nليكون شكل الكود النهائي"
        }
      ],
      "alignmentNote": "تعارض موثق للمراجعة: تحتوي بيانات chaptersJs للمستوى 17 حاليًا على 6 أسئلة مكررة من المستوى 42 (let / a != 100 / while)، بينما يحتوي ملف PDF على 10 أسئلة فعلية لمراجعة المستوى 17 (الأنواع والمصفوفات). تم الإبقاء على الفهارس الحالية 0..5 دون حذف أو استبدال حفاظًا على مفاتيح التقدم، وحفظ أسئلة PDF الـ 10 في extraExercises."
    },
    "questionMeta": {}
  },
  {
    "num": 18,
    "curriculumLevelCode": 90018,
    "title": "HTML(1)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "ما هو HTML؟",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "",
            "answer": "لا يوجد به اسئله"
          }
        ]
      },
      {
        "order": 2,
        "title": "عرض النص",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "اعرض النص في المتصفح.\nاكتب في المحرر بنفس الطريقة كما هو موضح أدناه:\n<h1>Cody's Notepad</h1>",
            "answer": "<h1>\n</h1>\n<h1>Cody's Notepad</h1>",
            "code": true,
            "explanation": "نكتب في الخانات الفارغة\nليكون شكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "اعرض النص في المتصفح.\nاكتب في المحرر بنفس الطريقة كما هو موضح أدناه:\n<h3>Cody's Notepad</h3>\n<h6>Today's shopping list</h6>",
            "answer": "<h3>\n</h3>\n<h6>\n</h6>\n<h3>Cody's Notepad</h3>\n<h6>Today's shopping list</h6>",
            "code": true,
            "explanation": "نكتب في الخانات الفارغة\nليكون شكل الكود النهائي"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "اعرض النص في المتصفح.\nاكتب في المحرر بنفس الطريقة كما هو موضح أدناه في السطر الثالث:\n<p>Bread</p>",
            "answer": "<p>Bread</p>\n<h1>Cody's Notepad</h1>\n<h2>Today's shopping list</h2>\n<p>Bread</p>",
            "code": true,
            "explanation": "اكتب في السطر الثالث واترك اول سطرين كما هما\nليكون الشكل النهائي للكود"
          },
          {
            "order": 7,
            "title": "السؤال السابع",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 8,
            "title": "السؤال الثامن",
            "kind": "lesson",
            "prompt": "النص معروض في سطر جديد في المتصفح.\nاكتب في المحرر بنفس الطريقة الموضحة أدناه.\n<p>Bread<br>\nHam<br>\nCheese</p>",
            "answer": "<br>\n<br>\n<h1>Cody's Notepad</h1>\n<h2>Today's shopping list</h2>\n<p>Bread<br>\nHam<br>\nCheese</p>",
            "code": true,
            "explanation": "نكتب في الفراغات المطلوبه في السطر الثالث والرابع\nليكون الشكل النهائي للكود"
          }
        ]
      },
      {
        "order": 3,
        "title": "القوائم",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ قائمة تسوّق واعرضها في المتصفح.\nاكتب كود :كما هو موضح أدناه HTML\n.1 استخدم وسم s Notebook’ : Rick لعرض h1\n.2 استخدم وسم : Shopping List لعرض h2\n.3 استخدم وسم : Tomato , Onion , Mushroom , Garlic لعرضp\n.4 استخدم وسم Mushroomو Onionو Tomatoلإضافة فاصل أسطر بين br",
            "answer": "<h1>Rick's Notebook</h1>\n<h2>Shopping List</h2>\n<p>Tomato<br>\nOnion<br>\nMushroom<br>\nGarlic</p>",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أنشئ قائمة نقطية واعرضها في المتصفّح.\nاكتب في المحرّر تمامًا كما هو موضّح أدناه.\n<h1>Shopping List</h1>\n<ul>\n<li>Tomato</li>\n<li>Onion</li>\n<li>Mushroom</li>\n<li>Garlic</li>\n</ul>",
            "answer": "<h1>Shopping List</h1>\n<ul>\n<li>Tomato</li>\n<li>Onion</li>\n<li>Mushroom</li>\n<li>Garlic</li>\n</ul>",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ قائمة تسوّق واعرضها في المتصفّح.\nاستخدم الكلمات و و وو ul li.المكتوبة في المحرّر كقائمة نقطية باستخدام الوسمين Tomato Onion Mushroom Garlic\nأنشئ قائمة نقطية باستخدام الوسمين و ul li.",
            "answer": "<h1>Shopping List</h1>\n<ul>\n<li>Tomato</li>\n<li>Onion</li>\n<li>Mushroom</li>\n<li>Garlic</li>\n</ul>",
            "code": true,
            "explanation": "امسح او عدل الكود ليصبح هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ جدول الحصص واعرضه في المتصفّح.\nاكتب في المحرّر تمامًا كما هو موضّح أدناه.\n<h1>Tomorrow's Schedule</h1>\n<ol>\n<li>Science</li>\n<li>Math</li>\n<li>Music</li>\n<li>History</li>\n<li>Physical Education</li>\n</ol>",
            "answer": "<h1>Tomorrow's Schedule</h1>\n<ol>\n<li>Science</li>\n<li>Math</li>\n<li>Music</li>\n<li>History</li>\n<li>Physical Education</li>\n</ol>",
            "code": true,
            "explanation": "امسح او عدل الكود ليكون هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "أنشِئ جدول حصص واعرضه في المتصفح.\nاستخدم وسمَي و .لإنشاء قائمة مرقّمة من: العلوم، الرياضيات، الموسيقى، التاريخ، والتربية البدنية كما هو مكتوب في المحرّر ol li",
            "answer": "<h1>Tomorrow's Schedule</h1>\n<ol>\n<li>Science</li>\n<li>Math</li>\n<li>Music</li>\n<li>History</li>\n<li>Physical Education</li>\n</ol>",
            "code": true,
            "explanation": "امسح او عدل الكود ليكون هكذا"
          }
        ]
      },
      {
        "order": 4,
        "title": "عرض الصور",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "اعرض صورة كاري رايس في المتصفح.\nاكتب في المحرر بنفس الطريقة كما هو مبيّن أدناه في السطر الثالث.\n<li>Curry rice<img></li>",
            "answer": "<img>\n<h1>Cooking Wishlist</h1>\n<ul>\n<li>Curry rice<img></li>\n<li>Japanese rice omelette</li>\n</ul>",
            "code": true,
            "explanation": "نكتب في الخانه المخصص للكتابه في السطر الثالث\nليصبح الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "اعرض صورة كاري رايس في المتصفح.\nاكتب في المحرر كما هو موضّح أدناه:\n<li>Curry rice<img src=\"curry.png\"></li>",
            "answer": "<h1>Cooking Wishlist</h1>\n<ul>\n<li>Curry rice<img src=\"curry.png\"></li>\n<li>Japanese rice omelette</li>\n</ul>",
            "code": true,
            "explanation": "نمسح او نعدل الكود ليصبح هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "اعرض صورة كاري رايس في المتصفح.\nاكتب في المحرر كما هو موضّح أدناه:\n<li>Curry rice<br><img src=\"curry.png\"></li>",
            "answer": "<br>\n<h1>Cooking Wishlist</h1>\n<ul>\n<li>Curry rice<br><img src=\"curry.png\"></li>\n<li>Japanese rice omelette</li>\n</ul>",
            "code": true,
            "explanation": "نكتب في الخانه المخصص في السطر الثالث\nليصبح الكود النهائي"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "اعرض صورة أومليت الأرز الياباني في المتصفح.\nأضف الوسم في السطر الرابع كما يلي:\n.1 انقل .إلى سطر جديد Japanese rice omelette\n.2 استخدم وسم .لعرض الصورة التالية <img>\nملاحظة: -الخاصيةsrc :\nملاحظة: -اسم الصورةomelette.png :",
            "answer": "<h1>Cooking Wishlist</h1>\n<ul>\n<li>Curry rice<br><img src=\"curry.png\"></li>\n<li>Japanese rice omelette<br><img src=\"omelette.png\"></li>\n</ul>",
            "code": true,
            "explanation": "امسح او عدل الكود ليصبح هكذا"
          },
          {
            "order": 7,
            "title": "السؤال السابع",
            "kind": "lesson",
            "prompt": "اعرض صورة معكرونة في المتصفح(pasta (.\nاكتب في المحرر بالطريقة نفسها كما هو موضح في السطر الخامس:\n<li>Pasta<br><img src=\"pasta.png\"></li>",
            "answer": "<h1>Cooking Wishlist</h1>\n<ul>\n<li>Curry rice<br><img src=\"curry.png\"></li>\n<li>Japanese rice omelette<br><img src=\"omelette.png\"></li>\n<li>Pasta<br><img src=\"pasta.png\"></li>\n</ul>",
            "code": true,
            "explanation": "عدل او امسح الكود ليكون هكذا"
          },
          {
            "order": 8,
            "title": "السؤال الثامن",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 9,
            "title": "السؤال التاسع",
            "kind": "lesson",
            "prompt": "أضف وصفًا للصورة.\nاكتب في المحرر بنفس الطريقة كما هو موضح أدناه في السطرين 3و alt=\"Rice with spicy sauce\" :4\nalt=\"Japanese rice omelette with ketchup\"",
            "answer": "alt=\"Rice with spicy sauce\"\nalt=\"Japanese rice omelette with ketchup\"\n<h1>Cooking Wishlist</h1>\n<ul>\n<li>Curry rice<br><img src=\"miss.png\" alt=\"Rice with spicy sauce\"></li>\n<li>Japanese rice omelette<br><img src=\"miss.png\" alt=\"Japanese rice omelette with\nketchup\"></li>\n<li>Pasta<br><img src=\"pasta.png\" alt=\"Tomato sauce pasta\"></li>\n</ul>",
            "code": true,
            "explanation": "نكتب الاكواد التاليه في السطرين الثالث والرابع\nشكل الكود النهائي"
          }
        ]
      },
      {
        "order": 5,
        "title": "تعليق",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اعرض قائمة المشروبات في المتصفح.\nاكتب كود الـ :كما هو موضح أدناه HTML\n.1 استخدم وسم .في المتصفح Drink Menu لعرض <h1>\n.2 استخدم وسم :لعرض النص التالي <p>\nOrange juice: 200 codycoins\nApple juice: 150 codycoins\n.3 استخدم وسم Orange juice : 200 codycoin .لفصل السطر بعد <br>",
            "answer": "<h1>\n</h1>\n<p>\n<br>\n</p>\n<h1>Drink Menu</h1>\n<p>Orange juice: 200 codycoins<br>\nApple juice: 150 codycoins</p>",
            "code": true,
            "explanation": "ندخل البيانات التاليه في الخانات الفارغة بالترتيب\nليكون شكل الكود النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "اجعل السطر الأول من النص تعليقًا.",
            "answer": "<!--\n-->\n<!-- Prices will be revised next week. -->\n<h1>Drink Menu</h1>\n<p>Orange juice: 200 codycoins<br>\nApple juice: 150 codycoins</p>",
            "code": true,
            "explanation": "ندخل في الخانات الناقصة\nشكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "كيف كانت تجربتك الأولى مع ؟ HTML\nلقد كانت ممتعة!",
            "answer": ""
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثامن عشر",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن عشر",
        "prompt": "الرجاء إحاطة النص المكتوب بوسم h1."
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن عشر",
        "prompt": "اختر الطريقة الصحيحة لكتابة وسم p."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن عشر",
        "prompt": "اختر الوسم المناسب لاستخدامه في كسر السطر."
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن عشر",
        "prompt": "اختر الوسم المناسب لإنشاء قائمة منقّطة مثل الآتي:\n・Bananas\n・Oranges\n・Apples"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن عشر",
        "prompt": "اختر ما سيتم عرضه:\n<ol>\n<li>Cut ingredients</li>\n<li>Stir -fry</li>\n<li>Add seasonings</li>\n</ol>"
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن عشر",
        "prompt": "اختر الوسم لعرض صورة باسم الصورة image.png ."
      },
      "6": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن عشر",
        "prompt": "اختر الطريقة الصحيحة لكتابة الخاصية .التي تسمح لك بإضافة وصف للصورة alt"
      },
      "7": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن عشر",
        "prompt": "الرجاء كتابة تعليق على السطر الأول من النص.",
        "explanation": "نكتب في الخانات الناقصه في السطر الاول الاتي\nليصبح شكل الكود النهائي"
      }
    }
  },
  {
    "num": 19,
    "curriculumLevelCode": 90019,
    "title": "CSS(1)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "لون الحروف",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "تشغيل الكود فقط دون تغير اي شي",
            "answer": "قم بتشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "تشغيل الكود فقط دون تغير اي شي",
            "answer": "قم بتشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "\"غيّر لون النص داخل وسم .إلى الأحمر h1\nاكتب .كما يلي CSS\nh1{\ncolor: red;\n}",
            "answer": "h1{\ncolor: red;\n}",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "غيّر لون النص في وسم .إلى الأزرق h1\nلنُعيد كتابة القيم بالطريقة نفسها.\nh1{\ncolor: blue;\n}",
            "answer": "h1{\ncolor: blue;\n}",
            "code": true,
            "explanation": "امسح او عدل الكود ليصبح هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "غيّر لون نص وسم .إلى الأحمرp\nاكتب .بالطريقة نفسها بدءًا من السطر الرابع CSS\np{\ncolor: red;\n}",
            "answer": "p{\ncolor: red;\n}\nh1{\ncolor: blue;\n}\np{\ncolor: red;\n}",
            "code": true,
            "explanation": "اترك اول ثلاث سطور كما هما ومن السطر الرابع اكتب الكود التالي\nليصبح الكود النهائي"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "غيّر لون خلفية وسم .إلى الأصفر h1\nاكتب .كما يلي CSS\nbackground -color: yellow;",
            "answer": "background -color: yellow;\nh1{\ncolor: blue;\nbackground -color: yellow;\n}\np{\ncolor: red;\n}",
            "code": true,
            "explanation": "اكتب في السطر الثالث في المكان المخصص الاتي\nليكون شكل الكود النهائي"
          },
          {
            "order": 7,
            "title": "السؤال السابع",
            "kind": "lesson",
            "prompt": "غيّر لون خلفية وسم .إلى البرتقاليp\nاكتب .كما يلي CSS\nbackground -color: orange;",
            "answer": "background -color: orange;\nh1{\ncolor: red;\nbackground -color: yellow;\n}\np{\ncolor: blue;\nbackground -color: orange;\n}",
            "code": true,
            "explanation": "اكتب الكود التالي في المكان المخصص في السطر السابع\nليكون الكود النهائي"
          }
        ]
      },
      {
        "order": 2,
        "title": "سماكة وحجم الأحرف",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "تشغيل الكود فقط دون تغير اي شي",
            "answer": "قم بتشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "\"اكتب .كما يلي CSS\np {\nfont-weight: bold;\n}",
            "answer": "p {\nfont-weight: bold;\n}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "اجعل حروف وسم .بسُمك عادي p\nأعد كتابة القيمة إلى normal\np {\nfont-weight: normal;\n}",
            "answer": "p {\nfont-weight: normal;\n}",
            "code": true,
            "explanation": "امسح او عدل الكود ليصبح هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أدخل أي قيمة رقمية تريدها لمعرفة مدى سُمك الخط.\nأدخل 900للمتابعة.",
            "answer": "900\np {\nfont-weight: 900;\n}",
            "code": true,
            "explanation": "اكتب في الخانه الفارغه\nشكل الكود النهائي"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "صغّر حجم النص داخل وسم p.\nاكتب .كما يلي CSS\np {\nfont-size : 10px;\n}",
            "answer": "p {\nfont-size : 10px;\n}",
            "code": true
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "كبّر حجم النص داخل وسم p.\nاكتب .كما يلي CSS\np {\nfont-size : 50px;\n}",
            "answer": "p {\nfont-size : 50px;\n}",
            "code": true
          }
        ]
      },
      {
        "order": 3,
        "title": "الفئة (class)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "تشغيل الكود فقط دون تغير اي شي",
            "answer": "قم بتشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "ليكن لون نص وسم . أزرق وأخضرp\nاكتب .كما يلي CSS\np{\ncolor: blue;\n}\np{\ncolor: green;\n}",
            "answer": "p{\ncolor: blue;\n}\np{\ncolor: green;\n}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أضف اسم صنف p. (لوسم class (\nاكتب اسم الصنف في الـ .كما يلي HTML\n<p class=\"sea\">Let's go to the sea.</p>\n<p class=\"mountains\">Let's go to the mountains.</p>",
            "answer": "class=\"sea\"\nclass=\"mountains\"\n<p class=\"sea\">Let's go to the sea.</p>\n<p class=\"mountains\">Let's go to the mountains.</p>",
            "code": true,
            "explanation": "اكتب في الخانات الفارغه\nالشكل النهائي للكود"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "ليكن لون نص وسم . أزرق وأخضرp\nاكتب أسماء الأصناف بالطريقة نفسها:\n.sea{\ncolor: blue;\n}\n.mountains{\ncolor: green;\n}",
            "answer": ".sea\n.mountains\n.sea{\ncolor: blue;\n}\n.mountains{\ncolor: green;\n}",
            "code": true,
            "explanation": "نكتب في الخانات الفارغة\nشكل الكود النهائي"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "أضف اسم صنف p. (لوسم class (\nلنسمِّ الأصناف كما يلي:\n(1) <p>Apple</p> has the class name \"apple\"\n(2) <p>Watermelon</p> is named by the class \"watermelon\"",
            "answer": "class=\"apple\"\nclass=\"watermelon\"\n<p class=\"apple\">Apple</p>\n<p class=\"watermelon\">Watermelon</p>",
            "code": true,
            "explanation": "نكتب في الخانات الفارغة\nشكل الكود النهائي"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "غيّر لون الصنفين و apple watermelon .\nاكتب .كما يلي CSS\n.apple{\ncolor:red;\n}\n.watermelon{\ncolor:green;\n}",
            "answer": ".apple{\ncolor:red;\n}\n.watermelon{\ncolor:green;\n}",
            "code": true
          }
        ]
      },
      {
        "order": 4,
        "title": "تعليق",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "ماذا تود أن تصنع في المستقبل؟\nموقع الكتروني",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أضِف تعليقًا في المحرّر.\nاكتب .كما يلي CSS\n/* Change the color of the text of the h1 tag to red. */",
            "answer": "/*\n/* Change the color of the text of the h1 tag to red. */\nh1{\ncolor: red;\n}",
            "code": true,
            "explanation": "نكتب في الخانات الفارغة\nملاحظة: /\nليصبح شكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "ينبغي أن يكون السطر الأول من نص .تعليقًا HTML",
            "answer": "<!--\n-->\n<!-- Let's give a class name -->\n<p class=\"apple\">Apple</p>\n<p class=\"watermelon\">Watermelon</p>",
            "code": true,
            "explanation": "نكتب في الخانات الفارغة\nشكل الكود النهائي"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى التاسع عشر",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ],
      "alignmentNote": "ملاحظة مصدرية: ورد عنوان الفصل في رأس صفحة PDF بصيغة «CSS (2)» سهوًا بينما المعتمد في t.md ومنهج المستوى 19 هو «CSS(1)»."
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع عشر",
        "prompt": "حدد الـ \"h1\".كـ selector\nلن يتم عرض أي شيء في المتصفح.",
        "explanation": "نكتب في البدايه\nاو نمسح او نعدل الكود ليصبح هكذا"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع عشر",
        "prompt": "حدد القيمة \"blue.\"\nلن يتم عرض أي شيء في المتصفح.",
        "explanation": "نكتب في السطر الثاني\nاو نمسح او نعدل الكود ليصبح هكذا"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع عشر",
        "prompt": "اختر الوصف الصحيح لخاصية color ."
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع عشر",
        "prompt": "اختر الوصف الصحيح لخاصية background -color ."
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع عشر",
        "prompt": "اختر الوصف الصحيح لقيمة خاصية bold.عند كتابتها كـ font -weight"
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع عشر",
        "prompt": "اختر القيمة الصحيحة لخاصية font-size."
      },
      "6": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع عشر",
        "prompt": "\"يُحدد اسم الـ .إلى اللون الأزرق \"Dog\"لتغيير كلمة CSSكما يلي. اكتب class\nHTML\n<p class=\"dog\">Dog</p>\n<p class=\"cat\">Cat</p>",
        "explanation": "نكتب في اول الكود\nليصبح الشكل النهائي للكود"
      },
      "7": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع عشر",
        "prompt": "اترك تعليقًا في السطر الأول من النص.\nملاحظة: لن ترى أي شيء في متصفحك عند تشغيله.",
        "explanation": "نكتب في الخانات الفارغه\nملاحظة: /\nليكون شكل الكود النهائي"
      }
    }
  },
  {
    "num": 20,
    "curriculumLevelCode": 90020,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة من 18 إلى 19",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "review",
            "prompt": "أنشئ خطة سفر واعرضها في متصفحك.",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "اكتب .كما يلي HTML\n.1 استخدم وسم Travel Itinerary لعرض h1\n.2 استخدم وسم Packing List لعرض h2",
            "answer": "<h1>Travel Itinerary</h1>\n<h2>Packing List</h2>",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "أنشئ خطة سفر واعرضها في متصفحك.\nاكتب .كما يلي HTML\n.1 استخدم وسم Handkerchief .و Hatو Wallet لعرضp\n.2 استخدم وسم Hat.و Walletلكسر السطر بعد br",
            "answer": "<h1>Travel Itinerary</h1>\n<h2>Packing List</h2>\n<p>Wallet<br>\nHat<br>\nHandkerchief</p>",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "أنشئ خطة سفر واعرضها في متصفحك.\nاكتب .كما يلي ابتداءً من السطر الثالث HTML\n<h1>Travel Itinerary</h1>\n<h2>Packing List</h2>",
            "answer": "<h1>Travel Itinerary</h1>\n<h2>Packing List</h2>\n<ul>\n<li>Wallet</li>\n<li>Hat</li>\n<li>Handkerchief</li>\n</ul>",
            "code": true,
            "explanation": "امسح او عدل الكود ليصبح هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "أنشئ قائمة مُرقّمة لطريقة عمل حساء الطماطم واعرضها في المتصفح.\nلنستخدم وسمي .لإنشاء قائمة مُرقّمة للعناصر المكتوبة من السطر الثالث وما بعده liو ol",
            "answer": "<h1>How to Make Tomato Soup</h1>\n<ol>\n<li>Boil water</li>\n<li>Add ingredients</li>\n<li>Adjust the seasoning</li>\n</ol>",
            "code": true
          },
          {
            "order": 6,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "اعرض صورة كودي في متصفحك.\nاكتب في المحرّر تمامًا كما يلي في السطر الثالث.\n<img src=\"cody.png\">",
            "answer": "<h1>Cody's Page</h1>\n<p>My name is Cody.</p>\n<img src=\"cody.png\">",
            "code": true
          },
          {
            "order": 7,
            "title": "السؤال السادس",
            "kind": "review",
            "prompt": "اعرض صورة كودي في متصفحك.\nاكتب في المحرّر تمامًا كما يلي في السطر الثالث.\n<img src=\"miss.png\" alt=\"Cody's striking pose\">",
            "answer": "<h1>Cody's Page</h1>\n<p>My name is Cody.</p>\n<img src=\"miss.png\" alt=\"Cody's striking pose\">",
            "code": true
          },
          {
            "order": 8,
            "title": "السؤال السابع",
            "kind": "review",
            "prompt": "غيّر لون النص داخل وسم .إلى الأحمر h1\nلنكتب .بالطريقة نفسها CSS\nh1{ color: red; }",
            "answer": "h1{ color: red; }",
            "code": true
          },
          {
            "order": 9,
            "title": "السؤال الثامن",
            "kind": "review",
            "prompt": "غيّر لون خلفية وسم )bold (.عريضًا p إلى الأصفر واجعل نص وسم h1\nاكتب .كما هو مطلوب CSS\n.1 حدّد h1في background -colorلقيمة خاصية yellow\n.2 اجعل قيمة خاصية bold. هيpفي font -weight\nملاحظة: لا تحذف .المكتوب أصلاً CSS",
            "answer": "h1 {\ncolor: red;\nbackground -color: yellow;\n}\np {\nfont-weight: bold;\n}",
            "code": true
          },
          {
            "order": 10,
            "title": "السؤال التاسع",
            "kind": "review",
            "prompt": "حدّد اسم صنف p. (داخل وسم class (\nاكتب اسم الصنف في .كما يلي ابتداءً من السطر الثاني HTML\n<p class=\"japanese\">Konnichiwa</p>\n<p class=\"english\">Hello</p>\n<p class=\"french\">Bonjour</p>",
            "answer": "<h1>Greetings of the World</h1>\n<p class=\"japanese\">Konnichiwa</p>\n<p class=\"english\">Hello</p>\n<p class=\"french\">Bonjour</p>",
            "code": true
          },
          {
            "order": 11,
            "title": "السؤال العاشر",
            "kind": "review",
            "prompt": "مكنك تغيير لون كل سطر عبر تحديد اسم الصنف في المُحدِّد selector (. (\nاكتب .بالطريقة نفسها ابتداءً من السطر CSS 8\n.japanese{\ncolor: lime;\n}\n.english{\ncolor: purple;\n}\n.french{\ncolor: navy;\n}",
            "answer": ".japanese{\ncolor: lime;\n}\n.english{\ncolor: purple;\n}\n.french{\ncolor: navy;\n}\nh1 {\ncolor: red;\nbackground -color: yellow;\n}\np {\nfont-weight: bold;\n}\n.japanese{\ncolor: lime;\n}\n.english{\ncolor: purple;\n}\n.french{\ncolor: navy;\n}",
            "code": true,
            "explanation": "اكتب الكود التالي من السطر الثامن\nليصبح شكل الكود النهائي هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة واختبار المستوى العشرون",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "من فضلك ضع النص المكتوب داخل وسم p."
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "اختر الوسم المناسب لاستخدامه عند كسر السطر."
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "اختر الوسم المناسب لعرض صورة باسم \"image.png\" ."
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "يرجى اختيار نوع العرض الذي تريده.\n<ul>\n<li>strawberry</li>\n<li>cherry</li>\n<li>orange</li>\n</ul>"
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "حدد القيمة \"yellow\" .\nلن يتم عرض أي شيء في المتصفح."
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "اختر الوصف الصحيح لخاصية \"background -color\" ."
      },
      "6": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "اختر الوصف الصحيح لقيمة خاصية \"bold\" .عندما تكون \"font -weight\""
      },
      "7": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "حدد المُنتقِي h3. (كـ selector (\nلن يتم عرض أي شيء في المتصفح."
      },
      "8": {
        "itemKind": "exam",
        "lessonTitle": "حل مراجعة واختبار المستوى العشرون",
        "prompt": "تم تحديد اسم الصنف كما يلي. من فضلك اكتب .باللون الأزرق \"fish\"لجعل كلمة CSS\nHTML\n<p class=\"fish\">Fish</p>\n<p class=\"meat\">Meat</p>"
      }
    }
  },
  {
    "num": 21,
    "curriculumLevelCode": 90021,
    "title": "الشروط (4)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الشروط",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا كما يلي:\n.1 أعلن متغيّرًا باسم وأسند إليه science 100\n.2 إذا كان \" في وحدة التحكم \"Reward: steak\"يساوي \"100، فاطبع science",
            "answer": "let science = 100;\nif (science == 100) {\nconsole.log(\"Reward: steak\");\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "يرجى إنشاء برنامج يطبع تساوي 100، و إذا كانت science \"Reward: ice cream\"إذا كانت قيمة \"Reward: steak\"\n\"No games for 1 week.\"أكبر من أو تساوي 80، وإلا فاطبع science\nبدءًا من السطر 4، أنشئ برنامجًا كما يلي:\n.1 وإلا، إذا كان \"المتغيّر \"Reward: ice cream\"أكبر من أو يساوي \"80 فاطبع science\n.2 وإلا فاطبع \"No games for 1 week.\"",
            "answer": "} else if ( science >= 80 ){\nconsole.log(\"Reward: ice cream\");\n} else {\nconsole.log(\"No games for 1 week.\");\n}\nlet science = 80;\nif (science == 100) {\nconsole.log(\"Reward: steak\");\n} else if ( science >= 80 ){\nconsole.log(\"Reward: ice cream\");\n} else {\nconsole.log(\"No games for 1 week.\");\n}",
            "code": true,
            "explanation": "نكتب من السطر الرابع الي السطر الثامن هذا الكود\nليكون شكل الكود النهائي"
          }
        ]
      },
      {
        "order": 2,
        "title": "تدريب على العوامل",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أدخل الشرط: إذا كان المتغيّر .أكبر من أو يساوي score 80",
            "answer": "score >= 80\nlet score = 100;\nif (score >= 80) {\nconsole.log(\"Pass\");\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابه الكود\nليكون شكل الكود النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "أدخل الشرط: إذا كان المتغيّر .أصغر من أو يساوي score 40",
            "answer": "score <= 40\nlet score = 30;\nif (score <= 40) {\nconsole.log(\"Retest\");\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابه الكود\nليكون شكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أدخل الشرط: إذا كان codycoins .والمبلغ الإجمالي يساوي AND 3333أكبر من أو يساوي numberOfPeople 3",
            "answer": "numberOfPeople >= 3 && total == 3333\nlet numberOfPeople = 3;\nlet total = 3333;\nif (numberOfPeople >= 3 && total == 3333) {\nconsole.log(\"30% discount\");\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابه الكود\nليكون شكل الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أدخل الشرط: إذا كان codycoins .وكان المبلغ الإجمالي أكبر من أو يساوي OR 12000أكبر من أو يساوي numberOfPeople 10",
            "answer": "numberOfPeople >= 10 || total >= 12000\nlet numberOfPeople = 4;\nlet total = 13500;\nif (numberOfPeople >= 10 || total >= 12000) {\nconsole.log(\"Small Gift Present\");\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابه الكود\nليكون شكل الكود النهائي"
          }
        ]
      },
      {
        "order": 3,
        "title": "نطاق جمل if",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "انقر \"تشغيل الكود\" دون تعديل البرنامج.\nنضغط علي تشغيل الكود فقط\nسؤال\nهل سينتج عن هذا البرنامج خطأ؟\nlet science = 100;\nlet bonus = 5000;\nif (science == 100) {\nconsole.log(bonus + \" codycoins GET\");\n}",
            "answer": "let science = 100;\nif (science == 100) {\nlet bonus = 5000;\n}\nconsole.log(bonus + \" codycoins GET\");",
            "code": true,
            "explanation": "النتيجة: لا ينتج عنه خطأ\nسؤال\nهل سينتج عن هذا البرنامج خطأ؟\nالإجابة:النتيجة: ينتج عنه خطأ"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "انقر \"تشغيل الكود\" دون تعديل البرنامج.\nنضغط علي تشغيل الكود فقط\nسؤال\nهل سينتج عن هذا البرنامج خطأ؟\nlet score = 100;\nif (score == 100) {\nlet treat = \"book voucher\";\n}\nconsole.log(treat + \" GET\");",
            "answer": "النتيجة: ينتج عنه خطأ"
          }
        ]
      },
      {
        "order": 4,
        "title": "التفرعات الشرطية المتداخلة",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "هذا البرنامج يطبع rankأكبر من أو يساوي 80، ومن بين تلك الحالات، إذا كان المتغيّر scoreإذا كان المتغيّر \"Test Passed\"\n\"Trophy Acquired\" .يساوي 1، يطبع\nلنتحقق من المخرجات عندما يكون rank = 1 .و score = 90",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "لنتحقق من المخرجات عند تغيير المتغيّر .من 1إلى rank 3",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "لنتحقق من المخرجات عند تغيير المتغيّر .إلى rank 1من 90إلى 75وإرجاع المتغيّر score",
            "answer": "نضغط علي تشغيل الكود فقط"
          }
        ]
      },
      {
        "order": 5,
        "title": "ممارسة كتابة جملة if متداخلة",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا كما يلي:\n.1 أعلن متغيّرًا باسم وأسند إليه score 90\n.2 إذا كان المتغيّر إلى وحدة التحكم \"Test Passed\"أكبر من أو يساوي 80، فاطبع score",
            "answer": "let score = 90;\nif (score >= 80) {\nconsole.log(\"Test Passed\");\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع rankأكبر من أو يساوي 80، ومن بين تلك الحالات، إذا كان المتغيّر scoreإذا كان المتغيّر \"Test Passed\"\n\"Trophy Acquired\" .يساوي 1، يطبع\nأدخل البرنامج كما يلي، مع الانتباه لمواضع عبارات if:\nlet score = 90;\nlet rank = 1;\nif (score >= 80) {\nconsole.log(\"\"Test Passed\"\");\nif (rank == 1) {\nconsole.log(\"\"Trophy Acquired\"\");\n}\n}",
            "answer": "let score = 90;\nlet rank = 1;\nif (score >= 80) {\nconsole.log(\"Test Passed\");\nif (rank == 1) {\nconsole.log(\"Trophy Acquired\");\n}\n}",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا كما يلي:\n.1 أعلن متغيّرًا باسم وأسند إليه rank 1\n.2 إذا كان المتغيّر في وحدة التحكم \"Regional Champion\"يساوي 1، فاطبع rank",
            "answer": "let rank = 1;\nif (rank == 1) {\nconsole.log(\"Regional Champion\");\n}",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا كما يلي:\n.1 في السطر 2، أعلن متغيّرًا باسم وأسند إليه fishCaught 27\n.2 إذا كان المتغيّر في وحدة التحكم \"New Tournament Record\"أكبر من أو يساوي 30، فاطبع fishCaught",
            "answer": "let rank = 1;\nlet fishCaught = 27;\nif (rank == 1) {\nconsole.log(\"Regional Champion\");\nif (fishCaught >= 30) {\nconsole.log(\"New Tournament Record\");\n}\n}",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الحادي والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "اختر التعبير الصحيح للشرط \"المتغيّر .\"يساوي score 50"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "ًأضف شرطا ثانيًا إلى البرنامج المكتوب:\nإذا كان )console (.في وحدة التحكم \"B is larger\"اطبع ،B أصغر منA\nسيُكتب الشرط الثاني على الشكل التالي\"A < B\" . :",
        "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود النهائي"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "اختر التعبير الصحيح للشرط B\". \" أصغر منA"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "اختر البرنامج الذي يمثّل الشرط \"المتغيّر .\"أكبر من أو يساوي score 50"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "اختر العامل \" )AND(. ( الصحيح الذي يمثّل \"تحقّق عدّة شروط في الوقت نفسه operator ("
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "اختر العامل \" )OR(. ( الصحيح الذي يمثّل \"تحقّق شرط واحد على الأقل من عدّة شروط operator ("
      },
      "6": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "ًاكتب شرطا ينص على أن \"عدد الأشخاص أصغر من أو يساوي \"10 أو \"الوزن الكلي أصغر من أو يساوي .\"800 kg\nالمتغيّر لعدد الأشخاص هو weight .والمتغيّر للوزن الكلي هو ، numberOfPeople",
        "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود النهائي"
      },
      "7": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "اختر نتيجة الإخراج ) :للبرنامج التالي output (\nlet math = 100;\nif (math == 100) {\nlet fee = 500;\n}\nconsole.log(fee + \" codycoins GET\");"
      },
      "8": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والعشرون",
        "prompt": "أنشئ برنامجًا يطبع أيضًا scienceيساوي 100نقطة، ومن بين هذه الحالات، إذا كان mathإذا كان \"Math is 100 points\"\n)console (.في وحدة التحكم \"Math and science are 100 points\"يساوي 100نقطة، يطبع\nولكن لا تستخدم AND.التي تعني \"&&\"",
        "explanation": "مسح او تعديل الكود ليصبح هكذا"
      }
    }
  },
  {
    "num": 22,
    "curriculumLevelCode": 90022,
    "title": "التكرار (2)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الحلقات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع .عدد 3 مرات \"She sells seashells by the seashore.\"\nأدخل البرنامج كما يلي:\nfor ( let i = 0; i < 3; i++ ) {\nconsole.log(\"She sells seashells by the seashore.\");",
            "answer": "for ( let i = 0; i < 3; i++ )\nfor ( let i = 0; i < 3; i++ ) {\nconsole.log(\"She sells seashells by the seashore.\");\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابه الكود\nشكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "استخدم حلقة .في وحدة التحكم 3 مرات \"Six slippery snails slid slowly seaward.\"لطباعة for",
            "answer": "for ( let i = 0; i < 3; i++ )\nfor ( let i = 0; i < 3; i++ ) {\nconsole.log(\"Six slippery snails slid slowly seaward.\");\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "استخدم حلقة .في وحدة التحكم 10مرات \"silk\"لطباعة for",
            "answer": "for ( let i = 0; i < 10; i++ ) {\nconsole.log(\"silk\");\n}",
            "code": true
          }
        ]
      },
      {
        "order": 2,
        "title": "نطاق جملة for",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.\nنضغط علي تشغيل الكود فقط\nسؤال\nماذا نسمّي “النطاق الذي يمكن الوصول فيه إلى المتغير\"؟",
            "answer": "Scope\nfor (let i = 0; i < 5; i++) {\nconsole.log(i);\n}\nconsole.log(i);\nfor (let i = 0; i < 5; i++) {\nconsole.log(i);\n}\nfor (let i = 0; i < 3; i++) {\nlet num = 100;\nconsole.log(num);\n}",
            "code": true,
            "explanation": "سؤال\nهل سينتج عن هذا البرنامج خطأ؟\nالإجابة:ينتج عنه خطأ\nسؤال\nهل سينتج عن هذا البرنامج خطأ؟\nالإجابة:لا ينتج عنه خطأ\nسؤال\nهل سينتج عن هذا البرنامج خطأ؟\nالإجابة:لا ينتج عنه خطأ"
          }
        ]
      },
      {
        "order": 3,
        "title": "الحلقات المتداخلة والشرطية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "سؤال\nما العادة اليومية التي بدأ ريكي مؤخرًا؟",
            "answer": "تمارين البطن"
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع \"sit -up, sit -up, sit -up, running, sit -up, sit -up\".\nأنشئ برنامجًا كما يلي:\n.1 استخدم حلقة في وحدة التحكم 5مرات \"sit -up\"لطباعة for\nملاحظة: أعلن المتغيّر باسم i",
            "answer": "for (let i = 0; i < 5; i++) {\nconsole.log(\"sit -up\");\n}",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع \"sit -up, sit -up, sit -up, running, sit -up, sit -up\".\nأدخل البرنامج كما يلي:\nfor (let i = 0; i < 5; i++) {\nconsole.log(\"sit -up\");\nif (i == 2) {\nconsole.log(\"running\");\n}\n}",
            "answer": "for (let i = 0; i < 5; i++) {\nconsole.log(\"sit -up\");\nif (i == 2) {\nconsole.log(\"running\");\n}\n}",
            "code": true,
            "explanation": "نسمح او نعدل الكود ليكون هكذا"
          }
        ]
      },
      {
        "order": 4,
        "title": "ممارسة التداخل",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع \"lunch box, lunch box, library book, lunch box, lunch box, lunch box\" .\nأنشئ برنامجًا كما يلي:\n.1 استخدم حلقة في وحدة التحكم 5مرات \"lunch box\"لطباعة for\nملاحظة: أعلن المتغيّر باسم i",
            "answer": "for (let i = 0; i < 5; i++) {\nconsole.log(\"lunch box\");\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع \"lunch box, lunch box, library book, lunch box, lunch box, lunch box\" .\nأَنشِئ وأدخِل البرنامج في السطر 3كما يلي:\n.1 إذا كان المتغيّر إلى وحدة التحكم \"library book\"يساوي 1، اطبعi",
            "answer": "for (let i = 0; i < 5; i++) {\nconsole.log(\"lunch box\");\nif (i == 1) {\nconsole.log(\"library book\");\n}\n}",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع \"lunch box, lunch box, lunch box, lunch box, fruit, lunch box\" .\nأنشئ برنامجًا كما يلي:\n.1 استخدم حلقة في وحدة التحكم 5مرات \"lunch box\"لطباعة for\nملاحظة: أعلن المتغيّر باسم i\n.2 بعد طباعة إلى وحدة التحكم \"fruit\"للمرة الرابعة، اطبع \"lunch box\"",
            "answer": "for (let i = 0; i < 5; i++) {\nconsole.log(\"lunch box\");\nif (i == 3) {\nconsole.log(\"fruit\");\n}\n}",
            "code": true
          }
        ]
      },
      {
        "order": 5,
        "title": "كيفية كتابة العوامل",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجًا كما يلي:\nlet i = 0;\ni += 3;\nconsole.log(i);",
            "answer": "let i = 0;\ni += 3;\nconsole.log(i);",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع المتغيّر num.\nأنشئ برنامجًا في السطر 2كما يلي:\n.1 أَسنِد 5إلى المتغيّر num\nملاحظة: ولكن اكتب برنامجًا غير num = num + 5 .",
            "answer": "let num = 0;\nnum += 5;\nconsole.log(num);",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثاني والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "الرجاء اختيار ما يجب كتابته في بداية البرنامج الذي يعبّر عن: تكرار طباعة .على وحدة التحكم 10 مرات \"apple\""
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "الرجاء اختيار البرنامج الصحيح لإضافة 1إلى المتغيّر i."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "الرجاء اختيار البرنامج الصحيح لتكرار عملية محددة 10مرات."
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "اكتب برنامجًا كما يلي:\n.1 اطبع على وحدة التحكم 3مرات \"Programming\"\nملاحظة: استخدم اسم المتغيّر .وأعطه في البداية القيمة i0\nملاحظة: استخدم عامل الزيادة increment operator (.(",
        "explanation": "نكتب في المكان المخصص الكود التالي\nشكل الكود النهائي"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "اكتب برنامجًا كما يلي:\n.1 اطبع على وحدة التحكم 7مرات \"Good morning\"\nملاحظة: استخدم اسم المتغيّر .وأعطه في البداية القيمة i0\nملاحظة: استخدم عامل الزيادة increment operator (.("
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "اختر ناتج التنفيذ للبرنامج التالي من الخيارات:\nfor (let i = 0; i < 3; i++) {\nlet num = 100;\n}\nconsole.log(num);"
      },
      "6": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "أضف برنامجًا إلى البرنامج المكتوب بحيث يطبع .مساوية لـ i4عندما تكون قيمة المتغيّر \"End\"",
        "explanation": "مسح او تعديل الكود ليصبح بهذا الشكل"
      },
      "7": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "اختر ناتج التنفيذ للبرنامج التالي من الخيارات:\nfor (let i = 0; i < 3; i++) {\nconsole.log(\"A\");\nif (i == 1) {\nconsole.log(\"B\");\n}\n}"
      },
      "8": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والعشرون",
        "prompt": "الرجاء اختيار البرنامج المعاد كتابته للتعبير عن:\ni = i + 2."
      }
    }
  },
  {
    "num": 23,
    "curriculumLevelCode": 90023,
    "title": "الدوال (3)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الدوال",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "ننشئ دالة تقسم البيتزا إلى 6أجزاء متساوية.\nلننشئ البرنامج التالي:\n.1 أنشئ دالة بالاسم totalومعامل divide6\n.2 أسند perإلى المتغير 6 ÷ total\n.3 أرجع المتغير per\nملاحظة: سندخل البرنامج لاستدعائه في الخطوة التالية.",
            "answer": "function divide6(total) {\nlet per = total / 6;\nreturn per;\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "ننشئ دالة تقسم 72قطعة بيتزا إلى 6أجزاء متساوية.\nلننشئ البرنامج التالي:\n.1 استدع الدالة .بالوسيط 72وأخرج الناتج إلى وحدة التحكم divide6\nِ",
            "answer": "console.log(divide6(72));\nfunction divide6(total) {\nlet per = total / 6;\nreturn per;\n}\nconsole.log(divide6(72));",
            "code": true,
            "explanation": "نكتب في المكان المخصص للكود\nشكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "ننشئ دالة تقسم تكلفة البولينج الكلية على 5أشخاص.\nلننشئ البرنامج التالي:\n.1 أنشئ دالة باسم totalومعامل split5\n.2 أسند perإلى المتغير 5 ÷ total\n.3 أرجع قيمة المتغير per\n.4 استدع الدالة بالوسيط 6250وأخرج الناتج إلى وحدة التحكم split5\nِ",
            "answer": "function split5(total) {\nlet per = total / 5;\nreturn per;\n}\nconsole.log(split5(6250));",
            "code": true
          }
        ]
      },
      {
        "order": 2,
        "title": "نطاق في الدوال",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط \"تشغيل الكود\" دون تعديل البرنامج.\nنضغط علي تشغيل الكود\nسؤال\nماذا نسمّي النطاق الذي تكون فيه المتغيّرات قابلة للاستخدام؟",
            "answer": "Scope\nfunction split5(total) {\nlet result = total / 5;\nreturn result; }\nconsole.log(result);\nfunction divide6(total) {\nlet result = total / 6;\nreturn result; }\nconsole.log(divide6(72));",
            "code": true,
            "explanation": "سؤال\nهل ستؤدي هذه الشيفرة إلى حدوث خطأ؟\nالإجابة:تؤدي إلى حدوث خطأ\nسؤال\nهل ستؤدي هذه الشيفرة إلى خطأ؟\nالإجابة:لا تؤدي إلى خطأ"
          }
        ]
      },
      {
        "order": 3,
        "title": "الدوال بدون معاملات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "ننشئ دالة تُخرج \"Good morning!\" .\nلننشئ البرنامج التالي:\n.1 أنشئ دالة باسم بدون معاملات goodMorning\n.2 أسند greetingإلى المتغير \"Good morning!\"\n.3 أرجع المتغير greeting\n.4 استدع الدالة وأخرج الناتج إلى وحدة التحكم goodMorning\nِ",
            "answer": "function goodMorning() {\nlet greeting = \"Good morning!\";\nreturn greeting;\n}\nconsole.log(goodMorning());",
            "code": true
          }
        ]
      },
      {
        "order": 4,
        "title": "الوظائف ذات المعاملات المتعددة",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "ننشئ دالة تجمع عددين.\nلننشئ البرنامج التالي:\n.1 أنشئ دالة بالاسم num2و num1وبمعاملين sum\n.2 أسند resultإلى المتغير num1 + num2\n.3 أرجع المتغير result\nملاحظة: سندخل البرنامج لاستدعائه في الخطوة التالية.",
            "answer": "function sum(num1, num2) {\nlet result = num1 + num2;\nreturn result;\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "ننشئ دالة تجمع عددين.\nلننشئ البرنامج التالي:\n.1 استدع الدالة .بالوسيطين 50و 100وأخرج الناتج إلى وحدة التحكم sum\nِ",
            "answer": "console.log(sum(50, 100));\nfunction sum(num1, num2) {\nlet result = num1 + num2;\nreturn result;\n}\nconsole.log(sum(50, 100));",
            "code": true,
            "explanation": "نكتب الكود في المكان المخصص\nشكل الكود النهائي"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثالث والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث والعشرون",
        "prompt": "اختر البرنامج الصحيح لإنشاء دالة باسم .بدون معاملات move"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث والعشرون",
        "prompt": "اختر المخرجات الصحيحة عند تنفيذ البرنامج التالي:\nfunction calc(num) {\nlet result = num + 5;\nreturn result;\n}\nconsole.log(calc(50));"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث والعشرون",
        "prompt": "اختر المخرجات الصحيحة عند تنفيذ البرنامج التالي:\nfunction calc( number ){\nlet answer = number * 10;\nreturn answer;\n}\nconsole.log( calc(3) );"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث والعشرون",
        "prompt": "تم إنشاء دالة باسم divide5 .تقوم بالقسمة على 5، لذا يرجى الإخراج إلى وحدة التحكم بتمرير القيمة 35إلى الدالة divide5",
        "explanation": "تعديل السطر الاخير من الكود ليصبح هكذا\nشكل الكود بالكامل النهائي"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث والعشرون",
        "prompt": "اختر نتيجة تنفيذ البرنامج التالي من الخيارات أدناه:\nfunction calc(num) {\nlet answer = num * 3;\nreturn answer;\n}\nconsole.log(answer);"
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث والعشرون",
        "prompt": "أنشئ برنامجًا كما يلي يقوم بإخراج goodNight : **عند استدعاء الدالة Good night !**\n.1 أنشئ دالة باسم بدون معاملات goodNight\n.2 أسند النص greetingإلى المتغير \"Good night!\"\n.3 أرجع قيمة المتغير greeting\n.4 استدع الدالة وقم بالإخراج إلى وحدة التحكم goodNight\nِ",
        "explanation": "مسح او تعديل الكود ليصبح هكذا"
      },
      "6": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثالث والعشرون",
        "prompt": "يوجد برنامج مكتوب لدالة تقوم بالضرب عند تمرير معاملين.\nأدخل برنامجًا يستدعي الدالة .ويمرر المعاملين **9** و **7**، ويخرج النتيجة إلى وحدة التحكم ،mul",
        "explanation": "نكتب في المكان المخصص للكود\nشكل الكود النهائي"
      }
    }
  },
  {
    "num": 24,
    "curriculumLevelCode": 90024,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الدروس 21–23",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "لِنُنشِئ برنامجًا كما يلي:\n.1 اعلن عن المتغيّر وأسنِد إليه score 82\n.2 إذا كان المتغيّر \"Perfect Score\"يساوي 100فاطبع score\n.3 وإلا، إذا كان المتغيّر \"Pass\"أكبر من أو يساوي 75فاطبع score\n.4 إن لم ينطبق أيٌّ منهما فاطبع \"Retest\"",
            "answer": "let score = 82;\nif (score == 100) {\nconsole.log(\"Perfect Score\");\n} else if (score >= 75) {\nconsole.log(\"Pass\");\n} else {\nconsole.log(\"Retest\");\n}\nlet contest = 1;\nif (contest == 1) {\nlet prize = 30000;\n}\nconsole.log(prize + \" codycoins GET\");\nfor (let i = 0; i < 7; i++) {\nconsole.log(i);\n}\nfunction split5(total) {\nlet result = total / 5;\nreturn result;\n}\nconsole.log(result);",
            "code": true,
            "explanation": "سؤال\nهل سينتج عن هذا البرنامج خطأ؟\nالإجابة:ينتج عنه خطأ\nسؤال\nهل سينتج عن هذا البرنامج خطأ؟\nالإجابة:لا ينتج عنه خطأ\nسؤال\nهل سينتج عن هذا البرنامج خطأ؟\nالإجابة:ينتج عنه خطأ"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "سوف ننشئ برنامجًا يطبع هي rank 1أكبر من أو يساوي 80، ومن بين هؤلاء، إذا كانت قيمة scoreإذا كان \"Test Passed\"\n\"Trophy Acquired\" .فسيطبع\nأنشِئ البرنامج كما يلي:\n.1 اعلن عن المتغيّر وأسنِد إليه score 90\n.2 اعلن عن المتغيّر وأسنِد إليه rank 1\n.3 إذا كان المتغيّر إلى وحدة التحكم \"Test Passed\"أكبر من أو يساوي 80فاطبع score\n.4 إذا كان المتغيّر \"Trophy Acquired\"يساوي 1فاطبع rank\nملاحظة: على أن لا تستخدم AND )&&(",
            "answer": "let score = 90;\nlet rank = 1;\nif (score >= 80) {\nconsole.log(\"Test Passed\");\nif (rank == 1) {\nconsole.log(\"Trophy Acquired\");\n}\n}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع \"Apple, Apple, Banana, Apple\" .\nأنشِئ البرنامج كما يلي:\n.1 استخدم حلقة إلى وحدة التحكم 3مرات \"Apple\"لطباعة for\nملاحظة: أعلن عن المتغيّر باسم i\n.2 عند طباعة إلى وحدة التحكم \"Banana\"للمرة الثانية، اطبع \"Apple\"",
            "answer": "for (let i = 0; i < 3; i++) {\nconsole.log(\"Apple\");\nif (i == 1) {\nconsole.log(\"Banana\");\n}\n}",
            "code": true
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "سننشئ دالة تطبع \"Good night!\" .\nأنشِئ البرنامج كما يلي:\n.1 أنشِئ دالة بالاسم وبدون معاملات goodNight\n.2 أَسنِد greetingإلى المتغيّر \"Good night!\"\n.3 أَعِد المتغيّر greeting\n.4 استدع الدالة واطبع إلى وحدة التحكم goodNight\nِ",
            "answer": "function goodNight(){\nlet greeting = \"Good night!\";\nreturn greeting;\n}\nconsole.log(goodNight());",
            "code": true
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "سننشئ دالة تضرب رقمين.\nأنشِئ البرنامج كما يلي:\n.1 أنشِئ دالة بالاسم num2و num1وبمعاملين calc\n.2 أَسنِد ناتج resultإلى المتغيّر num2 × num1\n.3 أَعِد المتغيّر result\n.4 استدع الدالة بالوسيطين 55و 75واطبع إلى وحدة التحكم calc\nِ",
            "answer": "function calc(num1, num2) {\nlet result = num1 * num2;\nreturn result;\n}\nconsole.log(calc(55, 75));",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الرابع والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "ًأضِف شرطا ثانيًا إلى البرنامج المكتوب:\nإذا كان . ’B is larger‘فاطبع في وحدة التحكم ،B أصغر منA\nسيُكتب الشرط الثاني على النحو . ’A < B‘",
        "explanation": "امسح او عدل الكود ليكون هكذا"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "يرجى اختيار المعامل الصحيح الذي يمثّل \"تحقَّق عدّة شروط في الوقت نفسهAND(. ( \""
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "أنشئ برنامجًا يطبع هي 100نقطة، ومن بين تلك الحالات، إذا كانت Scienceإذا كانت درجة ’Science is 100 points‘\n.إلى وحدة التحكم ’Science and Math are 100 points‘أيضًا 100نقطة، فليطبع Mathدرجة\nعلى أن لا تستخدم AND.التي تعني ’&&‘",
        "explanation": "امسح او عدل الكود ليكون هكذا"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "أنشئ برنامجًا كما يلي:\n.1 اطبع في وحدة التحكم 7مرات ’Good morning‘\nملاحظة: استخدم اسم المتغيّر .واجعل قيمته الابتدائية 0 ’i‘\nملاحظة: استخدم معامل الزيادة."
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "اختر نتيجة تنفيذ البرنامج التالي من الخيارات:\nfor (let i = 0; i < 3; i++) {\nlet num = 100;\n}\nconsole.log(num);"
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "اختر نتيجة تنفيذ البرنامج التالي من الخيارات:\nfor (let i = 0; i < 4; i++) {\nconsole.log(\"0\");\nif (i == 2) {\nconsole.log(\"1\");\n}\n}"
      },
      "6": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "يرجى اختيار إعادة كتابة البرنامج لـ \"i = i + 5\" ."
      },
      "7": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "تم إنشاء دالة divide3إلى \"12345\"التي تقسم على 3، لذا رجاءً اطبع إلى وحدة التحكم بتمرير القيمة \"divide3\"",
        "explanation": "مسح او تعديل الكود ليصبح هكذا"
      },
      "8": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "يرجى اختيار البرنامج الصحيح لإنشاء دالة .بلا معاملات move"
      },
      "9": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والعشرون",
        "prompt": "أنشئ دالة .بوسيطين mul\n.1 أنشئ دالة بالاسم و \"num1\" \"num2\"وبالمعاملين \"mul\"\n.2 أسند \"result\"إلى المتغيّر num2\" × \"num1\n.3 أعد المتغيّر \"result\"\n.4 استدع الدالة و واطبع إلى وحدة التحكم \"9\" \"7\"بالوسيطين mul\nِ"
      }
    }
  },
  {
    "num": 25,
    "curriculumLevelCode": 90025,
    "title": "التكرار (3)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "تكرار العمليات الحسابية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "سؤال\nعندما تحتاج إلى “تكرار\" عملية الضرب... أي نوع من البرامج يجب أن تستخدم؟",
            "answer": "حلقة for"
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          }
        ]
      },
      {
        "order": 2,
        "title": "تمرين تكرار العمليات الحسابية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يحسب 2×2×2× 2×.2\nلنُدخل نفس البرنامج كما يلي:\nlet num = 1;\nfor(let i = 0; i < 5; i++){\nnum = num * 2;\n}\nconsole.log(num);",
            "answer": "let num = 1;\nfor (let i = 0; i < 5; i++) {\nnum = num * 2;\n}\nconsole.log(num);",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يحسب 4×4×4× .4\nلننشئ برنامجًا كما يلي:\n.1 صرّح عن متغير وأعطه القيمة num 1\n.2 كرر العملية أربع مرات num = num * 4\n.3 أخرج قيمة المتغير إلى وحدة التحكم num",
            "answer": "let num = 1;\nfor (let i = 0; i < 4; i++) {\nnum = num * 4;\n}\nconsole.log(num);",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يحسب 4×4×4× .4\nأدخل نفس البرنامج كما يلي:\nfor (let i = 1; i <= 4; i++) {\nnum = num * 4;\n}",
            "answer": "let i = 1; i <= 4; i++\nlet num = 1;\nfor (let i = 1; i <= 4; i++) {\nnum = num * 4;\n}\nconsole.log(num);",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود النهائي"
          }
        ]
      },
      {
        "order": 3,
        "title": "استخدام عدّاد الحلقة for i",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" بدون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يحسب 1×2×3× .4\nأدخل نفس البرنامج كما يلي:\nlet num = 1;\nfor (let i = 1; i <= 5; i++) {\nnum = num * i;\n}\nconsole.log(num);",
            "answer": "let num = 1;\nfor (let i = 1; i <= 5; i++) {\nnum = num * i;\n}\nconsole.log(num);",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يحسب 1×2×3× 4×5×6×7×8×9×.10\nلننشئ برنامجًا كما يلي:\n.1 صرّح عن متغير وأعطه القيمة num 1\n.2 كرر عملية إسناد الحساب عشر مرات numإلى المتغير num * i\nملاحظة: أعط القيمة 1للمتغير بمقدار i1أقل من أو يساوي 10، يزداد iواجعل الشرط أنه إذا كان ،i\n.3 أخرج قيمة المتغير إلى وحدة التحكم num",
            "answer": "let num = 1;\nfor (let i = 1; i <= 10; i++) {\nnum = num * i;\n}\nconsole.log(num);",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الخامس والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3
      ],
      "extraExercises": [
        {
          "order": 5,
          "title": "السؤال الخامس",
          "kind": "review",
          "prompt": "سننشئ برنامجًا يحسب . ’5÷4÷3÷2÷1÷5040‘\nلننشئ البرنامج كما يلي:\n.1 صرّح عن المتغيّر وأسنِد له القيمة num 5040\n.2 كرّر العملية إسناد نتيجة ) خمس مرات numإلى المتغيّر num / i (\nملاحظة: للشرط في الحلقة، أسند 1للمتغيّر أصغر من أو يساوي 5يزداد بمقدار i1وضع الشرط بحيث إذا كان ،i\n.3 اطبع قيمة المتغيّر إلى وحدة التحكم مرة واحدة فقط في النهاية num",
          "answer": "let num = 5040;\nfor(let i = 1; i <= 5; i++){\nnum = num / i;\n}\nconsole.log(num);",
          "code": true
        }
      ],
      "alignmentNote": "نقص موثق للمراجعة: الأسئلة 1–4 مطابقة للفهارس 0–3، والسؤال الخامس في PDF (حلقة القسمة من 5040) غير موجود في chaptersJs وتم حفظه في extraExercises."
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والعشرون",
        "prompt": "الرجاء اختيار نتيجة تنفيذ البرنامج التالي من الخيارات.\nlet num = 1;\nfor (let i = 0; i < 3; i++) {\nnum = num * 2;\n}\nconsole.log(num);"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والعشرون",
        "prompt": "سننشئ برنامجًا يحسب . ’7×7×7×7×7‘\nلننشئ البرنامج كما يلي:\n.1 صرّح عن المتغيّر وأسنِد له القيمة num 1\n.2 كرّر العملية خمس مرات num = num * 7\nملاحظة: أسند 0للمتغيّر أصغر من 5يزداد بمقدار i1وضع الشرط بحيث إذا كان ،i\n.3 اطبع قيمة المتغيّر إلى وحدة التحكم مرة واحدة فقط في النهاية num"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والعشرون",
        "prompt": "من بين الخيارات، اختر التمثيل الأنسب لكيفية تغيّر قيمة المتغيّر .في البرنامج التاليi\nlet num = 1; for(\nlet i = 1; i <= 7; i++){\nnum = num * 2;\n}\nconsole.log(num);"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والعشرون",
        "prompt": "سننشئ برنامجًا يحسب . ’0+1+2+3+4+5‘\nلننشئ البرنامج كما يلي:\n.1 صرّح عن المتغيّر وأسنِد له القيمة num 0\n.2 كرّر العملية إسناد نتيجة ) ست مرات numإلى المتغيّر num + i (\nملاحظة: أسند 0للمتغيّر أصغر من 6يزداد بمقدار i1وضع الشرط بحيث إذا كان ،i\n.3 اطبع قيمة المتغيّر إلى وحدة التحكم مرة واحدة فقط في النهاية num"
      }
    }
  },
  {
    "num": 26,
    "curriculumLevelCode": 90026,
    "title": "المصفوفات (2)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة المصفوفات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "سؤال\nما اسم البرنامج الذي يمكنه تجميع عدة قيم معًا؟",
            "answer": "مصفوفة Array ( ("
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يُسند بيانات درجة الحرارة إلى المتغيّر tempList .\nدرجات الحرارة هي 36.2، 36.5، 36.3، 36.8، و.36.4\nأدخل نفس البرنامج كما يلي:\nlet tempList = [36.2, 36.5, 36.3, 36.8, 36.4];",
            "answer": "let tempList = [36.2, 36.5, 36.3, 36.8, 36.4];\nlet tempList = [36.2, 36.5, 36.3, 36.8, 36.4];\nconsole.log(tempList[2]);\n36.3",
            "code": true,
            "explanation": "سؤال\nعند تنفيذ هذا البرنامج، ما الناتج؟\nالإجابة:"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يخرج القيمة الثانية من المتغيّر )console (.إلى وحدة التحكم tempList\nأدخل نفس البرنامج كما يلي:\nlet tempList = [36.2, 36.5, 36.3, 36.8, 36.4];\nconsole.log(tempList[2]);",
            "answer": "console.log(tempList[2]);\nlet tempList = [36.2, 36.5, 36.3, 36.8, 36.4];\nconsole.log(tempList[2]);",
            "code": true,
            "explanation": "نضيف الكود التالي في السطر الثاني\nالكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يخرج القيمة **36.8** من المتغيّر .إلى وحدة التحكم tempList\nلننشئ البرنامج كما يلي:\n.1 اجلب القيمة وأخرجها إلى وحدة التحكم tempListمن المتغيّر \"36.8\"\nملاحظة: من فضلك لا تُدخل .مباشرة \"36.8\"",
            "answer": "console.log(tempList[3]);\nlet tempList = [36.2, 36.5, 36.3, 36.8, 36.4];\nconsole.log(tempList[3]);",
            "code": true,
            "explanation": "نضيف الكود التالي في السطر الثاني\nالكود النهائي"
          }
        ]
      },
      {
        "order": 2,
        "title": "دمج الحلقات مع المصفوفات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سوف ننشئ برنامجًا يُسند بيانات درجات الحرارة إلى المتغيّر tempList .\nدرجات الحرارة هي 36.2درجة، 36.5درجة، 36.3درجة، 36.8درجة، 36.4درجة، 36.9درجة، و37.0درجة.\nلنُنشئ البرنامج كما يلي:\n.1 إسناد قيم درجات الحرارة إلى المتغيّر tempList",
            "answer": "let tempList = [36.2, 36.5, 36.3, 36.8, 36.4, 36.9, 37.0];",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا لعرض متوسط درجة حرارة الجسم خلال 7أيام.\nابتداءً من السطر الثاني، لننشئ البرنامج كما يلي:\n.1 إعلان المتغيّر وإسناد القيمة 0إليه sum\n.2 تكرار العملية سبع مرات sum = sum + tempList[i]\nملاحظة: استخدم المتغيّر i\n.3 إخراج قيمة )console (عدد الأيام في وحدة التحكم ÷ sum",
            "answer": "let sum = 0;\nfor(let i = 0; i < 7; i++){\nsum = sum + tempList[i];\n}\nconsole.log(sum / 7);\nlet tempList = [36.2, 36.5, 36.3, 36.8, 36.4, 36.9, 37.0];\nlet sum = 0;\nfor(let i = 0; i < 7; i++){\nsum = sum + tempList[i];\n}\nconsole.log(sum / 7);",
            "code": true,
            "explanation": "كتابة الكود التالي من السطر الثاني الي السادس\nشكل الكود النهائي\nسؤال ترفيهي\nما هي درجة حرارة جسم كودي؟\nخمن اي اختيار من الثلاث لا مشكلة"
          }
        ]
      },
      {
        "order": 3,
        "title": "استخدام طول المصفوفة",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "لننشئ برنامجًا يعرض عدد القيم الموجودة في المصفوفة.\nاكتب البرنامج كما يلي:\nconsole.log(tempList.length);",
            "answer": "console.log(tempList.length);\nlet tempList = [36.0, 36.5, 36.3, 36.8, 36.4, 36.9, 36.6, 37.0, 37.1, 36.9, 36.4, 36.6,\n36.7, 36.5];\nconsole.log(tempList.length);",
            "code": true,
            "explanation": "نكتب الكود التالي في سطر جديد ونترك الكود المكتوب كما هو\nشكل الكود النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يعرض متوسط درجة حرارة الجسم خلال ٤١يومًا من البيانات المخزنة في المتغيّر tempList .\nأدخل البرنامج كما يلي:\nlet sum = 0;\nfor (let i = 0; i < 14; i++) {\nsum = sum + tempList[i];\n}\nconsole.log(sum / 14);",
            "answer": "14\n14\nlet tempList = [36.0, 36.5, 36.3, 36.8, 36.4, 36.9, 36.6, 37.0, 37.1, 36.9, 36.4, 36.6,\n36.7, 36.5];\nlet sum = 0;\nfor (let i = 0; i < 14; i++) {\nsum = sum + tempList[i];\n}\nconsole.log(sum / 14);",
            "code": true,
            "explanation": "نكتب في الاماكن المخصصة لكتابة الكود\nشكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يعرض متوسط درجة حرارة الجسم خلال ٤١يومًا من البيانات في المتغيّر tempList .\nأدخل البرنامج كما يلي:\nfor(let i = 0; i < tempList.length; i++){\nsum = sum + tempList[i];\n}\nconsole.log(sum / tempList.length);",
            "answer": "let i = 0; i < tempList.length; i++\ntempList.length\nlet tempList = [36.0, 36.5, 36.3, 36.8, 36.4, 36.9, 36.6, 37.0, 37.1, 36.9, 36.4, 36.6,\n36.7, 36.5];\nlet sum = 0;\nfor(let i = 0; i < tempList.length; i++ ){\nsum = sum + tempList[i];\n}\nconsole.log(sum / tempList.length );",
            "code": true,
            "explanation": "نكتب في الاماكن المخصصة لكتابة الكود\nشكل الكود النهائي"
          }
        ]
      },
      {
        "order": 4,
        "title": "المصفوفات مع الحلقات و If",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يعرض .إذا كانت هناك درجة حرارة ٠.٧٣°م أو أعلى ضمن بيانات درجات الحرارة \"Be careful!\"\nلننشئ البرنامج كما يلي:\n.1 حلقة تكرار tempListتتكرر بعدد القيم في المتغيّر for\n.2 داخل الحلقة، إذا كانت القيمة رقم :أكبر من أو تساوي ٠.٧٣، اعرض على وحدة التحكم tempList منi",
            "answer": "for (let i = 0; i < tempList.length; i++) {\nif (tempList[i] >= 37.0) {\nconsole.log(\"Be careful!\");\n}\n}\nlet tempList = [36.0, 36.5, 36.3, 36.8, 36.4, 36.9, 36.6, 37.0, 37.1, 36.9, 36.4, 36.6,\n36.7, 36.5];\nfor (let i = 0; i < tempList.length; i++) {\nif (tempList[i] >= 37.0) {\nconsole.log(\"Be careful!\");\n}\n}",
            "code": true,
            "explanation": "نترك الكود المكتوب كما هو ونكمل من سطر جديد\nشكل الكود الكامل النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يعرض .أو أعلى ضمن بيانات درجات الحرارةC°إذا وُجدت درجة حرارة \"Avoid going outside!\" 37.5\nلننشئ البرنامج كما يلي:\n.1 أنشئ حلقة تكرار )variable tempList ( (تتكرر بعدد القيم في المتغيّر for loop (\n.2 داخل عملية التكرار في )1(، إذا كانت القيمة رقم ) أكبر من أو تساوي )variable tempList (من المتغيّر i-th value (\n\"Avoid going outside!\"اعرض على وحدة التحكم ،37.5",
            "answer": "let tempList = [36.0, 36.5, 36.3, 36.8, 36.4, 36.9, 36.6, 37.0, 37.1, 36.9, 36.4, 36.6,\n36.7, 36.5];\nfor (let i = 0; i < tempList.length; i++) {\nif (tempList[i] >= 37.5) {\nconsole.log(\"Avoid going outside!\");\n}\n}",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى السادس والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس والعشرون",
        "prompt": "اختر نتيجة الإخراج عند تنفيذ البرنامج التالي:\nlet scoreList = [52, 60, 79, 82, 66, 59, 88];\nconsole.log(scoreList[2]);"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس والعشرون",
        "prompt": "اكتب برنامجًا يُخرج القيمة )console (.إلى وحدة التحكم scoreListمن المتغيّر \"59\"\nولكن، يُرجى عدم إدخال .مباشرةً \"59\"",
        "explanation": "نكتب في السطر الثاني الكود التالي\nالكود كامل"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس والعشرون",
        "prompt": "اكتب برنامجًا يُخرج متوسط الدرجات لعدد 7أشخاص.\nابتداءً من السطر الثاني، أنشئ البرنامج كما يلي:\n.1 أعلن عن متغيّر باسم .وأسنِد له القيمة sum 0\n.2 كرّر العملية .سبع مرات sum = sum + scoreList[i]\nملاحظة: لكن استخدم المتغيّر .هنا lengthويُرجى عدم استخدام ،i\n.3 أخرِج إلى وحدة التحكم ) .مقسومة على عدد الأشخاص sum )7(قيمة المتغيّر console (",
        "explanation": "نكتب الكود التالي من السطر الثاني\nالكود كامل"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس والعشرون",
        "prompt": "اكتب برنامجًا يُخرج عدد القيم الموجودة في المتغيّر )console (.إلى وحدة التحكم scoreList",
        "explanation": "كتابه الكود التالي في السطر الثاني\nالكود كامل"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السادس والعشرون",
        "prompt": "سننشئ برنامجًا يُخرج العبارة .إذا كانت الدرجة 80أو أكثر \"80 points or higher\"\nأنشئ البرنامج كما يلي:\n.1 استخدم حلقة scoreList .تتكرّر بعدد القيم الموجودة في المتغيّر for\n.2 داخل عملية التكرار، إذا كانت القيمة )console (أكبر من أو تساوي 80، أخرِج إلى وحدة التحكم scoreListفي المتغيّرi\n\"80 points or higher\" .العبارة",
        "explanation": "كتابة الكود التالي من السطر الثاني الي السادس\nالكود كامل"
      }
    }
  },
  {
    "num": 27,
    "curriculumLevelCode": 90027,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الفصلين 25 و26",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يحسب 7×7×7× 7×7×7×.7\nلننشئ البرنامج كما يلي:\n.1 صرّح عن المتغيّر وأسنِد إليه القيمة num 1\n.2 كرّر العملية عدد 7مرات num = num * 7\nملاحظة: اسنِد 0إلى المتغيّر iأقل من 7فقم بزيادةiواجعل الشرط بحيث إذا كان ،i\n.3 اطبع قيمة المتغيّر إلى وحدة التحكم )الكونسولnum )",
            "answer": "let num = 1;\nfor (let i = 0; i < 7; i++) {\nnum = num * 7;\n}\nconsole.log(num);",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يحسب 1×2×3× 4×.5\nأدخل البرنامج كما يلي:\nlet num = 1;\nfor (let i = 1; i <= 5; i++) {\nnum = num * i;\n}\nconsole.log(num);",
            "answer": "let num = 1;\nfor (let i = 1; i <= 5; i++) {\nnum = num * i;\n}\nconsole.log(num);",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يضرب الأعداد من 1إلى 15على التوالي.\nلننشئ البرنامج كما يلي:\n.1 صرّح عن المتغيّر وأسنِد إليه القيمة num 1\n.2 كرّر إسناد العملية عدد 15مرة numإلى المتغيّر num * i\nملاحظة: اسنِد 1إلى المتغيّر iأقل من أو يساوي 15فقم بزيادةiواجعل الشرط بحيث إذا كان ،i\n.3 اطبع قيمة المتغيّر إلى وحدة التحكم num",
            "answer": "let num = 1;\nfor (let i = 1; i <= 15; i++) {\nnum = num * i;\n}\nconsole.log(num);\nlet tempList = [36.2, 36.5, 36.3, 36.8, 36.4];\nconsole.log(tempList[3]);\n36.8",
            "code": true,
            "explanation": "سؤال\nما النتيجة التي ستظهر عند تنفيذ هذا البرنامج؟\nالإجابة:"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع القيمة 36.4من المتغيّر .إلى وحدة التحكم tempList\nلننشئ البرنامج كما يلي:\n.1 استخرج القيمة 36.4من المتغيّر وأخرجها إلى وحدة التحكم tempList\nملاحظة: ى يُرجى عدم إدخال 36.4مباشرة.",
            "answer": "console.log(tempList[4]);\nlet tempList = [36.0, 36.5, 36.3, 36.8, 36.4];\nconsole.log(tempList[4]);",
            "code": true,
            "explanation": "كتابة الكود التالي في السطر الثاني\nالكود كامل"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع متوسّط درجة الحرارة من بيانات درجات الحرارة في المتغيّر tempList .\nلعدد مرات التكرار في الجمع، وكذلك لعدد الأيام المقسوم عليها في النهاية،\nلنُدخل variableName.length .",
            "answer": "tempList.length\ntempList.length\nlet tempList = [36.0, 36.5, 36.3, 36.8, 36.4, 36.9, 36.6, 37.0, 37.1, 36.9, 36.4, 36.6,\n36.7, 36.5];\nlet sum = 0;\nfor(let i = 0; i < tempList.length; i++){\nsum = sum + tempList[i];\n}\nconsole.log(sum / tempList.length);",
            "code": true,
            "explanation": "كتابة الاكواد التالية في الاماكن المخصصة للكتابة\nشكل الكود الكامل"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع «لنكن حذرين!» إذا وُجدت درجة حرارة 37.0°.أو أعلى بين بيانات درجات الحرارةC\nلننشئ البرنامج كما يلي:\n.1 حلقة tempListتتكرّر بعدد القيم في المتغيّر for\nملاحظة: اسنِد 0إلى المتغيّر i.\n.2 كعملية متكرّرة في )1(، إذا كانت القيمة ذات الترتيب فاطبع «لنكن ،C°أكبر من أو تساوي tempList 37.0في المتغيّرi\nحذرين!» إلى وحدة التحكم",
            "answer": "for (let i = 0; i < tempList.length; i++) {\nif (tempList[i] >= 37.0) {\nconsole.log(\"Be careful!\");\n}\n}\nlet tempList = [36.0, 36.5, 36.3, 36.8, 36.4, 36.9, 36.6, 37.0, 37.1, 36.9, 36.4, 36.6,\n36.7, 36.5];\nfor (let i = 0; i < tempList.length; i++) {\nif (tempList[i] >= 37.0) {\nconsole.log(\"Be careful!\");\n}\n}",
            "code": true,
            "explanation": "نترك الكود المكتوب ونكمل من سطر جديد بالكود التالي\nالكود الكامل"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة الفهم المستوى السابع والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الفهم المستوى السابع والعشرون",
        "prompt": "سننشئ برنامجًا يحسب 9' .×9×'9\nلِنُنشئ برنامجًا كما يلي:\n.1 صرّح عن المتغيّر وأسنِد إليه القيمة num 1\n.2 كرّر العملية الحسابية ثلاث مرات 'num = num * 9'\nملاحظة: أسنِد 0إلى المتغيّر i.أصغر من 3، قم بزيادةiوعيّن الشرط بحيث إذا كان ،i\n.3 اطبع قيمة المتغيّر على وحدة التحكم مرة واحدة فقط في النهاية num"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الفهم المستوى السابع والعشرون",
        "prompt": "من بين الخيارات، حدد التمثيل الأنسب لكيفية تغيّر قيمة المتغيّر .في البرنامج التاليi\nlet num = 1;\nfor (let i = 1; i <= 4; i++) {\nnum = num * 2;\n}\nconsole.log(num);"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الفهم المستوى السابع والعشرون",
        "prompt": "سننشئ برنامجًا يحسب 5' .÷4÷3÷2÷1÷'5040\nلِنُنشئ برنامجًا كما يلي:\n.1 صرّح عن المتغيّر وأسنِد إليه القيمة num 5040\n.2 كرّر 'إسناد العملية الحسابية خمس مرات num'إلى المتغيّر num / i\nولكن، بالنسبة لشرط الحلقة، أسنِد 1إلى المتغيّر i.أصغر من أو يساوي 5، قم بزيادةiوعيّن الشرط بحيث إذا كان ،i\n.3 اطبع قيمة المتغيّر على وحدة التحكم مرة واحدة فقط في النهاية num"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الفهم المستوى السابع والعشرون",
        "prompt": "أنشئ برنامجًا يجلب .ويطبعه على وحدة التحكم scoreListمن المتغيّر '63'\nولكن، يرجى عدم إدخال .مباشرةً '63'",
        "explanation": "نكتب في المكان المخصص لكتابة الكود\nالكود كامل"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الفهم المستوى السابع والعشرون",
        "prompt": "أدخل برنامجًا يطبع عدد القيم في المتغيّر .على وحدة التحكم scoreList",
        "explanation": "نكتب في المكان المخصص الكود التالي\nالكود الكامل"
      },
      "5": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة الفهم المستوى السابع والعشرون",
        "prompt": "سننشئ برنامجًا يطبع .إذا كانت الدرجة 80أو أعلى 'Pass'\nأنشئ برنامجًا كما يلي:\n.1 حلقة scoreListتكرارية تتكرر لعدد القيم في المتغيّر for\n.2 كعملية متكررة في 1، إذا كانت القيمة على وحدة التحكم 'Pass'أكبر من أو تساوي 80، اطبع scoreListللمتغيّرi",
        "explanation": "نكتب من السطر الثاني الكود التالي\nالكود كامل"
      }
    }
  },
  {
    "num": 28,
    "curriculumLevelCode": 90028,
    "title": "for of",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الحلقات التكرارية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "لِنُضِف درجات الحرارة لهذا الأسبوع إلى مصفوفة ونطبع القيمة الرابعة في المصفوفة.\nدرجات الحرارة لهذا الأسبوع2 :درجة، 1درجة، 2درجة، 1درجة، 0درجة، 1درجة، 1درجة\n.1 أضِف درجات حرارة الأسبوع إلى مصفوفة وأسنِدها إلى المتغيّر degreeList\nملاحظة: يرجى إدخال قيم درجات الحرارة فقط في المصفوفة\n.2 اطبع القيمة الرابعة للمتغيّر degreeList\nولكن، يرجى عدم إدخال قيمة درجة الحرارة مباشرةً",
            "answer": "let degreeList = [2, 1, 2, 1, 0, 1, 1];\nconsole.log(degreeList[4]);",
            "code": true,
            "explanation": "سؤال\nفيما تُستخدم حلقات التكرارية؟ for\nالإجابة:تكرار الأشياء"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "لِنُنشئ برنامجًا يطبع جميع قيم المتغيّر .بالترتيب degreeList\nمن السطر 2، أدخل البرنامج كما يلي:\nfor (let i = 0; i < 7; i++) {\nconsole.log(degreeList[i]);\n}",
            "answer": "for (let i = 0; i < 7; i++) {\nconsole.log(degreeList[i]);\n}\nlet degreeList = [2, 1, 2, 1, 0, 1, 1];\nfor (let i = 0; i < 7; i++) {\nconsole.log(degreeList[i]);\n}",
            "code": true,
            "explanation": "ترك الكود المكتوب وكتابة الكود التالي من السطر الثاني الي الرابع\nالكود الكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "لِنُنشئ برنامجًا يطبع جميع قيم المتغيّر .بالترتيب degreeList\nأدخل البرنامج كما يلي:\nfor (let i = 0; i < degreeList.length; i++) {\nconsole.log(degreeList[i]);\n}",
            "answer": "degreeList.length\nlet degreeList = [2, 1, 2, 1, 0, 1, 1];\nfor (let i = 0; i < degreeList.length; i++) {\nconsole.log(degreeList[i]);\n}",
            "code": true,
            "explanation": "كتابة الكود في المكان المخصص لكتابة الكود\nليكون شكل الكود بالكامل"
          }
        ]
      },
      {
        "order": 2,
        "title": "for of",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "تحقق من البرنامج وانقر على \"تشغيل الكود\".",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يعرض جميع قيم درجات الحرارة السبعة على وحدة التحكم.\nلِنكتب البرنامج كما يلي:\nfor (let degree of degreeList) {\nconsole.log(degree);\n}",
            "answer": "for (let degree of degreeList) {\nconsole.log(degree);\n}\nlet degreeList = [8, 6, 11, 10, 9, 7, 12];\nfor (let degree of degreeList) {\nconsole.log(degree);\n}",
            "code": true,
            "explanation": "نترك الكود المكتوب ونكتب من السطر الثاني الكود التالي\nشكل الكود بالكامل"
          }
        ]
      },
      {
        "order": 3,
        "title": "التدرب على for...of",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع جميع قيم المتغيّر .على وحدة التحكم numList\nاستخدم numList .لطباعة جميع قيم المتغيّر for...of\nولكن، يجب أن يكون المتغيّر الذي تسند إليه القيم المجتلبة من المتغيّر num.هو numList",
            "answer": "for (let num of numList) {\nconsole.log(num);\n}\nlet numList = [5, 10, 15, 20];\nfor (let num of numList) {\nconsole.log(num);\n}",
            "code": true,
            "explanation": "نترك الكود الموجود ونكتب من الشطر الثاني الكود التالي\nليكون شكل الكود بالكامل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع جميع قيم المتغيّر .على وحدة التحكم wordList\nالسلاسل النصية التي ستضاف إلى orange ، banana ، wordList : apple\nاستخدم wordList .لطباعة جميع قيم المتغيّر for...of\nولكن، يجب أن يكون المتغيّر الذي تسند إليه القيم المجتلبة من المتغيّر word .هو wordList",
            "answer": "let wordList = [\"apple\", \"banana\", \"orange\"];\nfor (let word of wordList) {\nconsole.log(word);\n}",
            "code": true
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثامن والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والعشرون",
        "prompt": "يرجى تحديد نتيجة تنفيذ البرنامج التالي.\nlet numList = [8, 6, 11, 10, 9, 7, 12];\nconsole.log(numList[2]);"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والعشرون",
        "prompt": "يرجى تحديد نتيجة تنفيذ البرنامج التالي.\nlet numList = [10, 11, 12];\nfor (let i = 0; i < 3; i++) {\nconsole.log(numList[i]);\n}"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والعشرون",
        "prompt": "يرجى تحديد نتيجة تنفيذ البرنامج التالي.\nlet numList = [5, 6, 7];\nfor (let i = 0; i < numList.length; i++) {\nconsole.log(numList[i]);\n}"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والعشرون",
        "prompt": "سننشئ برنامجًا يطبع جميع قيم المتغيّر .على وحدة التحكم numList\nأنشئ برنامجًا كما يلي:\n.1 استخدم numListلطباعة جميع قيم المتغيّر for...of\nولكن، يجب أن يكون المتغيّر الذي تسند إليه القيم المجتلبة من المتغيّر num.هو numList",
        "explanation": "نكتب من السطر الثانى الكود التالي\nالكود كامل"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والعشرون",
        "prompt": "سننشئ برنامجًا يطبع جميع قيم المتغيّر .على وحدة التحكم wordList\nنحن نضيف سلاسل نصية إلى wordList .\nاستخدم wordListلطباعة جميع قيم المتغيّر for...of\nولكن، يجب أن يكون المتغيّر الذي تسند إليه القيم المجتلبة من المتغيّر word .هو wordList",
        "explanation": "نكتب من السطر الثاني الكود التالي\nالكود كامل"
      }
    }
  },
  {
    "num": 29,
    "curriculumLevelCode": 90029,
    "title": "الشروط (5)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة التفرع الشرطي",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "لِنُنشئ برنامجًا كما يلي:\n.1 صرّح عن المتغيّر وأسنِد إليه القيمة score 100\n.2 إذا كان على وحدة التحكم \"Reward is steak\"يساوي 100، اطبع score",
            "answer": "let score = 100;\nif (score == 100) {\nconsole.log(\"Reward is steak\");\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع .إذا كانت 80أو أعلى \"Reward is cake\"إذا كانت درجة الاختبار 100، و \"Reward is steak\"\nتم تعيين درجة الاختبار على .نقطة \"85\"\nمن السطر 4فصاعدًا، لِنُنشئ برنامجًا كما يلي:\n.1 كشرط ثانٍ، إذا كان المتغيّر \"Reward is cake\"أكبر من أو يساوي 80، اطبع score",
            "answer": "else if (score >= 80) {\nconsole.log(\"Reward is cake\");\n}\nlet score = 85;\nif (score == 100) {\nconsole.log(\"Reward is steak\");\n} else if (score >= 80) {\nconsole.log(\"Reward is cake\");\n}",
            "code": true,
            "explanation": "كتابه الكود التالي من السطر الرابع بعد القوس الي السادس\nالكود الكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع إذا كانت 80أو أعلى، و \"Reward is cake\"إذا كانت درجة الاختبار 100، و \"Reward is steak\"\n.في الحالات الأخرى \"No games for a week\"\nدرجة الاختبار هي 62نقطة.\nمن السطر 6فصاعدًا، لِنُنشئ برنامجًا كما يلي:\n.1 إذا لم يتحقق أي من الشرطين، اطبع \"No games for a week\"",
            "answer": "else {\nconsole.log(\"No games for a week\");\n}\nlet score = 62;\nif (score == 100) {\nconsole.log(\"Reward is steak\");\n} else if (score >= 80) {\nconsole.log(\"Reward is cake\");\n} else {\nconsole.log(\"No games for a week\");\n}",
            "code": true,
            "explanation": "كتابه الكود التالي من السطر السادس بعد القوس الي الثامن\nالكود الكامل"
          }
        ]
      },
      {
        "order": 2,
        "title": "الرياضيات في التفرعات الشرطية",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع .إذا كان حجم السمكة المصطادة 50سم أو أكبر \"Big catch!\"\n.1 صرّح عن المتغيّر وأسنِد إليه القيمة fish 50\n.2 إذا كان على وحدة التحكم \"!Big catch\"أكبر من أو يساوي 50، اطبع fish",
            "answer": "let fish = 50;\nif (fish >= 50) {\nconsole.log(\"Big catch!\");\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع إذا كان حجم السمكة المصطادة \"Big fish counter\"وعدد الأسماك الكبيرة المصطادة كـ \"Big catch\"\n.سم أو أكبر 50\nأدخل برنامجًا كما يلي:\nif (fish >= 50) {\nconsole.log(\"Big catch!\");\ncount = count + 1;\nconsole.log(\"Big fish counter:\" + count);\n}",
            "answer": "let fish = 50;\nlet count = 0;\nif (fish >= 50) {\nconsole.log(\"Big catch!\");\ncount = count + 1;\nconsole.log(\"Big fish counter:\" + count);\n}",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع إذا كان \"Super big fish counter\"وعدد الأسماك الكبيرة جدًا المصطادة كـ \"Super big catch!\"\n.حجم السمكة المصطادة 100سم أو أكبر\nلِنُنشئ برنامجًا كما يلي:\n.1 إذا كان على وحدة التحكم \"Super big catch!\"أكبر من أو يساوي 100، اطبع fish\n.2 عندما تصطاد سمكة حجمها 100سم أو أكبر، أسنِد countإلى المتغيّر count+1\n.3 اطبع \" على وحدة التحكم count \"قيمة Super big fish counter :\nولكن، يرجى إدخال برنامجي )2( و )3( داخل عبارة .الشرطية من if )1(",
            "answer": "if (fish >= 100) {\nconsole.log(\"Super big catch!\");\ncount = count + 1;\nconsole.log(\"Super big fish counter:\" + count);\n}\nlet fish = 120;\nlet count = 0;\nif (fish >= 100) {\nconsole.log(\"Super big catch!\");\ncount = count + 1;\nconsole.log(\"Super big fish counter:\" + count);\n}",
            "code": true,
            "explanation": "نكمل الكود من السطر الثاني الي السابع\nالكود الكامل"
          }
        ]
      },
      {
        "order": 3,
        "title": "تطبيق الشروط المتداخلة",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يقوم بنزهة في الحديقة إذا كان الجو مشمسًا، وإلا يتناول الغداء في المنزل.\nنصرّح عن متغيّر يسمى \"sunny\" .ونسند إليه القيمة ، weather\n.1 إذا كان المتغيّر على وحدة التحكم \"Picnic in the park\"اطبع ، \"sunny\"هو weather\n.2 إذا لم يتحقق الشرط، اطبع على وحدة التحكم \"Lunch at home\"",
            "answer": "if (weather == \"sunny\") {\nconsole.log(\"Picnic in the park\");\n} else {\nconsole.log(\"Lunch at home\");\n}\nlet weather = \"sunny\";\nif (weather == \"sunny\") {\nconsole.log(\"Picnic in the park\");\n} else {\nconsole.log(\"Lunch at home\");\n}",
            "code": true,
            "explanation": "نكتب الكود من السطر الثاني\nالكود الكامل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع وإلا يقوم ،)OPEN(إذا كان الجو مشمسًا والمخبز مفتوحًا \"Let's buy bread and go for a picnic\"\n\"Lunch at home\" .بـ\nنصرّح عن متغيّر يسمى \"sunny\" .ونسند إليه القيمة ، weather\nلنكمل البرنامج كما يلي:\n.1 صرّح عن المتغيّر \"OPEN\"وأسنِد إليه القيمة shop\n.2 إذا كان المتغيّر على وحدة التحكم \"Let's buy bread and go for a picnic\"اطبع ، OPENهو shop",
            "answer": "let shop = \"OPEN\";\nshop == \"OPEN\"\nlet weather = \"sunny\";\nlet shop = \"OPEN\";\nif (weather == \"sunny\") {\nif (shop == \"OPEN\") {\nconsole.log(\"Let's buy bread and go for a picnic\");\n}\n} else {\nconsole.log(\"Lunch at home\");\n}",
            "code": true,
            "explanation": "نكتب الكود في المكان المخصص\nشكل الكود بالكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع ،)OPEN(إذا كان الجو مشمسًا والمخبز مفتوحًا \"Let's buy bread and go for a picnic\"\nوإذا لم يكن مفتوحًا، و .إذا كان الجو ممطرًا \"Let's buy apple and go for a picnic\" \"Lunch at home\"\nتم إسناد قيمة المتغيّر \"CLOSED\" .إلى shop\nلنكمل البرنامج كما يلي:\n.1 إذا لم يتحقق الشرط، اطبع على وحدة التحكم \"Let's buy apple and go for a picnic\"",
            "answer": "else {\nconsole.log(\"Let's buy apple and go for a picnic\");\n}\nlet weather = \"sunny\";\nlet shop = \"CLOSED\";\nif (weather == \"sunny\") {\nif (shop == \"OPEN\") {\nconsole.log(\"Let's buy bread and go for a picnic\");\n} else {\nconsole.log(\"Let's buy apple and go for a picnic\");\n}\n} else {\nconsole.log(\"Lunch at home\");\n}",
            "code": true,
            "explanation": "نكتب في الاماكن الثلاثة المخصصة للكتابة الاتي\nشكل الكود بالكامل"
          }
        ]
      },
      {
        "order": 4,
        "title": "التدرب على الشروط المتداخلة",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع \"Field trip canceled\" .إذا كان الجو مشمسًا، وإلا \"Let's go on the field trip\"\nنصرّح عن متغيّر يسمى \"sunny\" .ونسند إليه القيمة ، weather\n.1 إذا كان المتغيّر على وحدة التحكم \"Let's go on the field trip\"مشمسًا، اطبع weather\n.2 إذا لم يتحقق الشرط، اطبع على وحدة التحكم \"Field trip canceled\"",
            "answer": "if (weather == \"sunny\") {\nconsole.log(\"Let's go on the field trip\");\n} else {\nconsole.log(\"Field trip canceled\");\n}\nlet weather = \"sunny\";\nif (weather == \"sunny\") {\nconsole.log(\"Let's go on the field trip\");\n} else {\nconsole.log(\"Field trip canceled\");\n}",
            "code": true,
            "explanation": "نكتب الكود الاتي من السطر الثاني\nالكود بالكامل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع و \"Destination is the ،Aإذا كان الجو مشمسًا وفي المجموعة \"Destination is the zoo\"\nو .إذا كان الجو ممطرًا \"Field trip canceled\" ،Aإذا لم يكن في المجموعة museum\"\nتم إسناد قيمة المتغيّر \"Group A\" .إلى group\nلنكمل البرنامج كما يلي:\n.1 إذا كان الجو مشمسًا، وإذا كان المتغيّر على وحدة التحكم \"Destination is the zoo\"اطبع ، Group Aهو group\n.2 إذا لم يتحقق الشرط، اطبع على وحدة التحكم \"Destination is the museum\"",
            "answer": "let weather = \"sunny\";\nlet group = \"Group A\";\nif (weather == \"sunny\") {\nif (group == \"Group A\") {\nconsole.log(\"Destination is the zoo\");\n} else {\nconsole.log(\"Destination is the museum\");\n}\n} else {\nconsole.log(\"Field trip canceled\");\n}",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح بهذا الشكل بدون اي تغيير حتي السطر الثالث يصبح فارغ كما مكتوب"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يطبع و \"Destination is the ،Aإذا كان الجو مشمسًا وفي المجموعة \"Destination is the zoo\"\nو و \"Field trip ،Cإذا كان في المجموعة \"Destination is the art museum\" ،Bإذا كان في المجموعة museum\"\n.إذا كان الجو ممطرًا canceled\"\nتم إسناد قيمة المتغيّر \"Group C\" .إلى group\nلنكمل البرنامج كما يلي:\n.1 إذا كان الجو مشمسًا، وإذا كان المتغيّر على وحدة \"Destination is the museum\"اطبع ، Group Bهو group\nالتحكم\n.2 إذا لم يتحقق الشرط، اطبع على وحدة التحكم \"Destination is the art museum\"",
            "answer": "let weather = \"sunny\";\nlet group = \"Group C\";\nif (weather == \"sunny\") {\nif (group == \"Group A\") {\nconsole.log(\"Destination is the zoo\");\n} else if (group == \"Group B\") {\nconsole.log(\"Destination is the museum\");\n} else {\nconsole.log(\"Destination is the art museum\");\n}\n} else {\nconsole.log(\"Field trip canceled\");\n}",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح بهذا الشكل بدون اي تغيير حتي السطر الثالث يصبح فارغ كما مكتوب"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى التاسع والعشرون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع والعشرون",
        "prompt": "ًأضف شرطا ثانيًا إلى البرنامج المكتوب:\nإذا كانت .على وحدة التحكم 'B is bigger'اطبع ،B أصغر منA\nتعبير الشرط الثاني هو 'A < B' .",
        "explanation": "اكمل او عدل الكود ليصبح هكذا"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع والعشرون",
        "prompt": "حدد نتيجة الإخراج من تنفيذ البرنامج التالي:\nlet A = 500;\nlet B = 0;\nif (A >= 1) {\nB = B + 100;\nconsole.log(B);\n}"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع والعشرون",
        "prompt": "حدد نتيجة الإخراج من تنفيذ البرنامج التالي:\nlet weather = \"sunny\";\nlet group = \"B group\";\nif (weather == \"sunny\") {\nif (group == \"A group\") {\nconsole.log(\"Destination is the park\");\n} else {\nconsole.log(\"Destination is the amusement park\");\n}\n} else {\nconsole.log(\"Destination is the aquarium\");\n}"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع والعشرون",
        "prompt": "أنشئ برنامجًا يتحقق مما إذا كان المتغيّر 'Goوإذا كان مفتوحًا، يطبع ،)OPEN(مشمسًا، ثم يتحقق مما إذا كان المتجر مفتوحًا weather\nto the shop' .\nأنشئ برنامجًا كما يلي:\n.1 إذا كان الجو مشمسًا، وإذا كان المتجر مفتوحًا ) على وحدة التحكم 'Go to the shop'اطبع ،OPEN(\nملاحظة: ※أنشئ برنامجًا متداخلاً.",
        "explanation": "مسح او تعديل الكود ليصبح بهذا الشكل بدون اي تغيير حتي السطر الثالث يصبح فارغ كما مكتوب"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى التاسع والعشرون",
        "prompt": "لِنُنشئ برنامجًا يغير الوجهة بناءً على الوقت من اليوم إذا كان الطقس ممطرًا ) .ويذهب في نزهة إذا لم يكن ممطرًا ،rain (\nبالنسبة للطقس الممطر، الوجهات هي: السينما في الصباح، والمكتبة في الظهيرة، والبقاء في المنزل في الحالات الأخرى.\nأكمل البرنامج باتباع هذه الخطوات:\n.1 معالجة متفرعة بناءً على ما إذا كان المتغيّر أو شيء آخر rainهو weather\n.2 أنشئ برنامجًا للحالة التي يكون فيها الطقس rain\nملاحظة: ・إذا كان المتغيّر \"Let's go to the movie theater\"اطبع ، morningهو time\nملاحظة: ・إذا كان المتغيّر \"Let's go to the library\"اطبع ،noonهو time\nملاحظة: ・في الحالات الأخرى، اطبع \"Let's stay at home\"\n.3 إذا لم يكن المتغيّر \"Let's go for a walk\"اطبع ،rainهو weather",
        "explanation": "مسح او تعديل الكود ليصبح بهذا الشكل بدون اي تغيير حتي السطر الثالث يصبح فارغ كما مكتوب"
      }
    }
  },
  {
    "num": 30,
    "curriculumLevelCode": 90030,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة 28-29",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع جميع قيم درجات الحرارة السبعة على وحدة التحكم.\nأدخل البرنامج كما يلي:\nfor (let degree of degreeList) {\nconsole.log(degree);\n}",
            "answer": "for (let degree of degreeList) {\nconsole.log(degree);\n}\nlet degreeList = [8, 6, 11, 10, 9, 7, 12];\nfor (let degree of degreeList) {\nconsole.log(degree);\n}",
            "code": true,
            "explanation": "نكتب من السطر الثاني الكود التالي\nالكود كامل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع جميع قيم المتغيّر .على وحدة التحكم wordList\nالسلاسل النصية التي ستضاف إلى onion ، carrot ، wordList : tomato\nاستخدم wordList .لطباعة جميع قيم المتغيّر for...of\nولكن، يجب أن يكون المتغيّر الذي تسند إليه القيم المجتلبة من المتغيّر word .هو wordList",
            "answer": "let wordList = [\"tomato\", \"carrot\", \"onion\"];\nfor (let word of wordList) {\nconsole.log(word);\n}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع إذا كان حجم السمكة المصطادة \"Big fish counter\"وعدد الأسماك الكبيرة المصطادة كـ \"Big catch\"\n.سم أو أكبر 50\nأدخل برنامجًا مشابهًا لما يلي:\nif (fish >= 50) {\nconsole.log(\"Big catch! !\");\nbig = big + 1;\nconsole.log(\"Big fish counter:\" + big);\n}",
            "answer": "let fish = 50;\nlet big = 0;\nif (fish >= 50) {\nconsole.log(\"Big catch! !\");\nbig = big + 1;\nconsole.log(\"Big fish counter:\" + big);\n}",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع \"Lunchوإلا يقوم بـ ،)OPEN(إذا كان الجو مشمسًا والمخبز مفتوحًا \"Buy bread and have a picnic\"\nat home\" .\nنصرّح عن متغيّر يسمى \"sunny\" .ونسند إليه القيمة ، weather\nلنكمل البرنامج كما يلي:\n.1 في السطر 2، صرّح عن المتغيّر \"OPEN\"وأسنِد إليه القيمة shop\n.2 في حالة الجو المشمس، إذا كان المتغيّر على وحدة التحكم \"Buy bread and have a picnic\"اطبع ، OPENهو shop",
            "answer": "let weather = \"sunny\";\nlet shop = \"OPEN\";\nif (weather == \"sunny\") {\nif (shop == \"OPEN\") {\nconsole.log(\"Buy bread and have a picnic\");\n}\n} else {\nconsole.log(\"Lunch at home\");\n}",
            "code": true,
            "explanation": "نسخ او تعديل الكود ليصبح هكذا بدون اي تغيير السطر الثالث كما امامك يترك فارغ"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع \"Destination is theو ،Aإذا كان الجو مشمسًا وفي المجموعة \"Destination is the zoo\"\n.إذا كان الجو ممطرًا \"Field trip canceled\"و ،Aإذا لم يكن في المجموعة museum\"\nتم إسناد قيمة المتغيّر \"Group A\" .إلى group\nلنكمل البرنامج كما يلي:\n.1 إذا كان الجو مشمسًا، وإذا كان المتغيّر على وحدة التحكم \"Destination is the zoo\"اطبع ، Group Aهو group\n.2 إذا كان الجو مشمسًا، وإذا كان المتغيّر على وحدة \"Destination is the museum\"اطبع ، Group Bهو group\nالتحكم\n.3 إذا لم يتحقق الشرط، اطبع على وحدة التحكم \"Destination is the museum\"",
            "answer": "let weather = \"sunny\";\nlet group = \"Group B\";\nif (weather == \"sunny\") {\nif (group == \"Group A\") {\nconsole.log(\"Destination is the zoo\");\n} else if (group == \"Group B\") {\nconsole.log(\"Destination is the museum\");\n} else {\nconsole.log(\"Destination is the art museum\");\n}\n} else {\nconsole.log(\"Field trip canceled\");\n}",
            "code": true,
            "explanation": "نسخ او تعديل الكود ليصبح هكذا بدون اي تغيير السطر الثالث كما امامك يترك فارغ"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل اختبار منتصف الطريق المستوى الثلاثون",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثلاثون",
        "prompt": "يرجى تحديد نتيجة تنفيذ البرنامج التالي.\nlet numList = [5, 6, 7];\nfor (let i = 0; i < numList.length; i++) {\nconsole.log(numList[i]);\n}"
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثلاثون",
        "prompt": "سننشئ برنامجًا يطبع جميع قيم المتغيّر .على وحدة التحكم numList\nأنشئ برنامجًا كما يلي:\n.1 استخدم numListلطباعة جميع قيم المتغيّر for...of\nولكن، يجب أن يكون المتغيّر الذي تسند إليه القيم المجتلبة من المتغيّر num.هو numList",
        "explanation": "كتابة الكود التالي من السطر الثاني\nالكود كامل"
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثلاثون",
        "prompt": "سننشئ برنامجًا يطبع جميع قيم المتغيّر .على وحدة التحكم wordList\nنحن نضيف سلاسل نصية إلى wordList .\nاستخدم wordListلطباعة جميع قيم المتغيّر for...of\nولكن، يجب أن يكون المتغيّر الذي تسند إليه القيم المجتلبة من المتغيّر word .هو wordList",
        "explanation": "نكتب من السطر الثاني الكود التالي\nالكود كامل"
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثلاثون",
        "prompt": "حدد نتيجة الإخراج من تنفيذ البرنامج التالي:\nlet A = 500;\nlet B = 0;\nif (A >= 1) {\nB = B + 100;\nconsole.log(B);\n}"
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثلاثون",
        "prompt": "حدد نتيجة الإخراج من تنفيذ البرنامج التالي:\nlet weather = \"sunny\";\nlet group = \"B group\";\nif (weather == \"sunny\") {\nif (group == \"A group\") {\nconsole.log(\"Destination is the park\");\n} else {\nconsole.log(\"Destination is the amusement park\");\n}\n} else {\nconsole.log(\"Destination is the aquarium\");\n}"
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثلاثون",
        "prompt": "لِنُنشئ برنامجًا يغير الوجهة بناءً على الوقت من اليوم إذا كان الطقس ممطرًا ) .ويذهب في نزهة إذا لم يكن ممطرًا ،rain (\nبالنسبة للطقس الممطر، الوجهات هي: السينما في الصباح، والمكتبة في الظهيرة، والبقاء في المنزل في الحالات الأخرى.\nأكمل البرنامج باتباع هذه الخطوات:\n.1 معالجة متفرعة بناءً على ما إذا كان المتغيّر أو شيء آخر rainهو weather\n.2 أنشئ برنامجًا للحالة التي يكون فيها الطقس rain\nملاحظة: ・إذا كان المتغيّر \"Let's go to the movie theater\"اطبع ، morningهو time\nملاحظة: ・إذا كان المتغيّر \"Let's go to the library\"اطبع ،noonهو time\nملاحظة: ・في الحالات الأخرى، اطبع \"Let's stay at home\"\n.3 إذا لم يكن المتغيّر \"Let's go for a walk\"اطبع ،rainهو weather",
        "explanation": "مسح ونسخ الكود او تعديل الكود مع مراعاة ان السطر الثالث فارغ كما هو موضح"
      }
    }
  },
  {
    "num": 31,
    "curriculumLevelCode": 90031,
    "title": "الدوال (4)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "دالة لجمع قيمتين",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ دالة تجمع بين قيمتين عدديتين.\nلننشئ البرنامج التالي:\n.1 أنشئ دالة بالاسم و freestyle breaststrokeومعها المتغيران sum\n.2 أسند قيمة resultإلى المتغير freestyle + breaststroke\n.3 أعد المتغير result\nملاحظة: سيتم إدخال البرنامج الذي يستدعي الدالة في فقرة \"هيا نجرب\" التالية.",
            "answer": "function sum(freestyle, breaststroke) {\nlet result = freestyle + breaststroke;\nreturn result;\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ دالة تجمع أزمنة السباحة الحرة وسباحة الصدر.\nأدخل البرنامج كما يلي:\nconsole.log(sum(39.5,60.5));",
            "answer": "console.log(sum(39.5, 60.5));\nfunction sum(freestyle, breaststroke) {\nlet result = freestyle + breaststroke;\nreturn result;\n}\nconsole.log(sum(39.5, 60.5));",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود بالكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ دالة تجمع أزمنة السباحة الحرة وسباحة الصدر.\nلنُدخل البرنامج التالي ابتداءً من السطر .6\nlet teamRed = sum(39.5,60.5);\nconsole.log(teamRed);",
            "answer": "let teamRed = sum(39.5, 60.5);\nconsole.log(teamRed);\nfunction sum(freestyle, breaststroke) {\nlet time = freestyle + breaststroke;\nreturn time;\n}\n//Write your program below.\nlet teamRed = sum(39.5, 60.5);\nconsole.log(teamRed);",
            "code": true,
            "explanation": "اضافة الكود التالى في السطر السادس والسابع بعد الاكواد المكتوبة\nالكود بالكامل"
          }
        ]
      },
      {
        "order": 2,
        "title": "دالة تجمع 3 قيم",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ دالة تجمع أزمنة السباقات الثلاثة.\nأنشئ المعامل .وأضفه إلى مجموع المعاملات backstroke\nمرّر القيمة 58.5كوسيط عند استدعاء الدالة sum.",
            "answer": "backstroke\nbackstroke\n58.5\nfunction sum(freestyle, breaststroke, backstroke) {\nlet time = freestyle + breaststroke + backstroke;\nreturn time;\n}\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);",
            "code": true,
            "explanation": "نكتب في الاماكن المخصصة لكتابة الكود\nشكل الكود النهائي بالكامل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "\"سوف نستدعي الدالة التي تجمع ثلاث قيم عددية.\nلننشئ البرنامج التالي ابتداءً من السطر .7\n.1 أعلن المتغير sum.وأسند إليه الدالة teamBlue\nولكن مرّر القيم 40، 62، و58إلى الدالة sum.\n.2 اعرض قيمة المتغير )console (.\"في وحدة التحكم teamBlue",
            "answer": "let teamBlue = sum(40, 62, 58);\nconsole.log(teamBlue);\nfunction sum(freestyle, breaststroke, backstroke) {\nlet time = freestyle + breaststroke + backstroke;\nreturn time;\n}\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);\nlet teamBlue = sum(40, 62, 58);\nconsole.log(teamBlue);",
            "code": true,
            "explanation": "كتابة الكود التالي في السطرين السابع والثامن بعد الكود المكتوب\nالكود بالكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "\"سوف نستدعي الدالة التي تجمع ثلاث قيم عددية.\nلننشئ البرنامج التالي ابتداءً من السطر .9\n.1 أعلن المتغير sum.وأسند إليه الدالة teamGreen\nولكن مرّر القيم 41، 59.5، و60إلى الدالة sum.\n.2 اعرض قيمة المتغير )console (.\"في وحدة التحكم teamGreen",
            "answer": "let teamGreen = sum(41, 59.5, 60);\nconsole.log(teamGreen);\nfunction sum(freestyle, breaststroke, backstroke) {\nlet time = freestyle + breaststroke + backstroke;\nreturn time;\n}\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);\nlet teamBlue = sum(40, 62, 58);\nconsole.log(teamBlue);\nlet teamGreen = sum(41, 59.5, 60);\nconsole.log(teamGreen);",
            "code": true,
            "explanation": "كتابة الكود التالي في السطرين التاسع والعاشر بعد الكود المكتوب\nالكود بالكامل"
          }
        ]
      },
      {
        "order": 3,
        "title": "دالة، تقارن 3 قيم",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سوف نعرض أسرع وقت بين المجموع الكلي لأزمنة الفرق الثلاثة.\nيرجى إدخال البرنامج التالي في السطر .11\nconsole.log(\"The fastest time is\" + Math.min(158.5, 160, 160.5));",
            "answer": "Math.min(158.5, 160, 160.5)\nfunction sum(freestyle, breaststroke, backstroke) {\nlet time = freestyle + breaststroke + backstroke;\nreturn time;\n}\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);\nlet teamBlue = sum(40, 62, 58);\nconsole.log(teamBlue);\nlet teamGreen = sum(41, 59.5, 60);\nconsole.log(teamGreen);\nconsole.log(\"The fastest time is\" + Math.min(158.5, 160, 160.5));",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكودفي اخر سطر\nشكل الكود بالكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سوف نعرض أسرع وقت بين المجموع الكلي لأزمنة الفرق الثلاثة.\nيرجى إدخال البرنامج التالي في السطر .11\nconsole.log(\"The fastest time is\" + Math.min(teamRed, teamBlue, teamGreen));",
            "answer": "Math.min(teamRed, teamBlue, teamGreen)\nfunction sum(freestyle, breaststroke, backstroke) {\nlet time = freestyle + breaststroke + backstroke;\nreturn time;\n}\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);\nlet teamBlue = sum(40, 62, 58);\nconsole.log(teamBlue);\nlet teamGreen = sum(41, 59.5, 60);\nconsole.log(teamGreen);\nconsole.log(\"The fastest time is\" + Math.min(teamRed, teamBlue, teamGreen));",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود في اخر سطر\nشكل الكود بالكامل"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الحادي والثلاثون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والثلاثون",
        "prompt": "سننشئ دالة باسم و و c(.×b×aأي abc)تقوم بضرب ثلاث قيم calculation3\nيرجى إنشاء الدالة :كما يلي calculation3\n.1 أنشئ الدالة و وabc.بالمعاملات calculation3\n.2 اضرب قيم المعاملات و و result .وأسند الناتج إلى المتغير ،c(×b×abc)a",
        "explanation": "مسح ونسخ او تعديل الكود ليكون هكذا"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والثلاثون",
        "prompt": "اختر البرنامج الصحيح الذي يمرر الوسائط الثلاثة 3و5و10إلى الدالة .ويعرض الناتج في وحدة التحكم calculation3"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والثلاثون",
        "prompt": "سننشئ برنامجًا عند عرض قيمة المتغير calculation3 .في وحدة التحكم، تظهر نفس القيمة الناتجة عن عملية حساب الدالة num1\nدون حذف البرنامج الأصلي، أنشئ البرنامج في السطر الخامس كما يلي:\n.1 أعلن المتغير calculation3 .وأسند إليه ناتج الدالة ،num1\nيرجى تمرير القيم 5و10و15كوسائط إلى الدالة.",
        "explanation": "مسح ونسخ او تعديل الكود ليصبح هكذا"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والثلاثون",
        "prompt": "سننشئ برنامجًا عند عرض قيمة المتغير calculation3 .في وحدة التحكم، تظهر نفس القيمة الناتجة عن عملية حساب الدالة num2\nدون حذف البرنامج الأصلي، أنشئ البرنامج ابتداءً من السطر السابع كما يلي:\n.1 أعلن المتغير calculation3 .وأسند إليه ناتج الدالة ،num2\nيرجى تمرير القيم 4و4و4كوسائط إلى الدالة.\n.2 اعرض قيمة المتغير .في وحدة التحكم num2",
        "explanation": "مسح ونسخ او تعديل الكود ليصبح هكذا"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والثلاثون",
        "prompt": "دالة .تُرجع أصغر قيمة من بين الوسائط المُمرَّرة إليها Math.min\nيرجى اختيار البرنامج الذي يعرض أصغر قيمة من بين المتغيرات و و num1 num2 num3."
      }
    }
  },
  {
    "num": 32,
    "curriculumLevelCode": 90032,
    "title": "المخطط الانسيابي",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "‏if + العمليات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اطبع جميع القيم الموجودة في المصفوفة.\nأدخل البرنامج نفسه كما هو موضح أدناه.\nfor (let day of volunteerList) {\nconsole.log(day);\n}",
            "answer": "let day of volunteerList\nlet volunteerList = [\"Yes\", \"No\", \"Yes\", \"Yes\", \"Yes\", \"Yes\", \"No\", \"No\", \"Yes\", \"Yes\",\n\"Yes\", \"No\", \"Yes\", \"No\"];\nfor (let day of volunteerList) {\nconsole.log(day);\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود الكامل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يحسب ويطبع عدد المرات التي تحتوي فيها المصفوفة على القيمة \"Yes\" .\nلنُدخل البرنامج نفسه كما هو موضح أدناه ابتداءً من السطر الرابع.\nlet count = 0;\nfor (let day of volunteerList) {\nif (day == \"\"Yes\"\") {\ncount++;\n}\n}\nconsole.log(count);",
            "answer": "let volunteerList = [\"Yes\", \"No\", \"Yes\", \"Yes\", \"Yes\", \"Yes\", \"No\", \"No\", \"Yes\", \"Yes\",\n\"Yes\", \"No\", \"Yes\", \"No\"];\nlet count = 0;\nfor (let day of volunteerList) {\nif (day == \"Yes\") {\ncount++;\n}\n}\nconsole.log(count);",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود يصبح هكذا"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "تأكد من أن نص المسألة والبرنامج في المحرر متطابقان.\n\"سننشئ برنامجًا يحسب ويطبع عدد المرات التي تحتوي فيها المصفوفة على القيمة \"No\" .\nلننشئ البرنامج ابتداءً من السطر الرابع كما يلي:\n.1 إذا كانت قيمة المتغير count . أضف 1إلى المتغير ،\"No\" هي day\nومع ذلك، استخدم عملية الزيادة count . (لإضافة 1إلى المتغير increment (",
            "answer": "let volunteerList = [\"Yes\", \"No\", \"Yes\", \"Yes\", \"Yes\", \"Yes\", \"No\", \"No\", \"Yes\", \"Yes\",\n\"Yes\", \"No\", \"Yes\", \"No\"];\nlet count = 0;\nfor (let day of volunteerList) {\nif (day == \"No\") {\ncount++;\n}\n}\nconsole.log(count);",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          }
        ]
      },
      {
        "order": 2,
        "title": "المخطط الانسيابي (1)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "",
            "answer": "لا يوجد به اسئلة"
          }
        ]
      },
      {
        "order": 3,
        "title": "المخطط الانسيابي (2)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "أنشئ برنامجك كما يلي:\n.1 إذا كانت قيمة المتغير تحقق مما بداخل الشطيرة ،في وحدة التحكم \"\"\"\"اطبع ، \"savory\" هي sandwichType\nوإلا فاطبع \"كُل شطيرة المربى بالفراولة\".",
            "answer": "if (sandwichType == \"savory\") {\nconsole.log(\"Check what's inside the sandwich\");\n} else {\nconsole.log(\"Eat strawberry jam sandwich\");\n}\nlet sandwichType = \"strawberry jam\";\nif (sandwichType == \"savory\") {\nconsole.log(\"Check what's inside the sandwich\");\n} else {\nconsole.log(\"Eat strawberry jam sandwich\");\n}",
            "code": true,
            "explanation": "كتابة الكود التالي من السطر الثاني\nالكود الكامل النهائي"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "بما أن هذا برنامج من نوع \"إذا حدث كذا، افعل ○○، وإلا افعل △△\"، نستخدم جملة if-else.\n\"إذا كانت الشطيرة من النوع المالح، سننشئ برنامجًا يطبع بدّل مع كودي ،إذا كانت تونة \"\"\"\"\nوإلا يطبع \"كُل شطيرة لحم\".\nلننشئ البرنامج ابتداءً من السطر الرابع كما يلي:\n.1 إذا كانت قيمة المتغير ،اطبع \"بدّل مع كودي\" في وحدة التحكم ، \"tuna\" هي savory\nوإلا اطبع \"كُل شطيرة لحم\".",
            "answer": "let sandwichType = \"savory\";\nlet savory = \"tuna\";\nif (sandwichType == \"savory\") {\nif (savory == \"tuna\") {\nconsole.log(\"Exchange with Cody\");\n} else {\nconsole.log(\"Eat ham sandwich\");\n}\n} else {\nconsole.log(\"Eat strawberry jam sandwich\");\n}",
            "code": true,
            "explanation": "مسح ونسخ او تعديل الكود ليكون هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثاني والثلاثون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والثلاثون",
        "prompt": "البرنامج أدناه يعرض القيم الموجودة في المتغير بالترتيب. يرجى اختيار التعبير المناسب لكتابته داخل القوسين في جملة scoreList\n.من بين الخيارات أدناه for\nlet scoreList = [70, 80, 66, 88, 92];\nfor (    ) {\nconsole.log(score);\n}"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والثلاثون",
        "prompt": "يرجى اختيار ناتج الإخراج الصحيح للبرنامج أدناه.\nlet scoreList = [70, 80, 66, 88, 92];\nfor (let score of scoreList) {\nif (score >= 80) {\nconsole.log(score);\n}\n}"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والثلاثون",
        "prompt": "يرجى كتابة برنامج يعرض فقط القيم من المتغير .التي تساوي أو تزيد عن height 150\nلا تحذف البرنامج الأصلي.",
        "explanation": "مسح ونسخ الكود او التعديل ليكون هكذا بدون اي تغيير مع مراعاة ان السطر الثاني فارغ كما هو واضح"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والثلاثون",
        "prompt": "يُستخدم المخطط الانسيابي أدناه لتحديد ما إذا كان الشخص يستطيع ركوب الأفعوانية أم لا. من بين الخيارات أدناه، اختر العبارة غير\nالصحيحة بناءً على ما يمكن استنتاجه من هذا المخطط الانسيابي."
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثاني والثلاثون",
        "prompt": "يرجى إنشاء برنامج متداخل يحتوي على جمل .بناءً على المخطط الانسيابي ifداخل if\nاستخدم المتغير .للعمر ageللطول والمتغير height\nإذا كان العمر 12سنة أو أكثر، فاعرض يمكنك الركوب بمفردك ،\"\"\"\"\nوإلا فاعرض يُرجى الركوب مع شخص يبلغ 18سنة أو أكثر .\"\"\"\"",
        "explanation": "مسح ونسخ الكود او التعديل ليكون هكذا بدون اي تغيير مع مراعاة ان السطر الثالث فارغ كما هو واضح"
      }
    }
  },
  {
    "num": 33,
    "curriculumLevelCode": 90033,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الفصلين 31 و32",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "سننشئ دالة تجمع القيم الزمنية للأنواع الثلاثة.\nلننشئ البرنامج التالي:\n.1 أنشئ دالة باسم و و freestyle breaststroke backstrokeبوسائط sum\n.2 أسند resultإلى المتغير freestyle + breaststroke + backstroke\n.3 أعد المتغير result\nملاحظة: سيتم إدخال برنامج استدعاء هذه الدالة في فقرة \"هيا نجرب\" التالية.",
            "answer": "function sum(freestyle, breaststroke, backstroke) {\nlet result = freestyle + breaststroke + backstroke;\nreturn result;\n}",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "سننشئ دالة تجمع القيم الزمنية للأنواع الثلاثة.\nلنُدخل البرنامج التالي ابتداءً من السطر الخامس.\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);",
            "answer": "let teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);\nfunction sum(freestyle, breaststroke,backstroke) {\nlet result = freestyle + breaststroke +backstroke;\nreturn result;\n}\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);",
            "code": true,
            "explanation": "كتابة الكود التالي في السطرين الخامس والسادس بعد الاكواد المكتوبة\nالكود الكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "سنستدعي دالة تجمع ثلاث قيم عددية.\nلننشئ برنامجًا ابتداءً من السطر 7كما يلي:\n.1 أعلن المتغير sum.ولكن مرّر القيم 40و62و58إلى الدالة ،sumوأسند إليه الدالة teamBlue\n.2 اعرض قيمة المتغير في وحدة التحكم teamBlue\n.3 أعلن المتغير sum.ولكن مرّر القيم 41و59.5و60إلى الدالة ،sumوأسند إليه الدالة teamGreen\n.4 اعرض قيمة المتغير في وحدة التحكم teamGreen",
            "answer": "let teamBlue = sum(40, 62, 58);\nconsole.log(teamBlue);\nlet teamGreen = sum(41, 59.5, 60);\nconsole.log(teamGreen);\nfunction sum(freestyle, breaststroke, backstroke) {\nlet time = freestyle + breaststroke + backstroke;\nreturn time;\n}\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);\nlet teamBlue = sum(40, 62, 58);\nconsole.log(teamBlue);\nlet teamGreen = sum(41, 59.5, 60);\nconsole.log(teamGreen);",
            "code": true,
            "explanation": "كتابة الكود التالي بعد الاكواد المكتوبه من السطر السابع الي العاشر\nشكل الكود الكامل"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "سنطبع أسرع زمن إجمالي بين الفرق الثلاثة.\nيرجى إدخال البرنامج التالي في السطر .11\nconsole.log(\"\"The fastest time is\"\" + Math.min(teamRed, teamBlue, teamGreen));",
            "answer": "Math.min(teamRed, teamBlue, teamGreen)\nfunction sum(freestyle, breaststroke, backstroke) {\nlet time = freestyle + breaststroke + backstroke;\nreturn time;\n}\nlet teamRed = sum(39.5, 60.5, 58.5);\nconsole.log(teamRed);\nlet teamBlue = sum(40, 62, 58);\nconsole.log(teamBlue);\nlet teamGreen = sum(41, 59.5, 60);\nconsole.log(teamGreen);\nconsole.log(\"The fastest time is\" + Math.min(teamRed, teamBlue, teamGreen));",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود في السطر الاخير\nشكل الكود بالكامل"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "اطبع جميع القيم الموجودة في المصفوفة.\nأدخل البرنامج نفسه كما يلي.\nfor (let day of volunteerList) {\nconsole.log(day);\n}",
            "answer": "let day of volunteerList\nlet volunteerList = [\"Yes\", \"No\", \"Yes\", \"Yes\", \"Yes\", \"Yes\", \"No\", \"No\", \"Yes\", \"Yes\",\n\"Yes\", \"No\", \"Yes\", \"No\"];\nfor (let day of volunteerList) {\nconsole.log(day);\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود بالكامل"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يحسب ويطبع عدد مرات .في المصفوفة \"Yes\"\nلنُدخل البرنامج نفسه كما يلي ابتداءً من السطر الرابع.\nlet count = 0;\nfor (let day of volunteerList) {\nif (day == \"\"Yes\"\") {\ncount++;\n}\n}\nconsole.log(count);",
            "answer": "let volunteerList = [\"Yes\", \"No\", \"Yes\", \"Yes\", \"Yes\", \"Yes\", \"No\", \"No\", \"Yes\", \"Yes\",\n\"Yes\", \"No\", \"Yes\", \"No\"];\nlet count = 0;\nfor (let day of volunteerList) {\nif (day == \"Yes\") {\ncount++;\n}\n}\nconsole.log(count);",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 7,
            "title": "السؤال السابع",
            "kind": "review",
            "prompt": "سننشئ برنامجًا بناءً على المخطط الانسيابي.\nلننشئ البرنامج التالي ابتداءً من السطر الثاني:\n.1 إذا كانت قيمة المتغير \"read a book\"وإلا فاطبع ، \"exercise\"فاطبع ، \"sunny\" هي \"weather\"",
            "answer": "if (weather == \"sunny\") {\nconsole.log(\"exercise\");\n} else {\nconsole.log(\"read a book\");\n}\nlet weather = \"sunny\";\nif (weather == \"sunny\") {\nconsole.log(\"exercise\");\n} else {\nconsole.log(\"read a book\");\n}",
            "code": true,
            "explanation": "كتابة الكود التالي من السطر الثاني\nالكود بالكامل"
          },
          {
            "order": 8,
            "title": "السؤال الثامن",
            "kind": "review",
            "prompt": "إذا كانت الشطيرة من النوع المالح، سننشئ برنامجًا يطبع \"Eatإذا كانت من نوع التونة، وإلا يطبع \"Exchange with Cody\"\nham sandwich\" .\nلننشئ البرنامج ابتداءً من السطر 4كما يلي:\n.1 إذا كانت قيمة المتغير \"Eat hamفي وحدة التحكم، وإلا فاطبع \"Exchange with Cody\"فاطبع ، \"tuna\" هي savory\nsandwich\"",
            "answer": "let sandwichType = \"savory\";\nlet savory = \"tuna\";\nif (sandwichType == \"savory\") {\nif (savory == \"tuna\") {\nconsole.log(\"Exchange with Cody\");\n} else {\nconsole.log(\"Eat ham sandwich\");\n}\n} else {\nconsole.log(\"Eat strawberry jam sandwich\");\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل اختبار منتصف الطريق المستوى الثالث والثلاثون",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ],
      "extraExercises": [
        {
          "order": 6,
          "title": "السؤال السادس",
          "kind": "exam",
          "prompt": "يرجى كتابة برنامج يعرض فقط القيم من المتغير .التي تساوي أو تزيد عن height 150\nلا تحذف البرنامج الأصلي.",
          "answer": "let heightList = [154, 138, 140, 180, 170];\nfor (let height of heightList) {\nif (height >= 150) {\nconsole.log(height);\n}\n}",
          "code": true,
          "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا دون اي تغيرر مع مراعاة ان السطر الثاني فارغ كما واضح"
        }
      ],
      "alignmentNote": "نقص موثق للمراجعة: أسئلة PDF (1–5 و7) مطابقة للفهارس (0–5)، والسؤال السادس في PDF (heightList >= 150) غير موجود في chaptersJs وتم حفظه في extraExercises."
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثالث والثلاثون",
        "prompt": "اختر البرنامج الصحيح الذي يمرّر الوسائط الثلاثة 3و5و10إلى الدالة .ويعرض الناتج في وحدة التحكم calc3"
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثالث والثلاثون",
        "prompt": "سننشئ برنامجًا عند عرض قيمة المتغير calc3 .في وحدة التحكم، تظهر نفس القيمة الناتجة عن عملية الحساب في الدالة num1\nدون حذف البرنامج الأصلي، أنشئ البرنامج في السطر الخامس كما يلي:\n.1 أعلن المتغير calc3 .وأسند إليه ناتج الدالة ،num1\nيرجى تمرير القيم 5و10و15كوسائط إلى الدالة.",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثالث والثلاثون",
        "prompt": "سننشئ برنامجًا عند عرض قيمة المتغير calc3 .في وحدة التحكم، تظهر نفس القيمة الناتجة عن عملية الحساب في الدالة num2\nدون حذف البرنامج الأصلي، أنشئ البرنامج ابتداءً من السطر السابع كما يلي:\n.1 أعلن المتغير calc3 .وأسند إليه ناتج الدالة ،num2\nيرجى تمرير القيم 4و4و4كوسائط إلى الدالة.\n.2 اعرض قيمة المتغير .في وحدة التحكم num2",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثالث والثلاثون",
        "prompt": "دالة .تُرجع أصغر قيمة من بين الوسائط المُمرَّرة إليها Math.min\nيرجى اختيار البرنامج الذي يعرض أصغر قيمة من بين المتغيرات و و num1 num2 num3."
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثالث والثلاثون",
        "prompt": "يرجى اختيار ناتج الإخراج الصحيح للبرنامج أدناه:\nlet scoreList = [70, 80, 66, 88, 92];\nfor (let score of scoreList) {\nif (score >= 80) {\nconsole.log(score);\n}\n}"
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثالث والثلاثون",
        "prompt": "يُستخدم المخطط الانسيابي أدناه لتحديد ما إذا كان الشخص يستطيع ركوب الأفعوانية أم لا.\nمن بين الخيارات أدناه، اختر العبارة الخاطئة بناءً على ما يمكن استنتاجه من هذا المخطط الانسيابي."
      }
    }
  },
  {
    "num": 34,
    "curriculumLevelCode": 90034,
    "title": "HTML(2)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة HTML",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامج بطولة رياضية. أولاً، فلنُظهر العنوان.\nأدخل ما يلي في المحرر:\n<h1>Sports Tournament Program</h1>",
            "answer": "<h1>Sports Tournament Program</h1>",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامج بطولة رياضية. فلنضف عنوان الأحداث.\nأدخل ما يلي في السطر الثاني من المحرر:\n<p>Events</p>",
            "answer": "<p>Events</p>\n<h1>Sports Tournament Program</h1>\n<p>Events</p>",
            "code": true,
            "explanation": "نكتب في السطر الثاني الكود الاتى\nالكود كامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامج بطولة رياضية. فلنضف قائمة بالأحداث.\nأدخل ما يلي في المحرر ابتداءً من السطر الثالث:\n<ul>\n<li>Frisbee</li>\n<li>Softball</li>\n<li>Bread -eating race</li>\n</ul>",
            "answer": "<ul>\n<li>Frisbee</li>\n<li>Softball</li>\n<li>Bread -eating race</li>\n</ul>\n<h1>Sports Tournament Program</h1>\n<p>Events</p>\n<ul>\n<li>Frisbee</li>\n<li>Softball</li>\n<li>Bread -eating race</li>\n</ul>",
            "code": true,
            "explanation": "نكتب من السطر الثالث الكود التالي\nالكود كامل"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سننشئ برنامج بطولة رياضية. وأخيرًا فلنضف صورة.\nأدخل ما يلي في السطر الثامن:\n<img src=\"sports.png\">",
            "answer": "<img src=\"sports.png\">\n<h1>Sports Tournament Program</h1>\n<p>Events</p>\n<ul>\n<li>Frisbee</li>\n<li>Softball</li>\n<li>Bread -eating race</li>\n</ul>\n<img src=\"sports.png\">",
            "code": true,
            "explanation": "نكتب في السطر الثامن بعد الاكواد المكتوبة\nالكود كامل"
          }
        ]
      },
      {
        "order": 2,
        "title": "تحديد النطاقات",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على تشغيل الكود دون إجراء أي تغييرات.",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "انقر على تشغيل الكود دون إجراء أي تغييرات.",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "انقر على تشغيل الكود دون إجراء أي تغييرات.",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سنُغيّر لون كلمة .في السطر الأول إلى اللون الأزرق sea\nملاحظة: يحتوي ملف .بالفعل على إعداد يجعل لون النص أزرق CSS\nأدخل ما يلي في المحرر:\n<p>Let's go to the <span>sea</span></p>",
            "answer": "<span>\n</span>\n<p>Let's go to the <span>sea</span></p>\n<p class=\"mountain\">Let's go to the mountains</p>",
            "code": true,
            "explanation": "نكتب في الاماكن المخصصة لكتابة الكود في السطر الاول\nشكل الكود النهائي"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "سنُغيّر لون كلمة إلى الأزرق، و .إلى الأخضر sea mountain\nملاحظة: يحتوي .على إعدادات لتغيير ألوان النصوص CSS\nأدخل ما يلي في المحرر:\n<p>Let's go to the <span class=\"sea\">sea</span></p>\n<p>Let's go to the <span class=\"mountain\">mountain</span></p>",
            "answer": "class=\"sea\"\nclass=\"mountain\"\n<p>Let's go to the <span class=\"sea\">sea</span></p>\n<p>Let's go to the <span class=\"mountain\">mountain</span></p>",
            "code": true,
            "explanation": "نكتب في الاماكن المخصصة لكتابة الكود\nشكل الكود بالكامل"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "سنُغيّر لون كلمة إلى الأحمر، و إلى الأصفر، و .إلى الأزرق الفاتح Apple Giraffe Light blue sneakers\nملاحظة: يحتوي .على إعدادات لتغيير الألوان CSS\nأدخل ما يلي في المحرر:\n.1 أحط كلمة \"apple\"بقيمة class وأضف خاصية span بعنصر Apple\n.2 أحط كلمة \"giraffe\"بقيمة class وأضف خاصية span بعنصر Giraffe\n.3 أحط عبارة \"sneaker\"بقيمة class وأضف خاصية span بعنصر Light blue sneakers",
            "answer": "<p>My favorite fruit is <span class=\"apple\">Apple</span></p>\n<p>My favorite animal is <span class=\"giraffe\">Giraffe</span></p>\n<p>Today's shoes are <span class=\"sneaker\">Light blue sneakers</span></p>",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليصبح هكذا"
          }
        ]
      },
      {
        "order": 3,
        "title": "حقول الإدخال وعرض الأزرار",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على تشغيل الكود دون إجراء أي تغييرات.",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ استبيانًا. أولاً، فلنُظهر حقل إدخال الرأي.\nأدخل ما يلي في السطر الثالث من المحرر:\n<input type=\"text\">",
            "answer": "<input type=\"text\">\n<h1>Event Content Survey</h1>\n<p>Opinion</p>\n<input type=\"text\">",
            "code": true,
            "explanation": "نكتب في السطر الثالث الكود التالي\nالكود الكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ استبيانًا. فلنُظهر زرًّا بجانب حقل إدخال الرأي.\nأدخل ما يلي في السطر الرابع من المحرر:\n<input type=\"button\">",
            "answer": "<input type=\"button\">\n<h1>Event Content Survey</h1>\n<p>Opinion</p>\n<input type=\"text\">\n<input type=\"button\">",
            "code": true,
            "explanation": "نكتب في السطر الرابع الكود الاتى\nالكود الكامل"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سننشئ استبيانًا. فلنُظهر زر الإرسال بجانب حقل إدخال الرأي.\nعدّل السطر الرابع كما يلي:\n<input type=\"button\" value=\"Submit\">",
            "answer": "<h1>Event Content Survey</h1>\n<p>Opinion</p>\n<input type=\"text\">\n<input type=\"button\" value=\"Submit\">",
            "code": true,
            "explanation": "مسح او تعديل الكود ليصبح هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "سننشئ استبيانًا. فلنُظهر حقل إدخال رأي وزر إرسال.\nأدخل كود :التالي ابتداءً من السطر الثالث HTML\n.1 استخدم وسم لإظهار حقل نصي input\n.2 استخدم وسم Submitلإظهار زر مكتوب عليه input",
            "answer": "<input type=\"text\">\n<input type=\"button\" value=\"Submit\">\n<h1>Event Content Survey</h1>\n<p>Opinion</p>\n<input type=\"text\">\n<input type=\"button\" value=\"Submit\">",
            "code": true,
            "explanation": "كتابة الكود التالي في السطرين الثالث والرابع\nالكود الكامل"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الرابع والثلاثون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والثلاثون",
        "prompt": "أنشئ قائمة نقطية باستخدام وسوم و وMenu.أسفل عرض كلمة Sandwich ، Pizza ، : Hamburgerتتضمن العناصر ul",
        "explanation": "مسح ونسخ الكود او التعديل ليكون هكذا"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والثلاثون",
        "prompt": "يرجى اختيار كود الـ cody.png .الصحيح الذي يعرض صورة باسم الملف HTML"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والثلاثون",
        "prompt": "يرجى اختيار النتيجة الصحيحة عند تنفيذ كود الـ و :التاليين HTML CSS\nHTML\n<p><span class=\"tomato\">Tomato</span>Hamburger</p>\nCSS\n.tomato { color: red; }"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والثلاثون",
        "prompt": "يرجى اختيار كود الـ .الذي سيُعرض كما هو موضّح في الصورة أدناه HTML"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الرابع والثلاثون",
        "prompt": "يرجى إضافة السمة .المكتوب HTMLإلى كود الـ value\nاضبط القيمة لتكون \"Submit\" .",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      }
    }
  },
  {
    "num": 35,
    "curriculumLevelCode": 90035,
    "title": "CSS(2)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة CSS",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون إجراء أي تغييرات.",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سنقوم بإنشاء قائمة الواجبات المنزلية.\nلنجعل عنوان .باللون الأحمر Homework List\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في المحرر:\nh1 {\ncolor: red;\n}",
            "answer": "h1 {\ncolor: red;\n}",
            "code": true
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سنقوم بإنشاء قائمة الواجبات المنزلية.\nلنجعل لون الخلفية للعنوان .ورديًا Homework List\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر الثالث من المحرر:\nbackground -color: pink;",
            "answer": "h1 {\ncolor: red;\nbackground -color: pink;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سننشئ قائمة الواجبات المنزلية.\nلنغيّر حجم النص وسمكه لعناصر القائمة.\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر الخامس من المحرر:\nli {\nfont-size: 24px;\nfont-weight: 900;\n}",
            "answer": "li {\nfont-size: 24px;\nfont-weight: 900;\n}\nh1 {\ncolor: red;\nbackground -color: pink;\n}\nli {\nfont-size: 24px;\nfont-weight: 900;\n}",
            "code": true,
            "explanation": "كتابة الكود من السطر الخامس الي الثامن\nالكود كامل"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "سننشئ قائمة الواجبات المنزلية.\nلنغيّر لون نص عنصر .فقط في القائمة إلى اللون الأزرق Math Practice\nأولاً، أضف سمة HTML.إلى كود class\nعدّل السطر الرابع كما يلي:\n<li class=\"blue\">Math Practice</li>",
            "answer": "<h1>Homework List</h1>\n<ul>\n<li>History Study</li>\n<li class=\"blue\">Math Practice</li>\n<li>Essay</li>\n</ul>",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "سننشئ قائمة الواجبات المنزلية.\nلنغيّر لون نص .فقط إلى اللون الأزرق Math Practice\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر التاسع من المحرر:\n.blue {\ncolor: blue;\n}",
            "answer": ".blue {\ncolor: blue;\n}\nh1 {\ncolor: red;\nbackground -color: pink;\n}\nli {\nfont-size: 24px;\nfont-weight: 900;\n}\n.blue {\ncolor: blue;\n}",
            "code": true,
            "explanation": "كتابة الكود بعد الاكواد المكتوبة من السطر التاسع\nالكود الكامل"
          }
        ]
      },
      {
        "order": 2,
        "title": "تزيين الأزرار ①",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون إجراء أي تغييرات.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون إجراء أي تغييرات.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ صفحة تصويت.\nلنجعل زر التصويت .باللون الأزرق الفاتح First one\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في المحرر:\nbackground -color: aqua;",
            "answer": "background -color: aqua;\n.btn1 {\nbackground -color: aqua;\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سننشئ صفحة تصويت.\nلنجعل زر التصويت .يتحول إلى اللون الأصفر فقط عند تمرير الفأرة عليه Second one\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي من السطر الرابع في المحرر:\n.btn2:hover {\nbackground -color: yellow;\n}",
            "answer": ".btn2:hover {\nbackground -color: yellow;\n}\n.btn1 {\nbackground -color: aqua;\n}\n.btn2:hover {\nbackground -color: yellow;\n}",
            "code": true,
            "explanation": "نكتب من السطر الرابع الكود الاتي\nالكود كامل"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "سننشئ صفحة تصويت.\nلنجعل زر التصويت .يتحول إلى اللون الأصفر المخضر عند تمرير الفأرة عليه First one\nملاحظة: كود .مكتوب بالفعل HTML\nعدّل الأسطر من 1إلى 3كما يلي:\n.btn1:hover {\nbackground -color: lime;\n}",
            "answer": ".btn1:hover {\nbackground -color: lime;\n}\n.btn2:hover {\nbackground -color: yellow;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          }
        ]
      },
      {
        "order": 3,
        "title": "تزيين الأزرار ②",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون إجراء أي تغييرات.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون إجراء أي تغييرات.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سنزيّن أزرار صفحة التصويت.\nلنجعل زر التصويت .يتحول إلى اللون الأصفر المخضر تدريجيًا خلال ثانيتين عند تمرير الفأرة عليه First one\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر الثالث من المحرر:\ntransition: 2s;",
            "answer": ".btn1:hover {\nbackground -color: lime;\ntransition: 2s;\n}\n.btn2:hover {\nbackground -color: yellow;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سنزيّن أزرار صفحة التصويت.\nلنجعل زر التصويت .يتحول إلى اللون الأصفر تدريجيًا خلال خمس ثوانٍ عند تمرير الفأرة عليه Second one\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر السابع من المحرر:\ntransition: 5s;",
            "answer": ".btn1:hover {\nbackground -color: lime;\ntransition: 2s;\n}\n.btn2:hover {\nbackground -color: yellow;\ntransition: 5s;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          }
        ]
      },
      {
        "order": 4,
        "title": "إضافة الحدود",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون إجراء أي تغييرات.",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون إجراء أي تغييرات.",
            "answer": "اضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "لنزيّن قائمة الأمتعة.\nًلنضف خطا واحدًا كإطار حول العنوان Packing List .\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر الثاني من المحرر:\nborder: solid;",
            "answer": "h1 {\nborder: solid;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليصبح هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "لنزيّن قائمة الأمتعة.\nلنضف إطارًا مزدوج الخطوط حول العنوان Packing List .\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر الثاني من المحرر:\nborder: double;",
            "answer": "h1 {\nborder: double;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "لنزيّن قائمة الأمتعة.\nلنجعل الإطار المزدوج أكثر سُمكًا.\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر الثاني من المحرر:\nborder: 10px double;",
            "answer": "10px\nh1 {\nborder: 10px double;\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود بالكامل"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "lesson",
            "prompt": "لنزيّن قائمة الأمتعة.\nلنجعل الإطار المزدوج باللون الأزرق.\nملاحظة: كود .مكتوب بالفعل HTML\nأدخل الكود التالي في السطر الثاني من المحرر:\nborder: 10px double blue;",
            "answer": "blue\nh1 {\nborder: 10px double blue;\n}",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود بالكامل"
          },
          {
            "order": 7,
            "title": "السؤال السابع",
            "kind": "lesson",
            "prompt": "لنزيّن قائمة الأمتعة.\nلنجعل الإطار بخط أحمر واحد حول العنوان Packing List.\nملاحظة: كود .مكتوب بالفعل HTML\nأضف خاصية .في السطر الثاني border\nحدد القيم كما يلي: النوع red.اللون ،pxالسُمك 5 ، solid\nملاحظة: يُرجى تحديد القيم بترتيب سُمك الإطار، النوع، اللون.",
            "answer": "h1 {\nborder: 5px solid red;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون بهذا الشكل"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الخامس والثلاثون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والثلاثون",
        "prompt": "يرجى اختيار الطريقة الصحيحة لإضافة خاصية <p>CAT</p> .إلى class"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والثلاثون",
        "prompt": "يرجى اختيار كود :الذي يجعل الزر المُنشأ بالكود التالي يتحول إلى اللون الأحمر عند لمس الفأرة له CSS\nHTML\n<input type=\"button\" value=\"Agree\" class=\"btn\">"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والثلاثون",
        "prompt": "يرجى اختيار كود .الذي يجعل لون الزر يتغيّر إلى الأحمر خلال 5ثوانٍ عند لمس الفأرة له CSS"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والثلاثون",
        "prompt": "عند إضافة حدّ، تُستخدم خاصية .يرجى اختيار القيمة التي تضيف حدًّا مزدوج الخطوط border ."
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الخامس والثلاثون",
        "prompt": "يرجى اختيار كود .ولون الحد أزرق ،px ًبحيث يكون نوع الحد خطا واحدًا ، السُمك 10 ،h1الذي يضيف حدًا إلى وسم CSS"
      }
    }
  },
  {
    "num": 36,
    "curriculumLevelCode": 90036,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الفصلين 34 و35",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "سنعرض العنوان والصورة لبرنامج مهرجان الرياضة.\nيرجى إدخال كود :التالي HTML\n.1 في السطر الأول، استخدم وسم Sports Festival Program لعرض h1\n.2 في السطر الثاني، استخدم وسم sports.pngلعرض الصورة img",
            "answer": "<h1>Sports Festival Program</h1>\n<img src=\"sports.png\">",
            "code": true
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "سنُغيّر لون نص كلمة .إلى الأصفر Giraffeإلى الأحمر، وكلمة Apple\nملاحظة: ملف .يحتوي بالفعل على التعليمات لتغيير الألوان CSS\nيرجى إدخال الكود التالي في المحرر:\n.1 أحط كلمة appleبقيمة class وأضف خاصية ، span بوسمي Apple\n.2 أحط كلمة giraffeبقيمة class وأضف خاصية ،span بوسمي Giraffe",
            "answer": "<p>My favorite fruit is <span class=\"apple\">Apple</span></p>\n<p>My favorite animal is <span class=\"giraffe\">Giraffe</span></p>",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "سنُنشئ استبيانًا. لنُظهر خانة لإدخال الرأي وزر إرسال.\nيرجى كتابة كود :من السطر الثالث كما يلي HTML\n<input type=\"text\">\n<input type=\"button\" value=\"Submit\">",
            "answer": "<input type=\"text\">\n<input type=\"button\" value=\"Submit\">\n<h1>Event Content Survey</h1>\n<p>Opinion</p>\n<input type=\"text\">\n<input type=\"button\" value=\"Submit\">",
            "code": true,
            "explanation": "كتابة الكود في السطرين الثالث والرابع\nالكود كامل"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "سوف نزيّن نص قائمة الواجبات Homework List (. (\nملاحظة: ملف .مكتوب مسبقًا HTML\nيرجى كتابة كود :التالي CSS\n.1 لتغيير لون خلفية الوسم pinkوالقيمة ، background -colorاستخدم الخاصية ،h1\n.2 لتغيير وزن الخط لعناصر boldوالقيمة ، font -weightاستخدم الخاصية ،li\n.3 لتغيير لون النص للعنصر ذي الفئة redوالقيمة ، colorاستخدم الخاصية ،red",
            "answer": "h1 {\nbackground -color: pink;\n}\nli {\nfont-weight: bold;\n}\n.red {\ncolor: red;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "لنزيّن أزرار التصويت.\nعندما تلمس الفأرة زر ،يجب أن يتحول إلى اللون الأصفر المخضر ، First one\nوعندما تلمس زر .يجب أن يتحول إلى الأصفر خلال ثانيتين ، Second one\nملاحظة: ملف .مكتوب مسبقًا HTML\nيرجى إدخال الكود التالي في المحرر:\n.btn1:hover { background -color: lime; } .btn2:hover background -color: yellow;\ntransition: 2s; }",
            "answer": ".btn1:hover {\nbackground -color: lime;\n}\n.btn2:hover {\nbackground -color: yellow;\ntransition: 2s;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليصبح بهذا الشكل"
          },
          {
            "order": 6,
            "title": "السؤال السادس",
            "kind": "review",
            "prompt": "\"لنُحيط عنوان .بإطار Packing List\nملاحظة: ملف .مكتوب مسبقًا HTML\nيرجى إدخال الكود التالي في السطر الثاني من المحرر:\nborder: 10px double red;\"",
            "answer": "h1 {\nborder: 10px double red;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
        "prompt": "أنشئ قائمة نقطية باستخدام وسم \"Menu\" .أسفل العنوان \"Sandwich\"و \"Pizza\"و \"Hamburger\"تعرض العناصر ul",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
        "prompt": "يرجى اختيار النتيجة الصحيحة عند تنفيذ التعليمات البرمجية التالية في و HTML CSS:\nHTML\n<p><span class=\"tomato\">Tomato</span>Hamburger</p>\nCSS\n.tomato {\ncolor: red;\n}"
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
        "prompt": "يرجى اختيار كود .الذي سيُعرَض كما هو موضح في الصورة أدناه HTML"
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
        "prompt": "يرجى إضافة خاصية \"Submit\" .المكتوب، واجعل القيمة HTMLإلى كود value",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
        "prompt": "يرجى اختيار كود .الذي سيجعل الزر المُنشأ بالكود التالي يتحوّل إلى اللون الأحمر عند لمس الفأرة له CSS\nHTML\n<input type=\"button\" value=\"Agree\" class=\"btn\">"
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
        "prompt": "يرجى اختيار كود .الذي سيجعل لون الزر يتحول إلى الأحمر خلال 5ثوانٍ عند لمس الفأرة له CSS"
      },
      "6": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
        "prompt": "عند إضافة إطار border . (تُستخدم الخاصية ،border (\nّيرجى اختيار القيمة التي تُضيف إطارًا مزدوج الخطين."
      },
      "7": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى السادس والثلاثون",
        "prompt": "يرجى اختيار كود .ولونه أزرق ،px ًبحيث يكون نوع الإطار خطا واحدًا، وسماكته 10 ،h1لإضافة إطار إلى وسم CSS"
      }
    }
  },
  {
    "num": 37,
    "curriculumLevelCode": 90037,
    "title": "جمل switch",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة عبارات if",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سوف نقوم بإنشاء برنامج للتنبؤ بالحظ حسب فصيلة الدم.\nلنضف برنامجًا يعرض \"حظك اليوم جيد\" إذا كانت فصيلة الدم A.\nفصيلة الدم محددة بالمتغير .لهAوتم تعيين القيمة ، bloodType\nلننشئ البرنامج من السطر الثالث كما يلي:\n.1 إذا كانت قيمة المتغير .فاعرض \"حظك اليوم جيد\" في وحدة التحكم ،A هي bloodType",
            "answer": "if (bloodType == \"A\") {\nconsole.log(\"Today's fortune is decent\");\n}\nlet bloodType = \"A\";\nif (bloodType == \"A\") {\nconsole.log(\"Today's fortune is decent\");\n}",
            "code": true,
            "explanation": "نكتب الكود التالي من السطر الثالث وترك السطر الثاني فارغ\nالكود كامل مع مراعاه السطر الثاني فارغ"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا للتنبؤ بالحظ حسب فصيلة الدم.\nلنضف برنامجًا يعرض نتائج مختلفة إذا كانت فصيلة الدم A.بدلاً من ABأوOأوB\nفصيلة الدم محددة بالمتغير .له \"B\"وتم تعيين القيمة ، bloodType\nلننشئ البرنامج من السطر الخامس باستخدام :كما يلي \"else if\"\n.1 إذا كانت فصيلة الدم \"!فاعرض \"حظك اليوم رائع ،B\n.2 إذا كانت فصيلة الدم \"!فاعرض \"يبدو أن حظك اليوم جيد ،O\n.3 إذا كانت فصيلة الدم \"...فاعرض \"قد لا يكون حظك اليوم جيدًا ،AB",
            "answer": "let bloodType = \"B\";\nif (bloodType == \"A\") {\nconsole.log(\"Today's fortune is decent\");\n} else if (bloodType == \"B\") {\nconsole.log(\"Today's fortune is excellent!\");\n} else if (bloodType == \"O\") {\nconsole.log(\"Today's fortune looks good!\");\n} else if (bloodType == \"AB\") {\nconsole.log(\"Today's fortune might not be so good...\");\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا للتنبؤ بالحظ حسب فصيلة الدم.\nلنضف برنامجًا يعرض \"دعنا نعرف فصيلة دمك!\" إذا لم يتحقق أي شرط.\nفصيلة الدم محددة بالمتغير .له \"Unknown\"وتم تعيين القيمة ، bloodType\nلننشئ البرنامج من السطر 11كما يلي:\n.1 إذا لم يتحقق أي شرط، فاعرض \"دعنا نعرف فصيلة دمك!\" في وحدة التحكم.",
            "answer": "let bloodType = \"Unknown\";\nif (bloodType == \"A\") {\nconsole.log(\"Today's fortune is decent\");\n} else if (bloodType == \"B\") {\nconsole.log(\"Today's fortune is excellent!\");\n} else if (bloodType == \"O\") {\nconsole.log(\"Today's fortune looks good!\");\n} else if (bloodType == \"AB\") {\nconsole.log(\"Today's fortune might not be so good...\");\n} else {\nconsole.log(\"Let's find out your blood type!\");\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          }
        ]
      },
      {
        "order": 2,
        "title": "كيفية استخدام عبارات switch",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "اضغط على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "تم تعيين القيمة bloodType .للمتغيرC\nاضغط \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سنقوم بإنشاء برنامج للتنبؤ بالحظ حسب فصيلة الدم باستخدام عبارة switch .\nلنُكمل البرنامج ليعرض نتائج مختلفة حسب فصيلة الدم.\nفصيلة الدم محددة بالمتغير .لهBوتم تعيين القيمة ، bloodType\nلنكتب البرنامج كما يلي:\nswitch (bloodType) {\ncase \"A\":\n;(\"حظك اليوم جيد console.log(\"\nbreak;\n...\n}",
            "answer": "switch\ncase\nbreak\nlet bloodType = \"B\";\nswitch (bloodType) {\ncase \"A\":\nconsole.log(\"Today's fortune is decent\");\nbreak;\ncase \"B\":\nconsole.log(\"Today's fortune is excellent!\");\nbreak;\ncase \"O\":\nconsole.log(\"Today's fortune looks good!\");\nbreak;\ncase \"AB\":\nconsole.log(\"Today's fortune might not be so good...\");\nbreak;\ndefault:\nconsole.log(\"Let's find out your blood type!\");\nbreak;\n}",
            "code": true,
            "explanation": "نكتب في النواقص المخصصة لكتابة الكود\nشكل الكود النهائي بالكامل"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا للتنبؤ بالحظ حسب فصيلة الدم باستخدام switch .\nلنُكمل البرنامج ليعرض نتائج مختلفة حسب فصيلة الدم.\nفصيلة الدم محددة بالمتغير .لهCوتم تعيين القيمة ، bloodType\nلنُدخل الكود التالي من السطر 16فصاعدًا:\ndefault:\nconsole.log(\"Let's find out your blood type!\");\nbreak;",
            "answer": "default\nbreak\nlet bloodType = \"C\";\nswitch (bloodType) {\ncase \"A\":\nconsole.log(\"Today's fortune is decent\");\nbreak;\ncase \"B\":\nconsole.log(\"Today's fortune is excellent!\");\nbreak;\ncase \"O\":\nconsole.log(\"Today's fortune looks good!\");\nbreak;\ncase \"AB\":\nconsole.log(\"Today's fortune might not be so good...\");\nbreak;\ndefault:\nconsole.log(\"Let's find out your blood type!\");\nbreak;\n}",
            "code": true,
            "explanation": "نكتب في الاماكن المخصصة لكتابة الكود في السطرين 18 -16الاتى\nشكل الكود النهائي بالكامل"
          }
        ]
      },
      {
        "order": 3,
        "title": "تدرّب على switch statements",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا للتنبؤ بالحظ حسب فصيلة الدم باستخدام switch .\nلنُكمل البرنامج ليعرض \"حظك اليوم جيد\" إذا كانت فصيلة الدم A.\nفصيلة الدم محددة بالمتغير .لهAوتم تعيين القيمة ، bloodType\nلنكتب البرنامج كما يلي:\nswitch (bloodType) {\ncase \"A\":\nconsole.log(\"Today's fortune is decent\");\nbreak;\n}",
            "answer": "let bloodType = \"A\";\nswitch (bloodType) {\ncase \"A\":\nconsole.log(\"Today's fortune is decent\");\nbreak;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا للتنبؤ بالحظ حسب فصيلة الدم باستخدام switch .\nلنُكمل البرنامج ليعرض \"حظك اليوم رائع!\" إذا كانت فصيلة الدم B.\nفصيلة الدم محددة بالمتغير .لهBوتم تعيين القيمة ، bloodType\nلنكتب نفس الكود في السطرين 7و :9\ncase \"B\":\nconsole.log(\"Today's fortune is excellent!\");\nbreak;",
            "answer": "let bloodType = \"B\";\nswitch (bloodType) {\ncase \"A\":\nconsole.log(\"Today's fortune is decent\");\nbreak;\ncase \"B\":\nconsole.log(\"Today's fortune is excellent!\");\nbreak;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا للتنبؤ بالحظ حسب فصيلة الدم باستخدام switch .\nلنُكمل البرنامج ليعرض نتائج مختلفة لفصائل الدم و OAB.\nفصيلة الدم محددة بالمتغير .له ABوتم تعيين القيمة ، bloodType\nلننشئ البرنامج كما يلي:\n.1 من السطر 10، إذا كانت فصيلة الدم .\"!فاعرض \"يبدو أن حظك اليوم جيد ،O\n.2 من السطر 13، إذا كانت فصيلة الدم .\"...فاعرض \"قد لا يكون حظك اليوم جيدًا ،AB",
            "answer": "let bloodType = \"AB\";\nswitch (bloodType) {\ncase \"A\":\nconsole.log(\"Today's fortune is decent\");\nbreak;\ncase \"B\":\nconsole.log(\"Today's fortune is excellent!\");\nbreak;\ncase \"O\":\nconsole.log(\"Today's fortune looks good!\");\nbreak;\ncase \"AB\":\nconsole.log(\"Today's fortune might not be so good...\");\nbreak;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا للتنبؤ بالحظ حسب فصيلة الدم باستخدام switch .\nلنُكمل البرنامج ليعرض \"دعنا نعرف فصيلة دمك!\" عندما لا تتطابق أي من الشروط.\nفصيلة الدم محددة بالمتغير .له \"Unknown\"وتم تعيين القيمة ، bloodType\nلننشئ البرنامج من السطر 16كما يلي:\n.1 إذا لم تتطابق أي من الشروط، فاعرض \"دعنا نعرف فصيلة دمك!\" في وحدة التحكم.",
            "answer": "let bloodType = \"Unknown\";\nswitch (bloodType) {\ncase \"A\":\nconsole.log(\"Today's fortune is decent\");\nbreak;\ncase \"B\":\nconsole.log(\"Today's fortune is excellent!\");\nbreak;\ncase \"O\":\nconsole.log(\"Today's fortune looks good!\");\nbreak;\ncase \"AB\":\nconsole.log(\"Today's fortune might not be so good...\");\nbreak;\ndefault:\nconsole.log(\"Let's find out your blood type!\");\nbreak;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا باستخدام .يعرض الجدول اليومي حسب اليوم switch\nاليوم محدد بالمتغير .له \"Sunday\"وتم تعيين القيمة ،day\nاكمل البرنامج كما يلي:\n.1 إذا كان اليوم .\"اعرض \"اذهب إلى الدروس ، \"Saturday\"\n.2 إذا كان اليوم .\"اعرض \"اذهب للتسوق ، \"Sunday\"\n.3 إذا لم يتطابق أي شيء، اعرض \"اذهب إلى المدرسة\".",
            "answer": "switch\nday\ncase\nbreak\ncase\nbreak\ndefault\nbreak\nlet day = \"Sunday\";\nswitch (day) {\ncase \"Saturday\":\nconsole.log(\"Go to lessons\");\nbreak;\ncase \"Sunday\":\nconsole.log(\"Go shopping\");\nbreak;\ndefault:\nconsole.log(\"Go to school\");\nbreak;\n}",
            "code": true,
            "explanation": "نكتب في الاماكن المخصصة لكتابة الكود\nشكل الكود بالكامل"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى السابع والثلاثون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع والثلاثون",
        "prompt": "هذا برنامج يُخرج الكلمة \"red\" . هي colorإذا كانت السلسلة النصية المُسندة إلى المتغير \"Red\"\nيرجى إضافة البرنامج التالي ابتداءً من السطر الخامس:\n.1 إذا كان المتغير )console (في وحدة التحكم \"Blue\"أخرج ، \"blue\"يساوي color\n.2 إذا كان المتغير )console (في وحدة التحكم \"Green\" أخرج ، \"green\"يساوي color\nومع ذلك، يُرجى كتابة البرنامج باستخدام else if.",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاه السطر الثاني فارغ"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع والثلاثون",
        "prompt": "في أي الحالات يتم تنفيذ العملية المكتوبة في قسم .؟ يُرجى اختيار الإجابة الصحيحة switchمن عبارة default"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع والثلاثون",
        "prompt": "البرنامج أدناه يُخرج الفترة الزمنية بناءً على الحقبة التاريخية المُدخلة في المتغير era.\nيُرجى اختيار النتيجة الصحيحة للإخراج.\n>البرنامج<\nlet era = \"Medieval\";\nswitch (era) {\ncase \"Modern\":\nconsole.log(\"1900~\");\nbreak;\ncase \"Industrial\":\nconsole.log(\"1760~1900\");\nbreak;\ncase \"Medieval\":\nconsole.log(\"500~1500\");\nbreak;\ncase \"Ancient\":\nconsole.log(\"3000 BC ~ 500 AD\");\nbreak;\n}"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع والثلاثون",
        "prompt": "يرجى إنشاء برنامج باستخدام عبارة letter .بحيث يتغير الإخراج بناءً على قيمة المتغير switch\n.1 إذا كانت القيمة إلى وحدة التحكم \"Well done!\"أخرج ،A\n.2 إذا كانت القيمة إلى وحدة التحكم \"Keep up the good work\"أخرج ،B\n.3 إذا كانت القيمة إلى وحدة التحكم \"Let's try a little harder\"أخرج ،C",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاه السطر الثاني فارغ"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى السابع والثلاثون",
        "prompt": "\"لقد أنشأنا برنامجًا باستخدام عبارة letter .بحيث يتغير الإخراج بناءً على قيمة المتغير switch\nيرجى إضافة البرنامج التالي:\n.1 إذا لم تتطابق أي من الحالات ) إلى وحدة التحكم \"The notation is incorrect\"مع القيم، أخرج cases (",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاه السطر الثاني فارغ"
      }
    }
  },
  {
    "num": 38,
    "curriculumLevelCode": 90038,
    "title": "المتبقي (Modulo)",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "ما هو Modulo (باقي القسمة)؟",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سوف نقوم بإنشاء برنامج يُخرج الباقي عند قسمة 20قطعة بسكويت على 3أشخاص.\nلنُدخل البرنامج كما يلي:\n.1 أخرج قيمة المتغير مقسومة على cookies 3",
            "answer": "cookies / 3\nlet cookies = 20;\nconsole.log(cookies / 3);",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود بالكامل"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سوف نقوم بإنشاء برنامج يُخرج الباقي عند قسمة 35وجبة خفيفة على 6أشخاص.\nلنُدخل البرنامج كما يلي:\n.1 أخرج الباقي )القيمة المعيارية( عند قسمة المتغير على snacks 6",
            "answer": "snacks % 6\nlet snacks = 35;\nconsole.log(snacks % 6);",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود بالكامل"
          }
        ]
      },
      {
        "order": 2,
        "title": "الـ Modulo وجمل if",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سوف نقوم بإنشاء برنامج لمعرفة عدد الأشخاص الذين سيبقون بدون مجموعة كاملة عند تشكيل مجموعات من 6أشخاص من فريق مكون\nمن 40شخصًا.\nلنُدخل البرنامج كما يلي:\n.1 أخرج الباقي )console (. (على 6في وحدة التحكم membersعند قسمة المتغير modulo (",
            "answer": "let members = 40;\nconsole.log(members % 6);",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سوف نقوم بإنشاء برنامج يقسم 13وجبة خفيفة بين 3أشخاص ويُخرج الجملة \"ريك يحصل عليها\" إذا وُجد باقي modulo (. (\nتم إسناد القيمة 13إلى المتغير snacks .\nلنُدخل نفس البرنامج ابتداءً من السطر الثاني:\nif (snacks % 3 > 0) {\nconsole.log(\"Rick gets it\");\n}",
            "answer": "if (snacks % 3 > 0) {\nconsole.log(\"Rick gets it\");\n}\nlet snacks = 13;\nif (snacks % 3 > 0) {\nconsole.log(\"Rick gets it\");\n}",
            "code": true,
            "explanation": "كتابة الكود الاتى من السطر الثاني الي الرابع\nالكود كامل"
          }
        ]
      },
      {
        "order": 3,
        "title": "Modulo و switch statements",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضفط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سنقوم بإنشاء برنامج يقسم 20قطعة دونات بين 3أشخاص ويُخرج رسائل مختلفة حسب الباقي من القسمة.\nّأولاً، سنُخرج \"لنُنظف القمامة بشكلٍ مرتب\" عندما يكون الباقي .0\nيُعرّف عدد الدونات في المتغير .وتُسنَد له القيمة donuts 20\nلندخل السطر التالي في السطر الثالث:\nswitch (donuts % 3)",
            "answer": "let donuts = 20;\nswitch (donuts % 3) {\ncase 0:\nconsole.log(\"Let's clean up the trash neatly\");\nbreak;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سنقوم بإنشاء برنامج يقسم 20قطعة دونات بين 3أشخاص ويُخرج رسائل مختلفة حسب الباقي.\nالآن سنضيف الحالات الخاصة بالباقي 1والباقي .2\nيُعرّف عدد الدونات في المتغير .وتُسنَد له القيمة donuts 20\nلندخل البرنامج ابتداءً من السطر السابع كما يلي:\n.1 إذا كان باقي القسمة 1، أخرج إلى وحدة التحكم \"أعطها للأم\"\n.2 إذا كان باقي القسمة 2، أخرج إلى وحدة التحكم \"أعطها للأم والأب\"",
            "answer": "case 1:\nconsole.log(\"Give it to Mom\");\nbreak;\ncase 2:\nconsole.log(\"Give it to Mom and Dad\");\nbreak;\nlet donuts = 20;\nswitch (donuts % 3) {\ncase 0:\nconsole.log(\"Let's clean up the trash neatly\");\nbreak;\ncase 1:\nconsole.log(\"Give it to Mom\");\nbreak;\ncase 2:\nconsole.log(\"Give it to Mom and Dad\");\nbreak;\n}",
            "code": true,
            "explanation": "{ يكتب الكود التالي من السطر السابع الي السطرالثاني عشر مع مراعة بعد الكود في السطر الثالث عشر اغلاق قوس المجموعة\nالكود بالكامل مع مراعاة السطر الثاني فارغ"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الثامن والثلاثون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والثلاثون",
        "prompt": "يرجى اختيار ناتج تشغيل البرنامج أدناه.\nconsole.log(5 % 4);"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والثلاثون",
        "prompt": "يرجى اختيار التعبير الشرطي المناسب من الخيارات والذي يعني عندما تكون قيمة المتغير .قابلة للقسمة على (12بدون باقيyear )"
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والثلاثون",
        "prompt": "يرجى إنشاء برنامج باستخدام جملة dayCountإذا كان الباقي عند قسمة قيمة \"Let's eat a hamburger!\"يقوم بإخراج if\n.على 7يساوي 0",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليصبح هكذا مع مراعاة السطر الثاني فارغ كما واضح"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والثلاثون",
        "prompt": "يرجى إنشاء برنامج باستخدام جملة dayCountإذا كان الباقي عند قسمة \"Let's eat a hamburger!\"يقوم بإخراج switch\n.إذا كان الباقي يساوي \"Let's eat steak!\" 4على 7يساوي 0، ويقوم بإخراج",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليصبح هكذا مع مراعاة السطر الثاني فارغ كما واضح"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الثامن والثلاثون",
        "prompt": "يرجى إنشاء برنامج يقوم بإخراج على 3يساوي 0، و إذا كان الباقي number \"Group B\"إذا كان الباقي عند قسمة قيمة \"Group A\"\nو .إذا كان الباقي \"Group C\" 2 ،1\nلكن يُرجى استخدام جملة switch .",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليصبح هكذا مع مراعاة السطر الثاني فارغ كما واضح"
      }
    }
  },
  {
    "num": 39,
    "curriculumLevelCode": 90039,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الدرسين 37 و38",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "سننشئ برنامجًا للتنبؤ بالحظ حسب فصيلة الدم باستخدام جملة .لنُكمل البرنامج الذي يُظهر نتائج مختلفة بناءً على فصيلة الدم switch .\nتم تعريف فصيلة الدم في المتغير .إليه Unknownوتم إسناد القيمة ، bloodType\nلنُكمل البرنامج بإضافة ما يلي في المحرر:\n.1 إذا كانت القيمة s fortune is decent\"’: \"Todayاطبع في وحدة التحكم ،A\n.2 إذا كانت القيمة s fortune is excellent!\"’: \"Todayاطبع في وحدة التحكم ،B\n.3 إذا لم تتطابق أي من القيم، اطبع في وحدة التحكمs find out your blood type!\" :’\"Let",
            "answer": "let bloodType = \"Unknown\";\nswitch (bloodType) {\ncase \"A\":\nconsole.log(\"Today's fortune is decent\");\nbreak;\ncase \"B\":\nconsole.log(\"Today's fortune is excellent!\");\nbreak;\ndefault:\nconsole.log(\"Let's find out your blood type!\");\nbreak;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يُخرج باقي القسمة ).عند قسمة 20قطعة بسكويت على 3 أشخاص modulo (\nتم تعريف عدد البسكويت في المتغير .وتم إسناد القيمة 20إليه ، cookies\nلنُدخل البرنامج كما يلي:\n.1 أخرج باقي القسمة ) على cookies 3عند قسمة المتغير modulo (",
            "answer": "let cookies = 20;\nconsole.log(cookies % 3);",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 4,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يطبع .إذا كان باقي القسمة عند تقسيم 20قطعة بسكويت على 3أشخاص أكبر من \"Cody gets it\" 0\nتم تعريف عدد البسكويت في المتغير .وتم إسناد القيمة 20إليه ، cookies\nلنُدخل البرنامج في عبارة الشرط في السطر 2كما يلي:\n.1 إذا كان باقي القسمة \"Cody gets it\" (على 3أكبر من 0، اطبع في وحدة التحكم cookiesعند قسمة المتغير modulo (",
            "answer": "let cookies = 20;\nif (cookies % 3 > 0) {\nconsole.log(\"Cody gets it\");\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          },
          {
            "order": 5,
            "title": "السؤال الخامس",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يقسم 85برتقالة على 3أشخاص ويُظهر رسائل مختلفة حسب باقي القسمة modulo (. (\nيرجى إضافة البرامج التي تُظهر النتائج عندما يكون الباقي 1أو عندما يكون .2\nتم تعريف عدد البرتقالات في المتغير .وتم إسناد القيمة 85إليه ، orange\nلنُدخل البرنامج كما يلي:\n.1 قيمة الشرط هي الـ على orange 3عند قسمة المتغير modulo\n.2 من السطر 7، إذا كان الـ \"Give it to Grandma\"يساوي 1، اطبع في وحدة التحكم modulo\n.3 من السطر 10، إذا كان الـ \"Give it to the neighbors\"يساوي 2، اطبع في وحدة التحكم modulo",
            "answer": "let orange = 85;\nswitch (orange % 3) {\ncase 0:\nconsole.log(\"They were divided equally\");\nbreak;\ncase 1:\nconsole.log(\"Give it to Grandma\");\nbreak;\ncase 2:\nconsole.log(\"Give it to the neighbors\");\nbreak;\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة ان السطر الثاني فارغ كما واضح"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل اختبار منتصف الطريق المستوى التاسع والثلاثون",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى التاسع والثلاثون",
        "prompt": "في أي الحالات يتم تنفيذ العملية المكتوبة في قسم .؟ يُرجى اختيار الإجابة الصحيحة switchمن جملة default"
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى التاسع والثلاثون",
        "prompt": "يعرض البرنامج أدناه الفترة الزمنية بناءً على الحقبة التاريخية المُدخلة في المتغير era.\nيُرجى اختيار الناتج الصحيح.\n>البرنامج<\nlet era = \"Medieval\";\nswitch (era) {\ncase \"Modern\":\nconsole.log(\"1900~\");\nbreak;\ncase \"Industrial\":\nconsole.log(\"1760~1900\");\nbreak;\ncase \"Medieval\":\nconsole.log(\"500~1500\");\nbreak;\ncase \"Ancient\":\nconsole.log(\"3000 BC ~ 500 AD\");\nbreak;\n}"
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى التاسع والثلاثون",
        "prompt": "يُرجى إنشاء برنامج باستخدام جملة letter .بحيث يتغيّر الناتج حسب قيمة المتغير switch\n.1 إذا كانت القيمة \"Well done!\"اطبع في وحدة التحكم ،A\n.2 إذا كانت القيمة \"Keep up the good work\"اطبع في وحدة التحكم ،B\n.3 إذا كانت القيمة \"Let's try a little harder\"اطبع في وحدة التحكم ،C",
        "explanation": "مسح ونسخ الكود او تعديل الكود مع مراعاة السطر الثاني فارغ كما هو واضح"
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى التاسع والثلاثون",
        "prompt": "يُرجى اختيار ناتج الإخراج للبرنامج أدناه:\nconsole.log(5 % 4);"
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى التاسع والثلاثون",
        "prompt": "يُرجى إنشاء برنامج باستخدام جملة على dayCount 7إذا كان باقي قسمة قيمة المتغير \"Let's eat a hamburger!\"يطبع if\n.يساوي 0",
        "explanation": "مسح ونسخ الكود او تعديل الكود مع مراعاة السطر الثاني فارغ كما هو واضح"
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى التاسع والثلاثون",
        "prompt": "يُرجى إنشاء برنامج يطبع على 3يساوي 0، و ،إذا كان الباقي number \"Group B\" 1إذا كان باقي قسمة المتغير \"Group A\"\nو.إذا كان الباقي \"Group C\" 2\nومع ذلك، استخدم جملة switch .",
        "explanation": "مسح ونسخ الكود او تعديل الكود مع مراعاة السطر الثاني فارغ كما هو واضح"
      }
    }
  },
  {
    "num": 40,
    "curriculumLevelCode": 90040,
    "title": "const / عدم المساواة",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "كيفية استخدام const",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سنُسند القيمة 3إلى المتغير )console (.ثم نُعيد إسناد 5إليه ونطبع النتيجة في وحدة التحكم ،num\nلنستخدم .في تعريف المتغير let",
            "answer": "let\nlet num = 3;\nnum = 5;\nconsole.log(num);",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nليكون شكل الكود النهائي"
          },
          {
            "order": 3,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سنُسند القيمة 3إلى الثابت .ثم نحاول إعادة إسناد 5إليه ونطبع النتيجة في وحدة التحكم ،num\nلنستخدم .في تعريف الثابت const",
            "answer": "const\nconst num = 3;\nnum = 5;\nconsole.log(num);",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nليكون شكل الكود النهائي"
          }
        ]
      },
      {
        "order": 2,
        "title": "التدرّب على const",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "سؤال\nأيٌّ مما يلي هو تعريف ثابت؟",
            "answer": "const"
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سنُنشئ برنامجًا يطبع عدد الأيام في الأسبوع.\nفي السطر الأول، باستخدام ،letأو const\nأعلِن عن المتغير .وامنحه القيمة day 7\nملاحظة: اكتب البرنامج في سطر واحد.",
            "answer": "const day = 7;\nconst day = 7;\nconsole.log(\"One week is \" + day + \" days\");",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود في السطر الاول\nشكل الكود كامل"
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "lesson",
            "prompt": "سنُنشئ برنامجًا يطبع عدد أيام الشهر الحالي.\nفي السطر الأول، باستخدام ،letأو const\nأعلِن عن المتغير .وامنحه القيمة day 30\nملاحظة: اكتب البرنامج في سطر واحد.",
            "answer": "let day = 30;\nlet day = 30;\nconsole.log(\"September has \" + day + \" days\");\nday = 31;\nconsole.log(\"October has \" + day + \" days\");",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود في السطر الاول\nشكل الكود بالكامل"
          },
          {
            "order": 5,
            "title": "السؤال الرابع",
            "kind": "lesson",
            "prompt": "سنُنشئ برنامجًا يطبع تاريخ الميلاد.\nفي السطر الأول، باستخدام ،letأو const\nأعلِن عن الثابت September 1st.وامنحه القيمة myBirthday\nملاحظة: اكتب البرنامج في سطر واحد.",
            "answer": "const myBirthday = \"September 1st\";\nconst myBirthday = \"September 1st\";\nconsole.log(\"My birthday is \" + myBirthday);",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود في السطر الاول\nشكل الكود بالكامل"
          }
        ]
      },
      {
        "order": 3,
        "title": "علامة عدم المساواة (!=)",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "سنُنشئ برنامجًا يطبع \"Rainy\" . هي weatherفي وحدة التحكم إذا لم تكن قيمة الثابت \"Play soccer\"\nالقيمة المعطاة لـ Cloudy . هي weather\nيرجى إدخال العبارة الشرطية في السطر 3كما يلي:\nif (weather != \"Rainy\"){\nconsole.log(\"Play soccer\");\n}",
            "answer": "const weather = \"Cloudy\";\nif (weather != \"Rainy\"){\nconsole.log(\"Play soccer\");\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سنُنشئ برنامجًا يطبع .إذا لم تكن درجتك 100نقطة \"Aim for a perfect score!\"\nيُعرّف متغير الدرجة كثابت باسم myScore .\nفي السطر الثالث، أدخل العبارة الشرطية التي تعني إذا لم تكن قيمة الثابت .مساوية لـ myScore 100",
            "answer": "const myScore = 90;\nif (myScore != 100){\nconsole.log(\"Aim for a perfect score!\");\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الأربعون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الأربعون",
        "prompt": "يرجى كتابة تعبير الشرط لبرنامج يطبع:\n\"فلنراجع مرة أخرى!\" عندما تكون قيم ،مختلفة answer2و answer1\nولكن استخدم الرمز .=!"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الأربعون",
        "prompt": "يرجى اختيار طريقة الإعلان )reassignment (. (التي يجب استخدامها عندما تكون هناك حاجة لإعادة الإسناد declaration ("
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الأربعون",
        "prompt": "قم بتشغيل البرنامج وتأكيد أن هناك خطأ يظهر.\nبعد التأكيد، يرجى إعادة كتابة طريقة الإعلان في السطر 1بشكلٍ صحيح.",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الأربعون",
        "prompt": "يرجى اختيار تعبير الشرط الذي يعني أن قيمة .ليست مساوية لـ 100من بين الخيارات a"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الأربعون",
        "prompt": "يرجى كتابة تعبير الشرط لبرنامج يطبع:\n\"فلنراجع مرة أخرى!\" عندما تكون قيم ،مختلفة answer2و answer1\nولكن استخدم الرمز .=!",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثالث فارغ كما هو واضح"
      }
    }
  },
  {
    "num": 41,
    "curriculumLevelCode": 90041,
    "title": "جمل while",
    "chapterKind": "lessons",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة عبارات for",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "",
            "answer": "لا يوجد اسئلة"
          }
        ]
      },
      {
        "order": 2,
        "title": "ما هي عبارة while",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 2,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يُظهر المبلغ المتبقي بعد شراء القصص المصورة، ولكن فقط عندما يكون المال الذي نملكه أكثر من سعر القصص\nالمصورة.\nيُعرَّف المال الذي نملكه على أنه المتغير لقد قمنا بتعريفهما وإسناد comics .ويُعرَّف سعر القصص المصورة على أنه الثابت ، money\n.القيم إليهما\nيرجى إكمال البرنامج في السطر 3كما يلي:\nwhile (money > comics) {\nmoney = money -comics;\nconsole.log(money);\n}",
            "answer": "while\nmoney > comics\nlet money = 7500;\nconst comics = 425;\nwhile (money > comics) {\nmoney = money -comics;\nconsole.log(money);\n}",
            "code": true,
            "explanation": "كتابة الاكواد في الاماكن المخصصة\nشكل الكود بالكامل"
          }
        ]
      },
      {
        "order": 3,
        "title": "تدريب على عبارات while",
        "kind": "lesson",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "lesson",
            "prompt": "سؤال\nماذا يجب أن نأكل؟\nاختار مايناسبك علي سبيل المثال\nهامبرغر",
            "answer": ""
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "lesson",
            "prompt": "انقر على \"تشغيل الكود\" دون تعديل البرنامج.",
            "answer": "نضغط علي تشغيل الكود فقط"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "lesson",
            "prompt": "سننشئ برنامجًا يُكرر عملية ادخار المال في كل مرة حتى يصل المال إلى المبلغ المستهدف، ويُظهر عدد المرات التي تحتاج فيها إلى\nالمساعدة.\nيُعرَّف المال الذي نملكه على أنه المتغير count .ويُعرَّف عدد مرات المساعدة على أنه المتغير ، money\nفي السطر 3، يرجى إدخال عبارة money < 3800 .التي تُكرر العملية طالما أن while",
            "answer": "let money = 520;\nlet count = 0;\nwhile (money < 3800) {\ncount ++;\nmoney += 450;\n}\nconsole.log(\"Save for \" + count + \" times\");",
            "code": true,
            "explanation": "امسح وانسخ الكود او عدل الكود ليكون هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل مراجعة المستوى الحادي والأربعون",
      "kind": "review",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والأربعون",
        "prompt": "يرجى إنشاء برنامج كما يلي:\n.1 أطبع كلمة .في وحدة التحكم 3 مرات \"Programming\"\nملاحظة: اسم المتغير هو .ويرجى إسناد القيمة الابتدائية 0إليه ،i\nملاحظة: يرجى استخدام عامل الزيادة increment operator (.(",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "1": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والأربعون",
        "prompt": "يرجى اختيار الوصف الصحيح للبرنامج الذي يُكرر عمليةًً طالما أن شرطا معينًا متحقق."
      },
      "2": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والأربعون",
        "prompt": "يرجى اختيار ناتج الإخراج الصحيح للبرنامج أدناه:\nlet numA = 0;\nlet numB = 3;\nwhile (numA < numB) {\nconsole.log(numA);\nnumA = numA + 1;\n}"
      },
      "3": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والأربعون",
        "prompt": "لقد أنشأنا برنامجًا للتحقق من عدد الوجبات الخفيفة التي يمكن شراؤها بالمبلغ المتاح.\nيُعرَّف المال الذي نملكه بالمتغير .وتُسنَد إليه القيمة money 1000\nويُعرَّف سعر الوجبات الخفيفة بالثابت .وتُسنَد إليه القيمة snacks 230\nيرجى إنشاء برنامج باستخدام عبارة .يكرر العملية طالما أن المال الذي نملكه أكبر من سعر الوجبات الخفيفة while",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "4": {
        "itemKind": "review",
        "lessonTitle": "حل مراجعة المستوى الحادي والأربعون",
        "prompt": "سننشئ برنامجًا يُظهر عدد الأشهر المطلوبة للادخار حتى الوصول إلى المبلغ المستهدف 4000كودي كوين.\nيُعرَّف المال الذي نملكه بالمتغير .وتُسنَد إليه القيمة money 600\nويُعرَّف عدد الأشهر بالمتغير .وتُسنَد إليه القيمة month 0\nيرجى إنشاء برنامج باستخدام عبارة .يكرر العملية طالما أن المال الذي نملكه أقل من المبلغ المستهدف while 4000",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      }
    }
  },
  {
    "num": 42,
    "curriculumLevelCode": 90042,
    "title": "مراجعة الفهم",
    "chapterKind": "comprehension_check",
    "lessons": [
      {
        "order": 1,
        "title": "مراجعة الفصلين 40 و41",
        "kind": "review",
        "exercises": [
          {
            "order": 1,
            "title": "تمرين 1",
            "kind": "review",
            "prompt": "سؤال\nأيٌّ منها هو تعريف ثابت ) ؟constant (",
            "answer": "const"
          },
          {
            "order": 2,
            "title": "السؤال الأول",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يُظهر الفصل الحالي.\nفي السطر 1، باستخدام ،letأو const\nقم بتعريف المتغير season .\nملاحظة: يُرجى كتابة البرنامج في سطر واحد.",
            "answer": "let\nlet season = \"spring\";\nconsole.log(\"The current season is \" + season);\nseason = \"summer\";\nconsole.log(\"The next season is \" + season);",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود\nشكل الكود بالكامل"
          },
          {
            "order": 3,
            "title": "السؤال الثاني",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يُظهر عدد الأيام في الأسبوع.\nفي السطر 1، باستخدام ،letأو const\nقم بتعريف المتغير .وأسند إليه القيمة day 7\nملاحظة: يُرجى كتابة البرنامج في سطر واحد.",
            "answer": "const day = 7;\nconst day = 7;\nconsole.log(\"One week is \" + day + \" days\");",
            "code": true,
            "explanation": "نكتب في المكان المخصص لكتابة الكود في السطر الاول\nشكل الكود النهائي"
          },
          {
            "order": 4,
            "title": "السؤال الثالث",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يُظهر Rainy .لا تساوي weatherفي وحدة التحكم إذا كانت قيمة الثابت \"Play soccer\"\nوقد أُسنِدت القيمة weather .إلى Cloudy\nيُرجى إدخال تعبير الشرط في السطر 3كما يلي:\nif (weather != \"Rainy\"){\nconsole.log(\"Play soccer\");\n}",
            "answer": "const weather = \"Cloudy\";\nif (weather != \"Rainy\"){\nconsole.log(\"Play soccer\");\n}",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا مع مراعاة السطر الثاني فارغ كما واضح"
          },
          {
            "order": 5,
            "title": "السؤال الرابع",
            "kind": "review",
            "prompt": "سننشئ برنامجًا يُكرر عملية الادخار في كل مرة حتى يصل المال إلى المبلغ المستهدف،\nويُظهر عدد المرات التي تحتاج فيها إلى المساعدة.\nيُعرَّف المال الذي نملكه بالمتغير ، money\nويُعرَّف عدد المرات بالمتغير count .\nفي السطر 3، يُرجى إدخال عبارة money < 3800 .التي تُكرر العملية طالما أن while",
            "answer": "let money = 520;\nlet count = 0;\nwhile (money < 3800) {\ncount ++;\nmoney += 450;\n}\nconsole.log(\"Save for \" + count + \" times\");",
            "code": true,
            "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
          }
        ]
      }
    ],
    "reviewSection": {
      "title": "حل اختبار منتصف الطريق المستوى الثاني والأربعون",
      "kind": "exam",
      "matchedQuestionIndices": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    },
    "questionMeta": {
      "0": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثاني والأربعون",
        "prompt": "يرجى اختيار طريقة التعريف التي تُستخدم عندما تكون هناك حاجة إلى إعادة الإسناد."
      },
      "1": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثاني والأربعون",
        "prompt": "شغّل البرنامج وتأكد من أن هناك خطأ يحدث.\nبعد التأكيد، يُرجى إعادة كتابة طريقة التعريف في السطر 1بشكلٍ صحيح.",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "2": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثاني والأربعون",
        "prompt": "ِل أن قيمة يرجى اختيار تعبير الشرط الذي يُمثّ.لا تساوي 100من الخياراتa"
      },
      "3": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثاني والأربعون",
        "prompt": "يرجى اختيار الوصف الصحيح للبرنامج الذي يُكرر عمليةً طالما أن الشرط متحقق."
      },
      "4": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثاني والأربعون",
        "prompt": "يرجى اختيار الوصف الصحيح للبرنامج الذي يُكرر عمليةً طالما أن الشرط متحقق.\nلقد أنشأنا برنامجًا للتحقق من عدد الوجبات الخفيفة التي يمكن شراؤها بالمبلغ المتاح.\nيُعرَّف المال الذي نملكه بالمتغير .وتُسنَد إليه القيمة money 1000\nويُعرَّف سعر الوجبات الخفيفة بالثابت .وتُسنَد إليه القيمة snacks 230\nيرجى إنشاء برنامج باستخدام عبارة .يُكرر العملية طالما أن المال الذي نملكه أكبر من سعر الوجبات الخفيفة while",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      },
      "5": {
        "itemKind": "exam",
        "lessonTitle": "حل اختبار منتصف الطريق المستوى الثاني والأربعون",
        "prompt": "سننشئ برنامجًا يُظهر عدد الأشهر المطلوبة للادخار للوصول إلى المبلغ المستهدف 4000كودي كوين.\nيُعرَّف المال الذي نملكه بالمتغير .وتُسنَد إليه القيمة money 600\nويُعرَّف عدد الأشهر بالمتغير .وتُسنَد إليه القيمة month 0\nيرجى إنشاء برنامج باستخدام عبارة .يُكرر العملية طالما أن المال الذي نملكه أقل من المبلغ المستهدف while 4000",
        "explanation": "مسح ونسخ الكود او تعديل الكود ليكون هكذا"
      }
    }
  }
];

const SHARED_LEVEL_MAP = new Map<number, QureoSharedArabicLevel>(
  QUREO_JAVA_SHARED_LEVELS_AR.map((lvl) => [lvl.num, lvl])
);

export function enrichSharedJavaChapters(baseChapters: Chapter[]): Chapter[] {
  return baseChapters.map((ch) => {
    if (ch.num > 42 || (ch.lessons && ch.reviewSection)) {
      return ch;
    }
    const meta = SHARED_LEVEL_MAP.get(ch.num);
    if (!meta) {
      return ch;
    }
    return {
      ...ch,
      title: meta.title,
      curriculumLevelCode: meta.curriculumLevelCode,
      chapterKind: meta.chapterKind,
      lessons: meta.lessons,
      reviewSection: meta.reviewSection,
      qs: ch.qs.map((qItem, idx) => {
        const qMeta = meta.questionMeta[String(idx)];
        if (!qMeta) {
          return qItem;
        }
        return {
          ...qItem,
          ...(qMeta.prompt ? { prompt: qMeta.prompt } : {}),
          ...(qMeta.explanation ? { explanation: qMeta.explanation } : {}),
          itemKind: qMeta.itemKind,
          ...(qMeta.lessonTitle ? { lessonTitle: qMeta.lessonTitle } : {}),
        };
      }),
    };
  });
}
