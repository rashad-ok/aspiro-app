import { getToken } from './apiService';

const AI_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/ai';

async function callAI(endpoint: string, body: Record<string, any> = {}) {
  const token = getToken();
  const res = await fetch(`${AI_BASE}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `AI request failed (${res.status})`);
  }
  return data;
}

export async function generateRoadmap(userData: any) {
  return callAI('roadmap', { userData });
}

export async function getTutorResponse(subject: string, concept: string, mode: 'simple' | 'interview' = 'simple') {
  return callAI('tutor', { subject, concept, mode });
}

export async function discoverCareers(answers: any) {
  return callAI('careers', { answers });
}

export async function analyzeResume(resumeText: string, targetRole: string, jobDescription = '') {
  return callAI('analyze-resume', { resumeText, targetRole, jobDescription });
}

export async function getMarketInsights() {
  return callAI('market-insights');
}

export async function generateStudyPlan(params: {
  courseOfStudy?: string;
  year?: string;
  targetRole?: string;
  favoriteSubjects?: string;
  weaknesses?: string;
  currentSkills?: string[];
  timeCommitment?: string;
}) {
  return callAI('study-plan', params);
}

export async function getSkillGapAnalysis(currentSkills: string[], targetRole: string) {
  return callAI('skill-gap', { currentSkills, targetRole });
}

export async function generateVideoAssessment(videoTitle: string, videoContent: string, numQuestions = 5) {
  return callAI('video-quiz', { videoTitle, videoContent, numQuestions });
}

export async function generateInterviewQuestion(mode: string, targetRole?: string, courseOfStudy?: string, previousQuestions: string[] = []) {
  return callAI('interview-question', { mode, targetRole, courseOfStudy, previousQuestions });
}

export async function analyzeInterview(transcript: string, mode: string, question?: string, targetRole?: string) {
  return callAI('analyze-interview', { transcript, mode, question, targetRole });
}

export async function executeCode(code: string, language: string) {
  return callAI('execute-code', { code, language });
}

export async function debugCode(code: string, language: string) {
  return callAI('debug-code', { code, language });
}

export const geminiService = {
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
  debugCode
};
