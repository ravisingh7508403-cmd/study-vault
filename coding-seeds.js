// Coding & Programming Subjects (Python, Java, C++, C#, C, JavaScript, SQL, DSA)
// Includes verified educators, 1-3 hr classes, marathons, chapter-wise syllabi, cheat sheets, live sessions, and DPPs.

const CODING_SUBJECTS = [
  ['Python', '#3776ab', '🐍'],
  ['Java', '#ea580c', '☕'],
  ['C++', '#00599c', '⚡'],
  ['C#', '#7c3aed', '🎯'],
  ['C Programming', '#475569', '🔧'],
  ['JavaScript & Web Dev', '#eab308', '🌐'],
  ['SQL & Databases', '#0891b2', '🗄️'],
  ['Data Structures & Algorithms', '#10b981', '🧠']
];

// Format: [name, subject, section, qualification, language, bio, avatar, contact_url]
const CODING_TEACHERS = [
  ['CodeWithHarry (Haris Ali Khan)', 'Python, C, C++, Java, Web Dev & DSA', 'coding', 'IIT Kharagpur • CodeWithHarry', 'Hindi', 'India’s most popular Hindi coding educator for Python, C, C++, Java, JavaScript, and full-stack web development.', '🐍', 'https://www.youtube.com/@CodeWithHarry'],
  ['Apna College (Shradha Khapra)', 'Java, C++, DSA & Web Development', 'coding', 'Ex-Microsoft • Apna College', 'Hindi', 'Structured placement-oriented Java, C++, Python, SQL, and Data Structures & Algorithms courses.', '💻', 'https://www.youtube.com/@ApnaCollegeOfficial'],
  ['Striver (Raj Vikramaditya)', 'DSA, C++, Java & Competitive Programming', 'coding', 'Ex-Google • takeUforward', 'English', 'A2Z DSA Sheet, Striver SDE Sheet, Dynamic Programming, Graphs, and Trees in C++ and Java.', '🧠', 'https://www.youtube.com/@takeUforward'],
  ['Jenny\'s Lectures (CS IT)', 'C, C++, Java, Python & DBMS', 'coding', 'CS & IT Educator • YouTube', 'English', 'Deep university-level C Programming, Pointers, Data Structures, DBMS, and Operating Systems.', '👩‍🏫', 'https://www.youtube.com/@JennyslecturesCSIT'],
  ['Chai aur Code (Hitesh Choudhary)', 'JavaScript, Python, React & Backend', 'coding', 'Tech Educator • Chai aur Code', 'Hindi', 'Practical, production-grade Hindi tutorials for JavaScript, Python, TypeScript, and backend engineering.', '☕', 'https://www.youtube.com/@chaiaurcode'],
  ['Kunal Kushwaha', 'Java, DSA & System Design', 'coding', 'CNCF Ambassador • YouTube', 'English', 'Complete Java + DSA bootcamp from scratch with recursion, OOP, and interview problem solving.', '⚡', 'https://www.youtube.com/@KunalKushwaha'],
  ['IAmTimCorey', 'C#, .NET Core, ASP.NET & SQL', 'coding', 'Microsoft MVP • YouTube', 'English', 'Clear, industry-standard C#, .NET, LINQ, Entity Framework, and SQL Server tutorials.', '🎯', 'https://www.youtube.com/@IAmTimCorey']
];

