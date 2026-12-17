const { GoogleGenerativeAI } = require('@google/generative-ai');

const GEMINI_REQUEST_TIMEOUT_MS = 150_000;
const GEMINI_TIMEOUT_MESSAGE = `Gemini took longer than ${GEMINI_REQUEST_TIMEOUT_MS / 1000} seconds to respond. Please try again.`;

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODELS = [
  DEFAULT_GEMINI_MODEL,
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite-preview',
];

const createGeminiTimeoutError = () => {
  const error = new Error(GEMINI_TIMEOUT_MESSAGE);
  error.statusCode = 504;
  error.code = 'GEMINI_TIMEOUT';
  return error;
};

/**
 * Get Gemini model instance using passed key or environment variable
 */
const getGeminiModel = (customApiKey, modelName = DEFAULT_GEMINI_MODEL) => {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Gemini API key is required. Please set GEMINI_API_KEY in your environment or provide it in the request header.');
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: modelName });
};

const isModelUnavailableError = (error) => {
  const msg = error?.message || '';
  return /404|not found|no longer available|503|high demand|overloaded/i.test(msg);
};

const generateGeminiContent = async (
  modelOrKey,
  request,
  timeoutMs = GEMINI_REQUEST_TIMEOUT_MS,
  customApiKey = null
) => {
  const isModelInstance = modelOrKey && typeof modelOrKey.generateContent === 'function';
  if (isModelInstance && !customApiKey && !process.env.GEMINI_API_KEY) {
    try {
      return await modelOrKey.generateContent(request, { timeout: timeoutMs });
    } catch (error) {
      if (/abort|timeout/i.test(error?.message || '')) {
        throw createGeminiTimeoutError();
      }
      throw error;
    }
  }

  const modelsToTry = Array.from(new Set(FALLBACK_GEMINI_MODELS));
  let lastError = null;

  for (let i = 0; i < modelsToTry.length; i += 1) {
    const targetModel = i === 0 && isModelInstance
      ? modelOrKey
      : getGeminiModel(customApiKey, modelsToTry[i]);

    try {
      return await targetModel.generateContent(request, { timeout: timeoutMs });
    } catch (error) {
      lastError = error;
      if (/abort|timeout/i.test(error?.message || '')) {
        throw createGeminiTimeoutError();
      }
      if (isModelUnavailableError(error) && i < modelsToTry.length - 1) {
        continue;
      }
      throw error;
    }
  }

  throw lastError;
};

/**
 * Helper to safely parse JSON from Gemini's text response
 */
const parseGeminiJSON = (rawText) => {
  try {
    let clean = rawText.trim();
    const fencedJson = clean.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (fencedJson) {
      clean = fencedJson[1];
    }
    return JSON.parse(clean.trim());
  } catch {
    throw new Error('Could not parse AI response into structured JSON.');
  }
};

/**
 * Extract summary and key skills from a resume
 */
const extractSkillsFromResume = async (resumeText, customApiKey) => {
  const model = getGeminiModel(customApiKey);

  const prompt = `
You are an expert technical recruiter and resume reviewer for internship candidates.
Analyze the following resume text and extract every individual technical skill, programming language, framework, database, cloud/dev tool, and core CS competency explicitly demonstrated in the resume, along with a concise 2-3 sentence experience summary.

Rules for "detectedSkills":
- Return clean, concise, individual skill names (1-3 words each, e.g. "JavaScript", "React.js", "Node.js", "MongoDB", "C++", "Tailwind CSS", "RESTful APIs", "Git", "Data Structures & Algorithms").
- Do NOT group multiple technologies into a single long sentence or parenthetical list.
- Only include skills genuinely present in the resume text.

Resume:
"""
${resumeText.slice(0, 10000)}
"""

Return ONLY a valid JSON object with the following schema:
{
  "detectedSkills": ["Skill 1", "Skill 2"],
  "experienceSummary": "Concise 2-3 sentence overview of candidate profile and key domains."
}
Do not include any markdown wrappers or preamble outside the json.
`;

  const result = await generateGeminiContent(
    model,
    {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    },
    GEMINI_REQUEST_TIMEOUT_MS,
    customApiKey
  );
  const responseText = result.response.text();
  const parsed = parseGeminiJSON(responseText);

  const rawSkills = Array.isArray(parsed?.detectedSkills) ? parsed.detectedSkills : [];
  const seen = new Set();
  const detectedSkills = [];
  rawSkills.forEach((s) => {
    if (typeof s !== 'string') return;
    const trimmed = s.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      detectedSkills.push(trimmed);
    }
  });

  return {
    detectedSkills,
    experienceSummary: typeof parsed?.experienceSummary === 'string' ? parsed.experienceSummary.trim() : '',
  };
};

