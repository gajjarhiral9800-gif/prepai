/**
 * Validates that Mock Interview target roles and Tech Quiz topics
 * represent real study subjects, academic disciplines, technical topics, or job roles.
 */

const BLOCKED_INPUTS = new Set([
  'hi', 'hello', 'hey', 'yo', 'sup', 'hola', 'namaste', 'ok', 'okay', 'yes', 'no',
  'test', 'testing', 'demo', 'sample', 'example', 'asdf', 'asdfg', 'asdfgh',
  'qwerty', 'qwert', 'zxcv', 'zxcvb', 'zxcvbn', 'abc', 'abcd', 'abcde', 'xyz',
  'foo', 'bar', 'baz', 'blah', 'lol', 'lmao', 'idk', 'bruh', 'bro', 'dude',
  'nothing', 'anything', 'something', 'everything', 'whatever', 'random', 'none', 'na',
  'pizza', 'burger', 'biryani', 'pasta', 'noodles', 'cake', 'coffee', 'tea', 'food',
  'cricket', 'football', 'soccer', 'pubg', 'bgmi', 'valorant', 'minecraft',
  'movie', 'movies', 'film', 'song', 'songs', 'meme', 'memes', 'joke', 'jokes',
  'instagram', 'facebook', 'whatsapp', 'snapchat', 'tiktok', 'youtube', 'netflix',
  'cat', 'cats', 'dog', 'dogs', 'pet', 'car', 'cars', 'bike', 'chair', 'table',
  'bottle', 'phone', 'shoes', 'clothes', 'shopping', 'travel', 'sleep', 'weather',
  'love', 'crush', 'friend', 'friends', 'girlfriend', 'boyfriend', 'family',
  'banana', 'apple', 'mango', 'orange', 'water', 'time', 'today', 'tomorrow'
]);

const CONVERSATIONAL_PREFIXES = [
  /^(hi|hello|hey|yo|dear|please|can you|could you|tell me|give me|write|make|create)\b/i,
  /^(how are|who are|what is|what are|why is|where is|i want|i need|i like|i love)\b/i
];

// Technical acronyms & consonant-heavy valid terms allowed without standard vowels
const CONSONANT_TECH_TERMS = new Set([
  'c', 'c++', 'c#', 'r', 'f#', '.net', 'asp.net', 'sql', 'css', 'css3', 'html', 'html5', 'xml', 'svg',
  'pdf', 'rgb', 'cmyk', 'hsl', 'php', 'jsp', 'asp', 'mvc', 'mvvm', 'mvp', 'orm',
  'odm', 'oop', 'dsa', 'dbms', 'rdbms', 'nosql', 'os', 'cn', 'toc', 'sdlc', 'uml',
  'er', 'erd', 'api', 'rest', 'grpc', 'soap', 'http', 'https', 'tcp', 'udp', 'ip',
  'dns', 'dhcp', 'ssl', 'tls', 'ssh', 'jwt', 'oauth', 'rbac', 'xss', 'csrf', 'cors',
  'owasp', 'aws', 'gcp', 'ec2', 's3', 'rds', 'iam', 'vpc', 'eks', 'ecs', 'k8s',
  'ci', 'cd', 'ci/cd', 'git', 'npm', 'npx', 'yarn', 'pnpm', 'jvm', 'jdk', 'jre',
  'cli', 'sdk', 'dom', 'bom', 'ssr', 'ssg', 'csr', 'pwa', 'spa', 'cdn', 'seo', 'sem',
  'ppc', 'cro', 'kpi', 'roi', 'crm', 'erp', 'b2b', 'b2c', 'saas', 'paas', 'iaas',
  'ai', 'ml', 'dl', 'nlp', 'llm', 'llms', 'rag', 'cnn', 'rnn', 'gan', 'svm', 'knn',
  'pca', 'eda', 'etl', 'elt', 'oltp', 'olap', 'bi', 'ui', 'ux', 'ui/ux', 'qa', 'sdet',
  'tdd', 'bdd', 'hr', 'pm', 'ba', 'ca', 'cs', 'cfa', 'cpa', 'mba', 'bba', 'bca', 'mca',
  'upsc', 'gate', 'gre', 'gmat', 'sat', 'jee', 'neet', 'ielts', 'toefl', 'vlsi',
  'vhdl', 'fpga', 'cmos', 'bjt', 'plc', 'scada', 'cad', 'cam', 'cae', 'bim', 'gis',
  'gps', 'vfx', 'sfx', '3d', '2d', 'iot', 'ar', 'vr', 'xr', 'web3', 'nft', 'defi',
  'nginx', 'mysql', 'pgsql', 'sqlite', 'bcrypt', 'scrypt', 'graphql', 'nextjs',
  'nestjs', 'nuxt', 'rxjs', 'wcag', 'gdpr', 'hipaa', 'iso', 'solid', 'acid', 'crud',
  'linux', 'unix', 'bash', 'zsh', 'powershell', 'regex', 'json', 'yaml', 'toml', 'csv'
]);

