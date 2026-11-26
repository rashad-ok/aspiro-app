import React from 'react';
import { motion } from 'motion/react';
import { HolographicButton } from '../components/UI';
import { ArrowRight, Youtube, FileText, Mic2 } from 'lucide-react';

interface LandingScreenProps {
  onStart: () => void;
}

export default function LandingScreen({ onStart }: LandingScreenProps) {
  return (
    <div className="min-h-screen bg-paper flex flex-col justify-between px-6 py-16 md:py-24">
      <div className="max-w-4xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6"
        >
          <p className="eyebrow">Aspiro • Engineering Learning &amp; Placement Studio</p>

          <h1 className="font-display font-semibold text-5xl md:text-6xl leading-[1.08] tracking-tight text-ink">
            From video lectures to verified mastery and job readiness.
          </h1>

          <p className="text-muted text-lg max-w-2xl leading-relaxed">
            Watch structured engineering classes, take automated assessments built directly from each lecture's content, build an ATS-safe resume, and practice calibrated mock interviews.
          </p>

          <div className="pt-4 flex flex-wrap items-center gap-4">
            <HolographicButton size="lg" onClick={onStart}>
              Enter Student &amp; Faculty Portal
              <ArrowRight className="w-4 h-4" />
            </HolographicButton>
          </div>
        </motion.div>

        <div className="mt-20 pt-12 rule grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="entry p-6 space-y-2.5">
            <Youtube className="w-5 h-5 text-rust" />
            <h3 className="font-display font-semibold text-lg text-ink">Lecture-Grounded Tests</h3>
            <p className="text-sm text-muted leading-relaxed">
              Every YouTube class generates a custom MCQ assessment from the exact formulas and problems covered, complete with marking and explanations.
            </p>
          </div>

          <div className="entry p-6 space-y-2.5">
            <FileText className="w-5 h-5 text-accent" />
            <h3 className="font-display font-semibold text-lg text-ink">ATS Resume Builder</h3>
            <p className="text-sm text-muted leading-relaxed">
              Clean single-column templates built for engineering students with multi-attribute ATS auditing and selectable-text PDF export.
            </p>
          </div>

          <div className="entry p-6 space-y-2.5">
            <Mic2 className="w-5 h-5 text-moss" />
            <h3 className="font-display font-semibold text-lg text-ink">Calibrated Mock Interviews</h3>
            <p className="text-sm text-muted leading-relaxed">
              Role-specific HR and technical rounds with voice dictation, filler-word tracking, and 10/10 model answers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
