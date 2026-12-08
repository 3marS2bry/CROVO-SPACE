import type { Chapter, ToolVideo, ToolScreenshot, StudentQuote } from '../types/index.ts';
import { enrichSharedJavaChapters } from './qureoJavaSharedAr.ts';

const baseChaptersJs: Chapter[] = [
  {
    "num": 1,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "console.log(\"Hello\");",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "console.log(\"Good morning\")",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "console.log(\"Programming\");",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "console.log(\"Hello\");",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "//Write your comments here.",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "هتيجي عند رقم 3 وتعمل دول // في أول الكلام 😊",
        "code": false
      }
    ]
  },
  {
    "num": 2,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "console.log(50 + 100);",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "/",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "console.log(19 + 40);",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "console.log(7 - 2);",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "console.log(15 / 5)",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "console.log(\"Today is the 17th.7 days ago was the \" + (17 - 7) + \"th.\");",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "console.log(\"The answer is \" + ( 2 * 5) + \".\");",
        "code": true
      }
    ]
  },
  {
    "num": 3,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let score;",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "console.log(score);",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "let number;",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "let number; number = 100;",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "console.log(number);",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "let number; number = 3; number = number + 10; console.log(number);",
        "code": true
      }
    ]
  },
  {
    "num": 4,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "console.log(\"Hello\");",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "console.log(\"Hello\");",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "// ضيف الرمز ده في الفصل الأول ي قلبي",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "console.log(5 + 7);",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "*",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "console.log(\"The answer is \" + (3 * 5 )+ \".\");",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "let number;",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "let num; num = 5; console.log(num);",
        "code": true
      }
    ]
  },
  {
    "num": 5,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let num = 5; console.log(num);",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "if (conditional){processing}",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "num == 50",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "let num = 100; if (num == 100){console.log(\"Correct\");}",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "false",
        "code": false
      }
    ]
  },
  {
    "num": 6,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "if (conditional){A} else{B}",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "let num = 5; if(num == 10){console.log(\"Win\")} else{ console.log(\"Lose\")}",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "num <= 80",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "num > 30",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "score >= 60",
        "code": true
      }
    ]
  },
  {
    "num": 7,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "if (conditional){A} else if (conditional){B}",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "let num = 2; if (num == 1){console.log(\"One\");} else if (num ==2){console.log(\"Two\");}",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "else if (score >= 80){console.log(\"Pass\");}",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "Pass",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "let egg = 5; if (egg == 0){console.log(\"No stock\");} else if (egg <=3){console.log(\"Low stock\");} else{console.log(\"In stock\");}",
        "code": true
      }
    ]
  },
  {
    "num": 8,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let num = 7; if(num == 7){console.log(\"Correct\")}",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "true",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "score >= 60",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "num < 20",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let num = 100; if(num == 100){console.log(\"correct\")} else{console.log(\"miss\")}",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "So close",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "num <= 3; num >= 6; else",
        "code": true
      }
    ]
  },
  {
    "num": 9,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "A && B",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "A || B",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "السعر العادي",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "a == 5 || b == 10",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "a >= 2 && b >= 3",
        "code": true
      }
    ]
  },
  {
    "num": 10,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "for",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "i++",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "for (let i=0; i<10; i++) {Specified process}",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "for (let i =0; i < 5; i++) { console.log(\"Hello\"); }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "for (let i = 0; i < 7; i++){ console.log(\"Hello\"); }",
        "code": true
      }
    ]
  },
  {
    "num": 11,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "A || B",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "A",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "i++",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "for (let i=0; i<10; i++) {Process}",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "Hello Hello",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "for(let i = 0; i < 10; i++) { console.log(\"Good morning\"); }",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "a >= 2 && b >=3",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "for let i=0 ; i < 3 ; i++",
        "code": true
      }
    ]
  },
  {
    "num": 12,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "function calc(num) { processing }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "Math.round(1.8)",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "60",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "15",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "calc(3)",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "return result;",
        "code": true
      }
    ]
  },
  {
    "num": 13,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "console.log(Math.random());",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "console.log(Math.floor(10.5));",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "7",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "console.log(Math.round(5.5)); console.log(Math.floor(8.8));",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "Math.random() >= 0.5",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "console.log(Math.floor(Math.random() * 10));",
        "code": true
      }
    ]
  },
  {
    "num": 14,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "Math.round(1.8)",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "100",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "console.log(Math.random());",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "12",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "Math.floor(Math.random() * 10)",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "function sum(num) { processing }",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "return result;",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "calc(7)",
        "code": true
      }
    ]
  },
  {
    "num": 15,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "String",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "console.log(typeof \"1\");",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "false",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "NaN",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "console.log(typeof \"7\");",
        "code": true
      }
    ]
  },
  {
    "num": 16,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let num = [5, 10, 15];",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "15",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "num",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "6",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "num.length",
        "code": true
      }
    ]
  },
  {
    "num": 17,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "let num; num = 3; num = 5; console.log(num);",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "a != 100",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "while ( condition ) { process; }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let money = 1000; const snacks = 230; while (money > snacks) { money = money - snacks; console.log(money); }",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "let money = 600; let month = 0; while (money < 4000) { month ++; money += 800; } console.log(\"Save for \" + month + \" months\");",
        "code": true
      }
    ]
  },
  {
    "num": 18,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "<h1>Hello</h1>",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "<p>Hello</p>",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "br tag",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "ul tag",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "1.Cut ingredients 2.Stir-fry 3.Add seasonings",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "<img src=\"image.png\">",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "<img alt=\"This is an image.\">",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "<!-- -->",
        "code": true
      }
    ]
  },
  {
    "num": 19,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "h1 { color: red; }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "h1 { color:blue; }",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "تغيير لون النص",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "تغيير لون الخلفية",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "يصبح النص عريضًا",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "font-size: 10px;",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": ".dog{ color: blue; }",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "/* */",
        "code": true
      }
    ]
  },
  {
    "num": 20,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "<p>Good morning</p>",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "br tag",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "<img src=\"image.png\">",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "・strawberry ・cherry ・orange",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "h1 { color:yellow; }",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "تغيير لون الخلفية",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "يصبح الخط عريضًا",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "h3{ color: red; }",
        "code": true
      },
      {
        "q": "السؤال التاسع",
        "a": ".fish{ color: blue; }",
        "code": true
      }
    ]
  },
  {
    "num": 21,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "score == 50",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "else if(A <B)",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "A < B",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "score >= 50",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "&&",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "||",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "numberOfPeople <= 10 || weight <= 800",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "ينتج عنه خطأ",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "let math = 100; let science = 100; if (math == 100) { console.log(\"Math is 100 points\"); if (science == 100) { console.log(\"Math and science are 100 points\"); } }",
        "code": true
      }
    ]
  },
  {
    "num": 22,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "for",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "++i",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "for (let i = 0; i < 10; i++) { specified process; }",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "let i = 0; i < 3; i++",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "for (let i = 0; i < 7; i++) { console.log(\"Good morning\"); }",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "يؤدي إلى خطأ",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "for (let i = 0; i < 5; i++) { console.log(\"sit-ups\"); if (i == 4) { console.log(\"End\"); } }",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "AABA",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "i += 2",
        "code": true
      }
    ]
  },
  {
    "num": 23,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "function move() { Program to Run }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "55",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "30",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "function divide5(total) { let num = total / 5; return num; } console.log(divide5(35));",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "ينتج عنه خطأ",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "function goodNight() { let greeting = 'Good night!'; return greeting; } console.log(goodNight());",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "console.log(mul(9,7));",
        "code": true
      }
    ]
  },
  {
    "num": 24,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "else if (A < B) { console.log(\"B is larger\"); }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "&&",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "if (math == 100) { console.log(\"Science and Math are 100 points\"); }",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "for (let i = 0; i < 7; i++) { console.log(\"Good morning\"); }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "ينتج عنه خطأ",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "00010",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "i+= 5",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "console.log(divide3(12345));",
        "code": true
      },
      {
        "q": "السؤال التاسع",
        "a": "function move() { Program to Run }",
        "code": true
      },
      {
        "q": "السؤال العاشر",
        "a": "function mul(num1, num2) { let result = num1 * num2; return result; } console.log(mul(9, 7));",
        "code": true
      }
    ]
  },
  {
    "num": 25,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "8",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "let num = 1; for (let i = 0; i < 5; i++) { num = num * 7; } console.log(num);",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "1→2→3→4→5→6→7→",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "let num = 0; for (let i = 0; i < 6; i++) { num = num + i; } console.log(num);",
        "code": true
      }
    ]
  },
  {
    "num": 26,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "79",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "let scoreList = [52, 60, 79, 82, 66, 59, 88]; console.log(scoreList[5]);",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "let scoreList = [52, 60, 79, 82, 66, 59, 88]; console.log(scoreList[5]);",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "let scoreList = [52, 60, 79, 82, 66, 59, 88]; console.log(scoreList.length);",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let scoreList = [52, 60, 79, 82, 66, 59, 88]; for (let i = 0; i < scoreList.length; i++) { if (scoreList[i] >= 80) { console.log(\"80 points or higher\"); } }",
        "code": true
      }
    ]
  },
  {
    "num": 27,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let num = 1; for (let i = 0; i < 3; i++) { num = num * 9; } console.log(num);",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "1234",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "let num = 5040; for (let i = 1; i <= 5; i++) { num = num / i; } console.log(num);",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "scoreList[4]",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "scoreList.length",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "let scoreList = [52, 90, 70, 83, 63, 72, 89]; for (let i = 0; i < scoreList.length; i++) { if (scoreList[i] >= 80) { console.log('Pass'); } }",
        "code": true
      }
    ]
  },
  {
    "num": 28,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "11",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "10 11 12",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "5 6 7",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "let numList = [2, 4, 6, 8]; for (let num of numList) { console.log(num); }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let numList = [2, 4, 6, 8]; for (let num of numList) { console.log(num); }",
        "code": true
      }
    ]
  },
  {
    "num": 29,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let A = 5; let B = 10; if (A > B) { console.log(\"A is bigger\"); } else if (A < B) { console.log(\"B is bigger\"); }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "100",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "Destination is the amusement park",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "let weather = \"sunny\"; let shop = \"OPEN\"; if (weather == \"sunny\") { if (shop == \"OPEN\") { console.log(\"Go to the shop\"); } } else { console.log(\"Staying at home\"); }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let weather = \"rain\"; let time = \"morning\"; if (weather == \"rain\") { if (time == \"morning\") { console.log(\"Let's go to the movie theater\"); } else if (time == \"noon\") { console.log(\"Let's go to the library\"); } else { console.log(\"Let's stay at home\"); } } else { console.log(\"Let's go for a walk\"); }",
        "code": true
      }
    ]
  },
  {
    "num": 30,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "5 6 7",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "let numList = [2, 4, 6, 8]; for (let num of numList) { console.log(num); }",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "let wordList = [\"Good morning\", \"Good night\", \"Hello\"]; for (let word of wordList) { console.log(word); }",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "100",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "Destination is the amusement park",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "let weather = \"rain\"; let time = \"morning\"; if (weather == \"rain\") { if (time == \"morning\") { console.log(\"Let's go to the movie theater\"); } else if (time == \"noon\") { console.log(\"Let's go to the library\"); } else { console.log(\"Let's stay at home\"); } } else { console.log(\"Let's go for a walk\"); }",
        "code": true
      }
    ]
  },
  {
    "num": 31,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "function calculation3(a, b, c) { let result = a * b * c; return result; } console.log(calculation3(2, 3, 4));",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "console.log(calculation3(3, 5, 10));",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "function calculation3(a, b, c) { let result = a * b * c; return result; } let num1 = calculation3(5, 10, 15); console.log(num1);",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "function calculation3(a, b, c) { let result = a * b * c; return result; } let num1 = calculation3(5, 10, 15); console.log(num1); let num2 = calculation3(4, 4, 4); console.log(num2);",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "console.log(Math.min(num1, num2, num3));",
        "code": true
      }
    ]
  },
  {
    "num": 32,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let score of scoreList",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "92 88 80",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "let heightList = [154, 138, 140, 180, 170]; for (let height of heightList) { if (height >= 150) { console.log(height); } }",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "إذا كان طولك 140 سم أو أكثر، يمكنك الركوب بمفردك",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "let height = 148; let age = 14; if (height >= 140) { if (age >= 12) { console.log(\"You can ride alone\"); } else { console.log(\"Please ride with someone who is 18 years or older\"); } } else { console.log(\"You cannot ride\"); }",
        "code": true
      }
    ]
  },
  {
    "num": 33,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "console.log(calc3(3, 5, 10));",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "let num1 = calc3(5, 10, 15);",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "let num2 = calc3(4, 4, 4); console.log(num2);",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "console.log(Math.min(num1, num2, num3));",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "80 88 92",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "إذا كان عمرك 12 سنة أو أكثر وكان طولك 140 سم أو أكثر، يمكنك الركوب",
        "code": false
      }
    ]
  },
  {
    "num": 34,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "<p>Menu</p> <ul> <li>Hamburger</li> <li>Pizza</li> <li>Sandwich</li> </ul>",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "<img src=\"cody.png\">",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "يتم عرض النص \"Tomato\" باللون الأحمر",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "<p>Phone Number</p> <input type=\"text\"> <input type=\"button\" value=\"Enter\">",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "<input type=\"button\" value=\"Submit\">",
        "code": true
      }
    ]
  },
  {
    "num": 35,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "<p class=\"cat\">CAT</p>",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": ".btn:hover { background-color: red; }",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": ".btn:hover { background-color: red; transition: 5s; }",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "double",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "h1 { border: 10px solid blue; }",
        "code": true
      }
    ]
  },
  {
    "num": 36,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "<p>Menu</p> <ul> <li>Hamburger</li> <li>Pizza</li> <li>Sandwich</li> </ul>",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "يتم عرض النص \"Tomato\" باللون الأحمر",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "<p>Phone Number</p> <input type=\"text\"> <input type=\"button\" value=\"Enter\">",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "<input type=\"button\" value=\"Submit\">",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": ".btn:hover { background-color: red; }",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": ".btn:hover { background-color: red; transition: 5s; }",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "double",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "h1 { border: 10px solid blue; }",
        "code": true
      }
    ]
  },
  {
    "num": 37,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let color = \"green\"; if (color == \"red\") { console.log(\"Red\"); } else if (color == \"blue\") { console.log(\"Blue\"); } else if (color == \"green\") { console.log(\"Green\"); }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "عندما لا تتطابق القيمة مع أيٍّ من الحالات (cases)",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "500~1500",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "let letter = \"B\"; switch (letter) { case \"A\": console.log(\"Well done!\"); break; case \"B\": console.log(\"Keep up the good work\"); break; case \"C\": console.log(\"Let's try a little harder\"); break; }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let letter = \"D\"; switch (letter) { case \"A\": console.log(\"Well done!\"); break; case \"B\": console.log(\"Keep up the good work\"); break; case \"C\": console.log(\"Let's try a little harder\"); break; default: console.log(\"The notation is incorrect\"); break; }",
        "code": true
      }
    ]
  },
  {
    "num": 38,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "1",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "year % 12 == 0",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "let dayCount = 14; if (dayCount % 7 == 0) { console.log(\"Let's eat a hamburger!\"); }",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "let dayCount = 11; switch (dayCount % 7) { case 0: console.log(\"Let's eat a hamburger!\"); break; case 4: console.log(\"Let's eat steak!\"); break; }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let number = 20; switch (number % 3) { case 0: console.log(\"Group A\"); break; case 1: console.log(\"Group B\"); break; case 2: console.log(\"Group C\"); break; }",
        "code": true
      }
    ]
  },
  {
    "num": 39,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "عندما لا تتطابق القيمة مع أي من الحالات",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "500~1500",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "let letter = \"B\"; switch (letter) { case \"A\": console.log(\"Well done!\"); break; case \"B\": console.log(\"Keep up the good work\"); break; case \"C\": console.log(\"Let's try a little harder\"); break; }",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "1",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "let dayCount = 14; if (dayCount % 7 == 0) { console.log(\"Let's eat a hamburger!\"); }",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "let number = 20; switch (number % 3) { case 0: console.log(\"Group A\"); break; case 1: console.log(\"Group B\"); break; case 2: console.log(\"Group C\"); break; }",
        "code": true
      }
    ]
  },
  {
    "num": 40,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "const num;",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "let",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "let",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "a != 100",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "answer1 != answer2",
        "code": true
      }
    ]
  },
  {
    "num": 41,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "for (let i = 0; i < 3; i++) { console.log(\"Programming\"); }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "while ( condition ) { process; }",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "0 1 2",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "let money = 1000; const snacks = 230; while (money > snacks) { money = money - snacks; console.log(money); }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let money = 600; let month = 0; while (money < 4000) { month++; money += 800; } console.log(\"Save for \" + month + \" months\");",
        "code": true
      }
    ]
  },
  {
    "num": 42,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "let",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "let num; num = 3; num = 5; console.log(num);",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "a != 100",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "while ( condition ) { process; }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let money = 1000; const snacks = 230; while (money > snacks) { money = money - snacks; console.log(money); }",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "let money = 600; let month = 0; while (money < 4000) { month ++; money += 800; } console.log(\"Save for \" + month + \" months\");",
        "code": true
      }
    ]
  },
  {
    "num": 43,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "span { color: green; }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "أصفر",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "#ffff00",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "opacity: 0.6;",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "شفاف",
        "code": false
      }
    ]
  },
  {
    "num": 44,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "<img src=\"mountain_hut.png\" alt=\"Mountain hut photo\">",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "<header> </header>",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "<div class=\"mountains\"> <h1>World Mountains</h1> <ul> <li>Mount Everest</li> <li>Mount McKinley</li> <li>Mount Kilimanjaro</li> </ul> </div>",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "<footer> </footer>",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "footer{ background-color: #e0a241; }",
        "code": true
      }
    ]
  },
  {
    "num": 45,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "أصفر",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "#ffff00",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "شفاف",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "<header> </header>",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "<div class=\"mountains\">",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "footer{ background-color: #e0a241; }",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "<footer> </footer>",
        "code": true
      }
    ]
  },
  {
    "num": 46,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "3",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "const numList = [2, 4, 6, 8]; for (const num of numList) { console.log(num); }",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "من بين القيم من 0 إلى 6، عدد القيم التي تقبل القسمة على 2",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "for (let i = 1; i < 5; i++) { if (i % 3 == 0) { console.log(i); } }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "10",
        "code": false
      }
    ]
  },
  {
    "num": 47,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "const weather = \"sunny\"; switch (weather) { case \"sunny\": console.log(\"Let's go shopping\"); break; case \"cloudy\": console.log(\"Let's go shopping\"); break; case \"rainy\": console.log(\"Let's stay home\"); break; }",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "const weather = \"sunny\"; switch (weather) { case \"sunny\": case \"cloudy\": console.log(\"Let's go shopping\"); break; case \"rainy\": console.log(\"Let's stay home\"); break; }",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "strawberry orange apple",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "for (let i = 1; i <= 10; i++) { switch (i % 3) { case 0: console.log(\"Student \" + i + \" is in Group C\"); break; case 1: console.log(\"Student \" + i + \" is in Group A\"); break; case 2: console.log(\"Student \" + i + \" is in Group B\"); break; } }",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "No output",
        "code": false
      }
    ]
  },
  {
    "num": 48,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "3",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "const numList = [2, 4, 6, 8]; for (const num of numList) { console.log(num); }",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "عدد القيم من 0 إلى 6 التي تقبل القسمة على 2",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "10",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "const weather = \"sunny\"; switch (weather) { case \"sunny\": console.log(\"Let's go shopping\"); break; case \"cloudy\": console.log(\"Let's go shopping\"); break; case \"rainy\": console.log(\"Let's stay home\"); break; }",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "for (let i = 1; i <= 10; i++) { switch (i % 3) { case 0: console.log(\"Student \" + i + \" is in Group C\"); break; case 1: console.log(\"Student \" + i + \" is in Group A\"); break; case 2: console.log(\"Student \" + i + \" is in Group B\"); break; } }",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "No output",
        "code": false
      }
    ]
  },
  {
    "num": 49,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "num < 100",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "3 6 9",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "year % 4 == 0",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "Count: 0 Count: 1 Count: 3 Count: 4",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "let a = 0; let b = 0; while (a <= 10) { if (a == 5) { a = a + 1; continue; } b = b + 1; a = a + 1; } console.log(\"a: \"+ a +\" times\"); console.log(\"b: \"+ b +\" times\");",
        "code": true
      }
    ]
  },
  {
    "num": 50,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "55",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "const score of scoreList",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "const scoreList = [40, 55, 67, 52, 120]; let sum = 0; for (const score of scoreList) { sum = sum + score; } console.log(sum);",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "4",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "sum / scoreList.length",
        "code": true
      }
    ]
  },
  {
    "num": 51,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "year % 4 == 0",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "Count: 0 Count: 1 Count: 3 Count: 4",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "let a = 0; let b = 0; while (a <= 10) { if (a == 5) { a = a + 1; continue; } b = b + 1; a = a + 1; } console.log(\"a: \"+ a +\" times\"); console.log(\"b: \"+ b +\" times\");",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "const score of scoreList",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "sum / scoreList.length",
        "code": true
      }
    ]
  },
  {
    "num": 52,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "false",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "1",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "fruitList.sort();",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "numList.reverse();",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let guestList = [\"Johnson\", \"Smith\", \"Brown\", \"Davis\", \"Wilson\"]; console.log(guestList.includes(\"Wilson\"));",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "guestList.sort();",
        "code": true
      }
    ]
  },
  {
    "num": 53,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "letterList.push(\"dog\");",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "letterList.pop();",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "cat,bird",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "letterList.unshift(\"diary\");",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let letterList = [\"p\", \"r\", \"o\", \"g\", \"r\", \"a\", \"m\", \"y\"]; letterList.pop(); console.log(letterList);",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "let colorList = [\"red\", \"blue\", \"yellow\"]; colorList.unshift(\"green\"); console.log(colorList);",
        "code": true
      }
    ]
  },
  {
    "num": 54,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "numList.reverse();",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "1",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "orange,banana",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "letterList.push(\"apple\");",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "let guestList = [\"Johnson\", \"Smith\", \"Brown\", \"Davis\", \"Wilson\"]; console.log(guestList.includes(\"Wilson\"));",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "guestList.sort();",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "letterList.pop();",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "colorList.unshift(\"green\");",
        "code": true
      }
    ]
  }
];

