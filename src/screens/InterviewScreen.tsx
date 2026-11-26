import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard, HolographicButton } from '../components/UI';
import { geminiService } from '../services/geminiService';
import {
  Mic2,
  MicOff,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  Volume2,
  BrainCircuit,
  Settings,
  ArrowRight,
  Sparkles,
  Lightbulb
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useCareer } from '../lib/CareerContext';

const modes = [
  { id: 'HR', label: 'HR & Behavioral', icon: MessageSquare },
  { id: 'Technical', label: 'Core Technical', icon: BrainCircuit },
  { id: 'Coding', label: 'Algorithms & Logic', icon: Settings },
  { id: 'System Design', label: 'System Design', icon: TrendingUp },
];

const DEFAULT_QUESTIONS: Record<string, { question: string; focusArea: string; expectedPoints: string[] }> = {
  HR: {
    question: "Tell me about a time a project or lab experiment didn't go as planned. How did you diagnose the root cause and recover?",
    focusArea: "STAR Structure & Ownership",
    expectedPoints: [
      "Clear context and specific personal responsibility (Situation & Task)",
      "Systematic root-cause actions taken rather than blaming external factors",
      "Measurable outcome and lesson applied afterward"
    ]
  },
  Technical: {
    question: "In a series RLC circuit driven by a step DC input, explain how the damping ratio determines whether the transient response is overdamped, critically damped, or underdamped.",
    focusArea: "Second-Order Transient Dynamics",
    expectedPoints: [
      "Relationship between R, L, and C in the characteristic equation s^2 + (R/L)s + 1/(LC) = 0",
      "Real distinct poles (overdamped), repeated real poles (critically damped), complex conjugate poles (underdamped)",
      "Physical trade-off between settling speed and overshoot/oscillation"
    ]
  },
  Coding: {
    question: "How would you find the first non-repeating character in a stream of characters in O(1) lookup time, and what data structures would you combine?",
    focusArea: "Data Structure Tradeoffs",
    expectedPoints: [
      "Hash map / frequency array to track character counts",
      "Doubly linked list or queue to preserve insertion order of unique candidates",
      "O(1) amortized update and query time complexity"
    ]
  },
  'System Design': {
    question: "Design a real-time telemetry ingestion pipeline for 50,000 smart electrical meters reporting voltage and current every 5 seconds.",
    focusArea: "High-Throughput Ingestion & Storage",
    expectedPoints: [
      "Message broker (Kafka/MQTT) to buffer burst traffic",
      "Time-series database (TimescaleDB/InfluxDB) partitioned by device ID and timestamp",
      "Alerting worker for anomaly/overload thresholds"
    ]
  }
};

