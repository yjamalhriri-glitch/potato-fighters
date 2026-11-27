import { useState } from 'react';
import { Bot, Shield, Swords, Target, X } from 'lucide-react';
import type { AiDifficulty, MatchConfig, SkirmishFormat } from '../types/game';

interface Props {
  onStartMatch: (config: MatchConfig) => void;
  onClose: () => void;
}

export function PracticeSkirmishModal({ onStartMatch, onClose }: Props) {
  const [difficulty, setDifficulty] = useState<AiDifficulty>('normal');
  const [skirmishFormat, setSkirmishFormat] = useState<SkirmishFormat>('2v2');

  return (
    <div className="fixed inset-0 z-40 bg-[#14110F]/85 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#1E1916] border border-[#FAF3E0]/15 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#FAF3E0]">
              Skirmish & Offline Practice
            </h2>
            <p className="text-xs text-[#B8A994]">
              Sharpen your combos offline or battle in balanced Player vs CPU multiplayer skirmishes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#2A231E] hover:bg-[#382E28] text-[#FAF3E0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Difficulty Selector */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#B8A994]">CPU Difficulty</div>
          <div className="grid grid-cols-4 gap-2">
            {(['easy', 'normal', 'hard', 'nightmare'] as AiDifficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`py-2 rounded-lg text-xs font-semibold capitalize border transition-colors ${
                  difficulty === d
                    ? 'bg-amber-500 text-[#14110F] border-amber-400'
                    : 'bg-[#241E1A] text-[#FAF3E0] border-[#FAF3E0]/10 hover:border-[#FAF3E0]/30'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Skirmish Mode */}
        <div className="p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-amber-400" />
              <span className="font-semibold text-sm text-[#FAF3E0]">
                Player vs CPU Multiplayer Skirmish
              </span>
            </div>
            <span className="text-xs text-emerald-400 flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" />
              Fair Play
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: '1v1' as SkirmishFormat, label: '1v1 Duel' },
              { id: '2v2' as SkirmishFormat, label: '2v2 Team Brawl' },
              { id: 'ffa4' as SkirmishFormat, label: '4-Spud Free-For-All' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSkirmishFormat(opt.id)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                  skirmishFormat === opt.id
                    ? 'bg-[#332B25] border-amber-500 text-amber-300'
                    : 'bg-[#181411] border-[#FAF3E0]/10 text-[#B8A994]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              onStartMatch({
                mode: 'skirmish',
                aiDifficulty: difficulty,
                skirmishFormat,
              })
            }
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F] text-xs font-bold transition-colors"
          >
            Start {skirmishFormat.toUpperCase()} CPU Skirmish
          </button>
        </div>

        {/* Offline Practice Modes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() =>
              onStartMatch({
                mode: 'practice',
                aiDifficulty: difficulty,
                practiceDummy: false,
              })
            }
            className="p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 hover:border-amber-500/60 text-left transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 font-semibold text-sm text-[#FAF3E0]">
              <Bot className="w-4 h-4 text-sky-400" />
              Offline Solo Sparring
            </div>
            <p className="text-xs text-[#B8A994]">
              Practice spacing, parries, and dashes offline against a configurable sparring bot.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              onStartMatch({
                mode: 'practice',
                practiceDummy: true,
              })
            }
            className="p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 hover:border-amber-500/60 text-left transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 font-semibold text-sm text-[#FAF3E0]">
              <Target className="w-4 h-4 text-emerald-400" />
              DPS Training Lab
            </div>
            <p className="text-xs text-[#B8A994]">
              Test any of your 100 weapons on a Sack-O-Spuds Dummy with live DPS & combo readouts.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
