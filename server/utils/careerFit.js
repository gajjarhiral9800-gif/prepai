/**
 * Career Field Fit & Recommendation Engine
 * Analyzes a student's Performance (quizzes + mock interviews),
 * Study Hub activity (guides opened + notes), and Resume data (ATS scans + built resumes)
 * to recommend the career field where they can perform best.
 */

export const CAREER_FIELDS = [
  {
    id: 'frontend',
    label: 'Frontend Development',
    tagClass: 'frontend',
    roles: ['Frontend Developer', 'React Developer', 'UI Engineer'],
    keywords: [
      'frontend', 'front-end', 'react', 'javascript', 'typescript', 'html', 'css',
      'next.js', 'nextjs', 'redux', 'tailwind', 'vite', 'vue', 'angular', 'dom',
      'web development', 'core web vitals', 'responsive', 'sass'
    ]
  },
  {
    id: 'backend',
    label: 'Backend Development',
    tagClass: 'backend',
    roles: ['Backend Developer', 'Node.js Engineer', 'API Developer'],
    keywords: [
      'backend', 'back-end', 'node.js', 'nodejs', 'express', 'api', 'rest', 'restful',
      'graphql', 'microservices', 'jwt', 'authentication', 'php', 'java', 'spring',
      'django', 'flask', 'fastapi', 'server', 'sql', 'postgresql', 'mysql'
    ]
  },
  {
    id: 'fullstack',
    label: 'Full-Stack Development',
    tagClass: 'frontend',
    roles: ['Full-Stack Developer', 'MERN Stack Engineer', 'Software Engineer'],
    keywords: [
      'full stack', 'full-stack', 'fullstack', 'mern', 'mean', 'software developer',
      'software engineer', 'web application', 'end-to-end'
    ]
  },
  {
    id: 'data',
    label: 'Data Science & Analytics',
    tagClass: 'data',
    roles: ['Data Analyst', 'Data Scientist', 'BI / ML Engineer'],
    keywords: [
      'data science', 'data analyst', 'data analytics', 'sql', 'python', 'machine learning',
      'ml', 'analytics', 'pandas', 'numpy', 'tableau', 'power bi', 'powerbi',
      'statistics', 'deep learning', 'nlp', 'ai', 'etl', 'excel', 'data visualization'
    ]
  },
  {
    id: 'uiux',
    label: 'UI/UX & Product Design',
    tagClass: 'design',
    roles: ['UI/UX Designer', 'Product Designer', 'UX Researcher'],
    keywords: [
      'ui/ux', 'ui ux', 'ux', 'ui design', 'figma', 'prototyping', 'wireframe',
      'usability', 'user research', 'design system', 'accessibility', 'wcag',
      'product design', 'interaction design', 'sketch', 'adobe xd'
    ]
  },
  {
    id: 'graphic',
    label: 'Graphic Design & Visual Media',
    tagClass: 'design',
    roles: ['Graphic Designer', 'Brand & Visual Designer', 'Motion / Video Editor'],
    keywords: [
      'graphic design', 'visual arts', 'illustrator', 'photoshop', 'indesign',
      'typography', 'brand identity', 'branding', 'vector', 'color theory',
      'layout design', 'print', 'video editing', 'premiere', 'after effects', 'davinci'
    ]
  },
  {
    id: 'system',
    label: 'System Design & Cloud/DevOps',
    tagClass: 'system',
    roles: ['Cloud / DevOps Engineer', 'Systems Engineer', 'Platform Engineer'],
    keywords: [
      'system design', 'cloud', 'devops', 'aws', 'azure', 'gcp', 'docker',
      'kubernetes', 'ci/cd', 'terraform', 'linux', 'distributed', 'scalability',
      'algorithms', 'data structures', 'dsa', 'caching', 'load balancing', 'cybersecurity'
    ]
  }
];

/**
 * Check if a keyword appears in text cleanly (respecting word boundaries for short tokens).
 */
function textHasKeyword(text, keyword) {
  if (!text || !keyword) return false;
  const hay = text.toLowerCase();
  const needle = keyword.toLowerCase();
  if (needle.length <= 3 && /^[a-z0-9]+$/i.test(needle)) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(hay);
  }
  return hay.includes(needle);
}

/**
 * Find matching canonical career field IDs for a given text snippet.
 */
export function matchFieldsForText(text) {
  if (!text || typeof text !== 'string') return [];
  const matches = [];
  for (const field of CAREER_FIELDS) {
    const hitCount = field.keywords.reduce(
      (acc, kw) => (textHasKeyword(text, kw) ? acc + 1 : acc),
      0
    );
    if (hitCount > 0) {
      matches.push({ field, hitCount });
    }
  }
  matches.sort((a, b) => b.hitCount - a.hitCount);
  return matches.map((m) => m.field.id);
}

/**
 * Compute comprehensive Career Field Fit profile for a student.
 */
