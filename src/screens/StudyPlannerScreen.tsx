import React, { useState, useEffect } from 'react';
import { GlassCard, HolographicButton } from '../components/UI';
import { Clock, Sparkles, Target, GraduationCap, Compass } from 'lucide-react';
import { useCareer } from '../lib/CareerContext';
import { generateStudyPlan } from '../services/geminiService';

export default function StudyPlannerScreen() {
  const { user, resumeAnalysis } = useCareer();
  const [isGenerating, setIsGenerating] = useState(false);
  const [studyPlan, setStudyPlan] = useState<any>(() => {
    const saved = localStorage.getItem('aspiro_study_plan');
    return saved ? JSON.parse(saved) : null;
  });

  const courseOfStudy = user?.course_of_study || 'B.Tech Engineering';
  const careerAim = user?.goal || 'Core / Software Engineer';
  const subjects = user?.favorite_subjects || 'Electric Circuit Analysis';
  const skillsToDevelop = user?.weaknesses || resumeAnalysis?.missingKeywords?.join(', ') || 'Transient Analysis & Technical Interviews';

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    try {
      const plan = await generateStudyPlan({
        courseOfStudy,
        year: user?.year || 'Undergraduate',
        targetRole: careerAim,
        favoriteSubjects: subjects,
        weaknesses: skillsToDevelop,
        currentSkills: user?.strengths ? user.strengths.split(',').map((s: string) => s.trim()) : [],
        timeCommitment: '14 hours/week',
      });
      if (plan?.schedule) {
        setStudyPlan(plan);
        localStorage.setItem('aspiro_study_plan', JSON.stringify(plan));
      }
    } catch (error) {
      console.error('Failed to generate plan:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (!studyPlan && user?.course_of_study) {
      handleGeneratePlan();
    }
  }, [user?.course_of_study]);

  const fallbackSchedule = [
    { day: 'Monday', topic: `${subjects.split(',')[0].trim()} — Core Theory`, duration: '2h', tasks: ['Watch class lecture & take post-video MCQ quiz', 'Review formula derivations'] },
    { day: 'Tuesday', topic: `${careerAim} — Practical Skill Building`, duration: '2h', tasks: [`Practice ${skillsToDevelop.split(',')[0].trim()}`, 'Document worked examples'] },
    { day: 'Wednesday', topic: 'Problem Solving & Analytical Drills', duration: '2h', tasks: ['Solve 3 numerical/coding problems', 'Analyze edge cases'] },
    { day: 'Thursday', topic: 'Portfolio & Resume Alignment', duration: '1.5h', tasks: ['Add completed project metrics to ATS Resume', 'Run ATS keyword check'] },
    { day: 'Friday', topic: 'Mock Technical Interview', duration: '1.5h', tasks: [`Complete 2 ${careerAim} technical questions`, 'Review 10/10 model answers'] },
    { day: 'Saturday', topic: 'Weekly Recap & Retake Weak Quizzes', duration: '1.5h', tasks: ['Retake any class assessment below 80%', 'Prepare next week targets'] },
  ];

  const currentPlan = studyPlan?.schedule || fallbackSchedule;
  const derivedSkillsToBuild = studyPlan?.skillsToBuild || skillsToDevelop.split(',').map((s: string) => s.trim()).filter(Boolean);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1">Course &amp; Goal Aligned Schedule</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">Personalized Study Plan</h2>
          <p className="text-muted text-sm mt-1">
            Tailored to <strong className="text-ink">{courseOfStudy}</strong> with career aim <strong className="text-accent">{careerAim}</strong>.
          </p>
        </div>
        <HolographicButton onClick={handleGeneratePlan} loading={isGenerating}>
          <Sparkles className="w-4 h-4" />
          {isGenerating ? 'Building Plan...' : 'Regenerate From Profile'}
        </HolographicButton>
      </div>

      {/* Student Profile Basis Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="p-4 flex items-start gap-3">
          <GraduationCap className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div>
            <p className="text-[11px] font-semibold text-muted uppercase">Course &amp; Subjects</p>
            <p className="text-sm font-semibold text-ink mt-0.5">{courseOfStudy}</p>
            <p className="text-xs text-muted mt-0.5">{subjects}</p>
          </div>
        </GlassCard>

        <GlassCard className="p-4 flex items-start gap-3">
          <Compass className="w-5 h-5 text-moss shrink-0 mt-0.5" />
          <div>
            <p className="text-[11px] font-semibold text-muted uppercase">Career Aim</p>
            <p className="text-sm font-semibold text-ink mt-0.5">{careerAim}</p>
            <p className="text-xs text-muted mt-0.5">Target placement track</p>
          </div>
        </GlassCard>

        <GlassCard className="p-4 flex items-start gap-3">
          <Target className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div>
            <p className="text-[11px] font-semibold text-muted uppercase">Skills to Build</p>
            <p className="text-xs font-medium text-ink mt-1 leading-relaxed">
              {derivedSkillsToBuild.join(' • ')}
            </p>
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentPlan.map((item: any, i: number) => (
            <GlassCard key={i} className="p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-accent uppercase">{item.day}</span>
                <span className="text-xs text-muted inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {item.duration}
                </span>
              </div>
              <h3 className="font-semibold text-ink mb-2.5">{item.topic}</h3>
              <ul className="space-y-1.5 text-xs text-muted list-disc pl-4">
                {item.tasks.map((task: string, j: number) => (
                  <li key={j}>{task}</li>
                ))}
              </ul>
            </GlassCard>
          ))}
        </div>

        <GlassCard className="h-fit" accentTop>
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2 text-ink">
            <Target className="w-4 h-4 text-accent" />
            Weekly Milestones
          </h3>
          <div className="space-y-2.5">
            {(studyPlan?.focusAreas || [
              `Master ${subjects.split(',')[0].trim()} fundamentals`,
              `Build skills in ${derivedSkillsToBuild[0] || 'core engineering'}`,
              `Prepare portfolio for ${careerAim}`
            ]).map((area: string, i: number) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-paper rounded-lg border border-line">
                <span className="w-6 h-6 rounded-md bg-accent-soft text-accent font-bold text-xs flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="text-xs font-medium text-ink">{area}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
