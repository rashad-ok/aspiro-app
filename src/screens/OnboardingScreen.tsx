import React, { useState } from 'react';
import { GlassCard, HolographicButton } from '../components/UI';
import { cn } from '../lib/utils';
import { geminiService } from '../services/geminiService';
import { useCareer } from '../lib/CareerContext';
import { AlertCircle } from 'lucide-react';

interface OnboardingScreenProps {
  onComplete: (user: any, roadmap: any) => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const { saveProfileToBackend } = useCareer();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    degree: 'B.Tech',
    branch: 'Electrical & Electronics Engineering',
    year: '3rd Year',
    goal: 'Hardware & Embedded Systems Engineer',
    interests: 'Circuit Analysis, Power Electronics, Software',
    subjects: 'Electric Circuit Analysis, Signals & Systems',
    workStyle: 'technical',
    strengths: 'Circuit Theory, Python',
    weaknesses: 'Transient Analysis, Technical Interviews'
  });

  const handleFinish = async () => {
    setLoading(true);
    setError(null);
    try {
      const courseOfStudy = [formData.degree, formData.branch].filter(Boolean).join(' - ');
      await saveProfileToBackend({
        course_of_study: courseOfStudy,
        year: formData.year,
        goal: formData.goal,
        interests: formData.interests,
        favorite_subjects: formData.subjects,
        work_style: formData.workStyle,
        strengths: formData.strengths,
        weaknesses: formData.weaknesses,
      });

      let roadmap = null;
      try {
        roadmap = await geminiService.generateRoadmap(formData);
      } catch {
        roadmap = {
          subjects: [
            { name: 'Electric Circuit Analysis', description: 'Transients, AC resonance, and two-port networks', skills: ['RLC Transients', 'Laplace Transform', 'Two-Port Networks'], projects: ['Circuit Transient Solver'] }
          ]
        };
      }
      onComplete({ ...formData, course_of_study: courseOfStudy }, roadmap);
    } catch (err: any) {
      setError(err?.message || 'Could not save academic profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-6">
      <div className="w-full max-w-xl">
        <GlassCard className="p-8 md:p-10 space-y-6" accentTop>
          <div className="flex justify-between items-baseline">
            <div>
              <p className="eyebrow mb-1">Academic &amp; Career Calibration</p>
              <h2 className="font-display text-2xl font-semibold text-ink">Set Up Your Study &amp; Placement Track</h2>
            </div>
            <span className="text-xs font-semibold text-muted">Step {step} of 2</span>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-rust text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Degree</label>
                <input className="field" value={formData.degree} onChange={(e) => setFormData({ ...formData, degree: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Branch / Course of Study</label>
                <input className="field" value={formData.branch} onChange={(e) => setFormData({ ...formData, branch: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Current Year</label>
                <input className="field" value={formData.year} onChange={(e) => setFormData({ ...formData, year: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Career Aim / Target Role</label>
                <input className="field" value={formData.goal} onChange={(e) => setFormData({ ...formData, goal: e.target.value })} />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Core Subjects Studying</label>
                <input className="field" value={formData.subjects} onChange={(e) => setFormData({ ...formData, subjects: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Current Skills / Strengths</label>
                <input className="field" value={formData.strengths} onChange={(e) => setFormData({ ...formData, strengths: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Skills You Need to Build (Drives Study Plan)</label>
                <input className="field" value={formData.weaknesses} onChange={(e) => setFormData({ ...formData, weaknesses: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Work Style</label>
                <div className="grid grid-cols-2 gap-2">
                  {['technical', 'analytical', 'creative', 'social'].map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setFormData({ ...formData, workStyle: style })}
                      className={cn(
                        "py-2 px-3 rounded-lg border text-xs font-semibold capitalize",
                        formData.workStyle === style ? "bg-accent-soft border-accent text-accent" : "bg-paper border-line text-muted"
                      )}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-line">
            <button
              type="button"
              onClick={() => step > 1 && setStep(1)}
              className={cn("text-sm text-muted hover:text-ink", step === 1 && "invisible")}
            >
              Back
            </button>
            {step === 1 ? (
              <HolographicButton onClick={() => setStep(2)}>Continue</HolographicButton>
            ) : (
              <HolographicButton onClick={handleFinish} loading={loading}>Complete Setup</HolographicButton>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