const CODING_BRANCHES = [
  ['Python', 'CodeWithHarry (Haris Ali Khan)', 'https://www.youtube.com/@CodeWithHarry/playlists',
    '2h 30m Class', '10h 00m Marathon',
    'Chapters: Variables & Data Types, Strings, Lists/Tuples/Sets/Dicts, Loops & Functions, File I/O, OOP (Classes, Inheritance), Exception Handling, Modules, NumPy/Pandas & Automation.',
    'python, coding, programming, hindi'],
  ['Java', 'Apna College (Shradha Khapra)', 'https://www.youtube.com/@ApnaCollegeOfficial/playlists',
    '2h 45m Class', '9h 30m Marathon',
    'Chapters: JDK/JVM Setup, Variables & Loops, Methods, Arrays & Strings, Bit Manipulation, OOP (Encapsulation, Inheritance, Polymorphism, Abstraction), Collections Framework & Exception Handling.',
    'java, oop, coding, placement'],
  ['C++', 'Apna College (Shradha Khapra)', 'https://www.youtube.com/@ApnaCollegeOfficial/playlists',
    '2h 30m Class', '8h 30m Marathon',
    'Chapters: C++ Basics, Pointers & References, Functions & Recursion, OOP in C++, STL (Vectors, Maps, Sets, Priority Queue), Memory Management & Competitive Programming.',
    'cpp, c++, stl, coding'],
  ['C#', 'IAmTimCorey', 'https://www.youtube.com/@IAmTimCorey/playlists',
    '2h 15m Class', '6h 30m Marathon',
    'Chapters: .NET Ecosystem, C# Syntax & Types, OOP & Interfaces, LINQ, Generics, Async/Await, Exception Handling, ASP.NET Core Web APIs & Entity Framework.',
    'csharp, c#, dotnet, coding'],
  ['C Programming', 'Jenny\'s Lectures (CS IT)', 'https://www.youtube.com/@JennyslecturesCSIT/playlists',
    '2h 00m Class', '10h 00m Marathon',
    'Chapters: Flowcharts & Compilation, Data Types & Operators, Loops & Patterns, Functions & Recursion, Arrays & Strings, Pointers & Dynamic Memory (malloc/calloc), Structures, Unions & File Handling.',
    'c, c-programming, pointers, college'],
  ['JavaScript & Web Dev', 'Chai aur Code (Hitesh Choudhary)', 'https://www.youtube.com/@chaiaurcode/playlists',
    '2h 30m Class', '9h 00m Marathon',
    'Chapters: HTML5 & CSS3, JS Basics, DOM & Events, Closures & Scope, Promises & Async/Await, Fetch API, ES6+, Node.js & Express Basics.',
    'javascript, webdev, html, css, coding'],
  ['SQL & Databases', 'Apna College (Shradha Khapra)', 'https://www.youtube.com/@ApnaCollegeOfficial/videos',
    '1h 45m Class', '3h 30m Marathon',
    'Chapters: RDBMS & Keys, DDL/DML/DCL, SELECT/WHERE/ORDER BY, Aggregate Functions & GROUP BY, Joins (INNER, LEFT, RIGHT, FULL), Subqueries, Views, Indexes & Normalization.',
    'sql, dbms, database, mysql'],
  ['Data Structures & Algorithms', 'Striver (Raj Vikramaditya)', 'https://www.youtube.com/@takeUforward/playlists',
    '2h 45m Class', '12h 00m Marathon',
    'Chapters: Time & Space Complexity, Arrays & Hashing, Two Pointers & Sliding Window, Binary Search, Recursion & Backtracking, Linked Lists, Stacks & Queues, Trees, Graphs & Dynamic Programming.',
    'dsa, algorithms, interview, coding']
];

const CODING_VIDEOS = [];
for (const [branch, teacher, url, durClass, durMarathon, desc, tags] of CODING_BRANCHES) {
  CODING_VIDEOS.push([
    branch,
    teacher,
    'coding',
    branch,
    teacher.includes('Harry') || teacher.includes('Apna') || teacher.includes('Chai') ? 'Hindi' : 'English',
    'long_class',
    durClass,
    `${branch} — Complete Concept & Practice Class`,
    `Duration: ${durClass} • ${desc}`,
    url,
    `${tags}, long-class`
  ]);
  CODING_VIDEOS.push([
    branch,
    teacher,
    'coding',
    branch,
    teacher.includes('Harry') || teacher.includes('Apna') || teacher.includes('Chai') ? 'Hindi' : 'English',
    'marathon',
    durMarathon,
    `${branch} — Full Subject One-Shot Marathon`,
    `Full Marathon (${durMarathon}) • ${desc}`,
    url,
    `${tags}, marathon, one-shot`
  ]);
}