/**
 * Analyze Resume against Job Description
 * Generates match score, breakdown, gap analysis, and recommendations
 */
const analyzeJobMatch = async (resumeText, jobTitle, jobDescription, customApiKey) => {
  const model = getGeminiModel(customApiKey);

  const prompt = `
You are a senior technical hiring manager and internship career coach.
Analyze the provided candidate's resume against the target internship job description.

Job Title: ${jobTitle}
Job Description:
"""
${jobDescription.slice(0, 8000)}
"""

Candidate Resume:
"""
${resumeText.slice(0, 10000)}
"""

Perform a comprehensive evaluation and provide:
1. An overall matchScore (0 to 100, where 100 is an exact match).
2. A scoreBreakdown object with percentage scores (0 to 100) for:
   - technicalSkills: match on programming languages, frameworks, developer tools.
   - experience: relevant project work, internships, coursework.
   - softSkills: communication, teamwork, problem solving, leadership.
   - education: relevant degree/major, coursework, academic standing.
3. summaryVerdict: A 2-3 sentence executive assessment summarizing why the candidate fits or where they fall short for this internship.
4. matchedSkills: List of skills and qualifications the candidate definitely has that match the job requirements.
5. missingSkills: Array of skill gap objects, each with:
   - "name": Skill or requirement name
   - "priority": exactly one of "Critical", "Important", "Nice to have"
   - "recommendation": Concrete advice on how to quickly learn or demonstrate this skill (e.g. build a specific project, take a course, study documentation).
6. improvementSuggestions: List of 3 to 5 actionable high-impact suggestions to boost the candidate's chances for this internship.
7. resumeBulletSuggestions: List of 3 to 4 tailored, quantified resume bullet points the candidate could adapt or add to make their existing projects directly address this job description.

Return ONLY a valid JSON object strictly adhering to this structure:
{
  "matchScore": 78,
  "scoreBreakdown": {
    "technicalSkills": 80,
    "experience": 70,
    "softSkills": 85,
    "education": 90
  },
  "summaryVerdict": "...",
  "matchedSkills": ["..."],
  "missingSkills": [
    {
      "name": "...",
      "priority": "Critical",
      "recommendation": "..."
    }
  ],
  "improvementSuggestions": ["..."],
  "resumeBulletSuggestions": ["..."]
}
`;

  const result = await generateGeminiContent(
    model,
    {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    },
    GEMINI_REQUEST_TIMEOUT_MS,
    customApiKey
  );
  const responseText = result.response.text();
  return parseGeminiJSON(responseText);
};

/**
 * Generate and validate a resume-grounded interview preparation guide.
 */