const STUDY_PHRASES = [
  'computer science', 'information technology', 'software engineering', 'software development',
  'web development', 'web design', 'mobile development', 'app development', 'game development',
  'game design', 'product design', 'database design', 'system design', 'systems design',
  'full stack', 'front end', 'back end', 'data science', 'data analytics', 'data engineering',
  'data structure', 'data structures', 'distributed system', 'distributed systems',
  'operating system', 'operating systems', 'computer network', 'computer networks',
  'database management', 'relational database', 'cloud computing', 'machine learning', 'deep learning',
  'artificial intelligence', 'natural language processing', 'computer vision', 'generative ai',
  'prompt engineering', 'cyber security', 'cybersecurity', 'ethical hacking', 'penetration testing',
  'network security', 'information security', 'web security', 'software testing', 'quality assurance',
  'test automation', 'graphic design', 'visual arts', 'motion graphics', 'motion design', 'video editing',
  'color theory', 'brand identity', 'design system', 'design systems', 'user experience', 'user interface',
  'user research', 'usability testing', 'product management', 'project management',
  'business analysis', 'digital marketing', 'social media marketing', 'content marketing',
  'search engine optimization', 'human resources', 'financial accounting', 'cost accounting',
  'corporate finance', 'investment banking', 'supply chain', 'operations management',
  'quantitative aptitude', 'logical reasoning', 'verbal ability', 'english grammar',
  'communication skills', 'public speaking', 'star method', 'object oriented',
  'discrete mathematics', 'linear algebra', 'differential equations', 'probability and statistics',
  'organic chemistry', 'inorganic chemistry', 'physical chemistry', 'cell biology',
  'molecular biology', 'modern physics', 'quantum mechanics', 'quantum computing',
  'thermodynamics', 'fluid mechanics', 'strength of materials', 'control systems',
  'digital electronics', 'analog electronics', 'embedded systems', 'signal processing',
  'compiler design', 'theory of computation', 'computer architecture', 'microprocessors',
  'spring boot', 'react native', 'power bi', 'google cloud', 'azure devops',
  'sql joins', 'design patterns', 'clean architecture', 'rest api', 'state management',
  'world history', 'modern history', 'ancient history', 'political science',
  'environmental science', 'general knowledge', 'current affairs', 'music theory'
];

