import React, { useState, useEffect } from 'react';
import { GlassCard, HolographicButton } from '../components/UI';
import { useCareer } from '../lib/CareerContext';
import { User, Award, Flame, CheckCircle2, Save } from 'lucide-react';

export default function ProfileScreen() {
  const { user, xp, level, streak, saveProfileToBackend } = useCareer();
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [form, setForm] = useState({
    course_of_study: user?.course_of_study || '',
    year: user?.year || '',
    goal: user?.goal || '',
    interests: user?.interests || '',
    favorite_subjects: user?.favorite_subjects || '',
    work_style: user?.work_style || 'technical',
    strengths: user?.strengths || '',
    weaknesses: user?.weaknesses || '',
  });

  useEffect(() => {
    if (user) {
      setForm({
        course_of_study: user.course_of_study || '',
        year: user.year || '',
        goal: user.goal || '',
        interests: user.interests || '',
        favorite_subjects: user.favorite_subjects || '',
        work_style: user.work_style || 'technical',
        strengths: user.strengths || '',
        weaknesses: user.weaknesses || '',
      });
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await saveProfileToBackend(form);
      setSavedMsg('Profile saved to database.');
    } catch (err: any) {
      setSavedMsg(err.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <p className="eyebrow mb-1">Account &amp; Academic Record</p>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
          {user?.role === 'staff' ? 'Faculty / Staff Profile' : 'Student Profile'}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="flex items-center gap-3.5 p-5">
          <div className="w-10 h-10 rounded-xl bg-accent-soft flex items-center justify-center">
            <User className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="font-semibold text-sm text-ink">{user?.name || 'User'}</p>
            <p className="text-xs text-muted capitalize">{user?.role} • {user?.email}</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-3.5 p-5">
          <div className="w-10 h-10 rounded-xl bg-moss-soft flex items-center justify-center">
            <Award className="w-5 h-5 text-moss" />
          </div>
          <div>
            <p className="text-xs text-muted">Standing &amp; XP</p>
            <p className="font-semibold text-sm text-ink">{level} • {xp} XP</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-3.5 p-5">
          <div className="w-10 h-10 rounded-xl bg-accent-soft flex items-center justify-center">
            <Flame className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-xs text-muted">Active Streak</p>
            <p className="font-semibold text-sm text-ink">{streak} Days</p>
          </div>
        </GlassCard>
      </div>

      <GlassCard>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted block mb-1">Course of Study / Department</label>
              <input className="field" value={form.course_of_study} onChange={(e) => setForm({ ...form, course_of_study: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted block mb-1">Academic Year / Designation</label>
              <input className="field" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted block mb-1">Career Aim / Target Role</label>
              <input className="field" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted block mb-1">Core Subjects</label>
              <input className="field" value={form.favorite_subjects} onChange={(e) => setForm({ ...form, favorite_subjects: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted block mb-1">Current Strengths</label>
              <input className="field" value={form.strengths} onChange={(e) => setForm({ ...form, strengths: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted block mb-1">Skills to Build</label>
              <input className="field" value={form.weaknesses} onChange={(e) => setForm({ ...form, weaknesses: e.target.value })} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedMsg ? (
              <span className="text-xs text-moss font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {savedMsg}
              </span>
            ) : <span />}
            <HolographicButton type="submit" loading={saving}>
              <Save className="w-4 h-4" /> Save Profile
            </HolographicButton>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
