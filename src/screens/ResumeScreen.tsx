import React, { useState, useEffect } from 'react';
import { GlassCard, HolographicButton } from '../components/UI';
import {
  Sparkles,
  Download,
  CheckCircle2,
  Layout,
  Plus,
  Trash2,
  FileText
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useCareer } from '../lib/CareerContext';
import { analyzeResume } from '../services/geminiService';

interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  duration: string;
  bullets: string;
}

interface ProjectItem {
  id: string;
  title: string;
  techStack: string;
  description: string;
}

export default function ResumeScreen() {
  const { user, resumeAnalysis, updateResumeAnalysis } = useCareer();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [templateStyle, setTemplateStyle] = useState<'classic' | 'modern' | 'compact'>('classic');
  const [newSkill, setNewSkill] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  const [resumeData, setResumeData] = useState({
    fullName: user?.name || 'Alex Johnson',
    targetRole: user?.goal || 'Electrical & Software Engineer',
    email: user?.email || 'alex.johnson@example.com',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/alexjohnson',
    summary:
      'Engineering undergraduate with hands-on experience in circuit analysis, transient modeling, and full-stack software development. Seeking an entry-level engineering role to build reliable systems.',
    degree: user?.course_of_study || 'B.Tech in Electrical & Electronics Engineering',
    institution: 'National Institute of Technology',
    gradYear: '2026',
    gpa: '8.8 / 10.0',
    skills: ['Circuit Analysis', 'MATLAB', 'Python', 'React', 'TypeScript', 'Node.js', 'SQL', 'Git'],
    experience: [
      {
        id: 'exp-1',
        role: 'Engineering Intern',
        company: 'TechCorp Systems',
        duration: 'May 2025 – Jul 2025',
        bullets:
          '• Automated circuit simulation and validation scripts in Python, reducing testing turnaround by 35%.\n• Documented schematic specifications and collaborated with senior hardware and software engineers.'
      }
    ] as ExperienceItem[],
    projects: [
      {
        id: 'proj-1',
        title: 'RLC Transient & AC Resonance Solver',
        techStack: 'Python, NumPy, React',
        description:
          'Developed an interactive solver applying Laplace transforms and partial fraction expansion to compute and plot time-domain circuit responses.'
      }
    ] as ProjectItem[]
  });

  useEffect(() => {
    if (user?.name || user?.email) {
      setResumeData((prev) => ({
        ...prev,
        fullName: user.name || prev.fullName,
        email: user.email || prev.email,
        degree: user.course_of_study || prev.degree,
        targetRole: user.goal || prev.targetRole,
      }));
    }
  }, [user]);

  const buildPlainTextResume = () => {
    return `
${resumeData.fullName}
${resumeData.targetRole} | ${resumeData.email} | ${resumeData.phone} | ${resumeData.location} | ${resumeData.linkedin}

PROFESSIONAL SUMMARY
${resumeData.summary}

SKILLS
${resumeData.skills.join(', ')}

EXPERIENCE
${resumeData.experience.map((e) => `${e.role} - ${e.company} (${e.duration})\n${e.bullets}`).join('\n\n')}

PROJECTS
${resumeData.projects.map((p) => `${p.title} [${p.techStack}]\n${p.description}`).join('\n\n')}

EDUCATION
${resumeData.degree} - ${resumeData.institution} (${resumeData.gradYear}) | GPA: ${resumeData.gpa}
    `.trim();
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeResume(buildPlainTextResume(), resumeData.targetRole, jobDescription);
      if (result) {
        await updateResumeAnalysis(result);
      }
    } catch (error) {
      console.error('ATS analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddSkill = (skillToAdd?: string) => {
    const val = (skillToAdd ?? newSkill).trim();
    if (!val || resumeData.skills.includes(val)) return;
    setResumeData((prev) => ({ ...prev, skills: [...prev.skills, val] }));
    if (!skillToAdd) setNewSkill('');
  };

  const handleExportPDF = () => {
    window.print();
  };

  const auditedScore = typeof resumeAnalysis?.score === 'number' ? resumeAnalysis.score : null;

  return (
    <div className="space-y-8">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #ats-resume-sheet, #ats-resume-sheet * { visibility: visible; }
          #ats-resume-sheet {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            box-shadow: none !important;
            border: none !important;
            padding: 24px !important;
          }
        }
      `}</style>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1">ATS-Compliant Templates</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">Student Resume Maker</h2>
          <p className="text-muted text-sm mt-1">Fill in your details, optionally paste a target Job Description, and run an ATS multi-attribute audit.</p>
        </div>
        <div className="flex items-center gap-3">
          <HolographicButton variant="secondary" size="sm" onClick={handleAnalyze} loading={isAnalyzing}>
            <Sparkles className="w-4 h-4" />
            {isAnalyzing ? 'Auditing...' : 'Run ATS Audit'}
          </HolographicButton>
          <HolographicButton size="sm" onClick={handleExportPDF}>
            <Download className="w-4 h-4" />
            Download PDF
          </HolographicButton>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className="xl:col-span-5 space-y-6">
          <GlassCard className="p-5">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2 text-ink">
              <Layout className="w-4 h-4 text-accent" />
              Choose Resume Template
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'classic', label: 'Academic Serif' },
                { id: 'modern', label: 'Modern Clean' },
                { id: 'compact', label: 'One-Page Compact' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplateStyle(t.id as any)}
                  className={cn(
                    "py-2.5 px-3 rounded-lg border text-xs font-semibold transition-all",
                    templateStyle === t.id
                      ? "bg-accent-soft border-accent text-accent"
                      : "bg-paper border-line text-muted hover:text-ink"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </GlassCard>

          {/* Multi-attribute ATS Score Card */}
          <GlassCard className="p-5 space-y-4" accentTop>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2 text-ink">
                <Sparkles className="w-4 h-4 text-accent" />
                ATS Multi-Attribute Audit
              </h3>
              {auditedScore !== null ? (
                <span className="numeral text-2xl text-accent">{auditedScore}/100</span>
              ) : (
                <span className="tag text-xs">Not Audited Yet</span>
              )}
            </div>

            {auditedScore !== null ? (
              <>
                <div className="h-2 w-full bg-paper rounded-full overflow-hidden">
                  <div className="h-full bg-accent transition-all duration-500" style={{ width: `${auditedScore}%` }} />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="p-2.5 rounded-lg bg-paper border border-line text-center">
                    <p className="text-[10px] text-muted font-medium">Keyword Match</p>
                    <p className="text-sm font-bold numeral text-ink mt-0.5">{resumeAnalysis.keywordMatch ?? auditedScore}%</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-paper border border-line text-center">
                    <p className="text-[10px] text-muted font-medium">Impact &amp; Metrics</p>
                    <p className="text-sm font-bold numeral text-ink mt-0.5">{resumeAnalysis.impactScore ?? auditedScore}%</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-paper border border-line text-center">
                    <p className="text-[10px] text-muted font-medium">ATS Formatting</p>
                    <p className="text-sm font-bold numeral text-moss mt-0.5">{resumeAnalysis.formattingScore ?? 95}%</p>
                  </div>
                </div>

                {resumeAnalysis?.missingKeywords?.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs text-muted font-semibold">Missing Role Keywords (Click to insert):</p>
                    <div className="flex flex-wrap gap-1.5">
                      {resumeAnalysis.missingKeywords.map((kw: string, i: number) => (
                        <button
                          key={i}
                          onClick={() => handleAddSkill(kw)}
                          className="tag-moss hover:opacity-80 cursor-pointer text-xs"
                        >
                          + {kw}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  {resumeAnalysis?.suggestions?.slice(0, 3).map((s: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-muted">
                      <CheckCircle2 className="w-3.5 h-3.5 text-moss mt-0.5 shrink-0" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-muted leading-relaxed">
                Click <strong className="text-ink">Run ATS Audit</strong> above to evaluate Keyword Match, Quantified Impact, and Formatting—and update your Dashboard Readiness score.
              </p>
            )}

            <div className="pt-2 border-t border-line">
              <label className="text-xs font-medium text-muted block mb-1">Optional: Paste Target Job Description for Exact JD Match</label>
              <textarea
                rows={2}
                className="field text-xs"
                placeholder="Paste job requirements here before running ATS Audit..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              />
            </div>
          </GlassCard>

          <GlassCard className="p-5 space-y-5 max-h-[760px] overflow-y-auto">
            <h3 className="font-semibold text-sm flex items-center gap-2 border-b border-line pb-3 text-ink">
              <FileText className="w-4 h-4 text-accent" />
              Fill Your Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Full Name</label>
                <input className="field" value={resumeData.fullName} onChange={(e) => setResumeData({ ...resumeData, fullName: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Target Role</label>
                <input className="field" value={resumeData.targetRole} onChange={(e) => setResumeData({ ...resumeData, targetRole: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Email</label>
                <input className="field" value={resumeData.email} onChange={(e) => setResumeData({ ...resumeData, email: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Phone</label>
                <input className="field" value={resumeData.phone} onChange={(e) => setResumeData({ ...resumeData, phone: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">City / Location</label>
                <input className="field" value={resumeData.location} onChange={(e) => setResumeData({ ...resumeData, location: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">LinkedIn / GitHub</label>
                <input className="field" value={resumeData.linkedin} onChange={(e) => setResumeData({ ...resumeData, linkedin: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted block mb-1">Career Objective / Summary</label>
              <textarea
                rows={3}
                className="field"
                value={resumeData.summary}
                onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted block">Skills</label>
              <div className="flex gap-2">
                <input
                  className="field"
                  placeholder="Type a skill and press Add..."
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                />
                <button
                  type="button"
                  onClick={() => handleAddSkill()}
                  className="px-4 py-2 bg-ink text-bone rounded-lg text-xs font-semibold shrink-0 hover:bg-accent transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {resumeData.skills.map((skill) => (
                  <span key={skill} className="tag text-xs">
                    {skill}
                    <button
                      onClick={() => setResumeData((p) => ({ ...p, skills: p.skills.filter((s) => s !== skill) }))}
                      className="hover:text-rust ml-1 font-bold"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs text-muted font-semibold">Internships / Experience</label>
                <button
                  type="button"
                  onClick={() =>
                    setResumeData((p) => ({
                      ...p,
                      experience: [
                        ...p.experience,
                        { id: Date.now().toString(), role: 'Intern / Role', company: 'Organization', duration: '2025 – Present', bullets: '• Built and tested key module improving efficiency.' },
                      ],
                    }))
                  }
                  className="text-xs text-accent font-semibold flex items-center gap-1 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience
                </button>
              </div>
              {resumeData.experience.map((exp, idx) => (
                <div key={exp.id} className="p-3 rounded-lg bg-paper border border-line space-y-2">
                  <div className="flex gap-2">
                    <input
                      className="field text-xs py-1.5"
                      value={exp.role}
                      placeholder="Role"
                      onChange={(e) => {
                        const copy = [...resumeData.experience];
                        copy[idx].role = e.target.value;
                        setResumeData({ ...resumeData, experience: copy });
                      }}
                    />
                    <input
                      className="field text-xs py-1.5"
                      value={exp.company}
                      placeholder="Company"
                      onChange={(e) => {
                        const copy = [...resumeData.experience];
                        copy[idx].company = e.target.value;
                        setResumeData({ ...resumeData, experience: copy });
                      }}
                    />
                    <button
                      onClick={() => setResumeData((p) => ({ ...p, experience: p.experience.filter((x) => x.id !== exp.id) }))}
                      className="text-muted hover:text-rust px-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    className="field text-xs py-1.5"
                    value={exp.duration}
                    placeholder="Duration"
                    onChange={(e) => {
                      const copy = [...resumeData.experience];
                      copy[idx].duration = e.target.value;
                      setResumeData({ ...resumeData, experience: copy });
                    }}
                  />
                  <textarea
                    rows={3}
                    className="field text-xs"
                    value={exp.bullets}
                    onChange={(e) => {
                      const copy = [...resumeData.experience];
                      copy[idx].bullets = e.target.value;
                      setResumeData({ ...resumeData, experience: copy });
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs text-muted font-semibold">Academic &amp; Technical Projects</label>
                <button
                  type="button"
                  onClick={() =>
                    setResumeData((p) => ({
                      ...p,
                      projects: [
                        ...p.projects,
                        { id: Date.now().toString(), title: 'Project Title', techStack: 'Tools / Languages', description: 'Designed and implemented solution with measurable results.' },
                      ],
                    }))
                  }
                  className="text-xs text-accent font-semibold flex items-center gap-1 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project
                </button>
              </div>
              {resumeData.projects.map((proj, idx) => (
                <div key={proj.id} className="p-3 rounded-lg bg-paper border border-line space-y-2">
                  <div className="flex gap-2">
                    <input
                      className="field text-xs py-1.5"
                      value={proj.title}
                      onChange={(e) => {
                        const copy = [...resumeData.projects];
                        copy[idx].title = e.target.value;
                        setResumeData({ ...resumeData, projects: copy });
                      }}
                    />
                    <input
                      className="field text-xs py-1.5"
                      value={proj.techStack}
                      onChange={(e) => {
                        const copy = [...resumeData.projects];
                        copy[idx].techStack = e.target.value;
                        setResumeData({ ...resumeData, projects: copy });
                      }}
                    />
                    <button
                      onClick={() => setResumeData((p) => ({ ...p, projects: p.projects.filter((x) => x.id !== proj.id) }))}
                      className="text-muted hover:text-rust px-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    className="field text-xs"
                    value={proj.description}
                    onChange={(e) => {
                      const copy = [...resumeData.projects];
                      copy[idx].description = e.target.value;
                      setResumeData({ ...resumeData, projects: copy });
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-line">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-muted block mb-1">Degree &amp; Branch</label>
                <input className="field" value={resumeData.degree} onChange={(e) => setResumeData({ ...resumeData, degree: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">College / University</label>
                <input className="field" value={resumeData.institution} onChange={(e) => setResumeData({ ...resumeData, institution: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted block mb-1">Graduation Year &amp; CGPA</label>
                <input
                  className="field"
                  value={`${resumeData.gradYear} | ${resumeData.gpa}`}
                  onChange={(e) => {
                    const [yr, gp = ''] = e.target.value.split('|').map((s) => s.trim());
                    setResumeData({ ...resumeData, gradYear: yr, gpa: gp });
                  }}
                />
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="xl:col-span-7">
          <div
            id="ats-resume-sheet"
            className={cn(
              "bg-white text-neutral-900 rounded-xl shadow-md border border-line min-h-[920px]",
              templateStyle === 'compact' ? 'p-8 text-[13px] leading-snug' : 'p-11 text-[14px] leading-relaxed',
              templateStyle === 'classic' ? 'font-serif' : 'font-sans'
            )}
          >
            <header className={cn(
              "pb-4 mb-5 border-b-2 border-neutral-900",
              templateStyle === 'classic' ? 'text-center' : 'text-left'
            )}>
              <h1 className="text-3xl font-bold tracking-tight text-neutral-950 uppercase">
                {resumeData.fullName}
              </h1>
              <p className="text-sm font-semibold text-neutral-700 mt-0.5">{resumeData.targetRole}</p>
              <p className="text-xs text-neutral-600 mt-1.5">
                {resumeData.location} • {resumeData.phone} • {resumeData.email} • {resumeData.linkedin}
              </p>
            </header>

            <section className="mb-5">
              <h2 className="text-xs font-bold tracking-widest text-neutral-900 uppercase border-b border-neutral-300 pb-1 mb-2">
                Professional Summary
              </h2>
              <p className="text-neutral-700">{resumeData.summary}</p>
            </section>

            <section className="mb-5">
              <h2 className="text-xs font-bold tracking-widest text-neutral-900 uppercase border-b border-neutral-300 pb-1 mb-2">
                Technical Skills
              </h2>
              <p className="text-neutral-800">
                <span className="font-semibold">Core Skills: </span>
                {resumeData.skills.join(' • ')}
              </p>
            </section>

            {resumeData.experience.length > 0 && (
              <section className="mb-5">
                <h2 className="text-xs font-bold tracking-widest text-neutral-900 uppercase border-b border-neutral-300 pb-1 mb-2.5">
                  Experience
                </h2>
                <div className="space-y-4">
                  {resumeData.experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between items-baseline">
                        <h3 className="font-bold text-neutral-950">
                          {exp.role} — <span className="font-semibold text-neutral-700">{exp.company}</span>
                        </h3>
                        <span className="text-xs font-medium text-neutral-600">{exp.duration}</span>
                      </div>
                      <div className="mt-1 text-neutral-700 whitespace-pre-line">{exp.bullets}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {resumeData.projects.length > 0 && (
              <section className="mb-5">
                <h2 className="text-xs font-bold tracking-widest text-neutral-900 uppercase border-b border-neutral-300 pb-1 mb-2.5">
                  Projects
                </h2>
                <div className="space-y-3">
                  {resumeData.projects.map((proj) => (
                    <div key={proj.id}>
                      <div className="flex justify-between items-baseline">
                        <h3 className="font-bold text-neutral-950">{proj.title}</h3>
                        <span className="text-xs font-semibold text-neutral-600">{proj.techStack}</span>
                      </div>
                      <p className="mt-0.5 text-neutral-700">{proj.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="text-xs font-bold tracking-widest text-neutral-900 uppercase border-b border-neutral-300 pb-1 mb-2">
                Education
              </h2>
              <div className="flex justify-between items-baseline">
                <div>
                  <h3 className="font-bold text-neutral-950">{resumeData.degree}</h3>
                  <p className="text-neutral-700">{resumeData.institution}</p>
                </div>
                <div className="text-right text-xs text-neutral-600">
                  <p className="font-semibold">Class of {resumeData.gradYear}</p>
                  {resumeData.gpa && <p>CGPA: {resumeData.gpa}</p>}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
