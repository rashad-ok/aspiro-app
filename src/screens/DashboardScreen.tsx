import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  Flame,
  CheckCircle2,
  Trophy,
  BookOpen,
  Mic2,
  FileText,
  ArrowRight,
  Users
} from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { useCareer } from '../lib/CareerContext';
import { getCohortAnalytics } from '../services/apiService';
import { cn } from '../lib/utils';
import { GlassCard, HolographicButton } from '../components/UI';

interface DashboardProps {
  onNavigate: (screen: string) => void;
}

export default function DashboardScreen({ onNavigate }: DashboardProps) {
  const { user, analytics, xp, level } = useCareer();
  const isStaff = user?.role === 'staff';
  const [cohort, setCohort] = useState<any[]>([]);
  const [loadingCohort, setLoadingCohort] = useState(false);

  useEffect(() => {
    if (isStaff) {
      setLoadingCohort(true);
      getCohortAnalytics()
        .then((res) => setCohort(res.students || []))
        .catch((err) => console.error('Cohort fetch failed:', err))
        .finally(() => setLoadingCohort(false));
    }
  }, [isStaff]);

  if (isStaff) {
    const assessedCount = cohort.filter((s) => s.quizzesCompleted > 0 || s.interviewsCompleted > 0).length;
    return (
      <div className="space-y-8">
        <div>
          <p className="eyebrow mb-1">Faculty &amp; Placement Cell</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">Student Cohort Performance</h2>
          <p className="text-muted text-sm mt-1">Live assessment marks, mock interview averages, and ATS resume readiness across registered students.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <GlassCard className="p-5">
            <p className="text-xs text-muted font-medium">Registered Students</p>
            <p className="text-3xl font-bold numeral mt-1">{cohort.length}</p>
          </GlassCard>
          <GlassCard className="p-5">
            <p className="text-xs text-muted font-medium">Active Learners Assessed</p>
            <p className="text-3xl font-bold numeral text-accent mt-1">{assessedCount}</p>
          </GlassCard>
          <GlassCard className="p-5">
            <p className="text-xs text-muted font-medium">Total Job Applications</p>
            <p className="text-3xl font-bold numeral text-moss mt-1">
              {cohort.reduce((acc, s) => acc + (s.applicationsCount || 0), 0)}
            </p>
          </GlassCard>
        </div>

        <GlassCard className="overflow-hidden p-0">
          <div className="px-6 py-4 border-b border-line flex items-center gap-2">
            <Users className="w-4 h-4 text-accent" />
            <h3 className="font-semibold text-sm text-ink">Student Progress Ledger</h3>
          </div>
          {loadingCohort ? (
            <div className="p-8 text-center text-sm text-muted">Loading cohort data...</div>
          ) : cohort.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">No students have registered yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-paper border-b border-line text-xs text-muted uppercase">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Student</th>
                    <th className="px-6 py-3 font-semibold">Program</th>
                    <th className="px-6 py-3 font-semibold">Lectures Assessed</th>
                    <th className="px-6 py-3 font-semibold">Avg Quiz Mark</th>
                    <th className="px-6 py-3 font-semibold">Mock Interview Avg</th>
                    <th className="px-6 py-3 font-semibold">ATS Score</th>
                    <th className="px-6 py-3 font-semibold">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {cohort.map((s) => (
                    <tr key={s.id} className="hover:bg-paper/60">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-ink">{s.name}</p>
                        <p className="text-xs text-muted">{s.email}</p>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-muted">{s.course_of_study || '—'}</td>
                      <td className="px-6 py-3.5 numeral font-semibold">{s.quizzesCompleted}</td>
                      <td className="px-6 py-3.5 numeral">
                        {s.avgQuizScore !== null ? <span className="tag-moss">{s.avgQuizScore}%</span> : <span className="text-xs text-muted">Null</span>}
                      </td>
                      <td className="px-6 py-3.5 numeral">
                        {s.avgInterviewScore !== null ? <span className="tag-accent">{s.avgInterviewScore}%</span> : <span className="text-xs text-muted">Null</span>}
                      </td>
                      <td className="px-6 py-3.5 numeral">
                        {s.ats_score !== null ? `${s.ats_score}/100` : <span className="text-xs text-muted">Null</span>}
                      </td>
                      <td className="px-6 py-3.5 numeral font-bold">{s.xp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </div>
    );
  }

  const readiness = analytics.placementReadiness; // null until first quiz/interview/ATS check

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1">Live Readiness Telemetry</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">Welcome back, {user?.name || 'Student'}</h2>
          <p className="text-muted text-sm mt-1">
            {user?.course_of_study ? `${user.course_of_study}${user.goal ? ` • Target: ${user.goal}` : ''}` : 'Your metrics update automatically after each lecture quiz, mock interview, or ATS check.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="entry px-4 py-2.5 flex items-center gap-3">
            <Flame className="w-4 h-4 text-accent" />
            <div>
              <p className="text-[11px] text-muted font-medium">Total XP</p>
              <p className="text-base font-bold numeral">{xp}</p>
            </div>
          </div>
          <div className="entry px-4 py-2.5 flex items-center gap-3">
            <Trophy className="w-4 h-4 text-moss" />
            <div>
              <p className="text-[11px] text-muted font-medium">Standing</p>
              <p className="text-base font-bold text-ink">{level}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Readiness + Competency Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-5 flex flex-col justify-between p-7" accentTop>
          <div>
            <p className="eyebrow mb-3">Placement Readiness</p>
            {readiness === null ? (
              <div className="space-y-3 py-2">
                <div className="text-4xl font-display font-semibold text-muted">Null — Not Assessed Yet</div>
                <p className="text-xs text-muted leading-relaxed">
                  Your readiness score starts uncalibrated until you complete at least one <strong>Video Class Assessment</strong>, <strong>Mock Interview</strong>, or <strong>ATS Resume Check</strong>.
                </p>
              </div>
            ) : (
              <div className="space-y-3 py-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold numeral text-accent">{readiness}%</span>
                  <span className="tag-moss">Live Calibrated</span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Computed from {analytics.quizzesCompleted} assessed lecture(s)
                  {analytics.avgQuiz !== null ? ` (${analytics.avgQuiz}% avg)` : ''}, {analytics.interviewsCompleted} mock interview(s)
                  {analytics.avgInterviewOverall !== null ? ` (${analytics.avgInterviewOverall}% avg)` : ''}, and your latest ATS score.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-5 mt-4 border-t border-line">
            <HolographicButton size="sm" onClick={() => onNavigate('courses')} className="w-full justify-center">
              <BookOpen className="w-3.5 h-3.5" /> Take Class Quiz
            </HolographicButton>
            <HolographicButton size="sm" variant="secondary" onClick={() => onNavigate('interviews')} className="w-full justify-center">
              <Mic2 className="w-3.5 h-3.5" /> Mock Interview
            </HolographicButton>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm flex items-center gap-2 text-ink">
              <TrendingUp className="w-4 h-4 text-accent" />
              Dynamic Competency Profile
            </h3>
            <span className="text-xs text-muted">
              {analytics.hasAnyAssessment ? 'Updates automatically on every attempt' : '0 / 100 baseline until assessed'}
            </span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="76%" data={analytics.competencyRadar}>
                <PolarGrid stroke="#E4E2DC" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#5C5B57', fontSize: 12 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Current Score" dataKey="score" stroke="#1E3A8A" fill="#1E3A8A" fillOpacity={0.22} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Automated Milestone Checklist (backed by real SQLite completions) */}
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-sm flex items-center gap-2 text-ink">
              <CheckCircle2 className="w-4 h-4 text-moss" />
              Verified Readiness Milestones
            </h3>
            <p className="text-xs text-muted mt-0.5">Automatically checked off as you complete real assessments in the studio.</p>
          </div>
          <span className="tag">
            {analytics.checklist.filter((c) => c.completed).length} / {analytics.checklist.length} Verified
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {analytics.checklist.map((item) => {
            const targetScreen =
              item.id === 'quiz' ? 'courses' :
              item.id === 'interview' ? 'interviews' :
              item.id === 'resume' ? 'resume' : 'placements';

            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-center justify-between p-4 rounded-xl border transition-all",
                  item.completed ? "bg-moss-soft/40 border-emerald-200" : "bg-paper border-line"
                )}
              >
                <div className="space-y-0.5 pr-3">
                  <p className={cn("text-sm font-semibold", item.completed ? "text-moss" : "text-ink")}>
                    {item.completed ? '✓ ' : ''}{item.title}
                  </p>
                  <p className="text-xs text-muted">{item.detail} • +{item.xp} XP</p>
                </div>
                {!item.completed && (
                  <button
                    onClick={() => onNavigate(targetScreen)}
                    className="px-3.5 py-1.5 bg-ink text-bone text-xs font-semibold rounded-full hover:bg-accent transition-colors shrink-0 inline-flex items-center gap-1"
                  >
                    Start <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
