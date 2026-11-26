import React, { useState } from 'react';
import { HolographicButton } from '../components/UI';
import { Code2, Play, Terminal } from 'lucide-react';
import { geminiService } from '../services/geminiService';

export default function CodingScreen({ onComplete }: { user: any; onComplete: () => void }) {
  const [language, setLanguage] = useState<'python' | 'javascript'>('python');
  const [code, setCode] = useState('# Calculate resonant frequency fr = 1 / (2 * pi * sqrt(L * C))\nimport math\nL = 0.01  # 10 mH\nC = 1e-6  # 1 uF\nfr = 1 / (2 * math.pi * math.sqrt(L * C))\nprint(f"Resonant Frequency: {fr:.2f} Hz")\n');
  const [output, setOutput] = useState('Click Run to execute code...');
  const [running, setRunning] = useState(false);

  const handleRun = async () => {
    setRunning(true);
    setOutput('Executing...');
    try {
      const res = await geminiService.executeCode(code, language);
      setOutput(res);
    } catch (err: any) {
      setOutput(`Error: ${err?.message || 'Execution failed'}`);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="eyebrow mb-1">Simulation &amp; Algorithms</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink flex items-center gap-2">
            <Code2 className="w-7 h-7 text-accent" /> Code Lab
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as any)}
            className="bg-paper-raised border border-line rounded-lg px-3 py-2 text-xs font-semibold text-ink"
          >
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
          </select>
          <HolographicButton size="sm" onClick={handleRun} loading={running}>
            <Play className="w-3.5 h-3.5" /> Run
          </HolographicButton>
          <HolographicButton variant="secondary" size="sm" onClick={onComplete}>Done</HolographicButton>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <textarea
          rows={15}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full p-4 rounded-xl bg-paper-raised border border-line font-mono text-sm text-ink outline-none focus:border-accent"
          spellCheck={false}
        />
        <div className="p-4 rounded-xl bg-paper-raised border border-line font-mono text-sm flex flex-col">
          <div className="flex items-center gap-2 text-xs font-semibold text-accent pb-3 mb-3 border-b border-line">
            <Terminal className="w-4 h-4" /> Console Output
          </div>
          <pre className="whitespace-pre-wrap text-muted flex-1">{output}</pre>
        </div>
      </div>
    </div>
  );
}