export const chaptersJs: Chapter[] = enrichSharedJavaChapters(baseChaptersJs);

export const chaptersPy: Chapter[] = [
  {
    "num": 1,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "print(\"Hello\")",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "print(\"Good morning\")",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "print(\"programming\")",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "print(\"hello\")",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "#Write a comment here",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "print(\"Hello\")\nprint(\"My name is\")\n#print(\"Rick\")\nprint(\"Cody\")",
        "code": true
      }
    ]
  },
  {
    "num": 2,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "print(50 + 100)",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "/",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "print(19 + 40)",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "print(7 - 2)",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "print(15 / 5)",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "print(\"Today is the 17th. 7 days ago was the \" + str(17 - 7) + \"th.\")",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "print(\"The answer is \" + str(2 * 5) + \".\")",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "نوع السلسلة النصية",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "print(type(\"1\"))",
        "code": true
      }
    ]
  },
  {
    "num": 3,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "score = 0",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "print(score)",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "number = 0",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "number = 0\nnumber = 100",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "number = 0\nnumber = 10\nprint(number)",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "number = 3\nnumber = number + 10\nprint(number)",
        "code": true
      }
    ]
  },
  {
    "num": 4,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "print(\"Hello\")",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "print(\"hello\")",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "#I'll leave this text here.\nprint(\"Comment out the first line\")",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "print(5 + 7)",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "*",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "print(\"The answer is \" + str(3 * 4) + \".\")",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "number = 0",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "num = 5\nprint(num)",
        "code": true
      }
    ]
  },
  {
    "num": 5,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "num = 5\nprint(num)",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "if conditional expression:\n    process",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "num == 50",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "num = 100\nif num == 100:\n    print(\"Correct\")",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "False",
        "code": false
      }
    ]
  },
  {
    "num": 6,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "if conditional expression:\n    A\nelse:\n    B",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "num = 5\nif num == 10:\n    print(\"Win\")\nelse:\n    print(\"No prize\")",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "num <= 80",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "num > 30",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "score = 80\nif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Fail\")",
        "code": true
      }
    ]
  },
  {
    "num": 7,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "if condition:\n    A\nelif conditions:\n    B",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "elif num == 2:\n    print(\"It's 2\")",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "elif score >= 80:\n    print(\"Pass\")",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "So close",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "egg = 5\nif egg == 0:\n    print(\"Out of stock\")\nelif egg <= 3:\n    print(\"Low stock\")\nelse:\n    print(\"In stock\")",
        "code": true
      }
    ]
  },
  {
    "num": 8,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "num = 7\nif num == 7:\n    print(\"Win\")",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "True",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "score = 70\nif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Fail\")",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "num < 20",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "num = 100\nif num == 100:\n    print(\"Win\")\nelse:\n    print(\"No prize\")",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "Pass",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "num=4\nif num <= 3:\n    print(\"It's A\")\nelif num >= 6:\n    print(\"It's B\")\nelse:\n    print(\"It's C\")",
        "code": true
      }
    ]
  },
  {
    "num": 9,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "A and B",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "A or B",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "Regular price",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "if a == 5 or b == 10:",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "if a >= 2 and b >= 3:",
        "code": true
      }
    ]
  },
  {
    "num": 10,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "for",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "i = i + 1",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "for i in range(10):",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "for i in range(5):\n    print(\"Hello\")",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "for i in range(7):\n    print(\"Hello\")",
        "code": true
      }
    ]
  },
  {
    "num": 11,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "A or B",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "It's A",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "i = i + 1",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "for i in range(10):\n    العملية المحددة",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "hello\nhello",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "for i in range(10):\n    print(\"Good morning\")",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "if a >= 2 and b >= 3:",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "for i in range(3):\n    print(\"Hello\")",
        "code": true
      }
    ]
  },
  {
    "num": 12,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "round(1.8)",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "print(random.random())",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "print(math.floor(10.5))",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "import math\nprint(round(5.5))\nprint(math.floor(8.8))",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "if random.random() >= 0.5:",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "print(math.floor(random.random() * 10))",
        "code": true
      }
    ]
  },
  {
    "num": 13,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "60",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "def calc(num):\n    المعالجة",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "15",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "print(calc(3))",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "return result",
        "code": true
      }
    ]
  },
  {
    "num": 14,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "print(round(5.7))",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "import math\nprint(round(5.5))\nprint(math.floor(5.5))",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "print(max(10, 20))\nprint(min(10, 20))",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "import random\nprint(random.random())",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "def split4(total):\n    result = total / 4\n    return result\nprint(split4(1200))",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "def calc(num):\n    المعالجة",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "return result",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "print(calc(3))",
        "code": true
      }
    ]
  },
  {
    "num": 15,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "num = [5, 10, 15]",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "15",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "print(num)",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "6",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "print(len(num))",
        "code": true
      }
    ]
  },
  {
    "num": 16,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "import array\nrank_array = array.array('i', [3, 1, 3, 2, 1])",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "30",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "import array\nround_array = array.array('i', [1, 2, 3, 4, 5])\nprint(round_array[1])\nprint(round_array[4])",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "6",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "[38 53 65]",
        "code": false
      }
    ]
  },
  {
    "num": 17,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "15",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "print(num)",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "6",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "30",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "import array\nrank_array = array.array('i', [3, 1, 3, 2, 1])",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "6",
        "code": false
      }
    ]
  },
  {
    "num": 18,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "ON",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "<class 'bool'>",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "str",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "B",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "ON",
        "code": false
      }
    ]
  },
  {
    "num": 19,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "import math\nprint(math.floor(4.7))",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "5\n6",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "رقم من 0 إلى أقل من 1",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "import math\nimport random\nprint(math.floor(random.random() * 10))",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "import random\nif random.random() >= 0.7:\n    print(\"Grand prize!\")\nelse:\n    print(\"Consolation prize\")",
        "code": true
      }
    ]
  },
  {
    "num": 20,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "if is_ready:",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "print(type(is_ready))",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "result = True\nresult = False",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "import math\nprint(math.floor(64.8 / 9.5))",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "import math\nimport random\nprint(math.floor(random.random() * 10))",
        "code": true
      }
    ]
  },
  {
    "num": 21,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "elif A < B:\n    print(\"B is bigger\")",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "and",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "if english == 100:\n    print(\"Math and English are 100 points\")",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "for i in range(7):\n    print(\"Good morning\")",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "ينتج عنه خطأ",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "00010",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "i += 5",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "print(divide3(12345))",
        "code": true
      },
      {
        "q": "السؤال التاسع",
        "a": "def motion()",
        "code": true
      },
      {
        "q": "السؤال العاشر",
        "a": "def mul(num1, num2):\n    result = num1 * num2\n    return result\nprint(mul(9, 7))",
        "code": true
      }
    ]
  },
  {
    "num": 22,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "num = 1\nfor i in range(5):\n    num = num * 7\nprint(num)",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "1 → 2 → 3 → 4 → 5 → 6 → 7",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "num = 5040\nfor i in range(1, 6):\n    num = num / i\nprint(num)",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "print(mark_list[5])",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "print(len(mark_list))",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "for i in range(len(mark_list)):\n    if mark_list[i] >= 85:\n        print(\"85 or above\")",
        "code": true
      }
    ]
  },
  {
    "num": 23,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "14",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "8\n11\n14",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "3\n4\n5",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "for point in point_list:\n    print(point)",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "word_list = [\"Good morning\", \"Good night\", \"Hello\"]\nfor word in word_list:\n    print(word)",
        "code": true
      }
    ]
  },
  {
    "num": 24,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "8\n11\n14",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "for point in point_list:\n    print(point)",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "word_list = [\"good morning\", \"good night\", \"hello\"]\nfor word in word_list:\n    print(word)",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "100",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "الوجهة هي مدينة الملاهي",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "if weather == \"rainy\":\n    if time == \"morning\":\n        print(\"Let's go to the movie theater\")\n    elif time == \"noon\":\n        print(\"Let's go to the library\")\n    else:\n        print(\"Let's stay home\")\nelse:\n    print(\"Let's go for a walk\")",
        "code": true
      }
    ]
  },
  {
    "num": 25,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "def sum(stage1_time, stage2_time, stage3_time):\n    time = stage1_time + stage2_time + stage3_time\n    return time",
        "code": true
      },
      {
        "q": "السؤال الثاني",
        "a": "teamA = sum(37.5, 62.5, 56.5)\nprint(teamA)",
        "code": true
      },
      {
        "q": "السؤال الثالث",
        "a": "teamB = sum(55, 55, 55)\nprint(teamB)\nteamC = sum(54.5, 55, 55)\nprint(teamC)",
        "code": true
      },
      {
        "q": "السؤال الرابع",
        "a": "min(teamA, teamB, teamC)",
        "code": true
      },
      {
        "q": "السؤال الخامس",
        "a": "for day in record_list:",
        "code": true
      },
      {
        "q": "السؤال السادس",
        "a": "if day == \"Present\":\n    count = count + 1",
        "code": true
      },
      {
        "q": "السؤال السابع",
        "a": "if weather == \"sunny\":\n    print(\"Play in the park\")\nelse:\n    print(\"Watch a movie\")",
        "code": true
      },
      {
        "q": "السؤال الثامن",
        "a": "if main_ticket == \"fish and chips ticket\":\n    print(\"Exchange it with Cody\")\nelse:\n    print(\"Use the steak ticket\")",
        "code": true
      }
    ]
  }
];