const CODING_MATERIALS = [
  [
    'Python',
    'CodeWithHarry (Haris Ali Khan)',
    'note',
    '🐍 Python Complete Syllabus & Quick Reference Cheat Sheet',
    `# 🐍 Python Complete Chapter-Wise Syllabus & Cheat Sheet

## 1. Core Python Chapters
1. **Basics & Syntax:** Variables, \`int\`, \`float\`, \`str\`, \`bool\`, Type Casting, Input/Output (\`f-strings\`).
2. **Control Flow:** \`if / elif / else\`, \`for\` & \`while\` loops, \`break\`, \`continue\`, \`pass\`.
3. **Data Structures:**
   - **List** \`[1, 2, 3]\` — mutable, ordered, slicing \`arr[start:stop:step]\`
   - **Tuple** \`(1, 2)\` — immutable, faster
   - **Set** \`{1, 2, 3}\` — unique unordered elements
   - **Dictionary** \`{"key": "value"}\` — O(1) hash map lookup
4. **Functions & Functional Tools:** \`def\`, \`*args\`, \`**kwargs\`, \`lambda\`, \`map()\`, \`filter()\`, list comprehensions.
5. **OOP in Python:** \`class\`, \`__init__\`, \`self\`, Inheritance, Polymorphism, Dunder methods (\`__str__\`, \`__len__\`).
6. **Files & Exceptions:** \`with open(...) as f:\`, \`try / except / finally\`, JSON handling.

\`\`\`python
# List comprehension + dict frequency example
nums = [1, 2, 2, 3, 4]
squares = [x * x for x in nums if x % 2 == 0]
freq = {}
for n in nums:
    freq[n] = freq.get(n, 0) + 1
\`\`\``,
    '',
    'python, syllabus, cheat-sheet, coding',
    1
  ],
  [
    'Java',
    'Apna College (Shradha Khapra)',
    'note',
    '☕ Java Complete Syllabus & OOP Revision Notes',
    `# ☕ Java Complete Chapter-Wise Syllabus & OOP Notes

## 1. Core Java Chapters
1. **Java Fundamentals:** JDK, JRE, JVM, Bytecode, Primitive types (\`byte, short, int, long, float, double, char, boolean\`).
2. **Control Statements & Methods:** Loops, \`switch\`, Method Overloading, Recursion.
3. **Arrays & Strings:** 1D/2D Arrays, \`String\` (immutable), \`StringBuilder\` (mutable).
4. **4 Pillars of OOP:**
   - **Encapsulation:** Private fields + public getters/setters.
   - **Inheritance:** \`extends\`, \`super\`, single/multilevel/hierarchical.
   - **Polymorphism:** Compile-time (overloading) & Runtime (method overriding).
   - **Abstraction:** \`abstract class\` vs \`interface\` (multiple inheritance via interfaces).
5. **Collections Framework:** \`ArrayList\`, \`LinkedList\`, \`HashMap\`, \`HashSet\`, \`PriorityQueue\`, \`Stack\`.
6. **Exception Handling:** \`try-catch-finally\`, \`throw\`, \`throws\`, checked vs unchecked exceptions.

\`\`\`java
import java.util.*;
public class Main {
    public static void main(String[] args) {
        Map<String, Integer> map = new HashMap<>();
        map.put("Java", 1);
        System.out.println(map.getOrDefault("Java", 0));
    }
}
\`\`\``,
    '',
    'java, oop, collections, syllabus, coding',
    1
  ],
  [
    'C++',
    'Apna College (Shradha Khapra)',
    'note',
    '⚡ C++ & STL Complete Syllabus & Cheat Sheet',
    `# ⚡ C++ & STL Complete Chapter-Wise Syllabus

## 1. Core C++ Chapters
1. **Basics & Memory:** Data types, \`cin / cout\`, Pointers (\`*\`), References (\`&\`), \`new / delete\`.
2. **Functions & Recursion:** Pass by value vs pass by reference, inline functions.
3. **OOP in C++:** Classes, Constructors/Destructors, Operator Overloading, Virtual Functions & Runtime Polymorphism.
4. **Standard Template Library (STL):**
   - **Containers:** \`vector\`, \`deque\`, \`set\`, \`unordered_set\`, \`map\`, \`unordered_map\`, \`stack\`, \`queue\`, \`priority_queue\`.
   - **Algorithms:** \`sort(v.begin(), v.end())\`, \`lower_bound\`, \`upper_bound\`, \`reverse\`, \`max_element\`.

\`\`\`cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> v = {4, 1, 3, 2};
    sort(v.begin(), v.end());
    unordered_map<int, int> mp;
    for (int x : v) mp[x]++;
    return 0;
}
\`\`\``,
    '',
    'cpp, c++, stl, syllabus, coding',
    1
  ],
  [
    'C#',
    'IAmTimCorey',
    'note',
    '🎯 C# & .NET Complete Syllabus & LINQ Cheat Sheet',
    `# 🎯 C# & .NET Complete Chapter-Wise Syllabus

## 1. Core C# Chapters
1. **C# & .NET Basics:** CLR, CTS, Value types vs Reference types, \`var\`, Nullable types (\`int?\`).
2. **OOP in C#:** Classes, Properties (\`{ get; set; }\`), Records, Interfaces, Abstract Classes, Extension Methods.
3. **Collections & Generics:** \`List<T>\`, \`Dictionary<TKey, TValue>\`, \`HashSet<T>\`, \`IEnumerable<T>\`.
4. **LINQ (Language Integrated Query):** \`Where\`, \`Select\`, \`OrderBy\`, \`GroupBy\`, \`FirstOrDefault\`.
5. **Async Programming:** \`async / await\`, \`Task<T>\`, \`Exception\` handling.
6. **Backend with ASP.NET Core:** Controllers, Minimal APIs, Dependency Injection, Entity Framework Core.

\`\`\`csharp
using System;
using System.Collections.Generic;
using System.Linq;

var nums = new List<int> { 1, 2, 3, 4, 5, 6 };
var evens = nums.Where(n => n % 2 == 0).Select(n => n * 10).ToList();
\`\`\``,
    '',
    'csharp, c#, dotnet, linq, syllabus',
    1
  ],
  [
    'C Programming',
    'Jenny\'s Lectures (CS IT)',
    'note',
    '🔧 C Programming Complete Syllabus & Pointers Guide',
    `# 🔧 C Programming Complete Chapter-Wise Syllabus

## 1. Core C Chapters
1. **Basics:** Compilation steps (Preprocessor → Compiler → Assembler → Linker), \`printf / scanf\`, format specifiers (\`%d, %f, %c, %s\`).
2. **Operators & Control Flow:** Bitwise operators (\`&, |, ^, <<, >>\`), loops, \`switch-case\`.
3. **Functions & Storage Classes:** \`auto\`, \`static\`, \`extern\`, \`register\`, Recursion.
4. **Arrays & Strings:** 1D/2D arrays, \`strlen\`, \`strcpy\`, \`strcmp\`, null terminator \`'\\0'\`.
5. **Pointers & Dynamic Memory:** Pointer arithmetic, Call by Reference, \`malloc()\`, \`calloc()\`, \`realloc()\`, \`free()\`.
6. **Structures, Unions & Files:** \`struct\`, \`typedef\`, \`union\`, \`fopen\`, \`fread\`, \`fwrite\`.

\`\`\`c
#include <stdio.h>
#include <stdlib.h>

void swap(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}
\`\`\``,
    '',
    'c, c-programming, pointers, syllabus',
    1
  ],
  [
    'JavaScript & Web Dev',
    'Chai aur Code (Hitesh Choudhary)',
    'note',
    '🌐 JavaScript & Web Development Complete Syllabus',
    `# 🌐 JavaScript & Web Development Syllabus

## 1. Frontend & JS Core
1. **HTML5 & CSS3:** Semantic tags, Flexbox, CSS Grid, Responsive Media Queries.
2. **JS Fundamentals:** \`let/const\`, Hoisting, Closures, \`this\`, Prototypes, ES6 Destructuring & Spread.
3. **DOM & Async JS:** \`querySelector\`, Event Delegation, Event Loop, Promises, \`async/await\`, \`fetch()\`.
4. **Backend Basics:** Node.js, Express routing, REST APIs, JSON, JWT Authentication.`,
    '',
    'javascript, webdev, html, css, syllabus',
    0
  ],
  [
    'SQL & Databases',
    'Apna College (Shradha Khapra)',
    'note',
    '🗄️ SQL & DBMS Complete Query Cheat Sheet',
    `# 🗄️ SQL & DBMS Complete Syllabus & Cheat Sheet

## 1. Key SQL Commands
- **DDL:** \`CREATE\`, \`ALTER\`, \`DROP\`, \`TRUNCATE\`
- **DML:** \`SELECT\`, \`INSERT\`, \`UPDATE\`, \`DELETE\`
- **Joins:** \`INNER JOIN\`, \`LEFT JOIN\`, \`RIGHT JOIN\`, \`SELF JOIN\`
- **Aggregation:** \`COUNT()\`, \`SUM()\`, \`AVG()\`, \`GROUP BY\`, \`HAVING\`
- **Normalization:** 1NF, 2NF, 3NF, BCNF & ACID Properties (Atomicity, Consistency, Isolation, Durability).`,
    '',
    'sql, dbms, database, syllabus',
    0
  ],
  [
    'Data Structures & Algorithms',
    'Striver (Raj Vikramaditya)',
    'note',
    '🧠 DSA Complete Roadmap & Complexity Cheat Sheet',
    `# 🧠 Data Structures & Algorithms (DSA) Complete Roadmap

## 1. Topic Order for Placements
1. **Time & Space Complexity:** Big-O, Omega, Theta; \`O(1) < O(log N) < O(N) < O(N log N) < O(N²)\`.
2. **Arrays & Strings:** Kadane's Algo, Two Pointers, Sliding Window, Prefix Sum.
3. **Searching & Sorting:** Binary Search on Answers, Merge Sort, Quick Sort.
4. **Linked List, Stack & Queue:** Slow/Fast pointers, Monotonic Stack, Next Greater Element.
5. **Trees & Graphs:** DFS, BFS, BST, Dijkstra, Topological Sort, Union-Find (DSU).
6. **Dynamic Programming:** Memoization vs Tabulation, Knapsack, LCS, LIS.`,
    '',
    'dsa, algorithms, roadmap, syllabus',
    1
  ]
];