export default function InterviewScreen() {
  const { user, saveInterviewAttempt } = useCareer();
  const [activeMode, setActiveMode] = useState('HR');
  const [isRecording, setIsRecording] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [feedback, setFeedback] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [askedHistory, setAskedHistory] = useState<string[]>([DEFAULT_QUESTIONS.HR.question]);

  const [currentQuestion, setCurrentQuestion] = useState(DEFAULT_QUESTIONS.HR.question);
  const [focusArea, setFocusArea] = useState(DEFAULT_QUESTIONS.HR.focusArea);
  const [expectedPoints, setExpectedPoints] = useState<string[]>(DEFAULT_QUESTIONS.HR.expectedPoints);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            setTranscript((prev) => (prev + ' ' + event.results[i][0].transcript).trim());
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        setInterimText(interim);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
        setInterimText('');
      };
    } else {
      setSpeechSupported(false);
    }

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const speakQuestion = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const fetchNextQuestion = async (modeToUse: string) => {
    setLoadingQuestion(true);
    setTranscript('');
    setInterimText('');
    setFeedback(null);
    setShowHints(false);
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    try {
      const res = await geminiService.generateInterviewQuestion(
        modeToUse,
        user?.goal || 'Engineering Graduate',
        user?.course_of_study || 'Engineering',
        askedHistory
      );
      if (res?.question) {
        setCurrentQuestion(res.question);
        setFocusArea(res.focusArea || `${modeToUse} Evaluation`);
        setExpectedPoints(res.expectedPoints || []);
        setAskedHistory((prev) => [...prev, res.question]);
        speakQuestion(res.question);
        return;
      }
    } catch {
      // Fallback
    } finally {
      setLoadingQuestion(false);
    }

    const fallback = DEFAULT_QUESTIONS[modeToUse] || DEFAULT_QUESTIONS.HR;
    setCurrentQuestion(fallback.question);
    setFocusArea(fallback.focusArea);
    setExpectedPoints(fallback.expectedPoints);
  };

  const handleModeChange = (newMode: string) => {
    setActiveMode(newMode);
    fetchNextQuestion(newMode);
  };

  const toggleRecording = () => {
    if (!speechSupported) return;
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      setFeedback(null);
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };

  const handleReattempt = () => {
    setTranscript('');
    setInterimText('');
    setFeedback(null);
  };

  const handleSubmit = async () => {
    const finalTranscript = `${transcript} ${interimText}`.trim();
    if (!finalTranscript) return;
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    setLoading(true);
    try {
      const result = await geminiService.analyzeInterview(
        finalTranscript,
        activeMode,
        currentQuestion,
        user?.goal || user?.course_of_study || 'Engineering Graduate'
      );
      setFeedback(result);

      if (typeof result?.score === 'number') {
        await saveInterviewAttempt({
          mode: activeMode,
          question: currentQuestion,
          score: result.score,
          technicalAccuracy: result.technicalAccuracy ?? result.score,
          confidence: result.confidence ?? result.score,
          communication: result.communication ?? result.score,
        }).catch(() => {});
      }
    } catch (error) {
      console.error('Interview analysis error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1">Calibrated Interview Studio</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">AI Mock Interview</h2>
          <p className="text-muted text-sm mt-1">Every evaluated response updates your Competency Radar and Placement Readiness automatically.</p>
        </div>
        <div className="flex flex-wrap bg-paper-raised p-1 rounded-xl border border-line">
          {modes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => handleModeChange(mode.id)}
              className={cn(
                "px-3.5 py-2 text-xs rounded-lg transition-all flex items-center gap-2 font-medium",
                activeMode === mode.id ? "bg-ink text-bone font-semibold" : "text-muted hover:text-ink"
              )}
            >
              <mode.icon className="w-3.5 h-3.5" />
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <GlassCard className="min-h-[460px] flex flex-col justify-between p-7 md:p-9" accentTop>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="tag-accent">{activeMode} • {focusArea}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHints(!showHints)}
                    className="px-3 py-1.5 rounded-lg bg-paper border border-line hover:border-ink/40 text-xs font-medium text-muted hover:text-ink inline-flex items-center gap-1.5"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-accent" />
                    {showHints ? 'Hide Key Points' : 'Key Points'}
                  </button>
                  <button
                    type="button"
                    onClick={() => speakQuestion(currentQuestion)}
                    title="Read question aloud"
                    className="p-2 rounded-lg bg-paper border border-line hover:border-ink/40 text-ink transition-colors"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fetchNextQuestion(activeMode)}
                    disabled={loadingQuestion}
                    className="px-3 py-1.5 rounded-lg bg-paper border border-line hover:border-ink/40 text-xs font-semibold text-ink inline-flex items-center gap-1.5"
                  >
                    <span>Next Question</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-paper border border-line">
                {loadingQuestion ? (
                  <p className="text-muted text-sm animate-pulse py-2">Preparing next {activeMode} question...</p>
                ) : (
                  <p className="font-display text-lg md:text-xl font-medium text-ink leading-relaxed">
                    "{currentQuestion}"
                  </p>
                )}

                {showHints && expectedPoints.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-line space-y-1.5">
                    <p className="text-[11px] font-semibold text-accent uppercase tracking-wider">Interviewer Rubric Checklist:</p>
                    <ul className="text-xs text-muted list-disc pl-4 space-y-1">
                      {expectedPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4 mt-6">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Your Response (Dictate with mic or type/refine directly)</span>
                {isRecording && <span className="text-rust font-semibold animate-pulse">● Recording Audio...</span>}
              </div>

              <textarea
                rows={6}
                value={interimText ? `${transcript} ${interimText}`.trim() : transcript}
                onChange={(e) => {
                  setInterimText('');
                  setTranscript(e.target.value);
                }}
                placeholder={
                  speechSupported
                    ? "Click 'Start Voice Answer' to speak, or type your structured response here..."
                    : "Type your interview answer here..."
                }
                className={cn(
                  "field resize-none leading-relaxed",
                  isRecording && "border-rust ring-2 ring-rust/10"
                )}
              />

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                {speechSupported && (
                  <HolographicButton
                    onClick={toggleRecording}
                    variant={isRecording ? 'secondary' : 'primary'}
                    className={cn(isRecording && "border-rust text-rust")}
                  >
                    {isRecording ? <MicOff className="w-4 h-4" /> : <Mic2 className="w-4 h-4" />}
                    {isRecording ? "Stop Recording" : "Start Voice Answer"}
                  </HolographicButton>
                )}

                <HolographicButton
                  onClick={handleSubmit}
                  loading={loading}
                  disabled={!(transcript || interimText).trim()}
                  variant={speechSupported ? 'secondary' : 'primary'}
                >
                  <Sparkles className="w-4 h-4" />
                  Grade My Answer
                </HolographicButton>
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <AnimatePresence mode="wait">
            {feedback ? (
              <motion.div
                key="feedback"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                <GlassCard accentTop>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-sm flex items-center gap-2 text-ink">
                        <CheckCircle2 className="w-4 h-4 text-moss" />
                        Evaluation Breakdown
                      </h3>
                      <p className="text-[11px] text-moss mt-0.5">Synced to Readiness Radar</p>
                    </div>
                    <span className="numeral text-3xl text-accent">{feedback.score}/100</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3 bg-paper rounded-lg border border-line">
                      <p className="text-[11px] text-muted">Accuracy</p>
                      <p className="text-lg font-bold text-ink numeral mt-0.5">{feedback.technicalAccuracy}%</p>
                    </div>
                    <div className="p-3 bg-paper rounded-lg border border-line">
                      <p className="text-[11px] text-muted">Communication</p>
                      <p className="text-lg font-bold text-accent numeral mt-0.5">{feedback.communication ?? feedback.confidence}%</p>
                    </div>
                    <div className="p-3 bg-paper rounded-lg border border-line">
                      <p className="text-[11px] text-muted">Confidence</p>
                      <p className="text-lg font-bold text-moss numeral mt-0.5">{feedback.confidence}%</p>
                    </div>
                  </div>
                </GlassCard>

                <GlassCard>
                  <h3 className="font-semibold text-sm mb-2.5 flex items-center gap-2 text-ink">
                    <AlertCircle className="w-4 h-4 text-accent" />
                    Filler Words &amp; Delivery
                  </h3>
                  {feedback.fillerWords?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {feedback.fillerWords.map((word: string, i: number) => (
                        <span key={i} className="px-2.5 py-1 bg-red-50 text-rust border border-red-200 rounded-full text-xs font-semibold">
                          "{word}"
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-moss font-medium">Clean delivery — no filler words detected.</p>
                  )}
                </GlassCard>

                <GlassCard className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-sm mb-2 text-ink">How to Improve</h3>
                    <ul className="space-y-1.5 text-xs text-muted list-disc pl-4 leading-relaxed">
                      {feedback.suggestions?.map((s: string, i: number) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  {feedback.improvedAnswer && (
                    <div className="p-4 rounded-xl bg-paper border border-line space-y-1.5">
                      <p className="text-[11px] font-bold text-accent uppercase tracking-wider">10/10 Model Answer</p>
                      <p className="text-xs text-ink leading-relaxed">{feedback.improvedAnswer}</p>
                    </div>
                  )}

                  <HolographicButton variant="secondary" size="sm" className="w-full" onClick={handleReattempt}>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Re-attempt This Question
                  </HolographicButton>
                </GlassCard>
              </motion.div>
            ) : (
              <GlassCard className="h-full min-h-[340px] flex flex-col items-center justify-center text-center p-8 text-muted">
                <Mic2 className="w-9 h-9 mb-3 text-muted/40" />
                <p className="text-sm max-w-xs leading-relaxed">
                  Record or type your answer, then click <strong className="text-ink">Grade My Answer</strong> for a calibrated rubric score and a 10/10 model response.
                </p>
              </GlassCard>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