const STUDY_KEYWORDS = new Set([
  // Languages & Frameworks
  'javascript', 'typescript', 'python', 'java', 'kotlin', 'swift', 'dart', 'flutter',
  'golang', 'rust', 'ruby', 'rails', 'perl', 'scala', 'haskell', 'elixir', 'matlab',
  'react', 'reactjs', 'angular', 'vue', 'vuejs', 'svelte', 'next', 'nuxt', 'remix',
  'node', 'nodejs', 'express', 'expressjs', 'fastify', 'nestjs', 'django', 'flask',
  'fastapi', 'spring', 'springboot', 'hibernate', 'laravel', 'symfony', 'dotnet',
  'bootstrap', 'tailwind', 'tailwindcss', 'sass', 'scss', 'less', 'webpack', 'vite',
  'babel', 'redux', 'zustand', 'mobx', 'jquery', 'threejs', 'webgl', 'electron',
  // Databases & Data
  'sql', 'mysql', 'postgresql', 'postgres', 'oracle', 'sqlite', 'mongodb', 'mongoose',
  'redis', 'cassandra', 'dynamodb', 'firestore', 'firebase', 'supabase', 'prisma',
  'sequelize', 'elasticsearch', 'neo4j', 'hadoop', 'spark', 'kafka', 'airflow',
  'snowflake', 'databricks', 'tableau', 'excel', 'pandas', 'numpy', 'scipy',
  'matplotlib', 'seaborn', 'scikit', 'tensorflow', 'pytorch', 'keras', 'opencv',
  'huggingface', 'langchain', 'statistics', 'probability', 'analytics', 'bigquery',
  // Cloud, DevOps & Infra
  'docker', 'kubernetes', 'helm', 'terraform', 'ansible', 'jenkins', 'github', 'gitlab',
  'bitbucket', 'circleci', 'aws', 'azure', 'gcp', 'cloud', 'devops', 'devsecops',
  'mlops', 'sre', 'serverless', 'microservices', 'monolith', 'linux', 'ubuntu',
  'bash', 'shell', 'powershell', 'networking', 'protocols', 'sockets', 'websockets',
  'virtualization', 'vmware', 'prometheus', 'grafana', 'splunk', 'datadog',
  // Core CS & Engineering
  'algorithms', 'algorithm', 'datastructures', 'structures', 'recursion', 'backtracking',
  'graphs', 'trees', 'sorting', 'searching', 'hashing', 'concurrency', 'multithreading',
  'async', 'asynchronous', 'compilers', 'compiler', 'automata', 'cryptography',
  'cybersecurity', 'blockchain', 'solidity', 'ethereum', 'web3', 'robotics', 'arduino',
  'raspberry', 'embedded', 'electronics', 'electrical', 'mechanical', 'civil',
  'chemical', 'aerospace', 'mechatronics', 'biomedical', 'biotechnology', 'vlsi',
  'autocad', 'solidworks', 'ansys', 'catia',
  // Design & Creative
  'figma', 'sketch', 'photoshop', 'illustrator', 'indesign', 'premiere', 'aftereffects',
  'davinci', 'canva', 'coreldraw', 'blender', 'maya', 'typography', 'wireframing',
  'prototyping', 'branding', 'animation', 'accessibility', 'ui', 'ux', 'graphic', 'graphics',
  // Testing & Security
  'testing', 'selenium', 'cypress', 'playwright', 'puppeteer', 'jest', 'vitest',
  'mocha', 'junit', 'pytest', 'postman', 'jmeter', 'appium', 'pentesting', 'forensics',
  'malware', 'firewall', 'vulnerabilities', 'authentication', 'authorization',
  // Business, Management & Academics
  'agile', 'scrum', 'kanban', 'jira', 'marketing',
  'copywriting', 'strategy', 'operations', 'logistics', 'procurement',
  'finance', 'accounting', 'auditing', 'taxation', 'economics', 'microeconomics',
  'macroeconomics', 'econometrics', 'banking', 'fintech', 'insurance', 'valuation',
  'mathematics', 'maths', 'math', 'algebra', 'calculus', 'geometry', 'trigonometry',
  'arithmetic', 'physics', 'chemistry', 'biology', 'botany', 'zoology', 'genetics',
  'anatomy', 'physiology', 'pharmacology', 'microbiology', 'biochemistry', 'geology',
  'astronomy', 'astrophysics', 'ecology', 'geography', 'history', 'civics', 'polity',
  'sociology', 'psychology', 'philosophy', 'ethics', 'linguistics',
  'literature', 'english', 'grammar', 'vocabulary', 'comprehension', 'aptitude',
  'reasoning', 'leadership', 'behavioral', 'management', 'entrepreneurship',
  'ecommerce', 'salesforce', 'servicenow', 'sap', 'shopify', 'wordpress', 'webflow',
  'journalism', 'law', 'constitutional', 'jurisprudence', 'nursing', 'pharmacy',
  'healthcare', 'nutrition', 'pedagogy',
  // Tech concepts
  'frontend', 'backend', 'fullstack', 'android', 'ios', 'software',
  'hardware', 'firmware', 'architecture', 'database', 'databases', 'cybersecurity',
  'programming', 'coding', 'development', 'engineering', 'computing', 'informatics',
  'joins', 'indexing', 'normalization', 'transactions', 'closures', 'promises',
  'hooks', 'routing', 'middleware'
]);