export function computeCareerFit({ sessions = [], studyHistory = [], noteResourceIds = [], resources = [] } = {}) {
  const buckets = new Map();
  for (const field of CAREER_FIELDS) {
    buckets.set(field.id, {
      field,
      perfScores: [],
      perfTopics: new Set(),
      studyResourceIds: new Set(),
      studyTitles: new Set(),
      resumeRoles: new Set(),
      resumeKeywords: new Set(),
      resumeMissingSkills: new Set(),
      resumeBestAts: 0,
      resumeCount: 0
    });
  }

  // Build quick lookup from resourceId -> resource metadata
  const resourceMap = new Map();
  for (const res of resources) {
    const rId = res.id || (res._id ? res._id.toString() : '');
    if (rId) resourceMap.set(rId, res);
  }

  // 1. Performance signals (Quizzes & Mock Interviews)
  for (const sess of sessions) {
    if (sess.type === 'quiz' || sess.type === 'interview') {
      const cleanInterviewTitle =
        sess.type === 'interview'
          ? (sess.title || '').replace(/\s*-\s*[^-]+Mock$/i, '')
          : sess.title;
      const label =
        sess.type === 'interview' && sess.data?.role
          ? sess.data.role
          : [sess.data?.topic, sess.data?.role, cleanInterviewTitle]
              .filter(Boolean)
              .join(' ');
      const matchedIds = matchFieldsForText(label);
      const score = typeof sess.score === 'number' ? sess.score : 0;

      for (const fId of matchedIds.slice(0, 2)) {
        const b = buckets.get(fId);
        if (!b) continue;
        b.perfScores.push(score);
        const displayLabel = sess.data?.topic || sess.data?.role || sess.title;
        if (displayLabel) b.perfTopics.add(displayLabel);
      }
    }

    // 2. Resume signals (ATS Scans & Tailored/Built Resumes)
    if (sess.type === 'resume') {
      const data = sess.data || {};
      const roleText = [
        data.targetRoleDetected,
        data.targetRole,
        sess.title
      ]
        .filter(Boolean)
        .join(' ');

      const foundKw = [
        ...(Array.isArray(data.foundKeywords) ? data.foundKeywords : []),
        ...(Array.isArray(data.skills?.coreTools) ? data.skills.coreTools : []),
        ...(Array.isArray(data.skills?.domainExpertise) ? data.skills.domainExpertise : [])
      ];

      const missingKw = Array.isArray(data.missingSkills)
        ? data.missingSkills
        : Array.isArray(data.missingKeywords)
          ? data.missingKeywords
          : [];

      const roleMatches = matchFieldsForText(roleText);
      const kwText = foundKw.join(' ');
      const kwMatches = matchFieldsForText(kwText);
      const touchedFields = new Set([...roleMatches.slice(0, 2), ...kwMatches.slice(0, 3)]);

      for (const fId of touchedFields) {
        const b = buckets.get(fId);
        if (!b) continue;
        b.resumeCount += 1;
        if (typeof sess.score === 'number' && sess.score > b.resumeBestAts) {
          b.resumeBestAts = sess.score;
        }
        const roleName = data.targetRoleDetected || data.targetRole;
        if (roleName && roleMatches.includes(fId)) {
          b.resumeRoles.add(roleName);
        }
        for (const kw of foundKw) {
          if (b.field.keywords.some((fk) => textHasKeyword(kw, fk) || textHasKeyword(fk, kw))) {
            b.resumeKeywords.add(kw);
          }
        }
        for (const mk of missingKw) {
          if (b.field.keywords.some((fk) => textHasKeyword(mk, fk) || textHasKeyword(fk, mk))) {
            b.resumeMissingSkills.add(mk);
          }
        }
      }
    }
  }

  // 3. Study Hub signals (opened guides + saved study notes)
  const combinedStudyItems = [];
  for (const entry of studyHistory || []) {
    if (entry?.resourceId) combinedStudyItems.push(entry);
  }
  for (const resId of noteResourceIds || []) {
    if (resId && !combinedStudyItems.some((e) => e.resourceId === resId)) {
      const res = resourceMap.get(resId);
      combinedStudyItems.push({
        resourceId: resId,
        subject: res?.subject || '',
        title: res?.title || ''
      });
    }
  }

  for (const item of combinedStudyItems) {
    const res = resourceMap.get(item.resourceId);
    const studyText = [
      item.subject,
      res?.subject,
      item.title,
      res?.title
    ]
      .filter(Boolean)
      .join(' ');
    const matchedIds = matchFieldsForText(studyText);
    for (const fId of matchedIds.slice(0, 2)) {
      const b = buckets.get(fId);
      if (!b) continue;
      b.studyResourceIds.add(item.resourceId);
      if (item.title || res?.title) {
        b.studyTitles.add(item.title || res?.title);
      }
    }
  }

  // Score every field across all 3 pillars
  const scoredFields = [];
  for (const b of buckets.values()) {
    const perfCount = b.perfScores.length;
    const avgPerf = perfCount
      ? Math.round(b.perfScores.reduce((sum, s) => sum + s, 0) / perfCount)
      : 0;
    const studyCount = b.studyResourceIds.size;
    const resumeSkillCount = b.resumeKeywords.size;
    const hasResumeRole = b.resumeRoles.size > 0;
    const hasResumeSignal = b.resumeCount > 0 || resumeSkillCount > 0 || hasResumeRole;

    if (perfCount === 0 && studyCount === 0 && !hasResumeSignal) {
      continue;
    }

    // Weighted composite points (max ~100+)
    const perfPoints = perfCount > 0 ? avgPerf * 0.48 + Math.min(perfCount, 5) * 5 : 0;
    const studyPoints = studyCount > 0 ? Math.min(studyCount, 4) * 9 : 0;
    const resumePoints = hasResumeSignal
      ? (hasResumeRole ? 16 : 0) +
        Math.min(resumeSkillCount, 6) * 4 +
        (b.resumeBestAts >= 70 ? 6 : 0)
      : 0;

    const totalPoints = Math.round(perfPoints + studyPoints + resumePoints);
    const pillarsActive = [perfCount > 0, studyCount > 0, hasResumeSignal].filter(Boolean).length;
    const fitPercentage = Math.max(
      52,
      Math.min(98, Math.round(45 + totalPoints * 0.45 + pillarsActive * 4))
    );

    const matchedSkillsList = [...b.resumeKeywords].slice(0, 5);
    const missingSkillsList = [...b.resumeMissingSkills].slice(0, 3);

    const performanceText =
      perfCount > 0
        ? `${avgPerf}% avg across ${perfCount} ${perfCount === 1 ? 'assessment' : 'assessments'}`
        : 'No quizzes or mock interviews in this field yet';

    const studyText =
      studyCount > 0
        ? `${studyCount} Study Hub ${studyCount === 1 ? 'guide' : 'guides'} reviewed`
        : 'No Study Hub guides opened in this field yet';

    const resumeText =
      matchedSkillsList.length > 0
        ? `Resume matches ${matchedSkillsList.slice(0, 3).join(', ')}`
        : hasResumeRole
          ? `Resume targets ${[...b.resumeRoles][0]}`
          : 'No matching resume scan yet';

    scoredFields.push({
      id: b.field.id,
      label: b.field.label,
      tagClass: b.field.tagClass,
      roles: b.field.roles,
      totalPoints,
      fitPercentage,
      pillarsActive,
      metrics: {
        avgPerf,
        perfCount,
        studyCount,
        resumeBestAts: b.resumeBestAts,
        matchedSkills: matchedSkillsList,
        missingSkills: missingSkillsList
      },
      evidence: {
        performance: performanceText,
        study: studyText,
        resume: resumeText
      }
    });
  }

  scoredFields.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return b.metrics.avgPerf - a.metrics.avgPerf;
  });

  if (scoredFields.length === 0) {
    return null;
  }

  const primary = scoredFields[0];
  const runnerUp = scoredFields[1] || null;

  // Build personalized explanation sentence
  const parts = [];
  if (primary.metrics.perfCount > 0) {
    parts.push(`your ${primary.metrics.avgPerf}% assessment performance`);
  }
  if (primary.metrics.studyCount > 0) {
    parts.push(
      `the ${primary.metrics.studyCount} Study Hub ${primary.metrics.studyCount === 1 ? 'guide' : 'guides'} you studied`
    );
  }
  if (primary.metrics.matchedSkills.length > 0) {
    parts.push(
      `your resume skills (${primary.metrics.matchedSkills.slice(0, 3).join(', ')})`
    );
  } else if (primary.evidence.resume !== 'No matching resume scan yet') {
    parts.push('your target resume profile');
  }

  const joinedParts =
    parts.length === 1
      ? parts[0]
      : parts.length === 2
        ? `${parts[0]} and ${parts[1]}`
        : `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;

  const summary = `Based on ${joinedParts}, you are well-positioned to excel in ${primary.label}.`;

  let nextStepTip = `Take a ${primary.label} mock interview or quiz to sharpen your readiness even further.`;
  if (primary.metrics.missingSkills.length > 0) {
    nextStepTip = `To boost your edge in ${primary.label}, consider adding or practicing: ${primary.metrics.missingSkills.join(', ')}.`;
  } else if (primary.metrics.studyCount === 0) {
    nextStepTip = `Explore ${primary.label} guides in Study Hub to reinforce your practical preparation.`;
  } else if (primary.evidence.resume === 'No matching resume scan yet') {
    nextStepTip = `Run an ATS Resume Scan for a ${primary.roles[0]} role to verify keyword alignment.`;
  }

  return {
    primary,
    runnerUp,
    allMatches: scoredFields.slice(0, 4),
    summary,
    nextStepTip
  };
}
