const { GoogleGenAI, Type } = require('@google/genai');

function getAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined in the backend .env file.');
  }
  return new GoogleGenAI({ apiKey });
}

async function withRetry(fn, retries = 3, delayMs = 1500) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const message = err?.message || '';
      const isOverloaded = message.includes('UNAVAILABLE') || message.includes('"code":503') || message.includes('high demand');
      const isLastAttempt = attempt === retries;
      if (!isOverloaded || isLastAttempt) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }
  throw new Error('Unreachable');
}

async function generateRoadmap(userData) {
  const ai = getAI();
  const prompt = `Generate a personalized career roadmap for a student:
    Degree: ${userData.degree}
    Branch: ${userData.branch}
    Year: ${userData.year}
    Goal: ${userData.goal}
    
    Return JSON with:
    - subjects: Array of { name: string, description: string, skills: string[], projects: string[] }
    - dailyRecommendation: string
    - weakAreas: string[]`;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subjects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                projects: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            }
          },
          dailyRecommendation: { type: Type.STRING },
          weakAreas: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      }
    }
  }));

  return JSON.parse(response.text || "{}");
}

async function getTutorResponse(subject, concept, mode = 'simple') {
  const ai = getAI();
  const prompt = `Explain "${concept}" in the context of "${subject}". 
    Mode: ${mode === 'simple' ? 'Clear intuition and analogies' : 'Technical interview depth with formulas and edge cases'}.`;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
  }));

  return response.text;
}

async function discoverCareers(answers) {
  const ai = getAI();
  const prompt = `Suggest top 5 career matches for:
    Interests: ${answers.interests}
    Favorite Subjects: ${answers.subjects}
    Work Style: ${answers.workStyle}
    Strengths: ${answers.strengths}
    Weaknesses: ${answers.weaknesses}`;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            compatibility: { type: Type.NUMBER },
            explanation: { type: Type.STRING },
            salaryRange: { type: Type.STRING },
            demand: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
            requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    }
  }));

  return JSON.parse(response.text || "[]");
}

async function analyzeResume(resumeText, targetRole, jobDescription = '') {
  const ai = getAI();
  const jdBlock = jobDescription.trim()
    ? `Target Job Description Provided by Student:
"${jobDescription.trim()}"`
    : `No specific JD pasted; benchmark against standard industry requirements for "${targetRole}".`;

  const prompt = `You are an enterprise Applicant Tracking System (ATS) parser and technical recruiter.
    Audit this resume for the target role of "${targetRole}".
    ${jdBlock}

    Resume Text:
    "${resumeText}"

    Score strictly on 4 real ATS attributes (0-100 each):
    1. score: Overall ATS compatibility score (0-100)
    2. keywordMatch: Role & technical keyword alignment (0-100)
    3. impactScore: Quantifiable metrics & strong action verbs in bullets (0-100)
    4. formattingScore: Section clarity, completeness, and parser readability (0-100)
    Also return:
    - suggestions: string[] (3-4 specific, actionable edits)
    - missingKeywords: string[] (5-8 exact technical/domain keywords missing from the resume)`;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          keywordMatch: { type: Type.NUMBER },
          impactScore: { type: Type.NUMBER },
          formattingScore: { type: Type.NUMBER },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["score", "keywordMatch", "impactScore", "formattingScore", "suggestions", "missingKeywords"]
      }
    }
  }));

  return JSON.parse(response.text || "{}");
}

async function getMarketInsights() {
  const ai = getAI();
  const prompt = `Provide current job market insights for engineering roles. Return JSON with trendingSkills and demandedLanguages.`;
  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          trendingSkills: {
            type: Type.ARRAY,
            items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, growth: { type: Type.NUMBER } } }
          },
          demandedLanguages: {
            type: Type.ARRAY,
            items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, value: { type: Type.NUMBER } } }
          }
        }
      }
    }
  }));
  return JSON.parse(response.text || "{}");
}

async function generateStudyPlan(params) {
  const ai = getAI();
  const {
    courseOfStudy = 'Engineering',
    year = 'Undergraduate',
    targetRole = 'Core / Software Engineer',
    favoriteSubjects = 'Circuit Analysis',
    weaknesses = 'System design & technical interviews',
    currentSkills = [],
    timeCommitment = '12 hours/week'
  } = params;

  const prompt = `Build a tailored 6-day (Monday–Saturday) weekly study plan strictly aligned with this student's academic program and career target:
    - Degree / Course of Study: ${courseOfStudy} (${year})
    - Career Aim / Target Role: ${targetRole}
    - Core Subjects Studying: ${favoriteSubjects}
    - Current Skills: ${Array.isArray(currentSkills) && currentSkills.length ? currentSkills.join(', ') : 'Foundational coursework'}
    - Weak Areas / Skills to Build: ${weaknesses}
    - Weekly Time Commitment: ${timeCommitment}

    Return JSON with:
    - schedule: Array of 6 objects { day: string, topic: string, duration: string, tasks: string[] }
    - skillsToBuild: string[] (4 specific skills this student must master for their goal)
    - focusAreas: string[] (3 high-priority weekly milestones)`;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          schedule: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING },
                topic: { type: Type.STRING },
                duration: { type: Type.STRING },
                tasks: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["day", "topic", "duration", "tasks"]
            }
          },
          skillsToBuild: { type: Type.ARRAY, items: { type: Type.STRING } },
          focusAreas: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["schedule", "skillsToBuild", "focusAreas"]
      }
    }
  }));

  return JSON.parse(response.text || "{}");
}