const CODING_LIVE = [
  [
    'Python',
    'CodeWithHarry (Haris Ali Khan)',
    '🐍 Python & AI Automation Live Doubt & Project Session',
    'Live coding walkthrough: Python basics, OOP, file handling, and mini-projects.',
    'https://www.youtube.com/@CodeWithHarry/streams',
    'Every Sat • 8:00 PM',
    'upcoming'
  ],
  [
    'Data Structures & Algorithms',
    'Striver (Raj Vikramaditya)',
    '🧠 DSA Interview Problem Solving (C++ / Java)',
    'Live walkthrough of Arrays, Trees, Graphs, and Dynamic Programming interview questions.',
    'https://www.youtube.com/@takeUforward/streams',
    'Every Sun • 7:00 PM',
    'upcoming'
  ]
];

const CODING_DPP = [
  {
    stream: 'coding',
    subject: 'Python',
    chapter: 'Data Structures & Basics',
    question: 'Which Python data structure is immutable and ordered?',
    options: ['List', 'Dictionary', 'Tuple', 'Set'],
    correct_index: 2,
    explanation: 'A **Tuple** `(1, 2, 3)` is ordered and immutable, whereas Lists, Dictionaries, and Sets are mutable.'
  },
  {
    stream: 'coding',
    subject: 'Python',
    chapter: 'Functions & Comprehensions',
    question: 'What is the output of `[x * 2 for x in range(3)]` in Python?',
    options: ['[0, 2, 4]', '[2, 4, 6]', '[0, 1, 2]', '(0, 2, 4)'],
    correct_index: 0,
    explanation: '`range(3)` yields `0, 1, 2`, so multiplying each by 2 produces `[0, 2, 4]`.'
  },
  {
    stream: 'coding',
    subject: 'Java',
    chapter: 'OOP & Strings',
    question: 'In Java, which keyword is used by a class to implement an interface?',
    options: ['extends', 'implements', 'inherits', 'using'],
    correct_index: 1,
    explanation: 'Java classes use **`implements`** for interfaces and **`extends`** for inheriting another class.'
  },
  {
    stream: 'coding',
    subject: 'Java',
    chapter: 'Collections Framework',
    question: 'Which Java collection stores unique elements and provides O(1) average lookup?',
    options: ['ArrayList', 'LinkedList', 'HashSet', 'TreeMap'],
    correct_index: 2,
    explanation: '**HashSet** uses hashing internally to store unique elements with O(1) average add/contains time.'
  },
  {
    stream: 'coding',
    subject: 'C++',
    chapter: 'STL & Memory',
    question: 'What is the average time complexity of `std::sort()` in C++ STL?',
    options: ['O(N)', 'O(N log N)', 'O(N²)', 'O(log N)'],
    correct_index: 1,
    explanation: '`std::sort()` uses Introsort (Quicksort + Heapsort + Insertion Sort) with **O(N log N)** time complexity.'
  },
  {
    stream: 'coding',
    subject: 'C#',
    chapter: 'LINQ & .NET',
    question: 'Which C# LINQ method is used to filter elements based on a condition?',
    options: ['Select()', 'Where()', 'OrderBy()', 'GroupBy()'],
    correct_index: 1,
    explanation: '**`Where()`** filters a sequence based on a predicate, while `Select()` projects/transforms each element.'
  },
  {
    stream: 'coding',
    subject: 'C Programming',
    chapter: 'Pointers & Memory',
    question: 'Which function in C allocates memory and initializes all bytes to zero?',
    options: ['malloc()', 'calloc()', 'realloc()', 'free()'],
    correct_index: 1,
    explanation: '**`calloc(n, size)`** allocates memory for `n` elements and initializes all bits to zero, unlike `malloc()`.'
  },
  {
    stream: 'coding',
    subject: 'Data Structures & Algorithms',
    chapter: 'Complexity & Searching',
    question: 'What is the worst-case time complexity of Binary Search on a sorted array of N elements?',
    options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
    correct_index: 1,
    explanation: 'Binary Search halves the search space at every step, giving **O(log N)** worst-case time complexity.'
  }
];

module.exports = {
  CODING_SUBJECTS,
  CODING_TEACHERS,
  CODING_VIDEOS,
  CODING_MATERIALS,
  CODING_LIVE,
  CODING_DPP
};
