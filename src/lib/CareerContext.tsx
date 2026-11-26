import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  getToken,
  clearToken,
  getMyProfile,
  updateMyProfile as apiUpdateProfile,
  recordQuizResult as apiRecordQuiz,
  recordInterviewResult as apiRecordInterview,
} from '../services/apiService';

export interface UserAnalytics {
  placementReadiness: number | null;
  hasAnyAssessment: boolean;
  avgQuiz: number | null;
  avgInterviewOverall: number | null;
  quizzesCompleted: number;
  interviewsCompleted: number;
  bestQuizByVideo: Record<string, number>;
  recentInterviews: any[];
  competencyRadar: { subject: string; score: number; fullMark: number }[];
  checklist: { id: string; title: string; completed: boolean; xp: number; detail: string }[];
  appliedJobIds: number[];
}

const EMPTY_ANALYTICS: UserAnalytics = {
  placementReadiness: null,
  hasAnyAssessment: false,
  avgQuiz: null,
  avgInterviewOverall: null,
  quizzesCompleted: 0,
  interviewsCompleted: 0,
  bestQuizByVideo: {},
  recentInterviews: [],
  competencyRadar: [
    { subject: 'Domain Mastery', score: 0, fullMark: 100 },
    { subject: 'Problem Solving', score: 0, fullMark: 100 },
    { subject: 'Communication', score: 0, fullMark: 100 },
    { subject: 'ATS Resume', score: 0, fullMark: 100 },
    { subject: 'Interview Depth', score: 0, fullMark: 100 },
    { subject: 'Delivery & Poise', score: 0, fullMark: 100 },
  ],
  checklist: [],
  appliedJobIds: [],
};

interface CareerContextType {
  user: any;
  analytics: UserAnalytics;
  roadmap: any;
  xp: number;
  level: string;
  streak: number;
  resumeAnalysis: any;
  authChecked: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  refreshProfile: () => Promise<void>;
  updateUser: (user: any) => void;
  updateRoadmap: (roadmap: any) => void;
  updateResumeAnalysis: (analysis: any) => Promise<void>;
  saveProfileToBackend: (fields: Record<string, any>) => Promise<void>;
  saveQuizAttempt: (payload: { videoId: string; videoTitle: string; module: string; score: number; total: number }) => Promise<void>;
  saveInterviewAttempt: (payload: { mode: string; question: string; score: number; technicalAccuracy: number; confidence: number; communication: number }) => Promise<void>;
  logout: () => void;
}

const CareerContext = createContext<CareerContextType | undefined>(undefined);

const LEVELS = [
  { name: 'Explorer', minXP: 0 },
  { name: 'Learner', minXP: 250 },
  { name: 'Builder', minXP: 750 },
  { name: 'Professional', minXP: 1500 },
  { name: 'Industry Ready', minXP: 3000 },
];

function computeLevel(xp: number) {
  return LEVELS.reduce((acc, curr) => (xp >= curr.minXP ? curr.name : acc), 'Explorer');
}

export const CareerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any>(null);
  const [analytics, setAnalytics] = useState<UserAnalytics>(EMPTY_ANALYTICS);
  const [roadmap, setRoadmap] = useState<any>(() => {
    const saved = localStorage.getItem('aspiro_roadmap');
    return saved ? JSON.parse(saved) : null;
  });
  const [resumeAnalysis, setResumeAnalysis] = useState<any>(() => {
    const saved = localStorage.getItem('aspiro_resume_audit');
    return saved ? JSON.parse(saved) : null;
  });
  const [authChecked, setAuthChecked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const applyServerPayload = (payload: any) => {
    if (payload?.user) setUser(payload.user);
    if (payload?.analytics) setAnalytics(payload.analytics);
  };

  const refreshProfile = async () => {
    const payload = await getMyProfile();
    applyServerPayload(payload);
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    getMyProfile()
      .then((payload) => {
        applyServerPayload(payload);
        setAuthChecked(true);
      })
      .catch(() => {
        clearToken();
        setUser(null);
        setAnalytics(EMPTY_ANALYTICS);
        setAuthChecked(true);
      });
  }, []);

  const updateUser = (u: any) => setUser(u);

  const updateRoadmap = (r: any) => {
    setRoadmap(r);
    localStorage.setItem('aspiro_roadmap', JSON.stringify(r));
  };

  const updateResumeAnalysis = async (analysis: any) => {
    setResumeAnalysis(analysis);
    localStorage.setItem('aspiro_resume_audit', JSON.stringify(analysis));
    if (typeof analysis?.score === 'number') {
      const payload = await apiUpdateProfile({ ats_score: Math.round(analysis.score) });
      applyServerPayload(payload);
    }
  };

  const saveProfileToBackend = async (fields: Record<string, any>) => {
    const payload = await apiUpdateProfile(fields);
    applyServerPayload(payload);
  };

  const saveQuizAttempt = async (quizPayload: { videoId: string; videoTitle: string; module: string; score: number; total: number }) => {
    const payload = await apiRecordQuiz(quizPayload);
    applyServerPayload(payload);
  };

  const saveInterviewAttempt = async (intPayload: { mode: string; question: string; score: number; technicalAccuracy: number; confidence: number; communication: number }) => {
    const payload = await apiRecordInterview(intPayload);
    applyServerPayload(payload);
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setAnalytics(EMPTY_ANALYTICS);
  };

  const xp = user?.xp ?? 0;
  const level = computeLevel(xp);
  const streak = user?.streak ?? 1;

  return (
    <CareerContext.Provider
      value={{
        user,
        analytics,
        roadmap,
        xp,
        level,
        streak,
        resumeAnalysis,
        authChecked,
        searchQuery,
        setSearchQuery,
        refreshProfile,
        updateUser,
        updateRoadmap,
        updateResumeAnalysis,
        saveProfileToBackend,
        saveQuizAttempt,
        saveInterviewAttempt,
        logout,
      }}
    >
      {children}
    </CareerContext.Provider>
  );
};

export const useCareer = () => {
  const context = useContext(CareerContext);
  if (context === undefined) {
    throw new Error('useCareer must be used within a CareerProvider');
  }
  return context;
};
