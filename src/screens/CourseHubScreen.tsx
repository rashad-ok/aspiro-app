import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard, HolographicButton } from '../components/UI';
import { geminiService } from '../services/geminiService';
import {
  fetchYouTubeChannelVideos,
  updateYouTubeChannelUrl,
  fetchYouTubeTranscript,
  extractYouTubeVideoId,
} from '../services/apiService';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  RotateCcw,
  Youtube,
  ClipboardCheck,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useCareer } from '../lib/CareerContext';

const DEFAULT_CHANNEL_URL = 'https://www.youtube.com/@electriccircuitanalysis7159';

interface ChannelVideo {
  youtubeId: string;
  title: string;
  module: string;
  duration: string;
  publishedAt?: string;
  description?: string;
  transcriptFallback?: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function isChannelUrl(input: string): boolean {
  const value = input.trim().toLowerCase();
  return (
    value.includes('/@') ||
    value.includes('/channel/') ||
    value.includes('/c/') ||
    value.includes('/user/') ||
    value.startsWith('@')
  );
}

export default function CourseHubScreen() {
  const { analytics, saveQuizAttempt, searchQuery } = useCareer();

  const [channelUrl, setChannelUrl] = useState(DEFAULT_CHANNEL_URL);
  const [channelName, setChannelName] = useState('ACEW Edu Videos - Electric Circuit Analysis');
  const [videos, setVideos] = useState<ChannelVideo[]>([]);
  const [loadingChannel, setLoadingChannel] = useState(true);
  const [activeVideo, setActiveVideo] = useState<ChannelVideo | null>(null);

  const [linkInput, setLinkInput] = useState('');
  const [submittingLink, setSubmittingLink] = useState(false);
  const [linkError, setLinkError] = useState('');

  const [quizPhase, setQuizPhase] = useState<'idle' | 'loading' | 'active' | 'review'>('idle');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizError, setQuizError] = useState('');
  const [savingScore, setSavingScore] = useState(false);

  const resetQuizState = () => {
    setQuizPhase('idle');
    setQuestions([]);
    setSelectedAnswers({});
    setQuizError('');
  };

  const loadDefaultChannel = async () => {
    setLoadingChannel(true);
    setLinkError('');
    try {
      const data = await fetchYouTubeChannelVideos();
      setChannelUrl(data.channelUrl || DEFAULT_CHANNEL_URL);
      setChannelName(data.channelName || 'ACEW Edu Videos - Electric Circuit Analysis');
      const list: ChannelVideo[] = data.videos || [];
      setVideos(list);
      if (list.length > 0) {
        setActiveVideo((prev) => prev || list[0]);
      }
      if (data.error && list.length === 0) {
        setLinkError(data.error);
      }
    } catch (err: any) {
      setLinkError(err?.message || 'Could not load default channel videos.');
    } finally {
      setLoadingChannel(false);
    }
  };

  useEffect(() => {
    loadDefaultChannel();
  }, []);

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = linkInput.trim();
    if (!raw) return;

    setLinkError('');
    setSubmittingLink(true);

