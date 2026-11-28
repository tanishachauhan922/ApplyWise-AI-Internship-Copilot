const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Get Gemini model instance using passed key or environment variable
 */
const getGeminiModel = (customApiKey, modelName = 'gemini-3.8-flash') => {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Gemini API key is required. Please set GEMINI_API_KEY in your environment or provide it in the request header.');
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: modelName });
};

/**
 * Helper to safely parse JSON from Gemini's text response
 */
const parseGeminiJSON = (rawText) => {
  try {
    let clean = rawText.trim();
    // Remove markdown json code block if present
    if (clean.startsWith('```json')) {
      clean = clean.replace(/^```json\s*/i, '').replace(/```\s*$/i, '');
    } else if (clean.startsWith('```')) {
      clean = clean.replace(/^```\s*/, '').replace(/```\s*$/i, '');
    }
    return JSON.parse(clean.trim());
  } catch (err) {
    console.error('Failed to parse Gemini response as JSON:', rawText);
    throw new Error('Could not parse AI response into structured data. Please try again.');
  }
};

/**
 * Extract summary and key skills from a resume
 */
const extractSkillsFromResume = async (resumeText, customApiKey) => {
  const model = getGeminiModel(customApiKey);

  const prompt = `
You are an expert technical recruiter and resume reviewer for internship candidates.
Analyze the following resume text and extract the candidate's core technical skills, soft skills, and a brief 2-3 sentence experience summary.

Resume:
"""
${resumeText.slice(0, 10000)}
"""

Return ONLY a valid JSON object with the following schema:
{
  "detectedSkills": ["Skill 1", "Skill 2", ...],
  "experienceSummary": "Concise 2-3 sentence overview of candidate profile and key domains."
}
Do not include any markdown wrappers or preamble outside the json.
`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  return parseGeminiJSON(responseText);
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

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  return parseGeminiJSON(responseText);
};

/**
 * Generate AI Interview Preparation Questions (Technical + HR + Situational)
 */
const generateInterviewQuestions = async (jobTitle, company, jobDescription, customApiKey) => {
  const model = getGeminiModel(customApiKey);

  const prompt = `
You are a lead technical interviewer and HR director preparing an interview prep kit for an internship candidate.
Role: ${jobTitle}
Company: ${company || 'Technology Company'}
Job Description:
"""
${jobDescription.slice(0, 8000)}
"""

Generate a targeted internship interview preparation guide. Include:
1. technicalQuestions: 5 technical questions likely to be asked for this internship. Each item should have:
   - "question": The exact question.
   - "category": e.g. "Data Structures", "System Design Basics", "React / Frontend", "Database & SQL", "APIs".
   - "difficulty": "Easy", "Medium", or "Hard".
   - "keyConcepts": Array of 2-4 key technical terms or concepts the interviewer is testing for.
   - "sampleAnswerOutline": A clear, structured outline or high-level model answer to impress the interviewer.

2. hrQuestions: 4 behavioral & HR questions tailored to internship candidates. Each item should have:
   - "question": Behavioral question (e.g., "Tell me about a time you resolved a merge conflict or group disagreement").
   - "purpose": Why the recruiter asks this question.
   - "starTip": Specific tip on how to structure the Situation, Task, Action, and Result.
   - "sampleResponseGuidance": Key elements to include in the story.

3. situationalQuestions: 3 situational role-specific scenarios an intern will encounter. Each item should have:
   - "scenario": Brief workplace scenario.
   - "question": "What would you do?" question.
   - "bestApproach": Recommended professional and proactive approach.

4. generalTips: 4 specific tips for succeeding in interviews for this exact role.

Return ONLY a valid JSON object strictly adhering to this structure:
{
  "technicalQuestions": [
    {
      "question": "...",
      "category": "...",
      "difficulty": "Medium",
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
  "generalTips": ["..."]
}
`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  return parseGeminiJSON(responseText);
};

module.exports = {
  getGeminiModel,
  extractSkillsFromResume,
  analyzeJobMatch,
  generateInterviewQuestions,
};