async function getSkillGapAnalysis(currentSkills, targetRole) {
  const ai = getAI();
  const prompt = `Compare current skills [${currentSkills.join(', ')}] with requirements for ${targetRole}.`;
  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          matchPercentage: { type: Type.NUMBER },
          missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          radarData: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: { subject: { type: Type.STRING }, current: { type: Type.NUMBER }, target: { type: Type.NUMBER } }
            }
          }
        }
      }
    }
  }));
  return JSON.parse(response.text || "{}");
}

async function generateVideoAssessment(videoTitle, videoContent, numQuestions = 5) {
  const ai = getAI();
  const prompt = `Create a ${numQuestions}-question multiple-choice assessment strictly based on the concepts, formulas, and problem steps taught in this video lecture:
    
    Video Title: "${videoTitle}"
    Lecture Content / Transcript:
    "${videoContent}"

    Rules:
    - Every question must directly test concepts or problem-solving steps from the lecture above.
    - Provide 4 distinct options per question.
    - "correctIndex" must be 0, 1, 2, or 3.
    - "explanation" must clearly explain why the correct option is right based on the lecture.

    Return JSON matching the schema.`;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.NUMBER },
                explanation: { type: Type.STRING }
              },
              required: ["question", "options", "correctIndex", "explanation"]
            }
          }
        },
        required: ["questions"]
      }
    }
  }));

  return JSON.parse(response.text || '{"questions":[]}');
}

async function generateInterviewQuestion(mode, targetRole = 'Engineer', courseOfStudy = 'Engineering', previousQuestions = []) {
  const ai = getAI();
  const avoidText = previousQuestions.length
    ? `Do NOT repeat or closely rephrase any of these previously asked questions: ${previousQuestions.join(' | ')}`
    : '';

  const prompt = `You are a principal interviewer conducting a ${mode} interview for a ${targetRole} candidate (Academic background: ${courseOfStudy}).
    Generate ONE realistic, focused interview question tailored to the "${mode}" round and the candidate's target role.
    ${avoidText}

    Return JSON with:
    - question: string
    - focusArea: string (specific competency tested)
    - expectedPoints: string[] (3 concrete points a strong answer must cover)`;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          focusArea: { type: Type.STRING },
          expectedPoints: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["question", "focusArea", "expectedPoints"]
      }
    }
  }));

  return JSON.parse(response.text || "{}");
}

async function analyzeInterview(transcript, mode, question = '', targetRole = 'Engineer') {
  const ai = getAI();
  const prompt = `You are a calibrated hiring bar-raiser evaluating a candidate's response in a ${mode} interview.
    Target Role: ${targetRole}
    Interview Round: ${mode}
    Question Asked: "${question}"
    Candidate Response Transcript: "${transcript}"

    Strict Calibration Rules:
    - Grade strictly against whether the response answers the specific question asked with technical precision, structure, and depth.
    - If the response is off-topic, generic, or a single shallow sentence, score it under 35 across all dimensions.
    - Extract exact filler/hedging words present in the transcript (e.g. "um", "uh", "like", "basically", "actually", "sort of", "you know"). If none exist, return [].
    - Return 4 calibrated scores (0-100):
      * score: Overall weighted interview score
      * technicalAccuracy: Domain/concept correctness and depth
      * confidence: Decisiveness, ownership, and clarity of reasoning
      * communication: Structure (e.g., STAR method or logical step-by-step flow) and conciseness
    - Provide 2-3 specific suggestions and a complete 10/10 "improvedAnswer" tailored to the exact question asked.`;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          technicalAccuracy: { type: Type.NUMBER },
          confidence: { type: Type.NUMBER },
          communication: { type: Type.NUMBER },
          fillerWords: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvedAnswer: { type: Type.STRING }
        },
        required: ["score", "technicalAccuracy", "confidence", "communication", "fillerWords", "suggestions", "improvedAnswer"]
      }
    }
  }));

  return JSON.parse(response.text || "{}");
}

async function executeCode(code, language) {
  const ai = getAI();
  const prompt = `Execute/compile the following ${language} code and output ONLY the exact console stdout/stderr without markdown fences or wrapper text:
    \`\`\`${language}
    ${code}
    \`\`\``;
  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
  }));
  return response.text?.trim() || "Program executed with no output.";
}

async function debugCode(code, language) {
  const ai = getAI();
  const prompt = `Analyze this ${language} code for bugs, complexity, and optimizations:
    \`\`\`${language}
    ${code}
    \`\`\``;
  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          complexity: { type: Type.STRING },
          findings: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          optimizedCode: { type: Type.STRING }
        },
        required: ["complexity", "findings", "suggestions", "optimizedCode"]
      }
    }
  }));
  return JSON.parse(response.text || "{}");
}

module.exports = {
  generateRoadmap,
  getTutorResponse,
  discoverCareers,
  analyzeResume,
  getMarketInsights,
  generateStudyPlan,
  getSkillGapAnalysis,
  generateVideoAssessment,
  generateInterviewQuestion,
  analyzeInterview,
  executeCode,
  debugCode,
};
