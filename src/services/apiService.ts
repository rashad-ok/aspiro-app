const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api';

export function getToken(): string | null {
  return localStorage.getItem('aspiro_token');
}

function setToken(token: string) {
  localStorage.setItem('aspiro_token', token);
}

export function clearToken() {
  localStorage.removeItem('aspiro_token');
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function signup(name: string, email: string, password: string, role: 'student' | 'staff' = 'student', staffCode = '') {
  const data = await request('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, role, staffCode }),
  });
  setToken(data.token);
  return data.user;
}

export async function login(email: string, password: string) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  return data.user;
}

export async function getMyProfile() {
  return request('/users/me');
}

export async function updateMyProfile(fields: Record<string, any>) {
  return request('/users/me', { method: 'PUT', body: JSON.stringify(fields) });
}

export async function recordQuizResult(payload: { videoId: string; videoTitle: string; module: string; score: number; total: number }) {
  return request('/users/me/quiz-result', { method: 'POST', body: JSON.stringify(payload) });
}

export async function recordInterviewResult(payload: { mode: string; question: string; score: number; technicalAccuracy: number; confidence: number; communication: number }) {
  return request('/users/me/interview-result', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getCohortAnalytics() {
  return request('/users/cohort');
}

export async function listJobs() {
  return request('/jobs');
}

export async function postJob(job: { company: string; role: string; location?: string; salary?: string; required_skills?: string[] }) {
  return request('/jobs', { method: 'POST', body: JSON.stringify(job) });
}

export async function deleteJob(jobId: number) {
  return request(`/jobs/${jobId}`, { method: 'DELETE' });
}

export async function applyToJob(jobId: number, matchScore: number) {
  return request(`/jobs/${jobId}/apply`, { method: 'POST', body: JSON.stringify({ matchScore }) });
}

export async function getJobApplicants(jobId: number) {
  return request(`/jobs/${jobId}/applicants`);
}

export async function updateApplicantStatus(jobId: number, appId: number, status: string, staffNote = '') {
  return request(`/jobs/${jobId}/applicants/${appId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, staffNote }),
  });
}

export async function fetchYouTubeChannelVideos() {
  return request('/youtube/channel');
}

export async function updateYouTubeChannelUrl(channelUrl: string) {
  return request('/youtube/channel', { method: 'PUT', body: JSON.stringify({ channelUrl }) });
}

export async function fetchYouTubeTranscript(videoId: string) {
  return request(`/youtube/transcript/${encodeURIComponent(videoId)}`);
}
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}