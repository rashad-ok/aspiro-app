import React, { useState } from 'react';
import { motion } from 'motion/react';
import { HolographicButton } from '../components/UI';
import { signup, login, getMyProfile } from '../services/apiService';
import { ArrowRight, GraduationCap, ShieldCheck } from 'lucide-react';
import { cn } from '../lib/utils';

interface AuthScreenProps {
  onSuccess: (user: any) => void;
}

export default function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [role, setRole] = useState<'student' | 'staff'>('student');
  const [staffCode, setStaffCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = mode === 'signup'
        ? await signup(name, email, password, role, staffCode)
        : await login(email, password);
      const payload = await getMyProfile().catch(() => ({ user }));
      onSuccess(payload.user || user);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md entry p-8"
      >
        <p className="eyebrow mb-2">Aspiro Portal</p>
        <h1 className="font-display font-semibold text-2xl text-ink mb-1">
          {mode === 'signup' ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="text-muted text-sm mb-6">
          {mode === 'signup'
            ? 'Select your role to configure your workspace.'
            : 'Sign in with your student or faculty credentials.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="text-xs font-medium text-muted mb-1.5 block">I am registering as</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={cn(
                      "p-3 rounded-xl border text-left transition-all flex items-center gap-2.5",
                      role === 'student'
                        ? "bg-accent-soft border-accent text-accent"
                        : "bg-paper border-line text-muted hover:text-ink"
                    )}
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <div>
                      <p className="text-xs font-bold">Student</p>
                      <p className="text-[10px] opacity-80">Classes, Resume &amp; Jobs</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('staff')}
                    className={cn(
                      "p-3 rounded-xl border text-left transition-all flex items-center gap-2.5",
                      role === 'staff'
                        ? "bg-moss-soft border-moss text-moss"
                        : "bg-paper border-line text-muted hover:text-ink"
                    )}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <div>
                      <p className="text-xs font-bold">Faculty / Staff</p>
                      <p className="text-[10px] opacity-80">Placements &amp; Cohort</p>
                    </div>
                  </button>
                </div>
              </div>

              {role === 'staff' && (
                <div>
                  <label className="text-xs font-medium text-muted mb-1 block">
                    Staff Access Code <span className="text-[11px] text-muted/70">(Default: ASPIRO-STAFF-2026)</span>
                  </label>
                  <input
                    className="field"
                    value={staffCode}
                    onChange={(e) => setStaffCode(e.target.value)}
                    required
                    placeholder="Enter department staff code"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-muted mb-1 block">Full Name</label>
                <input className="field" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Your full name" />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-medium text-muted mb-1 block">Email</label>
            <input type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@college.edu" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted mb-1 block">Password</label>
            <input type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="At least 6 characters" />
          </div>

          {error && <p className="text-xs text-rust font-medium">{error}</p>}

          <HolographicButton type="submit" className="w-full justify-center" loading={loading}>
            {mode === 'signup' ? `Create ${role === 'staff' ? 'Staff' : 'Student'} Account` : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </HolographicButton>
        </form>

        <button
          onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); }}
          className="text-xs font-medium text-muted hover:text-ink mt-6 w-full text-center transition-colors"
        >
          {mode === 'signup' ? 'Already have an account? Sign in' : "Need an account? Create one"}
        </button>
      </motion.div>
    </div>
  );
}