export const chaptersFin: Chapter[] = [
  {
    "num": 1,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "لأن من الصعب أن تجد شخصًا يملك ما تريده ويريد أيضًا ما تملكه.",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "لأن ضمان الحكومة وثقة المجتمع المشتركة بأن \"يمكن استخدام هذا لشراء الأشياء\".",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "التضخم المفرط.",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "وحدة الحساب.",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "وسيلة التبادل.",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "القدرة الشرائية.",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "نظام يخزّن معلومات المال كبيانات رقمية ويستخدمها عبر بطاقة أو هاتف.",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "لأنها لا يُصدرها بنك مركزي، فتقلبات الأسعار كبيرة جدًا.",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "CBDC يُصدرها البنك المركزي ولها نفس دعم الثقة الذي تتمتع به العملة القانونية.",
        "code": false
      },
      {
        "q": "السؤال العاشر",
        "a": "لتوصيل الخدمات المالية حتى لمن لا يستطيعون الحصول على حساب بنكي، مما يتيح المشاركة في النشاط الاقتصادي.",
        "code": false
      }
    ]
  },
  {
    "num": 2,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "نظام يوصّل المال من أصحاب الفائض إلى من يحتاجون إلى المال",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "التمويل غير المباشر",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "التمويل المباشر",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "بنك البنوك",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "شركة الأوراق المالية",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "شركات التأمين تستثمر الأقساط التي تجمعها، مساهمة في حركة مال المجتمع",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "الأموال ← الاستثمار ← التوظيف ← الاستهلاك ← الإيرادات الضريبية",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "أقرضت البنوك مبالغ كبيرة حتى لأشخاص ذوي قدرة سداد منخفضة، مما أدى إلى تخلّف واسع عن الدفع",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "لا يستطيع الحصول على حساب بنكي وهو في حالة لا تصله فيها فوائد الربط المالي",
        "code": false
      },
      {
        "q": "السؤال العاشر",
        "a": "نظام يجمع فيه أصدقاء موثوقون المال معًا ويتناوبون على استلام مبالغ إجمالية",
        "code": false
      }
    ]
  },
  {
    "num": 3,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "مع وجود كثير من الناس الذين يريدون الشراء، من المرجح أن يرتفع السعر.",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "في منطقة، شركة واحدة فقط تزوّد المياه ويجب على السكان استخدامها.",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "دواء مضاد للحمى مهم تتناوله عندما تكون مصابًا بحمى.",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "معدل النمو الاقتصادي +٣%، والاقتصاد ينمو.",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "الناتج المحلي الإجمالي يُظهر إجمالي إنتاج الدولة، ومؤشر أسعار المستهلك يُظهر تغيّرات الأسعار.",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "بما أن أشخاصًا أكثر يُسرَّحون، يرتفع معدل البطالة في هذه الدولة.",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "دخل من تصدير مصر النفط والغاز الطبيعي لدول أجنبية.",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "تُحدَّد الأسعار بالطلب والعرض، ويمكن للأفراد بدء مشاريع تجارية بحرية.",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "تزيد الحكومة الأعمال العامة، ويزيد البنك المركزي المعروض النقدي.",
        "code": false
      },
      {
        "q": "السؤال العاشر",
        "a": "انخفاض الواردات ← انخفاض العرض المحلي ← ارتفاع مؤشر أسعار المستهلك ← يستجيب البنك المركزي بالسياسة النقدية.",
        "code": false
      }
    ]
  },
  {
    "num": 4,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "إنه شكل واجب من العطاء مُعرَّف كأحد أركان الإسلام الخمسة.",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "هو الحد الأدنى للثروة الذي ينشأ عنده واجب دفع الزكاة.",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "الزكاة واجب بمبلغ ومستفيدين ثابتين، بينما الصدقة طوعية وحرة.",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "حمل ثروة تتجاوز النصاب + حملها باستمرار لمدة سنة.",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "٧٥٬٠٠٠ جنيه.",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "شخص نفد ماله خلال السفر ويواجه صعوبة في العودة إلى بيته.",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "الزكاة واجب ديني فردي، والضرائب تحصيل بقانون الدولة.",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "يتدفق المال من المستفيد إلى المجتمع بأكمله، مما يؤدي إلى تقليص التفاوت.",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "إقراض المال واستعادة أكثر بغض النظر عن النتيجة.",
        "code": false
      },
      {
        "q": "السؤال العاشر",
        "a": "الحساب والمستفيدون مُعرَّفون كواجب، مما يساهم أيضًا في تضييق التفاوت الاجتماعي.",
        "code": false
      }
    ]
  },
  {
    "num": 5,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "حافلة تديرها المدينة يستقلّها المواطنون عادةً",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "شركة تضامن",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "منظمة تعمل لصالح المجتمع وتستخدم الدخل للأنشطة دون توزيعه",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "المتبقي بعد طرح النفقات الضرورية من المال الذي دخل الشركة",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "①، ②، ③",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "شركة كبيرة يستثمر فيها مساهمون كثيرون ويديرها أعضاء مجلس إدارة مختارون",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "①، ②، ③، ④، ⑤",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "نهج تعمل فيه شركة بمسؤولية تجاه نطاق واسع من الأطراف التي تتصل بها (الناس والبيئة)",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "شركة أغذية تصنع منتجات مع اتباع معايير السلامة المُقرَّرة بشكل صحيح",
        "code": false
      },
      {
        "q": "السؤال العاشر",
        "a": "①، ②، ③، ⑤",
        "code": false
      }
    ]
  },
  {
    "num": 6,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "الأسر، والشركات، والحكومة",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "المبدأ القائل بأن عندما تنظر إلى حركة الاقتصاد كله من ثلاثة منظورات، الإجماليات دائمًا بنفس الحجم",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "ظاهرة تتسلسل فيها دورة واحدة من الصرف، ولمجتمع بأكمله تُخلَق حركة اقتصادية أكبر من المبلغ الأول",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "سلسلة التدفقات من توفير المواد الخام، عبر المعالجة والتوزيع، إلى الوصول ليد المستهلك",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "المقدار المتبقي بعد طرح تكلفة الشراء من سعر البيع",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "آلية تتخصّص فيها الدول في ما تتميّز فيه وتستطيع إنتاجه بفعالية",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "آلية لا تفعل فيها كل شيء داخليًا بل تترك جزءًا من العمل لشركات متخصصة خارجية",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "ضريبة الشركات ضريبة تدفع فيها شركة جزءًا من ربح الشركة للحكومة، وضريبة الدخل ضريبة يدفع فيها فرد عامل جزءًا من دخله للحكومة",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "آلية عند بدء محل يتعامل مع الطعام، لا يمكنك الفتح دون الحصول على إذن النظافة من الحكومة",
        "code": false
      },
      {
        "q": "السؤال العاشر",
        "a": "آلية تُنشئ فيها الحكومة منطقة اقتصادية خاصة وتجلب شركات من الخارج بإعطاء معاملة تفضيلية على الضرائب والقواعد",
        "code": false
      }
    ]
  },
  {
    "num": 7,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "دخل العمل",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "الأجر الاسمي هو المقدار المدفوع كراتب، والأجر الحقيقي هو الأجر المرئي بالقدرة الشرائية الفعلية مع أخذ تغيّرات الأسعار بالحسبان",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "مال يرسله المصريون العاملون بالخارج لأسرهم في البيت، أصبح مصدر دخل مهمًا لاقتصاد مصر",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "أمثلة التكلفة الثابتة هي الإيجار ورسوم الاتصالات الأساسية، وأمثلة التكلفة المتغيّرة هي تكاليف الطعام وتكاليف الضروريات اليومية",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "نسبة الدخل المتاح للتصرف الموضوعة نحو الاستهلاك هي الميل للاستهلاك، والنسبة الموضوعة نحو الادّخار هي الميل للادّخار",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "إذا اخترت المساعدة في البيت، التعلّم الذي كنت ستكسبه من الدراسة يصبح تكلفة الفرصة البديلة",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "المال الذي تستطيع الأسرة استخدامه بحرية فعليًا، بعد طرح الضرائب واشتراكات التأمين الاجتماعي من المقدار المدفوع كراتب",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "يحتلّ استهلاك الأسر الجزء الأكبر ضمن الناتج المحلي الإجمالي، وهو اللاعب الرئيسي الأكبر الذي يحمل الاستهلاك ضمن الاقتصاد",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "ظاهرة يعمل فيها الادّخار، المنطقي لأسرة فردية، على تبريد الاقتصاد عندما يحدث في نفس الوقت عبر المجتمع بأكمله",
        "code": false
      },
      {
        "q": "السؤال العاشر",
        "a": "آلية تتحمّل فيها الحكومة جزءًا من سعر منتج حتى تستطيع الأسرة شراءه بأرخص. يأتي المال من الضرائب",
        "code": false
      }
    ]
  },
  {
    "num": 8,
    "qs": [
      {
        "q": "السؤال الأول",
        "a": "مرفق مياه تديره الحكومة الوطنية أو المحلية",
        "code": false
      },
      {
        "q": "السؤال الثاني",
        "a": "شكل يدير فيه فرد المشروع، ويعود كل من الدخل المكتسب والديون إلى الفرد بالكامل",
        "code": false
      },
      {
        "q": "السؤال الثالث",
        "a": "شكل يتحمّل فيه كل المستثمرين مسؤولية فقط بحدود استثمارهم",
        "code": false
      },
      {
        "q": "السؤال الرابع",
        "a": "مشهد لا تستطيع فيه شركة تضامن سداد دَين كبير بعد ذلك، ويسدّد مستثمر المبلغ كاملًا حتى باستخدام أصوله الشخصية",
        "code": false
      },
      {
        "q": "السؤال الخامس",
        "a": "الشركة منظمة هدفها الأساسي السعي للربح، لكن المنظمة غير الربحية تهدف للمساهمة الاجتماعية",
        "code": false
      },
      {
        "q": "السؤال السادس",
        "a": "المال المتبقي في اليد بعد طرح النفقات من الإيرادات",
        "code": false
      },
      {
        "q": "السؤال السابع",
        "a": "٩٠٬٠٠٠ جنيه",
        "code": false
      },
      {
        "q": "السؤال الثامن",
        "a": "تكاليف المواد الخام. هي الأكبر بين النفقات، فتقليصها له الأثر الأكبر على ربح الشركة",
        "code": false
      },
      {
        "q": "السؤال التاسع",
        "a": "المساهمون الذين يستثمرون في الشركة والأشخاص الذين يديرونها فعليًا مُقسَّمون إلى مناصب منفصلة",
        "code": false
      },
      {
        "q": "السؤال العاشر",
        "a": "①، ②، و③",
        "code": false
      },
      {
        "q": "السؤال 11",
        "a": "CSR. ينطبق على فكرة عمل الشركة بمسؤولية تجاه نطاق واسع من الأطراف",
        "code": false
      },
      {
        "q": "السؤال 12",
        "a": "البيئة، والمجتمع، والحوكمة، المحاور الثلاثة لتقييم شركة",
        "code": false
      },
      {
        "q": "السؤال 13",
        "a": "مراعاة القوانين واللوائح الداخلية وحتى قواعد وأخلاقيات المجتمع أثناء العمل",
        "code": false
      },
      {
        "q": "السؤال 14",
        "a": "الامتثال أساس CSR، القاعدة لتحقيق المسؤولية الاجتماعية",
        "code": false
      },
      {
        "q": "السؤال 15",
        "a": "لدعم أنشطة الشركة وتنشيط الاقتصاد كله",
        "code": false
      },
      {
        "q": "السؤال 16",
        "a": "تنخفض قدرة الأسر الشرائية ودخل الشركات أيضًا، وفي النهاية تنخفض الإيرادات الضريبية ويتأثر الكل",
        "code": false
      },
      {
        "q": "السؤال 17",
        "a": "الصرف الأولي يُولِّد استهلاكًا جديدًا واحدًا تلو الآخر، وتتضخّم حركة مال المجتمع كله أكبر من الصرف الأولي",
        "code": false
      },
      {
        "q": "السؤال 18",
        "a": "سلسلة التوريد. تدفق المنتجات من المواد الخام إلى المستهلك",
        "code": false
      },
      {
        "q": "السؤال 19",
        "a": "٢٬٠٠٠ جنيه",
        "code": false
      },
      {
        "q": "السؤال 20",
        "a": "منظور يركّز على كم قيمة تتولّد في كل مرحلة من المواد الخام إلى المستهلك",
        "code": false
      },
      {
        "q": "السؤال 21",
        "a": "آلية تتولّى فيها كل دولة إنتاج مجالها التخصصي وتتكامل من خلال التجارة",
        "code": false
      },
      {
        "q": "السؤال 22",
        "a": "آلية لتفويض جزء من عمليات الشركة الخاصة لشركة متخصصة خارجية",
        "code": false
      },
      {
        "q": "السؤال 23",
        "a": "ضريبة تدفعها شركة للحكومة وفقًا لربح الشركة لتلك السنة",
        "code": false
      },
      {
        "q": "السؤال 24",
        "a": "تُفرَض ضريبة الدخل على دخل فرد، وضريبة الشركات على ربح شركة",
        "code": false
      },
      {
        "q": "السؤال 25",
        "a": "خدمات كالطرق والمياه والتعليم والشرطة التي تدعم بنية أساسية يستخدمها المجتمع كله",
        "code": false
      },
      {
        "q": "السؤال 26",
        "a": "منطقة تضع فيها الحكومة حوافز ضريبية وما شابه في منطقة محدَّدة لجلب الاستثمار والأعمال",
        "code": false
      },
      {
        "q": "السؤال 27",
        "a": "شركة أجنبية تبني مصنعًا أو فرعًا في دولة أخرى للقيام بأعمال طويلة الأمد",
        "code": false
      },
      {
        "q": "السؤال 28",
        "a": "آلية تضع فيها الحكومة قواعد معينة على النشاط التجاري لحفظ سلامة السوق ونزاهته",
        "code": false
      },
      {
        "q": "السؤال 29",
        "a": "كسب الثقة الاجتماعية، تصبح الشركة أكثر احتمالًا لأن يختارها العملاء والمستثمرون على المدى الطويل",
        "code": false
      },
      {
        "q": "السؤال 30",
        "a": "تدفع الشركات ضرائب للحكومة، وتقدّم الحكومة خدمات عامة ومناطق اقتصادية خاصة للشركات",
        "code": false
      },
      {
        "q": "السؤال 31",
        "a": "دخل العمل",
        "code": false
      },
      {
        "q": "السؤال 32",
        "a": "دخل الأعمال. المتبقي بعد طرح كل النفقات الضرورية كالمشتريات والإيجار وتكاليف العمالة من الإيرادات",
        "code": false
      },
      {
        "q": "السؤال 33",
        "a": "فائدة المدخرات، وتوزيعات أرباح الأسهم، ودخل تأجير العقارات، توليفة دخل مُتولِّد من الأصول",
        "code": false
      },
      {
        "q": "السؤال 34",
        "a": "الأجور الاسمية هي مقدار الراتب نفسه، والأجور الحقيقية هي الأجر المرئي بمقدار ما تستطيع شراءه",
        "code": false
      },
      {
        "q": "السؤال 35",
        "a": "ارتفعت الأجور الاسمية، لكن ارتفاع الأسعار كان أكبر، فلم تزد الكمية القابلة للشراء كثيرًا",
        "code": false
      },
      {
        "q": "السؤال 36",
        "a": "مال يرسله شخص عامل بالخارج لأسرة تعيش في البيت",
        "code": false
      },
      {
        "q": "السؤال 37",
        "a": "إجمالي المطروح: ٢٬٠٠٠ جنيه / المتبقي: ٨٬٠٠٠ جنيه",
        "code": false
      },
      {
        "q": "السؤال 38",
        "a": "تُعتبَر الأجور الحقيقية قد انخفضت بمقدار ارتفاع الأسعار",
        "code": false
      },
      {
        "q": "السؤال 39",
        "a": "التكاليف الثابتة: الإيجار، ورسوم الاتصالات، وأقساط التأمين / التكاليف المتغيّرة: الطعام، والترفيه، والنقل",
        "code": false
      },
      {
        "q": "السؤال 40",
        "a": "١٬٠٠٠ جنيه",
        "code": false
      },
      {
        "q": "السؤال 41",
        "a": "حوالي ٤٣%",
        "code": false
      },
      {
        "q": "السؤال 42",
        "a": "حوالي ٧٥%",
        "code": false
      },
      {
        "q": "السؤال 43",
        "a": "تنازلت عن دخل ١٥٠ جنيهًا الذي كنت ستكسبه لو اخترت العمل",
        "code": false
      },
      {
        "q": "السؤال 44",
        "a": "بمجرد المراجعة، تستمر النفقات الشهرية في الانخفاض، فأثر الادّخار يدوم طويلًا",
        "code": false
      },
      {
        "q": "السؤال 45",
        "a": "يحتلّ الاستهلاك الشخصي أكبر نسبة ضمن الناتج المحلي الإجمالي، داعمًا الاقتصاد كله",
        "code": false
      },
      {
        "q": "السؤال 46",
        "a": "① ينخفض / ② ينخفض / ③ تقلّص",
        "code": false
      },
      {
        "q": "السؤال 47",
        "a": "تنخفض العملة الأجنبية الداخلة للدولة، ويترقّق عمود رئيسي واحد لدخل العملة الأجنبية",
        "code": false
      },
      {
        "q": "السؤال 48",
        "a": "تقديم دعم يساعد الأسر والشركات، مخفّفًا التراجع في الاستهلاك والاستثمار",
        "code": false
      },
      {
        "q": "السؤال 49",
        "a": "بجانب الاستثمار الرأسمالي الجديد للمستقبل، وضعه أيضًا نحو عوائد للمساهمين والموظفين والمجتمع المحلي",
        "code": false
      },
      {
        "q": "السؤال 50",
        "a": "عند نقص المال المتاح للتسوّق الشخصي، تحويل إيرادات الشركة للدفع",
        "code": false
      }
    ]
  }
];

