import type {Language} from '../types';

export type QuizOptionKey = 'A' | 'B' | 'C';

export interface QuizQuestion {
  id: string;
  question: string;
  options: Record<QuizOptionKey, string>;
  correctOption: QuizOptionKey;
  explanation: string;
  focusTag: string;
}

interface RawQuestionSeed {
  question: string;
  correct: string;
  wrong1: string;
  wrong2: string;
  explanation: string;
  focusTag: string;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function finalizeQuestion(seed: RawQuestionSeed, idx: number): QuizQuestion {
  const tagged = shuffleArray([
    {text: seed.correct, isCorrect: true},
    {text: seed.wrong1, isCorrect: false},
    {text: seed.wrong2, isCorrect: false},
  ]);

  const keys: QuizOptionKey[] = ['A', 'B', 'C'];
  const options: Record<QuizOptionKey, string> = {
    A: tagged[0].text,
    B: tagged[1].text,
    C: tagged[2].text,
  };
  const correctIdx = tagged.findIndex((t) => t.isCorrect);
  const correctOption = keys[correctIdx >= 0 ? correctIdx : 0];

  return {
    id: `q_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
    question: seed.question,
    options,
    correctOption,
    explanation: seed.explanation,
    focusTag: seed.focusTag,
  };
}

type TopicDomain =
  | 'html'
  | 'css'
  | 'js'
  | 'react'
  | 'api'
  | 'sql'
  | 'git'
  | 'general';

function detectDomains(title: string): TopicDomain[] {
  const lower = title.toLowerCase();
  const hits: TopicDomain[] = [];
  if (/(html|tag|dom|form|semantic|وسوم|نموذج|هيكلة)/i.test(lower)) hits.push('html');
  if (/(css|flex|grid|style|responsive|media|animation|تنسيق|تصميم|تجاوب)/i.test(lower))
    hits.push('css');
  if (/(js|javascript|async|promise|fetch|array|loop|function|event|جافاسكريبت|دوال|مصفوفة)/i.test(lower))
    hits.push('js');
  if (/(react|hook|state|component|jsx|tsx|props|رياكت|مكون)/i.test(lower)) hits.push('react');
  if (/(api|rest|http|json|server|endpoint|backend|خادم|واجهة برمجية)/i.test(lower))
    hits.push('api');
  if (/(sql|database|db|query|table|supabase|postgres|قاعدة بيانات|استعلام|جدول)/i.test(lower))
    hits.push('sql');
  if (/(git|github|commit|branch|merge|جيت|فرع)/i.test(lower)) hits.push('git');

  if (hits.length === 0) hits.push('general');
  return hits;
}

function getDomainBank(domain: TopicDomain, lang: Language): RawQuestionSeed[] {
  if (lang === 'en') {
    const banks: Record<TopicDomain, RawQuestionSeed[]> = {
      html: [
        {
          focusTag: 'Semantics',
          question: 'Which HTML5 element best represents self-contained content such as a lesson card or blog post?',
          correct: '<article> because it marks an independent, self-contained unit of content.',
          wrong1: '<span> because it creates a generic inline layout container.',
          wrong2: '<br> because it structures document sections semantically.',
          explanation: '<article> communicates independent, reusable content to browsers and screen readers.',
        },
        {
          focusTag: 'Accessibility',
          question: 'Why should an <img> element always include a meaningful alt attribute?',
          correct: 'It describes the image to screen readers and displays fallback text if loading fails.',
          wrong1: 'It forces the browser to compress the image file automatically.',
          wrong2: 'It converts bitmap graphics into scalable vector SVG nodes.',
          explanation: 'The alt attribute is essential for accessibility (WCAG) and resilient broken-image fallback.',
        },
        {
          focusTag: 'Forms',
          question: 'How do you correctly bind a <label> to an <input> element for click focus and accessibility?',
          correct: 'Match the label "for" attribute to the input "id" attribute.',
          wrong1: 'Place the same CSS class name on both elements.',
          wrong2: 'Use identical placeholder attributes on both elements.',
          explanation: 'Matching for="..." with id="..." links the label and input natively in the accessibility tree.',
        },
        {
          focusTag: 'Structure',
          question: 'What is the proper role of the <main> landmark element on a web page?',
          correct: 'Wrapping the dominant, unique primary content of the document body.',
          wrong1: 'Containing global navigation links repeated on every page.',
          wrong2: 'Holding external CSS stylesheet imports inside <head>.',
          explanation: 'Each page should have one visible <main> landmark for the core document content.',
        },
        {
          focusTag: 'Pitfalls',
          question: 'Which attribute prevents a form button from accidentally submitting the form?',
          correct: 'type="button" instead of the default type="submit".',
          wrong1: 'disabled="false" on the button tag.',
          wrong2: 'action="none" directly on the button element.',
          explanation: 'Inside a <form>, a <button> defaults to type="submit" unless type="button" is specified.',
        },
        {
          focusTag: 'Inputs',
          question: 'Which HTML attribute enforces client-side validation before submitting a non-empty field?',
          correct: 'required',
          wrong1: 'readonly',
          wrong2: 'tabindex',
          explanation: 'The required attribute blocks form submission when the control value is empty.',
        },
      ],
      css: [
        {
          focusTag: 'Flexbox',
          question: 'Which Flexbox property aligns items along the cross axis (perpendicular to flex-direction)?',
          correct: 'align-items',
          wrong1: 'justify-content',
          wrong2: 'flex-wrap',
          explanation: 'justify-content controls the main axis, whereas align-items aligns children on the cross axis.',
        },
        {
          focusTag: 'Box Model',
          question: 'What does setting box-sizing: border-box change about an element width?',
          correct: 'Padding and border are included inside the declared width and height.',
          wrong1: 'Margins are automatically removed from the outer element box.',
          wrong2: 'The element switches from block layout to inline positioning.',
          explanation: 'border-box prevents padding and borders from unexpectedly expanding the element size.',
        },
        {
          focusTag: 'Grid',
          question: 'In CSS Grid, what does grid-template-columns: repeat(3, minmax(0, 1fr)) prevent?',
          correct: 'Long unbreakable content from forcing a grid track wider than one-third.',
          wrong1: 'Rows from wrapping onto additional vertical lines.',
          wrong2: 'Media queries from overriding desktop column counts.',
          explanation: 'minmax(0, 1fr) allows tracks to shrink cleanly to zero minimum width instead of overflowing.',
        },
        {
          focusTag: 'Responsive',
          question: 'Which unit scales proportionally to the root <html> font size for accessible typography?',
          correct: 'rem',
          wrong1: 'px',
          wrong2: 'vh',
          explanation: 'rem (root em) respects user browser font-size preferences consistently across nested elements.',
        },
        {
          focusTag: 'Stacking',
          question: 'Why might z-index fail to raise an element above a sibling?',
          correct: 'The element has position: static or sits inside a lower stacking context.',
          wrong1: 'The element uses display: flex instead of display: block.',
          wrong2: 'The z-index value is an odd number rather than even.',
          explanation: 'z-index only applies to positioned elements or flex/grid children and is bounded by its stacking context.',
        },
        {
          focusTag: 'Performance',
          question: 'Which CSS properties animate smoothly on the GPU compositor without triggering layout reflow?',
          correct: 'transform and opacity',
          wrong1: 'width and margin-top',
          wrong2: 'top, left, and padding',
          explanation: 'transform and opacity avoid expensive layout recalculation and repaint phases.',
        },
      ],
      js: [
        {
          focusTag: 'Declarations',
          question: 'What is the key difference between const and let in modern JavaScript?',
          correct: 'const forbids reassigning the variable binding, while let allows reassignment.',
          wrong1: 'const makes nested object properties deeply immutable automatically.',
          wrong2: 'let has function scope whereas const has global scope.',
          explanation: 'const locks the reference binding; object properties inside it can still mutate unless frozen.',
        },
        {
          focusTag: 'Async',
          question: 'What happens if you omit await before an async function call returning a Promise?',
          correct: 'You receive a pending Promise object instead of the resolved value.',
          wrong1: 'JavaScript throws a SyntaxError during compilation.',
          wrong2: 'The browser blocks the UI thread until the request finishes.',
          explanation: 'Async functions always return a Promise; await unwraps the fulfilled value inside async blocks.',
        },
        {
          focusTag: 'Arrays',
          question: 'Which array method returns a brand-new array containing only elements passing a test?',
          correct: 'Array.prototype.filter()',
          wrong1: 'Array.prototype.forEach()',
          wrong2: 'Array.prototype.splice()',
          explanation: 'filter() creates a new array without mutating the original array, unlike splice().',
        },
        {
          focusTag: 'Equality',
          question: 'Why is strict equality (===) preferred over loose equality (==) in JavaScript?',
          correct: '=== checks both value and type without implicit type coercion surprises.',
          wrong1: '=== performs deep recursive comparison on objects and arrays.',
          wrong2: '== only works on numeric values and fails on strings.',
          explanation: 'Loose equality (==) coerces types (e.g. 0 == "" is true), which often introduces subtle bugs.',
        },
        {
          focusTag: 'DOM Events',
          question: 'What does event.preventDefault() accomplish inside a form submit listener?',
          correct: 'It stops the browser default page reload while letting custom JS logic run.',
          wrong1: 'It destroys all event listeners attached to child elements.',
          wrong2: 'It immediately closes the current browser tab.',
          explanation: 'preventDefault() cancels the native browser action (such as form navigation) cleanly.',
        },
        {
          focusTag: 'Error Handling',
          question: 'How do you catch errors thrown by an awaited fetch() or JSON parse operation?',
          correct: 'Wrap the await statements in a try { ... } catch (err) { ... } block.',
          wrong1: 'Place a global switch statement right after the await line.',
          wrong2: 'Use let instead of const for the response variable.',
          explanation: 'Rejected promises awaited inside try/catch jump directly to the catch block.',
        },
      ],
      react: [
        {
          focusTag: 'State',
          question: 'Why must React state updates replace arrays or objects immutably instead of mutating them directly?',
          correct: 'React compares object references (Object.is) to detect changes and trigger re-renders.',
          wrong1: 'JavaScript prevents pushing items into arrays declared inside components.',
          wrong2: 'Mutating state deletes all CSS classes applied to the JSX tree.',
          explanation: 'Returning a new reference lets React accurately detect state updates and keep UI in sync.',
        },
        {
          focusTag: 'Keys',
          question: 'Why should list items in React use stable unique IDs for the key prop instead of array index?',
          correct: 'Stable keys preserve component state and DOM identity when items reorder or get deleted.',
          wrong1: 'Numeric array indexes cause JSX syntax errors in TypeScript.',
          wrong2: 'React only allows string keys that begin with a letter.',
          explanation: 'Index keys break item state mapping whenever list order changes or items are inserted.',
        },
        {
          focusTag: 'Effects',
          question: 'What is the purpose of returning a cleanup function from useEffect?',
          correct: 'Canceling timers, subscriptions, or event listeners before re-running or unmounting.',
          wrong1: 'Persisting component state to localStorage automatically.',
          wrong2: 'Forcing the parent component to unmount immediately.',
          explanation: 'Effect cleanup prevents memory leaks and stale callbacks across component lifecycles.',
        },
        {
          focusTag: 'Hooks',
          question: 'Which rule applies to calling React Hooks such as useState and useEffect?',
          correct: 'Call hooks only at the top level of React functions, never inside loops or conditions.',
          wrong1: 'Call hooks inside async event callbacks whenever needed.',
          wrong2: 'Each component can use at most two useState hooks.',
          explanation: 'React relies on consistent hook call order on every render to match state slots.',
        },
      ],
      api: [
        {
          focusTag: 'HTTP Methods',
          question: 'Which HTTP status code range indicates a client-side request error (e.g., 400, 401, 404)?',
          correct: '4xx status codes',
          wrong1: '2xx status codes',
          wrong2: '3xx status codes',
          explanation: '2xx means success, 3xx means redirection, 4xx client errors, and 5xx server errors.',
        },
        {
          focusTag: 'Fetch Pitfall',
          question: 'Why should you check response.ok after calling fetch(url)?',
          correct: 'fetch() only rejects on network failures, not on HTTP 404 or 500 error responses.',
          wrong1: 'response.ok automatically parses the JSON body into an object.',
          wrong2: 'fetch() throws an error unless response.ok is read twice.',
          explanation: 'HTTP error statuses resolve the fetch promise normally, so checking response.ok is essential.',
        },
        {
          focusTag: 'Payloads',
          question: 'Which header informs an API server that a POST request body contains JSON data?',
          correct: 'Content-Type: application/json',
          wrong1: 'Cache-Control: no-store',
          wrong2: 'Accept-Language: en-US',
          explanation: 'Content-Type: application/json tells the server middleware to parse the body as JSON.',
        },
      ],
      sql: [
        {
          focusTag: 'Queries',
          question: 'Which SQL clause filters rows before grouping or sorting results?',
          correct: 'WHERE',
          wrong1: 'ORDER BY',
          wrong2: 'LIMIT',
          explanation: 'WHERE filters table rows, ORDER BY sorts the result, and LIMIT caps row count.',
        },
        {
          focusTag: 'Security',
          question: 'What is the safest way to pass user input into a SQL query?',
          correct: 'Use parameterized queries / prepared statements.',
          wrong1: 'Concatenate the input string directly inside backticks.',
          wrong2: 'Convert all SQL keywords in the input to lowercase.',
          explanation: 'Parameterized queries separate SQL code from user data, preventing SQL injection.',
        },
      ],
      git: [
        {
          focusTag: 'Workflow',
          question: 'Which command stages modified files before creating a Git commit?',
          correct: 'git add',
          wrong1: 'git push',
          wrong2: 'git status',
          explanation: 'git add moves changes to the staging area so git commit records them in history.',
        },
        {
          focusTag: 'Branches',
          question: 'Why do developers create a feature branch before making large changes?',
          correct: 'To isolate work safely without breaking the stable main branch.',
          wrong1: 'Because Git forbids commits on the main branch.',
          wrong2: 'To automatically compress image assets in the repository.',
          explanation: 'Branching enables clean parallel work, code review, and safe rollbacks.',
        },
      ],
      general: [],
    };
    return banks[domain];
  }

  if (lang === 'fr') {
    const banks: Record<TopicDomain, RawQuestionSeed[]> = {
      html: [
        {
          focusTag: 'Sémantique',
          question: 'Quelle balise HTML5 représente le mieux un contenu autonome comme une carte de leçon ou un article ?',
          correct: '<article>, car elle décrit une unité de contenu indépendante et autonome.',
          wrong1: '<span>, car elle crée un conteneur en ligne générique.',
          wrong2: '<br>, car elle structure sémantiquement les sections.',
          explanation: '<article> indique aux navigateurs et lecteurs d’écran un bloc autonome et réutilisable.',
        },
        {
          focusTag: 'Accessibilité',
          question: 'Pourquoi faut-il toujours ajouter un attribut alt pertinent sur une balise <img> ?',
          correct: 'Il décrit l’image aux lecteurs d’écran et sert de texte de secours si le chargement échoue.',
          wrong1: 'Il compresse automatiquement la taille du fichier image.',
          wrong2: 'Il transforme l’image bitmap en graphique vectoriel SVG.',
          explanation: 'L’attribut alt est indispensable pour l’accessibilité et la résilience visuelle.',
        },
        {
          focusTag: 'Formulaires',
          question: 'Comment associer correctement une balise <label> à un champ <input> ?',
          correct: 'Donner à l’attribut "for" du label la même valeur que l’attribut "id" du champ.',
          wrong1: 'Appliquer la même classe CSS aux deux balises.',
          wrong2: 'Utiliser exactement le même texte dans placeholder.',
          explanation: 'La correspondance for / id relie nativement le libellé et le champ pour le clic et l’accessibilité.',
        },
        {
          focusTag: 'Pièges',
          question: 'Quel attribut empêche un bouton dans un <form> de soumettre le formulaire par défaut ?',
          correct: 'type="button" au lieu de la valeur par défaut type="submit".',
          wrong1: 'action="none" sur le bouton.',
          wrong2: 'readonly="true" sur le bouton.',
          explanation: 'Dans un formulaire, un <button> sans attribut type agit par défaut comme submit.',
        },
      ],
      css: [
        {
          focusTag: 'Flexbox',
          question: 'Quelle propriété Flexbox aligne les éléments sur l’axe secondaire (croisé) ?',
          correct: 'align-items',
          wrong1: 'justify-content',
          wrong2: 'flex-wrap',
          explanation: 'justify-content gère l’axe principal et align-items aligne sur l’axe secondaire.',
        },
        {
          focusTag: 'Box Model',
          question: 'Quel est l’effet de box-sizing: border-box sur la largeur d’un élément ?',
          correct: 'Le padding et la bordure sont inclus à l’intérieur de la largeur déclarée.',
          wrong1: 'Les marges externes sont supprimées automatiquement.',
          wrong2: 'L’élément passe en affichage inline.',
          explanation: 'border-box évite que les bordures et marges internes n’agrandissent la boîte.',
        },
        {
          focusTag: 'Performance',
          question: 'Quelles propriétés CSS s’animent fluidement sur le GPU sans recalculer la mise en page ?',
          correct: 'transform et opacity',
          wrong1: 'width et margin-left',
          wrong2: 'top et padding',
          explanation: 'transform et opacity sont gérés par le compositeur GPU sans provoquer de reflow.',
        },
      ],
      js: [
        {
          focusTag: 'Variables',
          question: 'Quelle est la principale différence entre const et let en JavaScript moderne ?',
          correct: 'const interdit la réaffectation de la référence, alors que let l’autorise.',
          wrong1: 'const rend tous les objets imbriqués immuables en profondeur.',
          wrong2: 'let possède une portée globale et const une portée locale.',
          explanation: 'const verrouille la liaison de la variable, pas nécessairement les propriétés internes d’un objet.',
        },
        {
          focusTag: 'Asynchrone',
          question: 'Que reçoit-on si l’on oublie await devant une fonction async retournant une Promise ?',
          correct: 'Un objet Promise en attente au lieu de la valeur résolue.',
          wrong1: 'Une erreur de syntaxe immédiate.',
          wrong2: 'Un blocage complet du fil principal du navigateur.',
          explanation: 'Toute fonction async renvoie une Promise qu’il faut résoudre avec await ou .then().',
        },
        {
          focusTag: 'Tableaux',
          question: 'Quelle méthode de tableau crée un nouveau tableau filtré sans modifier l’original ?',
          correct: 'Array.prototype.filter()',
          wrong1: 'Array.prototype.splice()',
          wrong2: 'Array.prototype.forEach()',
          explanation: 'filter() renvoie une nouvelle copie filtrée alors que splice() modifie le tableau initial.',
        },
      ],
      react: [
        {
          focusTag: 'État (State)',
          question: 'Pourquoi faut-il mettre à jour un état objet/tableau en créant une nouvelle référence ?',
          correct: 'React compare les références mémoire pour détecter les changements et déclencher le rendu.',
          wrong1: 'JavaScript bloque toute modification des tableaux dans le navigateur.',
          wrong2: 'Muter un objet supprime les styles Tailwind appliqués.',
          explanation: 'Sans nouvelle référence, React ne détecte pas que l’état a changé.',
        },
      ],
      api: [
        {
          focusTag: 'Fetch',
          question: 'Pourquoi vérifier response.ok après un appel fetch(url) ?',
          correct: 'fetch() ne rejette la promesse qu’en cas d’erreur réseau, pas sur un code HTTP 404 ou 500.',
          wrong1: 'response.ok décode automatiquement le corps JSON.',
          wrong2: 'fetch() bloque si response.ok n’est pas lu.',
          explanation: 'Une réponse HTTP 404 ou 500 reste une promesse résolue avec response.ok === false.',
        },
      ],
      sql: [
        {
          focusTag: 'Sécurité',
          question: 'Quelle méthode protège efficacement une requête SQL contre les injections ?',
          correct: 'Utiliser des requêtes paramétrées (prepared statements).',
          wrong1: 'Concaténer directement les chaînes utilisateur dans la requête.',
          wrong2: 'Convertir tous les noms de colonnes en majuscules.',
          explanation: 'Les requêtes paramétrées séparent strictement la syntaxe SQL des données utilisateur.',
        },
      ],
      git: [
        {
          focusTag: 'Workflow',
          question: 'Quelle commande prépare les fichiers modifiés avant un commit Git ?',
          correct: 'git add',
          wrong1: 'git push',
          wrong2: 'git branch',
          explanation: 'git add place les modifications dans l’index (staging area) pour le prochain commit.',
        },
      ],
      general: [],
    };
    return banks[domain];
  }

  // Arabic banks (default)
  const banks: Record<TopicDomain, RawQuestionSeed[]> = {
    html: [
      {
        focusTag: 'الدلالات HTML5',
        question: 'ما هي أفضل علامة HTML5 لتمثيل محتوى مستقل بذاته مثل بطاقة درس أو مقال؟',
        correct: '<article> لأنها تمثل وحدة محتوى مستقلة وقابلة لإعادة الاستخدام.',
        wrong1: '<span> لأنها عنصر سطري عام بدون دلالة هيكلية.',
        wrong2: '<br> لأنها تنشئ فاصلاً دلالياً بين أقسام الصفحة.',
        explanation: 'تساعد <article> المتصفحات وقارئات الشاشة على تمييز المحتوى المستقل بوضوح.',
      },
      {
        focusTag: 'إمكانية الوصول',
        question: 'لماذا يجب دائماً إضافة السمة alt ذات المعنى إلى عنصر الصورة <img>؟',
        correct: 'تصف الصورة لقارئات الشاشة وتظهر كنص بديل عند تعذر تحميل الصورة.',
        wrong1: 'تقوم بضغط حجم ملف الصورة تلقائياً في المتصفح.',
        wrong2: 'تحوّل الصورة النقطية إلى رسم متجهي SVG.',
        explanation: 'السمة alt ضرورية لسهولة الوصول (Accessibility) وتوفير بديل نصي واضح.',
      },
      {
        focusTag: 'النماذج Forms',
        question: 'كيف نربط عنصر التسمية <label> بحقل الإدخال <input> بشكل سليم؟',
        correct: 'مطابقة قيمة السمة for في label مع السمة id في حقل الإدخال.',
        wrong1: 'إعطاء العنصرين نفس اسم الفئة class في CSS.',
        wrong2: 'وضع نفس النص داخل السمة placeholder للعنصرين.',
        explanation: 'ربط for مع id يفعّل التركيز التلقائي عند النقر على التسمية ويدعم قارئات الشاشة.',
      },
      {
        focusTag: 'أخطاء شائعة',
        question: 'ما السمة التي تمنع زر داخل <form> من إرسال النموذج وإعادة تحميل الصفحة تلقائياً؟',
        correct: 'تحديد type="button" بدلاً من القيمة الافتراضية type="submit".',
        wrong1: 'كتابة action="none" داخل وسم الزر.',
        wrong2: 'استخدام السمة disabled="false" على الزر.',
        explanation: 'أي وسم <button> داخل نموذج يكون نوعه الافتراضي submit ما لم نحدد type="button".',
      },
      {
        focusTag: 'البنية الرئيسية',
        question: 'ما الوظيفة الدلالية الصحيحة لعنصر <main> في صفحة الويب؟',
        correct: 'احتواء المحتوى الأساسي الفريد للصفحة لتمييزه عن الشريط الجانبي والتذييل.',
        wrong1: 'تجميع روابط التنقل المكررة في أعلى كل صفحة.',
        wrong2: 'استيراد ملفات التنسيق CSS داخل رأس الصفحة.',
        explanation: 'يُستخدم <main> مرة واحدة لتحديد المحتوى الجوهري الذي جاء المستخدم لقراءته.',
      },
    ],
    css: [
      {
        focusTag: 'Flexbox',
        question: 'أي خاصية في Flexbox تتحكم في محاذاة العناصر على المحور المتقاطع (Cross Axis)؟',
        correct: 'align-items',
        wrong1: 'justify-content',
        wrong2: 'flex-wrap',
        explanation: 'تتحكم justify-content بالمحور الرئيسي، بينما تضبط align-items المحور العمودي عليه.',
      },
      {
        focusTag: 'نموذج الصندوق',
        question: 'ماذا يتغير عند تطبيق الخاصية box-sizing: border-box على عنصر CSS؟',
        correct: 'يُحتسب الحشو الداخلي padding والحدود border ضمن العرض والارتفاع المحددين.',
        wrong1: 'تُحذف الهوامش الخارجية margin تلقائياً من العنصر.',
        wrong2: 'يتحول العنصر من display: block إلى display: inline.',
        explanation: 'تمنع border-box تمدد أبعاد العنصر بشكل مفاجئ عند إضافة حدود أو حشو داخلي.',
      },
      {
        focusTag: 'Grid التجاوبي',
        question: 'في CSS Grid، لماذا نستخدم repeat(3, minmax(0, 1fr)) بدلاً من repeat(3, 1fr)؟',
        correct: 'لمنع النصوص الطويلة أو الكود من توسيع العمود وتجاوز ثلث العرض.',
        wrong1: 'لإجبار الصفوف على التكرار عمودياً دون توقف.',
        wrong2: 'لإلغاء الحاجة إلى استخدام الفجوات gap بين البطاقات.',
        explanation: 'يسمح minmax(0, 1fr) بتقليص العمود حتى الصفر قبل حدوث فيضان أفقي.',
      },
      {
        focusTag: 'الأداء والحركة',
        question: 'أي خصائص CSS تتحرك بسلاسة عبر بطاقة الرسوميات GPU دون إعادة حساب التخطيط (Reflow)؟',
        correct: 'transform و opacity',
        wrong1: 'width و margin-top',
        wrong2: 'top و left و padding',
        explanation: 'تعتمد transform و opacity على طبقة التركيب مباشرة مما يضمن 60 إطاراً في الثانية.',
      },
      {
        focusTag: 'الطبقات z-index',
        question: 'ما السبب الأكثر شيوعاً لعدم عمل الخاصية z-index على عنصر ما؟',
        correct: 'بقاء العنصر على الوضع الافتراضي position: static أو وجوده داخل سياق تكديس أقل.',
        wrong1: 'استخدام وحدة px بدلاً من rem مع z-index.',
        wrong2: 'تطبيق لون خلفية شفاف rgba على العنصر.',
        explanation: 'تعمل z-index فقط مع العناصر الموضعة (relative/absolute/fixed/sticky) أو أبناء flex/grid.',
      },
    ],
    js: [
      {
        focusTag: 'المتغيرات',
        question: 'ما الفرق الجوهري بين const و let في لغة JavaScript الحديثة؟',
        correct: 'تمنع const إعادة إسناد المتغير لقيمة أخرى، بينما يسمح let بإعادة الإسناد.',
        wrong1: 'تجعل const خصائص الكائنات المتداخلة غير قابلة للتعديل نهائياً.',
        wrong2: 'يمتلك let نطاقاً عاماً بينما const يمتلك نطاق دالة فقط.',
        explanation: 'تحمي const مرجع المتغير من إعادة التعيين، لكن خصائص الكائن بداخله تبقى قابلة للتعديل ما لم يُجمّد.',
      },
      {
        focusTag: 'البرمجة غير المتزامنة',
        question: 'ماذا يحدث إذا نسيت كتابة await قبل استدعاء دالة async؟',
        correct: 'يعيد الاستدعاء كائن Promise قيد الانتظار بدلاً من النتيجة النهائية.',
        wrong1: 'يتوقف المتصفح تماماً عن الاستجابة حتى يكتمل الطلب.',
        wrong2: 'يظهر خطأ SyntaxError قبل بدء تشغيل السكربت.',
        explanation: 'أي دالة async تُرجع Promise دائماً، ونحتاج await لاستخراج القيمة المحلولة.',
      },
      {
        focusTag: 'المصفوفات',
        question: 'أي دالة مصفوفة تُرجع مصفوفة جديدة تحتوي فقط على العناصر التي تحقق شرطاً معيناً دون تعديل الأصل؟',
        correct: 'Array.prototype.filter()',
        wrong1: 'Array.prototype.splice()',
        wrong2: 'Array.prototype.forEach()',
        explanation: 'تُنشئ filter() مصفوفة جديدة نظيفة بينما تعدّل splice() المصفوفة الأصلية مباشرة.',
      },
      {
        focusTag: 'المقارنة الدقيقة',
        question: 'لماذا يُنصح باستخدام === بدلاً من == عند مقارنة القيم في JavaScript؟',
        correct: 'لأن === تقارن القيمة والنوع معاً دون تحويل ضمني مفاجئ للأنواع.',
        wrong1: 'لأن === تقارن محتوى الكائنات والمصفوفات بعمق تلقائياً.',
        wrong2: 'لأن == تعمل مع الأرقام فقط وتفشل مع النصوص.',
        explanation: 'المعامل == يحوّل الأنواع تلقائياً (مثل 0 == "" يعطي true) مما يسبب أخطاء خفية.',
      },
      {
        focusTag: 'أحداث DOM',
        question: 'ما وظيفة event.preventDefault() داخل مستمع إرسال النموذج (submit)؟',
        correct: 'إيقاف السلوك الافتراضي للمتصفح (مثل إعادة تحميل الصفحة) مع استمرار تنفيذ كود JS.',
        wrong1: 'حذف جميع مستمعي الأحداث من العناصر الأبناء.',
        wrong2: 'إغلاق نافذة المتصفح الحالية فوراً.',
        explanation: 'تمنع preventDefault() تحديث الصفحة وتتيح إرسال البيانات عبر fetch بسلاسة.',
      },
      {
        focusTag: 'معالجة الأخطاء',
        question: 'ما الطريقة القياسية لالتقاط أخطاء الشبكة أو JSON عند استخدام async / await؟',
        correct: 'إحاطة تعليمات await داخل كتلة try { ... } catch (err) { ... }.',
        wrong1: 'كتابة جملة switch مباشرة أسفل سطر fetch().',
        wrong2: 'تغيير نوع المتغير من const إلى var.',
        explanation: 'عند رفض أي Promise مسبوق بـ await ينتقل التنفيذ فوراً إلى كتلة catch.',
      },
    ],
    react: [
      {
        focusTag: 'إدارة الحالة',
        question: 'لماذا يجب تحديث المصفوفات والكائنات في state بإنشاء نسخة جديدة بدلاً من تعديلها مباشرة؟',
        correct: 'لأن React يقارن مرجع الكائن لاكتشاف التغيير وتشغيل إعادة التصيير (Re-render).',
        wrong1: 'لأن JavaScript يمنع استخدام push على المصفوفات داخل المكونات.',
        wrong2: 'لأن التعديل المباشر يمسح تنسيقات CSS من العنصر.',
        explanation: 'إنشاء مرجع جديد (مثل [...items, newItem]) يخبر React بتغيّر الحالة بدقة.',
      },
      {
        focusTag: 'المفاتيح Keys',
        question: 'لماذا نفضل استخدام معرّف فريد وثابت (id) لخاصية key بدلاً من رقم الفهرس index؟',
        correct: 'للحفاظ على هوية كل عنصر وحالته الداخلية عند إعادة الترتيب أو الحذف.',
        wrong1: 'لأن الأرقام في key تسبب خطأ ترجمة في JSX.',
        wrong2: 'لأن React تقبل نصوصاً تبدأ بحرف إنجليزي فقط.',
        explanation: 'استخدام index عند تعديل ترتيب القائمة يربك React في ربط الحالة بالعنصر الصحيح.',
      },
      {
        focusTag: 'دورة الحياة useEffect',
        question: 'ما الفائدة من إرجاع دالة تنظيف (cleanup function) من داخل useEffect؟',
        correct: 'إلغاء المؤقتات أو مستمعي الأحداث أو الاشتراكات قبل إعادة التشغيل أو إزالة المكون.',
        wrong1: 'حفظ الحالة تلقائياً في localStorage عند كل تحديث.',
        wrong2: 'إجبار الأب على إعادة تحميل الصفحة كاملة.',
        explanation: 'دالة التنظيف تمنع تسرب الذاكرة (Memory Leaks) وتراكم المستمعات.',
      },
    ],
    api: [
      {
        focusTag: 'طلبات Fetch',
        question: 'لماذا يجب فحص response.ok بعد استدعاء fetch(url)؟',
        correct: 'لأن fetch() لا يرفض الوعد عند أكواد الخطأ مثل 404 أو 500 بل يرفض عند انقطاع الشبكة فقط.',
        wrong1: 'لأن response.ok يحوّل النص إلى كائن JSON تلقائياً.',
        wrong2: 'لأن المتصفح يلغي الطلب إذا لم نقرأ response.ok.',
        explanation: 'فحص !response.ok ضروري لاكتشاف أخطاء الخادم والبيانات ومعالجتها بوضوح.',
      },
      {
        focusTag: 'أكواد HTTP',
        question: 'إلى ماذا تشير أكواد الحالة HTTP التي تبدأ بالرقم 4xx (مثل 400، 401، 404)؟',
        correct: 'أخطاء ناتجة عن طلب العميل (بيانات ناقصة، عدم تصريح، أو مسار غير موجود).',
        wrong1: 'نجاح كامل للطلب واستلام البيانات.',
        wrong2: 'إعادة توجيه مؤقتة إلى رابط خارجي.',
        explanation: 'تشير 2xx للنجاح، 3xx للتوجيه، 4xx لأخطاء العميل، و5xx لأخطاء الخادم.',
      },
      {
        focusTag: 'ترويسات JSON',
        question: 'ما الترويسة اللازمة لإخبار الخادم أن جسم طلب POST يحتوي على بيانات JSON؟',
        correct: 'Content-Type: application/json',
        wrong1: 'Cache-Control: no-cache',
        wrong2: 'Accept-Encoding: gzip',
        explanation: 'تخبر ترويسة Content-Type الخادم بكيفية تحليل البيانات الواردة في الطلب.',
      },
    ],
    sql: [
      {
        focusTag: 'الاستعلامات',
        question: 'أي جملة في SQL تُستخدم لتصفية الصفوف قبل التجميع أو الترتيب؟',
        correct: 'WHERE',
        wrong1: 'ORDER BY',
        wrong2: 'LIMIT',
        explanation: 'تُصفّي WHERE الصفوف وفق شرط محدد، بينما ترتّب ORDER BY وتحدد LIMIT العدد.',
      },
      {
        focusTag: 'أمان البيانات',
        question: 'ما الطريقة الآمنة لتمرير مدخلات المستخدم داخل استعلام SQL؟',
        correct: 'استخدام الاستعلامات المعلمية (Parameterized Queries) لمنع حقن SQL.',
        wrong1: 'دمج نص المستخدم مباشرة داخل سلسلة الاستعلام النصية.',
        wrong2: 'تحويل جميع حروف المدخلات إلى أحرف كبيرة.',
        explanation: 'الاستعلامات المعلمية تفصل كود SQL عن قيم المستخدم وتمنع ثغرات الحقن.',
      },
    ],
    git: [
      {
        focusTag: 'سير العمل',
        question: 'ما الأمر الذي يضيف الملفات المعدلة إلى منطقة التجهيز (Staging) قبل الحفظ بـ commit؟',
        correct: 'git add',
        wrong1: 'git push',
        wrong2: 'git log',
        explanation: 'يجهز git add التعديلات لتضمينها في لقطة git commit التالية.',
      },
      {
        focusTag: 'الفروع Branches',
        question: 'لماذا ينشئ المطورون فرعاً جديداً (Branch) عند العمل على ميزة جديدة؟',
        correct: 'لعزل التعديلات وتجربتها بأمان دون التأثير على استقرار الفرع الرئيسي main.',
        wrong1: 'لأن Git يمنع الحفظ على الفرع الرئيسي نهائياً.',
        wrong2: 'لتقليل حجم ملفات المشروع على القرص الصلب.',
        explanation: 'تسمح الفروع بالتطوير المتوازي ومراجعة الكود ودمجه بسلاسة.',
      },
    ],
    general: [],
  };

  return banks[domain];
}

function buildAdaptiveTopicSeeds(lessonTitle: string, lang: Language, batchIndex: number): RawQuestionSeed[] {
  const cleanTitle = lessonTitle.trim() || 'الدرس';
  const variant = batchIndex % 3;

  if (lang === 'en') {
    return [
      {
        focusTag: 'Core Concept',
        question: `What is the primary goal when applying "${cleanTitle}" in a real project?`,
        correct: `Understanding the core mechanism of ${cleanTitle} to build maintainable, predictable behavior.`,
        wrong1: `Copying isolated snippets from ${cleanTitle} without checking inputs or edge cases.`,
        wrong2: `Skipping structure and validation because ${cleanTitle} works automatically in every scenario.`,
        explanation: `Mastering the underlying mechanism of "${cleanTitle}" prevents fragile guesswork in production.`,
      },
      {
        focusTag: 'Practical Application',
        question: `When implementing "${cleanTitle}" step by step, what should you verify first?`,
        correct: `Check the input assumptions, structure, and expected output format before adding complexity.`,
        wrong1: `Add heavy visual animations before verifying that the core logic works.`,
        wrong2: `Duplicate logic across multiple files so each button runs its own copy.`,
        explanation: `Validating inputs and outputs first keeps "${cleanTitle}" implementations clean and easy to debug.`,
      },
      {
        focusTag: 'Common Pitfall',
        question: `Which mistake most frequently breaks an implementation of "${cleanTitle}"?`,
        correct: `Ignoring edge cases (empty inputs, async timing, or mismatched types) during testing.`,
        wrong1: `Giving variables descriptive names and organizing helpers cleanly.`,
        wrong2: `Testing the feature on both narrow mobile screens and wide desktop viewports.`,
        explanation: `Edge cases and mismatched states are the top source of bugs when working with "${cleanTitle}".`,
      },
      {
        focusTag: 'Debugging',
        question:
          variant === 0
            ? `If "${cleanTitle}" produces an unexpected result, what is the fastest diagnostic step?`
            : `How should you isolate a bug when "${cleanTitle}" behaves differently than expected?`,
        correct: `Inspect the actual data/state at each step and compare it with the expected contract.`,
        wrong1: `Randomly delete unrelated files until the error message disappears.`,
        wrong2: `Hide error messages in a blank catch block so users cannot notice failures.`,
        explanation: `Tracing actual state and error details step-by-step reveals the root cause immediately.`,
      },
      {
        focusTag: 'Best Practice',
        question:
          variant === 1
            ? `Which engineering practice makes "${cleanTitle}" easiest for teammates to read and extend?`
            : `What separates a production-ready "${cleanTitle}" solution from a quick draft?`,
        correct: `Clear separation of responsibilities, explicit error states, and clean modular structure.`,
        wrong1: `Hardcoding magic values directly inside deeply nested anonymous blocks.`,
        wrong2: `Avoiding comments, types, and reusable helper functions completely.`,
        explanation: `Modular separation and explicit handling of loading/error states ensure long-term reliability.`,
      },
      {
        focusTag: 'Scenario Check',
        question: `Suppose a student wants to verify mastery of "${cleanTitle}" before an exam. What works best?`,
        correct: `Build a small working example from scratch and deliberately test normal and boundary cases.`,
        wrong1: `Memorize a single example line by line without running or modifying it.`,
        wrong2: `Rely solely on the title summary without practicing any implementation.`,
        explanation: `Hands-on building and testing boundary cases turns theory in "${cleanTitle}" into practical skill.`,
      },
    ];
  }

  if (lang === 'fr') {
    return [
      {
        focusTag: 'Concept clé',
        question: `Quel est l’objectif principal lors de l’application de « ${cleanTitle} » dans un projet ?`,
        correct: `Comprendre le mécanisme fondamental de ${cleanTitle} pour obtenir un comportement fiable et maintenable.`,
        wrong1: `Copier du code lié à ${cleanTitle} sans vérifier les données d’entrée ni les cas limites.`,
        wrong2: `Ignorer la structure car ${cleanTitle} résout tout automatiquement sans configuration.`,
        explanation: `Comprendre la logique interne de « ${cleanTitle} » évite les erreurs fragiles en pratique.`,
      },
      {
        focusTag: 'Mise en pratique',
        question: `Avant d’étendre une fonctionnalité basée sur « ${cleanTitle} », que faut-il vérifier en priorité ?`,
        correct: `Valider la structure des entrées, la logique centrale et le format attendu des résultats.`,
        wrong1: `Ajouter d’abord des effets visuels lourds avant de tester la logique.`,
        wrong2: `Dupliquer le même bloc de code dans chaque composant.`,
        explanation: `Vérifier entrées et sorties dès le départ garantit une implémentation claire de « ${cleanTitle} ».`,
      },
      {
        focusTag: 'Piège courant',
        question: `Quelle erreur provoque le plus souvent un dysfonctionnement dans « ${cleanTitle} » ?`,
        correct: `Négliger les cas limites (valeurs vides, délais asynchrones ou types incompatibles).`,
        wrong1: `Donner des noms clairs aux variables et séparer les fonctions utiles.`,
        wrong2: `Tester le rendu à la fois sur mobile et sur ordinateur.`,
        explanation: `Les cas limites non gérés sont la première cause de bugs dans « ${cleanTitle} ».`,
      },
      {
        focusTag: 'Débogage',
        question: `Si « ${cleanTitle} » donne un résultat inattendu, quelle est la meilleure démarche ?`,
        correct: `Inspecter l’état réel à chaque étape et le comparer au résultat attendu.`,
        wrong1: `Masquer les erreurs dans un bloc catch vide sans journalisation.`,
        wrong2: `Modifier des fichiers au hasard jusqu’à ce que le problème disparaisse.`,
        explanation: `Suivre les données étape par étape permet d’identifier immédiatement la source du bug.`,
      },
      {
        focusTag: 'Bonne pratique',
        question: `Qu’est-ce qui rend une solution autour de « ${cleanTitle} » propre et évolutive ?`,
        correct: `Une séparation claire des responsabilités, des types précis et une gestion explicite des erreurs.`,
        wrong1: `Écrire toute la logique en un seul bloc imbriqué avec des valeurs codées en dur.`,
        wrong2: `Éviter les fonctions réutilisables et les tests sur cas limites.`,
        explanation: `La modularité et la gestion claire des états garantissent la robustesse du code.`,
      },
      {
        focusTag: 'Révision',
        question:
          variant === 2
            ? `Comment valider efficacement sa maîtrise de « ${cleanTitle} » ?`
            : `Quelle méthode prépare le mieux à un exercice pratique sur « ${cleanTitle} » ?`,
        correct: `Réaliser un mini-exemple fonctionnel de zéro et tester les cas normaux comme les cas limites.`,
        wrong1: `Apprendre par cœur une seule capture sans jamais l’exécuter.`,
        wrong2: `Sauter la pratique et relire uniquement le titre du cours.`,
        explanation: `La pratique active sur des cas concrets ancre durablement les notions de « ${cleanTitle} ».`,
      },
    ];
  }

  // Arabic adaptive seeds with batch rotation
  return [
    {
      focusTag: 'الفهم الأساسي',
      question:
        variant === 0
          ? `ما الهدف الأساسي من تطبيق مفاهيم درس "${cleanTitle}" بطريقة منظمة؟`
          : `ما الفائدة الجوهرية التي يضيفها إتقان "${cleanTitle}" عند بناء المشاريع؟`,
      correct: `بناء بنية واضحة ومتماسكة تجعل سلوك "${cleanTitle}" قابلاً للتوقع والصيانة بسهولة.`,
      wrong1: `نسخ الكود الجاهز كما هو دون التحقق من المدخلات أو الحالات الخاصة.`,
      wrong2: `الاستغناء عن التنظيم لأن "${cleanTitle}" يعمل عشوائياً في جميع الحالات.`,
      explanation: `فهم الآلية الجوهرية في "${cleanTitle}" يمنع الأخطاء المفاجئة ويسهل التطوير لاحقاً.`,
    },
    {
      focusTag: 'التطبيق العملي',
      question: `عند بدء تنفيذ تمرين عملي حول "${cleanTitle}"، ما الخطوة الأولى الصحيحة؟`,
      correct: `تحديد المدخلات المتوقعة وهيكلة الحل الأساسي قبل إضافة التفاصيل الثانوية.`,
      wrong1: `إضافة مؤثرات بصرية معقدة قبل التأكد من صحة المنطق البرمجي.`,
      wrong2: `تكرار نفس التعليمات في عدة أماكن بدلاً من تنظيمها في وحدة واحدة.`,
      explanation: `البدء بهيكلة واضحة والتحقق من المدخلات والمخرجات يضمن نجاح تطبيق "${cleanTitle}".`,
    },
    {
      focusTag: 'أخطاء شائعة',
      question:
        variant === 1
          ? `أي خطأ يقع فيه الطلاب غالباً عند تطبيق "${cleanTitle}"؟`
          : `ما السبب الأكثر تكراراً لتعطّل الحل في تمارين "${cleanTitle}"؟`,
      correct: `إهمال الحالات الحدية (مثل القيم الفارغة أو اختلاف نوع البيانات أو التوقيت).`,
      wrong1: `اختيار أسماء متغيرات واضحة ومعبّرة عن وظيفتها.`,
      wrong2: `اختبار النتيجة على شاشة الهاتف والحاسوب قبل التسليم.`,
      explanation: `مراعاة الحالات الحدية (Edge Cases) هو الفارق الحقيقي بين الحل الهش والحل الاحترافي.`,
    },
    {
      focusTag: 'اكتشاف الأخطاء',
      question: `إذا أعطى تطبيقك في "${cleanTitle}" نتيجة مختلفة عن المتوقع، ما أفضل تصرف؟`,
      correct: `تتبّع القيم الفعلية خطوة بخطوة ومقارنتها بالنتيجة المفترضة لتحديد موضع الخلل.`,
      wrong1: `إخفاء رسائل الخطأ داخل كتلة فارغة دون معالجتها.`,
      wrong2: `تعديل أسطر عشوائية دون قراءة رسالة الخطأ أو تتبّع التدفق.`,
      explanation: `التتبّع المنهجي للمدخلات والحالة يكشف السبب الجذري للخطأ في ثوانٍ.`,
    },
    {
      focusTag: 'أفضل الممارسات',
      question: `ما المعيار الأهم الذي يجعل كود "${cleanTitle}" احترافياً وسهل القراءة؟`,
      correct: `تقسيم المسؤوليات بوضوح ومعالجة حالات التحميل والخطأ بشكل صريح.`,
      wrong1: `حشر كل المنطق في دالة واحدة ضخمة باستخدام قيم ثابتة غير مفهومة.`,
      wrong2: `تجاهل التحقق من صحة البيانات الواردة من المستخدم.`,
      explanation: `وضوح البنية وفصل المهام ومعالجة الأخطاء ترفع جودة العمل البرمجي وموثوقيته.`,
    },
    {
      focusTag: 'استعداد للاختبار',
      question:
        variant === 2
          ? `ما أنجح طريقة لاختبار فهمك الكامل لدرس "${cleanTitle}" قبل الامتحان؟`
          : `كيف تتأكد أنك أتقنت تطبيق "${cleanTitle}" عملياً وليس نظرياً فقط؟`,
      correct: `كتابة مثال تطبيقي صغير من الصفر واختبار الحالات العادية والحالات الحدية.`,
      wrong1: `حفظ سطر واحد عن ظهر قلب دون تجربته أو تعديله.`,
      wrong2: `الاكتفاء بقراءة العنوان دون كتابة أي سطر أو حل أي سؤال.`,
      explanation: `التجربة العملية واختبار الحالات المختلفة تحوّل معلومات "${cleanTitle}" إلى مهارة راسخة.`,
    },
  ];
}

export function synthesizeQuizBatch(params: {
  lessonTitle: string;
  language: Language;
  seenQuestions: string[];
  batchIndex: number;
}): QuizQuestion[] {
  const {lessonTitle, language, seenQuestions, batchIndex} = params;
  const seenSet = new Set(seenQuestions.map(normalizeText));

  const domains = detectDomains(lessonTitle);
  const domainSeeds = domains.flatMap((d) => getDomainBank(d, language));
  const adaptiveSeeds = buildAdaptiveTopicSeeds(lessonTitle, language, batchIndex);

  // Combine domain-specific questions with lesson-scoped adaptive questions
  const combinedPool = [...shuffleArray(domainSeeds), ...shuffleArray(adaptiveSeeds)];

  // Filter out previously seen questions first
  const unseen = combinedPool.filter((seed) => !seenSet.has(normalizeText(seed.question)));

  const chosen: RawQuestionSeed[] = [];
  const usedNormalized = new Set<string>();

  for (const item of unseen) {
    const norm = normalizeText(item.question);
    if (!usedNormalized.has(norm)) {
      usedNormalized.add(norm);
      chosen.push(item);
      if (chosen.length === 5) break;
    }
  }

  // If the student generated many batches on the same topic, synthesize fresh angled variations so 5 unique questions are always guaranteed
  const angleLabelsAr = [
    'التحقق العملي',
    'تحليل الكود',
    'تجنب الأخطاء',
    'حالات متقدمة',
    'التصميم النظيف',
  ];
  const angleLabelsFr = [
    'Vérification pratique',
    'Analyse logique',
    'Prévention des bugs',
    'Cas avancés',
    'Architecture propre',
  ];
  const angleLabelsEn = [
    'Practical Check',
    'Logic Analysis',
    'Bug Prevention',
    'Edge Scenario',
    'Clean Architecture',
  ];

  let safetyRound = 1;
  while (chosen.length < 5) {
    const slot = chosen.length;
    const roundTag = batchIndex + safetyRound;
    const cleanTitle = lessonTitle.trim() || 'الدرس';

    let synthesized: RawQuestionSeed;
    if (language === 'en') {
      const label = angleLabelsEn[slot % angleLabelsEn.length];
      synthesized = {
        focusTag: label,
        question: `[Set #${roundTag} · ${label}] Which decision demonstrates strong mastery of "${cleanTitle}"?`,
        correct: `Choosing predictable structure, validating edge conditions, and verifying actual runtime output.`,
        wrong1: `Assuming default browser or runtime behavior never needs verification.`,
        wrong2: `Skipping error handling to make the initial draft look shorter.`,
        explanation: `Focus on ${label.toLowerCase()} keeps "${cleanTitle}" reliable under real usage.`,
      };
    } else if (language === 'fr') {
      const label = angleLabelsFr[slot % angleLabelsFr.length];
      synthesized = {
        focusTag: label,
        question: `[Série #${roundTag} · ${label}] Quelle approche reflète une vraie maîtrise de « ${cleanTitle} » ?`,
        correct: `Privilégier une structure prévisible, vérifier les cas limites et tester le résultat réel.`,
        wrong1: `Supposer que le comportement par défaut fonctionne toujours sans vérification.`,
        wrong2: `Supprimer la gestion des erreurs pour raccourcir le code.`,
        explanation: `L’attention portée à « ${label} » rend « ${cleanTitle} » fiable et propre.`,
      };
    } else {
      const label = angleLabelsAr[slot % angleLabelsAr.length];
      synthesized = {
        focusTag: label,
        question: `[دفعة #${roundTag} · ${label}] أي خيار يعكس فهماً احترافياً لموضوع "${cleanTitle}"؟`,
        correct: `اعتماد بنية واضحة، والتحقق من الحالات الحدية، واختبار المخرجات الفعلية خطوة بخطوة.`,
        wrong1: `افتراض أن السلوك الافتراضي يعمل دائماً دون الحاجة لأي تحقق أو اختبار.`,
        wrong2: `حذف معالجة الأخطاء لتقليل عدد الأسطر البرمجية بأي ثمن.`,
        explanation: `التركيز على جانب ${label} يضمن تطبيقاً مستقراً وسليماً لدرس "${cleanTitle}".`,
      };
    }

    const norm = normalizeText(synthesized.question);
    if (!usedNormalized.has(norm) && !seenSet.has(norm)) {
      usedNormalized.add(norm);
      chosen.push(synthesized);
    } else {
      safetyRound += 1;
    }
  }

  return chosen.slice(0, 5).map((seed, idx) => finalizeQuestion(seed, idx));
}