const ROLE_WORDS = new Set([
  'developer', 'engineer', 'designer', 'analyst', 'scientist', 'architect', 'manager',
  'consultant', 'specialist', 'administrator', 'admin', 'coordinator', 'intern',
  'trainee', 'researcher', 'tester', 'auditor', 'accountant', 'marketer', 'strategist',
  'editor', 'writer', 'technician', 'programmer', 'coder', 'lead', 'director',
  'officer', 'executive', 'associate', 'recruiter', 'instructor', 'tutor', 'teacher',
  'professor', 'lecturer', 'planner', 'advisor', 'representative', 'agent', 'operator',
  'dev', 'sde', 'swe', 'qa', 'sdet', 'dba', 'pm', 'tpm', 'ba', 'hr', 'sre', 'cto', 'cio'
]);

const SUBJECT_MODIFIERS = new Set([
  'fundamentals', 'basics', 'concepts', 'principles', 'theory', 'studies', 'science',
  'sciences', 'engineering', 'technology', 'technologies', 'systems', 'programming',
  'development', 'architecture', 'design', 'management', 'analysis', 'analytics',
  'computing', 'security', 'networking', 'testing', 'automation', 'learning',
  'preparation', 'aptitude', 'reasoning', 'interview', 'exam', 'course', 'core',
  'advanced', 'applied', 'modern', 'intro', 'introduction'
]);

function isLikelyGibberishWord(word) {
  if (!word || word.length < 3) return false;
  if (CONSONANT_TECH_TERMS.has(word) || STUDY_KEYWORDS.has(word) || ROLE_WORDS.has(word)) {
    return false;
  }
  if (BLOCKED_INPUTS.has(word)) return true;

  // 4+ identical consecutive characters (e.g., "helloooo", "aaaa")
  if (/(.)\1{3,}/i.test(word)) return true;

  // Common keyboard-mash clusters
  if (/^(asdf|qwer|zxcv|hjkl|yuio|bnm|fghj|dfgh|cvbn)/i.test(word)) return true;

  // Long purely alphabetic token with no vowels at all
  if (/^[a-z]{5,}$/i.test(word) && !/[aeiouy]/i.test(word)) {
    return true;
  }

  // Long consonant cluster (5+ consecutive consonants in an unknown word)
  if (/^[a-z]+$/i.test(word) && /[bcdfghjklmnpqrstvwxz]{5,}/i.test(word)) {
    return true;
  }

  return false;
}

/**
 * Validate a custom role or study topic.
 * @param {string} value
 * @param {{ kind?: 'role' | 'topic' }} [options]
 * @returns {{ valid: boolean, cleaned: string, error: string }}
 */