const generateInterviewQuestions = async (
  jobTitle,
  company,
  jobDescription,
  resumeText,
  customApiKey
) => {
  const model = getGeminiModel(customApiKey);

  const prompt = `
You are a lead technical interviewer and HR director creating a personalized interview guide for an internship candidate.
Role: ${jobTitle}
Company: ${company || 'Technology Company'}
Job Description:
"""
${jobDescription.slice(0, 8000)}
"""

Candidate resume:
"""
${resumeText.slice(0, 10000)}
"""

Use the candidate's actual skills, projects, coursework, experience, and gaps from the resume together with the responsibilities and requirements in the job description. Questions, scenarios, answer outlines, and tips must be specifically grounded in both; do not use generic templates or claim the candidate has experience not shown in the resume. If evidence is limited, frame questions around relevant transferable skills and learning approach.

Return ONLY one valid JSON object with exactly these four top-level keys, exactly these array counts, and exactly the listed fields on each object. All text values must be non-empty strings. Requirements:
- technicalQuestions has exactly 5 objects; each has question, category, difficulty, keyConcepts, sampleAnswerOutline. difficulty is exactly Easy, Medium, or Hard; keyConcepts is an array of 2-4 non-empty strings.
- hrQuestions has exactly 4 objects; each has question, purpose, starTip, sampleResponseGuidance.
- situationalQuestions has exactly 3 objects; each has scenario, question, bestApproach. The scenarios are realistic internship workplace challenges tailored to this role.
- generalTips has exactly 4 practical, actionable tips tailored to this role and job description.

Use this exact shape (the sample text is illustrative):
{
  "technicalQuestions": [
    {
      "question": "...",
      "category": "...",
      "difficulty": "Easy",
      "keyConcepts": ["...", "..."],
      "sampleAnswerOutline": "..."
    }
  ],
  "hrQuestions": [
    {
      "question": "...",
      "purpose": "...",
      "starTip": "...",
      "sampleResponseGuidance": "..."
    }
  ],
  "situationalQuestions": [
    {
      "scenario": "...",
      "question": "...",
      "bestApproach": "..."
    }
  ],
  "generalTips": ["...", "...", "...", "..."]
}
Do not include markdown, comments, extra keys, or text outside the JSON.
`;

  const expectedKeys = {
    technicalQuestions: ['question', 'category', 'difficulty', 'keyConcepts', 'sampleAnswerOutline'],
    hrQuestions: ['question', 'purpose', 'starTip', 'sampleResponseGuidance'],
    situationalQuestions: ['scenario', 'question', 'bestApproach'],
  };
  const validate = (data) => {
    const issues = [];
    const topLevelKeys = ['technicalQuestions', 'hrQuestions', 'situationalQuestions', 'generalTips'];
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return ['The response must be a JSON object.'];
    }

    if (Object.keys(data).length !== topLevelKeys.length ||
        topLevelKeys.some((key) => !Object.prototype.hasOwnProperty.call(data, key))) {
      issues.push(`The response must contain exactly these top-level keys: ${topLevelKeys.join(', ')}.`);
    }

    const expectedCounts = {
      technicalQuestions: 5,
      hrQuestions: 4,
      situationalQuestions: 3,
      generalTips: 4,
    };

    Object.entries(expectedCounts).forEach(([section, count]) => {
      if (!Array.isArray(data[section]) || data[section].length !== count) {
        issues.push(`${section} must contain exactly ${count} items.`);
        return;
      }

      data[section].forEach((item, index) => {
        if (section === 'generalTips') {
          if (typeof item !== 'string' || !item.trim()) {
            issues.push(`generalTips item ${index + 1} must be a non-empty string.`);
          }
          return;
        }

        const fields = expectedKeys[section];
        if (!item || typeof item !== 'object' || Array.isArray(item) ||
            Object.keys(item).length !== fields.length ||
            fields.some((field) => !Object.prototype.hasOwnProperty.call(item, field))) {
          issues.push(`${section} item ${index + 1} must contain exactly: ${fields.join(', ')}.`);
          return;
        }

        fields.forEach((field) => {
          if (field === 'keyConcepts') {
            if (!Array.isArray(item[field]) || item[field].length < 2 || item[field].length > 4 ||
                item[field].some((concept) => typeof concept !== 'string' || !concept.trim())) {
              issues.push(`technicalQuestions item ${index + 1} keyConcepts must contain 2-4 non-empty strings.`);
            }
          } else if (typeof item[field] !== 'string' || !item[field].trim()) {
            issues.push(`${section} item ${index + 1} ${field} must be a non-empty string.`);
          }
        });

        if (section === 'technicalQuestions' &&
            !['Easy', 'Medium', 'Hard'].includes(item.difficulty)) {
          issues.push(`technicalQuestions item ${index + 1} difficulty must be Easy, Medium, or Hard.`);
        }
      });
    });

    return issues;
  };

  let correction = '';
  const deadline = Date.now() + GEMINI_REQUEST_TIMEOUT_MS;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      throw createGeminiTimeoutError();
    }

    const result = await generateGeminiContent(
      model,
      {
        contents: [{ role: 'user', parts: [{ text: `${prompt}${correction}` }] }],
        generationConfig: { responseMimeType: 'application/json' },
      },
      remainingMs,
      customApiKey
    );

    let response;
    try {
      response = parseGeminiJSON(result.response.text());
    } catch (error) {
      correction = `\nThe previous response was invalid: ${error.message} Regenerate the complete JSON object, following the schema exactly.`;
      continue;
    }

    const issues = validate(response);
    if (issues.length === 0) {
      return response;
    }
    correction = `\nThe previous response failed validation: ${issues.join(' ')} Regenerate the complete JSON object and correct every issue.`;
  }

  const error = new Error(
    'Gemini could not generate a valid interview guide after retrying. Please try again.'
  );
  error.statusCode = 502;
  throw error;
};

module.exports = {
  getGeminiModel,
  extractSkillsFromResume,
  analyzeJobMatch,
  generateInterviewQuestions,
};
