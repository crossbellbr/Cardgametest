import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, History, Layers, Package, Play, Swords } from 'lucide-react';
import { BOUNCY_SPRING, SNAPPY_SPRING } from '../utils/springMath';
import { CardView } from './CardView';

interface TitleScreenProps {
  gold: number;
  ownedUniqueCount: number;
  onQuickPlay: () => void;
  onOpenDeckSelect: () => void;
  onOpenDeckBuilder: () => void;
  onOpenCollection: () => void;
  onOpenTutorial: () => void;
  onOpenHistory: () => void;
}

const SHOWCASE_CARD_IDS = [1, 13, 25, 47, 57];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  gold,
  ownedUniqueCount,
  onQuickPlay,
  onOpenDeckSelect,
  onOpenDeckBuilder,
  onOpenCollection,
  onOpenTutorial,
  onOpenHistory,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onQuickPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onQuickPlay]);

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#0d1015] text-[#f3efe6]">
      {/* Illustrated Tabletop Key-Art Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src="/src/assets/images/arena_backdrop_1796349611895.jpg"
          alt="Mesa tática de pedra escura"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d1015] via-[#0d1015]/82 to-[#0d1015]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d1015] via-transparent to-[#0d1015]/70" />
      </div>

      {/* Main Content Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-12 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        {/* Left: Negative Space Title Lockup & Menu */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={BOUNCY_SPRING}
          className="max-w-xl"
        >
          {/* Custom inline SVG Emblem */}
          <div className="mb-5 flex items-center gap-3.5">
            <svg
              viewBox="0 0 48 48"
              className="h-11 w-11 shrink-0 text-amber-400"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="4"
                y="6"
                width="8"
                height="36"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="2"
              />
              <rect
                x="15"
                y="6"
                width="8"
                height="36"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeOpacity="0.8"
              />
              <rect
                x="26"
                y="6"
                width="8"
                height="36"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeOpacity="0.65"
              />
              <rect
                x="37"
                y="6"
                width="8"
                height="36"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeOpacity="0.5"
              />
              <path
                d="M2 24H46"
                stroke="#d6453a"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-xs font-semibold tracking-[0.18em] text-amber-300/90 uppercase">
              Duelo Tático por Colunas
            </span>
          </div>

          <h1
            className="font-display text-4xl font-extrabold tracking-tight text-[#f7f2e8] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            Forja &amp; Cinzas
          </h1>

          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-300">
            Jogo de cartas tático sem mana em quatro colunas por jogador. Posicione unidades,
            gerencie equipamentos, antecipe Hand Traps e domine cada coluna contra a IA local.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono-num">
            <span>62 Cartas Oficiais</span>
            <span aria-hidden="true">·</span>
            <span>Coleção: {ownedUniqueCount}/62</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">Ouro: {gold}</span>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <motion.button
              type="button"
              data-start="true"
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={SNAPPY_SPRING}
              onClick={onQuickPlay}
              className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-amber-500 px-6 py-3.5 text-sm font-bold text-[#111317] shadow-lg shadow-amber-500/20 hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              Duelo Rápido
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={SNAPPY_SPRING}
              onClick={onOpenDeckSelect}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/35 bg-[#181d26]/90 px-5 py-3.5 text-sm font-semibold text-[#f3efe6] hover:bg-[#222936] focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Swords className="h-4 w-4 text-amber-400" />
              Seleção de Decks
            </motion.button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={onOpenDeckBuilder}
              className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#141820]/85 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/40 hover:bg-[#1c222d] cursor-pointer whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5 text-amber-400" />
              Construtor
            </button>
            <button
              type="button"
              onClick={onOpenCollection}
              className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#141820]/85 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/40 hover:bg-[#1c222d] cursor-pointer whitespace-nowrap"
            >
              <Package className="h-3.5 w-3.5 text-amber-400" />
              Coleção &amp; Pacotes
            </button>
            <button
              type="button"
              onClick={onOpenTutorial}
              className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#141820]/85 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/40 hover:bg-[#1c222d] cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-400" />
              Tutorial
            </button>
            <button
              type="button"
              onClick={onOpenHistory}
              className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#141820]/85 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/40 hover:bg-[#1c222d] cursor-pointer whitespace-nowrap"
            >
              <History className="h-3.5 w-3.5 text-amber-400" />
              Histórico
            </button>
          </div>
        </motion.div>

        {/* Right: Interactive Centerpiece Card Showcase Fan */}
        <div className="mt-12 hidden items-center justify-center lg:mt-0 lg:flex">
          <div className="relative flex h-[280px] w-[420px] items-center justify-center">
            {SHOWCASE_CARD_IDS.map((defId, idx) => {
              const offset = idx - 2;
              const isHovered = hoveredIdx === idx;
              const spread = hoveredIdx !== null ? Math.sign(idx - hoveredIdx) * 14 : 0;
              return (
                <motion.div
                  key={defId}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  animate={{
                    x: offset * 54 + (isHovered ? 0 : spread),
                    y: Math.abs(offset) * 10 - (isHovered ? 24 : 0),
                    rotate: isHovered ? 0 : offset * 7,
                    scale: isHovered ? 1.12 : 1,
                    zIndex: isHovered ? 40 : 10 + idx,
                  }}
                  transition={BOUNCY_SPRING}
                  className="absolute"
                >
                  <CardView defId={defId} onClick={onQuickPlay} />
                </motion.div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Quiet inline keyboard hint in safe bottom margin */}
      <footer className="relative z-10 px-6 pb-5 text-center text-xs text-slate-400/85">
        Enter ou Espaço Iniciar Duelo · 4 Colunas · 20 PV · Decks de 30 Cartas
      </footer>
    </div>
  );
};