export function validateStudyTopic(value, options = {}) {
  const kind = options.kind === 'role' ? 'role' : 'topic';
  const minLen = kind === 'role' ? 3 : 2;
  const maxLen = kind === 'role' ? 80 : 100;

  const emptyMsg =
    kind === 'role'
      ? 'Please enter a valid job role, domain, or study subject.'
      : 'Please enter a valid study topic or subject.';

  if (!value || typeof value !== 'string' || !value.trim()) {
    return { valid: false, cleaned: '', error: emptyMsg };
  }

  const cleaned = value.trim().replace(/\s+/g, ' ');

  if (/[<>{}[\]\\|`~]/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'Special characters like < > { } [ ] are not allowed.'
    };
  }

  if (cleaned.length < minLen) {
    return {
      valid: false,
      cleaned,
      error:
        kind === 'role'
          ? 'Target role must be at least 3 characters long.'
          : 'Quiz topic must be at least 2 characters long.'
    };
  }

  if (cleaned.length > maxLen) {
    return {
      valid: false,
      cleaned,
      error: `${kind === 'role' ? 'Target role' : 'Quiz topic'} cannot exceed ${maxLen} characters.`
    };
  }

  if (!/[a-zA-Z]/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error:
        kind === 'role'
          ? 'Please enter a real role or study subject using letters (e.g., Java Developer, DBMS).'
          : 'Please enter a valid study topic using letters (e.g., React, SQL, Operating Systems).'
    };
  }

  if (/https?:\/\/|www\.|@/i.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'URLs or email addresses are not valid topics or roles.'
    };
  }

  if (/(.)\1{3,}/i.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'Repeated characters are not allowed. Enter a real study topic or role.'
    };
  }

  const lower = cleaned.toLowerCase();

  if (BLOCKED_INPUTS.has(lower) || CONVERSATIONAL_PREFIXES.some((rx) => rx.test(lower))) {
    return {
      valid: false,
      cleaned,
      error:
        kind === 'role'
          ? 'Please enter a real career role or study domain (e.g., Frontend Developer, Data Analyst, DBMS).'
          : 'Please enter a real study subject or technical topic (e.g., React, Java, DBMS, Economics).'
    };
  }

  // Exact special-symbol tech tokens like c++, c#, .net, ui/ux, ci/cd
  const compactTokens = lower.split(/[\s,()]+/).filter(Boolean);
  const wordTokens = lower.split(/[\s,/&()+\-.:;!?]+/).filter(Boolean);
  const allTokens = Array.from(new Set([...compactTokens, ...wordTokens]));

  // Reject if any token is gibberish or blocked spam
  for (const tok of wordTokens) {
    if (isLikelyGibberishWord(tok)) {
      return {
        valid: false,
        cleaned,
        error:
          kind === 'role'
            ? `"${tok}" does not look like a valid job role or study subject.`
            : `"${tok}" does not look like a valid study topic or subject.`
      };
    }
  }

  const matchesPhrase = STUDY_PHRASES.some((phrase) => lower.includes(phrase));
  const matchesKeyword = allTokens.some(
    (tok) => STUDY_KEYWORDS.has(tok) || CONSONANT_TECH_TERMS.has(tok)
  );
  const matchesRole = wordTokens.some((tok) => ROLE_WORDS.has(tok));
  const matchesSubjectModifier = wordTokens.some((tok) => SUBJECT_MODIFIERS.has(tok));

  if (matchesPhrase || matchesKeyword || (kind === 'role' && matchesRole)) {
    return { valid: true, cleaned, error: '' };
  }

  if (matchesSubjectModifier && wordTokens.length >= 2) {
    return { valid: true, cleaned, error: '' };
  }

  return {
    valid: false,
    cleaned,
    error:
      kind === 'role'
        ? 'Please enter a valid study subject, technical skill, or job role (e.g., Frontend Developer, Data Analyst, DBMS, Python).'
        : 'Please enter a valid study subject or topic (e.g., React, Java, Operating Systems, SQL, Mathematics).'
  };
}

export function validateInterviewRole(value) {
  return validateStudyTopic(value, { kind: 'role' });
}

export function validateQuizTopic(value) {
  return validateStudyTopic(value, { kind: 'topic' });
}

const STAR_PURE_GIBBERISH_OR_SPAM = new Set([
  'asdf', 'asdfg', 'asdfgh', 'qwerty', 'qwert', 'zxcv', 'zxcvb', 'zxcvbn',
  'abcd', 'abcde', 'blah', 'lmao', 'rofl', 'idk', 'bruh', 'pizza', 'burger',
  'biryani', 'pubg', 'bgmi', 'valorant', 'minecraft', 'tiktok', 'snapchat',
  'meme', 'memes', 'joke', 'jokes', 'crush', 'girlfriend', 'boyfriend'
]);

const STAR_CONTEXT_WORDS = new Set([
  'project', 'projects', 'assignment', 'assignments', 'exam', 'exams', 'quiz', 'quizzes',
  'course', 'courses', 'coursework', 'semester', 'college', 'university', 'school',
  'campus', 'lab', 'laboratory', 'thesis', 'dissertation', 'research', 'paper',
  'presentation', 'seminar', 'workshop', 'hackathon', 'competition', 'internship',
  'intern', 'client', 'clients', 'stakeholder', 'stakeholders', 'team', 'teammate',
  'teammates', 'teamwork', 'sprint', 'deadline', 'deadlines', 'milestone', 'deliverable',
  'workflow', 'process', 'task', 'tasks', 'issue', 'issues', 'bug', 'bugs', 'error',
  'errors', 'latency', 'performance', 'optimization', 'optimize', 'optimized', 'scalable',
  'scalability', 'downtime', 'uptime', 'deploy', 'deployed', 'deployment', 'feature',
  'features', 'module', 'component', 'components', 'report', 'reports', 'dashboard',
  'prototype', 'wireframe', 'campaign', 'metrics', 'metric', 'accuracy', 'efficiency',
  'productivity', 'revenue', 'conversion', 'score', 'grade', 'grades', 'syllabus',
  'study', 'studied', 'studying', 'learning', 'learned', 'mentor', 'mentored', 'led',
  'coordinated', 'collaborated', 'analyzed', 'analysed', 'built', 'created', 'implemented',
  'resolved', 'debugged', 'refactored', 'automated', 'documented', 'reviewed', 'training',
  'certification', 'portfolio', 'resume', 'interview', 'problem', 'problems', 'solution',
  'challenge', 'challenges', 'bottleneck', 'requirement', 'requirements', 'feedback',
  'quality', 'server', 'servers', 'application', 'app', 'website', 'system', 'systems',
  'code', 'script', 'query', 'queries', 'cache', 'caching', 'model', 'dataset', 'data',
  'network', 'api', 'apis', 'user', 'users', 'customer', 'customers', 'work', 'worked',
  'office', 'company', 'startup', 'organization', 'organisation', 'academic', 'subject',
  'subjects', 'topic', 'topics', 'lecture', 'lectures', 'notes', 'tutorial', 'class'
]);

function isStarFieldGibberish(tok) {
  if (!tok || tok.length < 3) return false;
  if (
    CONSONANT_TECH_TERMS.has(tok) ||
    STUDY_KEYWORDS.has(tok) ||
    ROLE_WORDS.has(tok) ||
    STAR_CONTEXT_WORDS.has(tok)
  ) {
    return false;
  }
  if (STAR_PURE_GIBBERISH_OR_SPAM.has(tok)) return true;
  if (/(.)\1{3,}/i.test(tok)) return true;
  if (/^(asdf|qwer|zxcv|hjkl|yuio|bnm|fghj|dfgh|cvbn)/i.test(tok)) return true;
  if (/^[a-z]{5,}$/i.test(tok) && !/[aeiouy]/i.test(tok)) return true;
  if (/^[a-z]+$/i.test(tok) && /[bcdfghjklmnpqrstvwxz]{5,}/i.test(tok)) return true;
  return false;
}

/**
 * Validate STAR Builder inputs so only study, academic, project, or career-related stories are accepted.
 * @param {{ situation?: string, task?: string, action?: string, result?: string }} fields
 * @returns {{ valid: boolean, error: string }}
 */
export function validateStarStory({ situation = '', task = '', action = '', result = '' } = {}) {
  const requiredFields = [
    { name: 'Situation', value: situation },
    { name: 'Action', value: action }
  ];
  const optionalFields = [
    { name: 'Task', value: task },
    { name: 'Result', value: result }
  ];

  for (const field of requiredFields) {
    if (!field.value || typeof field.value !== 'string' || !field.value.trim()) {
      return { valid: false, error: `Please fill in the ${field.name} field.` };
    }
    const clean = field.value.trim().replace(/\s+/g, ' ');
    const words = clean.split(/\s+/).filter(w => /[a-zA-Z]{2,}/.test(w));
    if (clean.length < 10 || words.length < 3) {
      return {
        valid: false,
        error: `${field.name} must contain at least 3 meaningful words describing a study, project, or work situation.`
      };
    }
  }

  const allFields = [...requiredFields, ...optionalFields].filter(
    f => typeof f.value === 'string' && f.value.trim().length > 0
  );

  for (const field of allFields) {
    const clean = field.value.trim().replace(/\s+/g, ' ');
    if (/[<>{}[\]\\|`~]/.test(clean)) {
      return { valid: false, error: `Special characters like < > { } [ ] are not allowed in ${field.name}.` };
    }
    if (/(.)\1{3,}/i.test(clean)) {
      return { valid: false, error: `Please remove repeated characters in ${field.name}.` };
    }
    if (/https?:\/\/|www\./i.test(clean)) {
      return { valid: false, error: `URLs are not allowed in ${field.name}. Describe your experience in your own words.` };
    }
    const tokens = clean.toLowerCase().split(/[\s,/&()+\-.:;!?'"0-9]+/).filter(Boolean);
    for (const tok of tokens) {
      if (isStarFieldGibberish(tok)) {
        return {
          valid: false,
          error: `"${tok}" in ${field.name} does not look related to a study, project, or interview experience.`
        };
      }
    }
  }

  const combined = allFields.map(f => f.value.trim()).join(' ').toLowerCase();
  if (CONVERSATIONAL_PREFIXES.some(rx => rx.test(combined))) {
    return {
      valid: false,
      error: 'Please describe a real study, project, internship, or work experience rather than conversational text.'
    };
  }

  const combinedWords = combined.split(/[\s,/&()+\-.:;!?'"0-9]+/).filter(Boolean);
  const compactTokens = combined.split(/[\s,()]+/).filter(Boolean);
  const uniqueTokens = Array.from(new Set([...combinedWords, ...compactTokens]));

  let studyMatchCount = 0;
  for (const phrase of STUDY_PHRASES) {
    if (combined.includes(phrase)) {
      studyMatchCount += 2;
      break;
    }
  }
  for (const tok of uniqueTokens) {
    if (
      STUDY_KEYWORDS.has(tok) ||
      CONSONANT_TECH_TERMS.has(tok) ||
      ROLE_WORDS.has(tok) ||
      SUBJECT_MODIFIERS.has(tok) ||
      STAR_CONTEXT_WORDS.has(tok)
    ) {
      studyMatchCount += 1;
    }
  }

  if (studyMatchCount < 2) {
    return {
      valid: false,
      error: 'Your STAR story must be related to study, coursework, technical skills, projects, or work/interview experiences (e.g., debugging an app, leading a college project, optimizing SQL queries).'
    };
  }

  return { valid: true, error: '' };
}

const ANNOUNCEMENT_CONTEXT_WORDS = new Set([
  'announcement', 'announcements', 'notice', 'alert', 'update', 'updates', 'reminder',
  'placement', 'placements', 'drive', 'drives', 'recruiter', 'recruiters', 'hiring',
  'internship', 'internships', 'assessment', 'assessments', 'mock', 'test', 'tests',
  'schedule', 'scheduled', 'timetable', 'submission', 'submissions', 'material',
  'materials', 'resource', 'resources', 'pdf', 'pdfs', 'guide', 'guides',
  'cheatsheet', 'cheatsheets', 'practice', 'session', 'sessions', 'webinar',
  'bootcamp', 'certifications', 'revision', 'academic', 'academics', 'curriculum',
  'module', 'modules', 'studyhub', 'prepai', 'career', 'job', 'jobs', 'shortlist',
  'eligibility', 'registration', 'batch', 'cohort', 'student', 'students',
  'leaderboard', 'streak', 'evaluation', 'mentorship', 'doubt', 'doubts',
  'library', 'portal', 'dashboard', 'roadmap', 'syllabus', 'preparation', 'uploaded'
]);

const ANNOUNCEMENT_BLOCKED_WORDS = new Set([
  ...STAR_PURE_GIBBERISH_OR_SPAM,
  'cricket', 'football', 'soccer', 'party', 'birthday', 'picnic', 'concert',
  'movie', 'movies', 'song', 'songs', 'dinner', 'lunch'
]);

/**
 * Validate Admin Announcements so only study, academic, placement, or PrepAI learning notices can be published.
 * @param {{ title?: string, message?: string }} fields
 * @returns {{ valid: boolean, error: string }}
 */
export function validateStudyAnnouncement({ title = '', message = '' } = {}) {
  const cleanTitle = typeof title === 'string' ? title.trim().replace(/\s+/g, ' ') : '';
  const cleanMessage = typeof message === 'string' ? message.trim().replace(/\s+/g, ' ') : '';

  if (!cleanTitle || !cleanMessage) {
    return { valid: false, error: 'Announcement title and message are required.' };
  }
  if (cleanTitle.length < 3 || cleanTitle.length > 140) {
    return { valid: false, error: 'Announcement title must be between 3 and 140 characters.' };
  }
  if (cleanMessage.length < 10 || cleanMessage.length > 2000) {
    return { valid: false, error: 'Announcement message must be between 10 and 2000 characters.' };
  }

  for (const field of [
    { name: 'title', value: cleanTitle },
    { name: 'message', value: cleanMessage }
  ]) {
    if (/[<>{}[\]\\|`~]/.test(field.value)) {
      return {
        valid: false,
        error: `Special characters like < > { } [ ] are not allowed in the announcement ${field.name}.`
      };
    }
    if (!/[a-zA-Z]/.test(field.value)) {
      return {
        valid: false,
        error: `Announcement ${field.name} must contain readable text.`
      };
    }
    if (/(.)\1{3,}/i.test(field.value)) {
      return {
        valid: false,
        error: `Repeated characters are not allowed in the announcement ${field.name}.`
      };
    }

    const tokens = field.value.toLowerCase().split(/[\s,/&()+\-.:;!?'"0-9]+/).filter(Boolean);
    for (const tok of tokens) {
      if (ANNOUNCEMENT_BLOCKED_WORDS.has(tok) || isStarFieldGibberish(tok)) {
        return {
          valid: false,
          error: `"${tok}" is not permitted in study announcements. Only academic, placement, or PrepAI study notices are allowed.`
        };
      }
    }
  }

  const combined = `${cleanTitle} ${cleanMessage}`.toLowerCase();
  if (CONVERSATIONAL_PREFIXES.some((rx) => rx.test(combined))) {
    return {
      valid: false,
      error: 'Announcements must be formal study, exam, placement, or learning-resource notices.'
    };
  }

  const wordTokens = combined.split(/[\s,/&()+\-.:;!?'"0-9]+/).filter(Boolean);
  const compactTokens = combined.split(/[\s,()]+/).filter(Boolean);
  const uniqueTokens = Array.from(new Set([...wordTokens, ...compactTokens]));

  let studyMatchCount = 0;
  for (const phrase of STUDY_PHRASES) {
    if (combined.includes(phrase)) {
      studyMatchCount += 2;
      break;
    }
  }
  for (const tok of uniqueTokens) {
    if (
      STUDY_KEYWORDS.has(tok) ||
      CONSONANT_TECH_TERMS.has(tok) ||
      ROLE_WORDS.has(tok) ||
      SUBJECT_MODIFIERS.has(tok) ||
      STAR_CONTEXT_WORDS.has(tok) ||
      ANNOUNCEMENT_CONTEXT_WORDS.has(tok)
    ) {
      studyMatchCount += 1;
    }
  }

  if (studyMatchCount < 2) {
    return {
      valid: false,
      error: 'Announcements must be related to study, exams, coursework, study materials, workshops, or placement preparation.'
    };
  }

  return { valid: true, error: '' };
}