    try {
      const videoId = extractYouTubeVideoId(raw);
      if (videoId && !isChannelUrl(raw)) {
        const singleVideo: ChannelVideo = {
          youtubeId: videoId,
          title: `Lecture Video (${videoId})`,
          module: 'Video Link',
          duration: 'Lecture',
          description: `Lecture video ${videoId}`,
        };
        setVideos((prev) => [singleVideo, ...prev.filter((v) => v.youtubeId !== videoId)]);
        setActiveVideo(singleVideo);
        setLinkInput('');
        resetQuizState();
        return;
      }

      const data = await updateYouTubeChannelUrl(raw);
      const nextUrl = data.channelUrl || raw;
      const list: ChannelVideo[] = data.videos || [];
      if (list.length === 0) {
        throw new Error(data.error || 'No videos were found for this channel link.');
      }
      setChannelUrl(nextUrl);
      setChannelName(data.channelName || 'Course Lectures');
      setVideos(list);
      setActiveVideo(list[0]);
      setLinkInput('');
      resetQuizState();
    } catch (err: any) {
      setLinkError(err?.message || 'Enter a valid YouTube video link or channel link.');
    } finally {
      setSubmittingLink(false);
    }
  };

  const handleSelectVideo = (video: ChannelVideo) => {
    setActiveVideo(video);
    resetQuizState();
  };

  const handleStartAssessment = async () => {
    if (!activeVideo) return;
    setQuizPhase('loading');
    setQuizError('');
    setSelectedAnswers({});

    try {
      const contentData = await fetchYouTubeTranscript(activeVideo.youtubeId);
      const videoContent =
        contentData?.transcript ||
        activeVideo.transcriptFallback ||
        activeVideo.description ||
        activeVideo.title;

      const res = await geminiService.generateVideoAssessment(activeVideo.title, videoContent, 5);
      if (res?.questions?.length > 0) {
        setQuestions(res.questions);
        setQuizPhase('active');
      } else {
        throw new Error('Could not generate assessment questions for this video.');
      }
    } catch (err: any) {
      setQuizError(err?.message || 'Failed to generate assessment. Ensure backend is running with a valid Gemini API key.');
      setQuizPhase('idle');
    }
  };

  const handleSubmitAssessment = async () => {
    if (!activeVideo || questions.length === 0) return;
    const correct = questions.reduce(
      (acc, q, idx) => (selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );

    setSavingScore(true);
    try {
      await saveQuizAttempt({
        videoId: activeVideo.youtubeId,
        videoTitle: activeVideo.title,
        module: activeVideo.module,
        score: correct,
        total: questions.length,
      });
    } catch (err) {
      console.error('Failed to persist quiz result:', err);
    } finally {
      setSavingScore(false);
      setQuizPhase('review');
    }
  };

  const filteredVideos = videos.filter(
    (v) =>
      !searchQuery.trim() ||
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.module.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const completedScores = analytics.bestQuizByVideo || {};
  const correctCount = questions.reduce(
    (acc, q, idx) => (selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc),
    0
  );
  const allAnswered = questions.length > 0 && Object.keys(selectedAnswers).length === questions.length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Youtube className="w-4 h-4 text-rust" />
            <a
              href={channelUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
            >
              {channelName} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
            Lecture Library &amp; Video Assessments
          </h2>
          <p className="text-muted text-sm mt-1">
            Paste a video link to open its test or a channel link to load all channel videos into the sidebar.
          </p>
        </div>

        <form onSubmit={handleLinkSubmit} className="flex items-center gap-2 w-full lg:w-auto">
          <input
            type="text"
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            placeholder="Paste video link or YouTube channel link..."
            className="field text-xs py-2.5 lg:w-80"
          />
          <HolographicButton type="submit" size="sm" loading={submittingLink}>
            Load
            <ArrowRight className="w-3.5 h-3.5" />
          </HolographicButton>
        </form>
      </div>

      {linkError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-rust text-xs font-medium">
          {linkError}
        </div>
      )}

      {loadingChannel ? (
        <GlassCard className="p-12 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-ink/20 border-t-ink rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-ink">Loading channel lectures...</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-4">
            <GlassCard className="p-4">
              <div className="flex items-center justify-between mb-3 px-2">
                <h3 className="font-semibold text-sm text-ink">Channel Classes ({filteredVideos.length})</h3>
                <span className="text-xs text-muted">
                  {Object.keys(completedScores).length} Assessed
                </span>
              </div>

              <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
                {filteredVideos.map((vid, idx) => {
                  const isCurrent = activeVideo?.youtubeId === vid.youtubeId;
                  const bestScore = completedScores[vid.youtubeId];
                  return (
                    <button
                      key={vid.youtubeId}
                      onClick={() => handleSelectVideo(vid)}
                      className={cn(
                        "w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3",
                        isCurrent
                          ? "bg-accent-soft border-accent text-ink"
                          : "bg-paper border-line text-muted hover:text-ink hover:bg-paper-raised"
                      )}
                    >
                      <span className={cn(
                        "w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 mt-0.5",
                        isCurrent ? "bg-accent text-bone" : "bg-paper-raised border border-line text-ink"
                      )}>
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-xs font-semibold line-clamp-2 leading-snug", isCurrent && "text-ink")}>
                          {vid.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5 text-[11px] text-muted">
                          <span>{vid.module}</span>
                          {vid.duration && (
                            <>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {vid.duration}</span>
                            </>
                          )}
                          {bestScore !== undefined && (
                            <span className="ml-auto tag-moss py-0 px-2 text-[10px]">
                              {bestScore}%
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </GlassCard>
          </div>

          <div className="lg:col-span-8 space-y-6">
            {activeVideo && (
              <GlassCard className="overflow-hidden p-0" accentTop>
                <div className="aspect-video bg-void relative">
                  <iframe
                    key={activeVideo.youtubeId}
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${activeVideo.youtubeId}`}
                    title={activeVideo.title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-line bg-paper-raised">
                  <div>
                    <span className="tag-accent mb-2">{activeVideo.module}</span>
                    <h3 className="font-display text-xl font-semibold text-ink">{activeVideo.title}</h3>
                  </div>
                  {quizPhase === 'idle' && (
                    <HolographicButton onClick={handleStartAssessment} className="shrink-0">
                      <ClipboardCheck className="w-4 h-4" />
                      Take Video Assessment
                    </HolographicButton>
                  )}
                </div>
              </GlassCard>
            )}

            {quizError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-rust text-sm">
                {quizError}
              </div>
            )}

            <AnimatePresence mode="wait">
              {quizPhase === 'loading' && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <GlassCard className="p-10 text-center space-y-3">
                    <div className="w-9 h-9 border-2 border-accent/20 border-t-accent rounded-full animate-spin mx-auto" />
                    <p className="font-semibold text-ink">Analyzing Video Content &amp; Generating MCQs...</p>
                    <p className="text-xs text-muted">Extracting concepts, formulas, and problem steps discussed in this video.</p>
                  </GlassCard>
                </motion.div>
              )}

              {quizPhase === 'active' && (
                <motion.div
                  key="active"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <GlassCard className="space-y-6">
                    <div className="flex items-center justify-between border-b border-line pb-4">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-ink">Post-Lecture Assessment (MCQ)</h3>
                        <p className="text-xs text-muted">Based on "{activeVideo?.title}" • Answer all {questions.length} questions.</p>
                      </div>
                      <span className="tag">
                        {Object.keys(selectedAnswers).length} / {questions.length} Answered
                      </span>
                    </div>

                    <div className="space-y-5">
                      {questions.map((q, qIdx) => (
                        <div key={qIdx} className="p-4 rounded-xl bg-paper border border-line space-y-3">
                          <p className="font-semibold text-sm text-ink">
                            <span className="text-accent mr-2">Q{qIdx + 1}.</span>
                            {q.question}
                          </p>
                          <div className="grid grid-cols-1 gap-2">
                            {q.options.map((opt, oIdx) => {
                              const picked = selectedAnswers[qIdx] === oIdx;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  onClick={() => setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                                  className={cn(
                                    "w-full text-left px-4 py-2.5 rounded-lg border text-sm transition-all flex items-center gap-3",
                                    picked
                                      ? "bg-accent-soft border-accent text-ink font-medium"
                                      : "bg-paper-raised border-line text-muted hover:text-ink hover:border-ink/30"
                                  )}
                                >
                                  <span className={cn(
                                    "w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold shrink-0",
                                    picked ? "bg-accent text-bone border-accent" : "border-line text-muted"
                                  )}>
                                    {String.fromCharCode(65 + oIdx)}
                                  </span>
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        onClick={() => setQuizPhase('idle')}
                        className="text-sm text-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                      <HolographicButton onClick={handleSubmitAssessment} disabled={!allAnswered} loading={savingScore}>
                        Submit &amp; Save Mark
                      </HolographicButton>
                    </div>
                  </GlassCard>
                </motion.div>
              )}

              {quizPhase === 'review' && (
                <motion.div
                  key="review"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <GlassCard className="space-y-6" accentTop>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-paper border border-line">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-accent-soft border border-accent/20 flex items-center justify-center">
                          <Award className="w-7 h-7 text-accent" />
                        </div>
                        <div>
                          <p className="eyebrow text-[11px]">Assessment Recorded</p>
                          <h3 className="text-2xl font-bold numeral">
                            {correctCount} / {questions.length} Marks ({Math.round((correctCount / questions.length) * 100)}%)
                          </h3>
                          <p className="text-xs text-moss font-medium mt-0.5">
                            Saved to your academic record — your Placement Readiness &amp; Competency Radar have been updated.
                          </p>
                        </div>
                      </div>

                      <HolographicButton variant="secondary" size="sm" onClick={handleStartAssessment}>
                        <RotateCcw className="w-3.5 h-3.5" />
                        Retake Assessment
                      </HolographicButton>
                    </div>

                    <div className="space-y-4">
                      <h4 className="eyebrow">Question-by-Question Review</h4>
                      {questions.map((q, qIdx) => {
                        const userChoice = selectedAnswers[qIdx];
                        const isCorrect = userChoice === q.correctIndex;
                        return (
                          <div
                            key={qIdx}
                            className={cn(
                              "p-4 rounded-xl border space-y-3",
                              isCorrect ? "bg-emerald-50/60 border-emerald-200" : "bg-red-50/60 border-red-200"
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="font-semibold text-sm text-ink">
                                <span className="mr-2">Q{qIdx + 1}.</span>
                                {q.question}
                              </p>
                              {isCorrect ? (
                                <span className="tag-moss shrink-0"><CheckCircle2 className="w-3.5 h-3.5" /> 1 / 1 Mark</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-rust shrink-0">
                                  <XCircle className="w-3.5 h-3.5" /> 0 / 1 Mark
                                </span>
                              )}
                            </div>

                            <div className="space-y-1 text-xs">
                              <p className={isCorrect ? "text-moss font-medium" : "text-rust font-medium"}>
                                Your Answer: {q.options[userChoice]}
                              </p>
                              {!isCorrect && (
                                <p className="text-moss font-medium">
                                  Correct Answer: {q.options[q.correctIndex]}
                                </p>
                              )}
                            </div>

                            <div className="p-3 rounded-lg bg-paper-raised border border-line text-xs text-muted leading-relaxed">
                              <strong className="text-ink">Explanation:</strong> {q.explanation}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </GlassCard>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}