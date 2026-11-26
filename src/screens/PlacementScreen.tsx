import React, { useState, useEffect } from 'react';
import { GlassCard, HolographicButton, Badge } from '../components/UI';
import { MapPin, DollarSign, Building2, Plus, X, CheckCircle2, Users, Trash2 } from 'lucide-react';
import { listJobs, postJob as apiPostJob, deleteJob, applyToJob, getJobApplicants, updateApplicantStatus } from '../services/apiService';
import { useCareer } from '../lib/CareerContext';

export default function PlacementScreen() {
  const { user, analytics, refreshProfile, searchQuery } = useCareer();
  const isStaff = user?.role === 'staff';

  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPostModal, setShowPostModal] = useState(false);
  const [postError, setPostError] = useState('');
  const [postForm, setPostForm] = useState({ company: '', role: '', location: '', salary: '', skills: '' });

  const [applyingId, setApplyingId] = useState<number | null>(null);
  const [applicantsModal, setApplicantsModal] = useState<{ job: any; list: any[] } | null>(null);
  const [savingDecisionId, setSavingDecisionId] = useState<number | null>(null);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const backendJobs = await listJobs();
      setJobs(backendJobs);
    } catch (err) {
      console.error('Failed to load jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handlePostJob = async () => {
    if (!postForm.company.trim() || !postForm.role.trim()) return;
    setPostError('');
    const skills = postForm.skills.split(',').map((s) => s.trim()).filter(Boolean);
    try {
      const created = await apiPostJob({
        company: postForm.company,
        role: postForm.role,
        location: postForm.location || undefined,
        salary: postForm.salary || undefined,
        required_skills: skills,
      });
      setJobs((prev) => [created, ...prev]);
      setPostForm({ company: '', role: '', location: '', salary: '', skills: '' });
      setShowPostModal(false);
    } catch (err: any) {
      setPostError(err.message || 'Failed to post job.');
    }
  };

  const handleDeleteJob = async (jobId: number) => {
    await deleteJob(jobId).catch(() => {});
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
  };

  const handleApply = async (jobId: number) => {
    setApplyingId(jobId);
    try {
      await applyToJob(jobId, analytics.placementReadiness ?? 75);
      await refreshProfile();
      await loadJobs();
    } catch (err: any) {
      alert(err.message || 'Could not apply.');
    } finally {
      setApplyingId(null);
    }
  };

  const handleViewApplicants = async (job: any) => {
    try {
      const res = await getJobApplicants(job.id);
      setApplicantsModal({ job, list: res.applicants || [] });
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (appId: number, status: string, staffNote: string) => {
    if (!applicantsModal) return;
    setSavingDecisionId(appId);
    try {
      await updateApplicantStatus(applicantsModal.job.id, appId, status, staffNote);
      setApplicantsModal((prev) =>
        prev
          ? {
              ...prev,
              list: prev.list.map((a) => (a.id === appId ? { ...a, status, staff_note: staffNote } : a)),
            }
          : null
      );
    } catch (err: any) {
      alert(err.message || 'Could not update applicant status.');
    } finally {
      setSavingDecisionId(null);
    }
  };

  const filteredJobs = jobs.filter(
    (j) =>
      !searchQuery.trim() ||
      j.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.company.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusTone = (status?: string) => {
    if (status === 'Selected' || status === 'Shortlisted') return 'moss';
    if (status === 'Interview Scheduled') return 'accent';
    return 'default';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1">{isStaff ? 'Placement Cell Administration' : 'Campus & Industry Drives'}</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
            {isStaff ? 'Manage Placement Drives' : 'Placement Opportunities'}
          </h2>
          <p className="text-muted text-sm mt-1">
            {isStaff
              ? 'Post verified job openings, review student readiness scores, and shortlist candidates for interviews.'
              : 'Browse verified openings posted by your placement cell, apply, and track your selection status.'}
          </p>
        </div>

        {isStaff && (
          <HolographicButton size="sm" onClick={() => setShowPostModal(true)}>
            <Plus className="w-4 h-4" /> Post Placement Role
          </HolographicButton>
        )}
      </div>

      {loading ? (
        <GlassCard className="p-10 text-center text-sm text-muted">Loading placement board...</GlassCard>
      ) : filteredJobs.length === 0 ? (
        <GlassCard className="p-10 text-center space-y-2">
          <p className="font-semibold text-ink">No placement drives posted yet.</p>
          <p className="text-xs text-muted">
            {isStaff
              ? 'Click "Post Placement Role" above to publish the first opening for students.'
              : 'Your faculty / placement cell has not published any drives yet. Check back soon.'}
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {filteredJobs.map((job) => {
            const hasApplied = Boolean(job.my_status) || analytics.appliedJobIds?.includes(job.id);
            const currentStatus = job.my_status || 'Applied';
            return (
              <GlassCard key={job.id} className="flex flex-col md:flex-row md:items-center justify-between gap-5 p-5">
                <div className="flex items-start md:items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-ink text-bone flex items-center justify-center text-lg font-display font-bold shrink-0">
                    {job.company?.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-ink truncate">{job.role}</h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted mt-1">
                      <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {job.company}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {job.location}</span>
                      <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" /> {job.salary}</span>
                    </div>
                    {job.required_skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {job.required_skills.map((sk: string, idx: number) => (
                          <span key={idx} className="tag py-0.5 px-2.5 text-[11px]">{sk}</span>
                        ))}
                      </div>
                    )}
                    {!isStaff && job.my_note && (
                      <p className="text-xs text-accent font-medium mt-2">
                        Placement Cell Note: "{job.my_note}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {isStaff ? (
                    <>
                      <HolographicButton variant="secondary" size="sm" onClick={() => handleViewApplicants(job)}>
                        <Users className="w-3.5 h-3.5" /> Applicants ({job.applicant_count || 0})
                      </HolographicButton>
                      <button
                        onClick={() => handleDeleteJob(job.id)}
                        title="Delete posting"
                        className="p-2 rounded-lg border border-line text-muted hover:text-rust hover:border-rust/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : hasApplied ? (
                    <Badge tone={getStatusTone(currentStatus) as any}>
                      <CheckCircle2 className="w-3.5 h-3.5" /> {currentStatus}
                    </Badge>
                  ) : (
                    <HolographicButton
                      size="sm"
                      loading={applyingId === job.id}
                      onClick={() => handleApply(job.id)}
                    >
                      Apply Now
                    </HolographicButton>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Staff Post Job Modal */}
      {isStaff && showPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs">
          <div className="w-full max-w-md entry entry-top p-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-ink">Post Placement Role</h2>
              <button onClick={() => setShowPostModal(false)} className="text-muted hover:text-ink"><X className="w-5 h-5" /></button>
            </div>
            <input className="field" value={postForm.company} onChange={(e) => setPostForm((p) => ({ ...p, company: e.target.value }))} placeholder="Company Name" />
            <input className="field" value={postForm.role} onChange={(e) => setPostForm((p) => ({ ...p, role: e.target.value }))} placeholder="Role Title" />
            <input className="field" value={postForm.location} onChange={(e) => setPostForm((p) => ({ ...p, location: e.target.value }))} placeholder="Location (e.g. Bengaluru / Remote)" />
            <input className="field" value={postForm.salary} onChange={(e) => setPostForm((p) => ({ ...p, salary: e.target.value }))} placeholder="CTC / Stipend" />
            <input className="field" value={postForm.skills} onChange={(e) => setPostForm((p) => ({ ...p, skills: e.target.value }))} placeholder="Required skills (comma separated)" />
            {postError && <p className="text-xs text-rust">{postError}</p>}
            <div className="flex gap-3 pt-2">
              <HolographicButton className="flex-1" onClick={handlePostJob}>Publish Drive</HolographicButton>
              <HolographicButton variant="secondary" className="flex-1" onClick={() => setShowPostModal(false)}>Cancel</HolographicButton>
            </div>
          </div>
        </div>
      )}

      {/* Staff Applicants Review & Shortlisting Modal */}
      {isStaff && applicantsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs">
          <div className="w-full max-w-2xl entry entry-top p-7 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Applicants — {applicantsModal.job.role}</h2>
                <p className="text-xs text-muted">{applicantsModal.job.company} • Update candidate status below</p>
              </div>
              <button onClick={() => setApplicantsModal(null)} className="text-muted hover:text-ink"><X className="w-5 h-5" /></button>
            </div>

            {applicantsModal.list.length === 0 ? (
              <p className="text-sm text-muted py-6 text-center">No students have applied to this drive yet.</p>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {applicantsModal.list.map((app) => (
                  <div key={app.id} className="p-4 rounded-xl bg-paper border border-line space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-ink">{app.name}</p>
                        <p className="text-xs text-muted">{app.email} • {app.course_of_study || 'Student'}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="tag-accent">Readiness: {app.match_score}%</span>
                        <span className="tag">ATS: {app.ats_score !== null ? `${app.ats_score}/100` : 'Null'}</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-line">
                      <select
                        value={app.status || 'Applied'}
                        disabled={savingDecisionId === app.id}
                        onChange={(e) => handleStatusChange(app.id, e.target.value, app.staff_note || '')}
                        className="bg-paper-raised border border-line rounded-lg px-3 py-1.5 text-xs font-semibold text-ink"
                      >
                        <option value="Applied">Applied</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Interview Scheduled">Interview Scheduled</option>
                        <option value="Selected">Selected / Offer</option>
                        <option value="Rejected">Rejected</option>
                      </select>

                      <input
                        type="text"
                        defaultValue={app.staff_note || ''}
                        placeholder="Add note for student (e.g. Technical round Fri 10 AM)..."
                        onBlur={(e) => {
                          if (e.target.value !== (app.staff_note || '')) {
                            handleStatusChange(app.id, app.status || 'Applied', e.target.value);
                          }
                        }}
                        className="field text-xs py-1.5 flex-1"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