export const chaptersBac1Js: Chapter[] = chaptersJs.filter((ch) => ch.num <= 42);
export const chaptersBac2Js: Chapter[] = chaptersJs;

export const toolVideos: ToolVideo[] = [
  {
    tag: 'البرمجة والامتحانات',
    title: 'فيديو عرض الأداة أثناء الحل التلقائي للمستويات',
    description: 'تسجيل شاشة حقيقي للأداة أثناء تسجيل الدخول وكتابة الحلول والتنقل بين الأسئلة بأسلوب هادئ ومنظّم.',
    src: '/media/videos/VID-20261031-WA0034.mp4',
  },
  {
    tag: 'الثقافة المالية والمفاهيم',
    title: 'فيديو حل منصة الثقافة المالية والمفاهيم كاملة',
    description: 'تسجيل شاشة حقيقي للأداة أثناء حل فصول الثقافة المالية والاختبارات بدقة وموثوقية عالية.',
    src: '/media/videos/VID-20261021-WA0025(1).mp4',
  },
];

export const toolScreenshots: ToolScreenshot[] = [
  {
    src: '/media/screenshots/Screenshot_20261031-100300.jpg',
    title: 'نتائج التقييم النهائية',
    description: 'حل كامل للاختبارات والمستويات بدقة وموثوقية.',
    category: 'exam',
  },
  {
    src: '/media/screenshots/Screenshot_20261031-101218.jpg',
    title: 'إتمام الفصل بنجاح',
    description: 'ظهور شاشة الإتمام الرسمية على المنصة.',
    category: 'platform',
  },
  {
    src: '/media/screenshots/Screenshot_20261030-211902.jpg',
    title: 'كتابة الأكواد بسلاسة',
    description: 'محاكاة حركة اليد الطبيعية في كتابة أوامر البرمجة.',
    category: 'code',
  },
  {
    src: '/media/screenshots/Screenshot_20261030-212919.jpg',
    title: 'اجتياز التحديات المتقدمة',
    description: 'تخطي أسئلة التحدي والمنطق البرمجي بنجاح.',
    category: 'exam',
  },
  {
    src: '/media/screenshots/Screenshot_20261020-091134.jpg',
    title: 'تخطي الفصول الأولى',
    description: 'تنظيم وسرعة في إكمال متطلبات المادة.',
    category: 'platform',
  },
  {
    src: '/media/screenshots/Screenshot_20261020-184559.jpg',
    title: 'توافق الإجابات النموذجية',
    description: 'مراجعة وتطابق الإجابات مع متطلبات المنهج.',
    category: 'exam',
  },
  {
    src: '/media/screenshots/Screenshot_20261021-155441.jpg',
    title: 'متابعة الاختبارات البرمجية',
    description: 'مراجعة الحلول النموذجية خطوة بخطوة.',
    category: 'code',
  },
  {
    src: '/media/screenshots/Screenshot_20261021-155450.jpg',
    title: 'استعراض الإنجاز',
    description: 'توثيق التقييمات المرتفعة فور الانتهاء.',
    category: 'platform',
  },
  {
    src: '/media/screenshots/Screenshot_20261031-193326.jpg',
    title: 'نتائج مستمرة على المنهج',
    description: 'متابعة التقدم في فصول المنهج بنجاح.',
    category: 'platform',
  },
];

