import { useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { burstFrom } from '../lib/fx.jsx';
import { Markdown } from './Markdown.jsx';
import { DifficultyBadge } from './ui.jsx';

/** Satu soal contoh di halaman depan. Dimuat terpisah karena membawa KaTeX. */
export default function SampleQuestion({ sample }) {
  const [picked, setPicked] = useState(null);
  const refs = useRef({});
  if (!sample) return null;
  const revealed = picked != null;
  const pick = (k) => {
    setPicked(k);
    if (k === sample.answer) burstFrom(refs.current[k], { power: 2 });
  };
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-line px-5 py-3">
        <span className="chip-info">{sample.subtopic_name}</span>
        <DifficultyBadge level={sample.difficulty} />
        {revealed
          ? <button type="button" className="link ml-auto inline-flex min-h-[32px] items-center gap-1 text-sm" onClick={() => setPicked(null)}><RotateCcw className="h-3.5 w-3.5" /> Ulangi</button>
          : <span className="ml-auto text-meta text-muted">Coba jawab</span>}
      </div>
      <div className="space-y-4 p-5">
        <Markdown className="q-scale font-semibold">{sample.stem}</Markdown>
        <div className="grid gap-2.5" role="radiogroup" aria-label="Pilihan jawaban contoh">
          {Object.entries(sample.options).map(([k, v]) => {
            const correct = revealed && k === sample.answer;
            const wrong = revealed && k === picked && k !== sample.answer;
            return (
              <button
                key={k}
                ref={(el) => { refs.current[k] = el; }}
                type="button"
                role="radio"
                aria-checked={picked === k}
                aria-label={`Pilihan ${k}${correct ? ', jawaban benar' : ''}${wrong ? ', jawabanmu, salah' : ''}`}
                disabled={revealed}
                onClick={() => pick(k)}
                style={{ '--lip': correct ? 'var(--success-lip)' : wrong ? 'var(--danger-lip)' : 'var(--line-strong)' }}
                className={`flex min-h-[52px] items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left font-semibold shadow-[0_4px_0_rgb(var(--lip))] transition-[transform,box-shadow,background-color,border-color] duration-150 enabled:active:translate-y-[4px] enabled:active:shadow-none ${
                  correct ? `border-success bg-success-soft ${picked === k ? 'hop' : ''}` : wrong ? 'shake-x border-danger bg-danger-soft' : `border-line bg-surface ${revealed ? 'opacity-60' : 'hover:border-primary'}`
                }`}
              >
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl font-display font-semibold ${correct ? 'bg-success text-success-on' : wrong ? 'bg-danger text-danger-on' : 'border-2 border-line text-muted'}`} aria-hidden="true">
                  {correct ? <Check className="h-5 w-5" strokeWidth={3} /> : wrong ? <X className="h-5 w-5" strokeWidth={3} /> : k}
                </span>
                <Markdown inline>{v}</Markdown>
              </button>
            );
          })}
        </div>
        {revealed && (
          <div className="page-in rounded-2xl border-2 border-warn/50 bg-warn-soft p-4" role="status">
            <p className="mb-1 font-display text-lg font-semibold">{picked === sample.answer ? 'Benar! Ini alasannya:' : `Jawaban yang benar: ${sample.answer}`}</p>
            <Markdown className="text-[0.95rem]">{sample.explanation}</Markdown>
            {sample.explanation_source === 'ai' && <p className="mt-2 text-meta text-muted">Pembahasan dibuat dengan bantuan AI.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