export const studentQuotes: StudentQuote[] = [
  {
    quote: 'ركز في الفهم وحاول تحل بنفسك الأول، والحلول هنا موجودة عشان تراجع وتوفر وقتك.',
    author: 'عمر صبري',
  },
];

export const examSolverFaqs: { q: string; a: string }[] = [
  {
    q: 'إزاي بيتم الاشتراك وتفعيل الخدمة؟',
    a: 'بتضغط على زر الاشتراك، تختار سنتك الدراسية (أولى أو تانية بكالوريا) والمنصة المطلوبة، وبعدين تدخل بياناتك وتضغط «تأكيد الاشتراك». بيتجهزلك رقم طلب مرجعي وتتحول مباشرة لواتساب لإرسال تفاصيل الطلب ومراجعتها مع الإدارة وتأكيد الدفع يدوياً.',
  },
  {
    q: 'هل اشتراكي بيتفعل تلقائياً أول ما أضغط تأكيد؟',
    a: 'لا، التفعيل مش تلقائي. كل طلب بيمر بمراجعة الإدارة وتأكيد الدفع عبر واتساب أولاً قبل بدء التنفيذ وتفعيل حالة الاشتراك.',
  },
  {
    q: 'إيه المنصات والصفوف المتاحة حالياً في الأداة؟',
    a: 'متاح حالياً منصة QUREO Java لطلاب أولى وتانية بكالوريا، ومنصة الثقافة المالية لتانية بكالوريا (أو الباقة المشتركة للمنصتين مع بعض). أما تنفيذ بايثون (Python) في الأداة فمتاح قريباً، بينما حلولها متاحة في المكتبة المجانية.',
  },
  {
    q: 'هل مكتبة الحلول الموجودة في الموقع مجانية فعلاً؟',
    a: 'أيوه، مكتبة الحلول بالكامل مجانية للجميع وتقدر تتصفح المستويات وتنسخ الأكواد والإجابات وتبحث في أي فصل في أي وقت بدون اشتراك مدفوع.',
  },
  {
    q: 'إزاي الأداة بتشتغل بدون ما تعرض حسابي لمشكلة؟',
    a: 'الأداة مصممة لتعمل بأسلوب محاكاة بشرية هادئة ومنظمة في كتابة الأكواد والتنقل بين الأسئلة بدلاً من اللصق العشوائي المفاجئ، وتُنفذ الطلبات تحت متابعة الإدارة.',
  },
  {
    q: 'بيانات حسابي وكلمة السر بيتحفظوا فين؟',
    a: 'كلمة سر المنصة لا تُحفظ أبداً في متصفحك (localStorage/sessionStorage)، وفي الخادم يتم تشفير الطلبات المسجلة بـ AES-256-GCM ومُسح كلمة السر تلقائياً فور انتهاء التنفيذ من الإدارة.',
  },
  {
    q: 'لو حصل ضغط على السيرفر أثناء تأكيد الاشتراك، طلبي هيضيع؟',
    a: 'لأ إطلاقاً؛ مسار التحويل إلى واتساب مستقل تماماً عن قاعدة البيانات. حتى لو كان في ضغط مؤقت، رقم طلبك المرجعي بيتجهز وواتساب بيفتح فوراً برسالتك الكاملة، والإدارة بتسجل وتؤكد طلبك يدوياً فور وصول الرسالة.',
  },
  {
    q: 'لقيت سؤال إجابته محتاجة مراجعة في المكتبة، أعمل إيه؟',
    a: 'تحت كل سؤال هتلاقي زر «إبلاغ عن إجابة خاطئة»؛ تقدر تختار السبب وتكتب الملاحظة أو الحل الصحيح المقترح وهيوصل فوراً لمراجعة الإدارة وتصحيحه.',
  },
];
