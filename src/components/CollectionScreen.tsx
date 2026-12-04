import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Package, Sparkles } from 'lucide-react';
import { CARDS, getCardDef } from '../game/cards';
import { BOOSTER_COST } from '../game/storage';
import { Archetype, CardDef } from '../game/types';
import { soundFx } from '../utils/soundFx';
import { BOUNCY_SPRING, SNAPPY_SPRING } from '../utils/springMath';
import { CARD_BACK_IMG, CardView, kindShortLabel } from './CardView';

interface CollectionScreenProps {
  gold: number;
  collection: Record<number, number>;
  onOpenBooster: () => number[] | null;
  onBack: () => void;
}

export const CollectionScreen: React.FC<CollectionScreenProps> = ({
  gold,
  collection,
  onOpenBooster,
  onBack,
}) => {
  const [filter, setFilter] = useState<Archetype | 'Todos' | 'HandTraps'>('Todos');
  const [inspected, setInspected] = useState<CardDef>(CARDS[0]);
  const [packCards, setPackCards] = useState<number[] | null>(null);
  const [revealedFlags, setRevealedFlags] = useState<boolean[]>([]);

  const uniqueOwned = useMemo(
    () => CARDS.filter((c) => (collection[c.id] ?? 0) > 0).length,
    [collection]
  );

  const visibleCards = useMemo(() => {
    return CARDS.filter((c) => {
      if (filter === 'Todos') return true;
      if (filter === 'HandTraps') return c.kind === 'HAND_TRAP';
      return c.archetype === filter;
    });
  }, [filter]);

  const handleOpenPack = () => {
    const pulled = onOpenBooster();
    if (!pulled) return;
    soundFx.playHandTrap();
    setPackCards(pulled);
    setRevealedFlags(pulled.map(() => false));
  };

  const revealIndex = (idx: number) => {
    soundFx.playCardFlip();
    setRevealedFlags((prev) => prev.map((v, i) => (i === idx ? true : v)));
  };

  const revealAll = () => {
    soundFx.playBuff();
    setRevealedFlags((prev) => prev.map(() => true));
  };

  return (
    <div className="min-h-screen bg-[#0d1015] text-[#f3efe6]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#12161e] px-6 py-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#181e28] px-3.5 py-2 text-xs font-semibold hover:bg-[#212936] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-[#f7f2e8]">
              Coleção &amp; Pacotes
            </h1>
            <p className="text-xs text-slate-400 font-mono-num">
              Desbloqueadas: {uniqueOwned}/62 cartas · Ouro disponível:{' '}
              <strong className="text-amber-300">{gold}</strong>
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          transition={SNAPPY_SPRING}
          onClick={handleOpenPack}
          disabled={gold < BOOSTER_COST}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-bold text-[#111317] shadow-lg shadow-amber-500/20 disabled:opacity-40 hover:bg-amber-400 cursor-pointer"
        >
          <Package className="h-4 w-4" />
          Abrir Pacote (5 cartas · {BOOSTER_COST} Ouro)
        </motion.button>
      </div>

      {/* Pack Opening Stage Overlay */}
      {packCards && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={BOUNCY_SPRING}
            className="w-full max-w-4xl rounded-2xl border border-amber-500/35 bg-[#12161f] p-6 text-center shadow-2xl"
          >
            <h2 className="font-display text-2xl font-bold text-amber-300">
              Pacote Aberto!
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Clique em cada carta para revelar ou revele todas de uma vez.
            </p>

            <div className="my-7 flex flex-wrap items-center justify-center gap-4">
              {packCards.map((id, idx) => {
                const isRev = revealedFlags[idx];
                const def = getCardDef(id);
                return (
                  <motion.div
                    key={`${id}_${idx}`}
                    initial={{ y: 40, opacity: 0, scale: 0.7 }}
                    animate={{
                      y: 0,
                      opacity: 1,
                      scale: isRev ? 1.04 : 1,
                      rotateY: isRev ? 0 : 180,
                    }}
                    transition={{
                      ...BOUNCY_SPRING,
                      delay: idx * 0.06,
                    }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="relative"
                  >
                    {isRev ? (
                      <CardView
                        defId={id}
                        highlight={
                          def.kind === 'HAND_TRAP' || (def.baseAtk ?? 0) >= 6
                            ? 'amber'
                            : null
                        }
                        onInspect={setInspected}
                        onClick={() => setInspected(def)}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => revealIndex(idx)}
                        aria-label={`Revelar carta ${idx + 1}`}
                        className="group relative h-[178px] w-[132px] overflow-hidden rounded-lg border border-amber-500/50 shadow-lg cursor-pointer transition-transform hover:-translate-y-2"
                        style={{ transform: 'rotateY(180deg)' }}
                      >
                        <img
                          src={CARD_BACK_IMG}
                          alt="Verso da carta"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/70 via-transparent to-transparent pb-3">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                            <Sparkles className="h-3 w-3" />
                            Revelar
                          </span>
                        </div>
                      </button>
                    )}
                  </motion.div>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-3">
              {revealedFlags.some((f) => !f) && (
                <button
                  type="button"
                  onClick={revealAll}
                  className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                >
                  Revelar Todas
                </button>
              )}
              <button
                type="button"
                onClick={() => setPackCards(null)}
                className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-bold text-[#111317] hover:bg-amber-400 cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Main Collection Grid + Inspector */}
      <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
        <div className="lg:col-span-9">
          <div className="mb-4 flex flex-wrap gap-1.5">
            {(
              [
                ['Todos', 'Todas (62)'],
                ['Forjadores', 'Forjadores (12)'],
                ['Cinzas', 'Cinzas (12)'],
                ['Colossos', 'Colossos (12)'],
                ['Neutro', 'Neutros (18)'],
                ['HandTraps', 'Hand Traps (8)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  filter === key
                    ? 'bg-amber-500 text-[#111317]'
                    : 'bg-[#161b24] text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {visibleCards.map((card) => {
              const owned = collection[card.id] ?? 0;
              return (
                <div
                  key={card.id}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-white/5 bg-[#12161e] p-2"
                >
                  <CardView
                    defId={card.id}
                    disabled={owned === 0}
                    onInspect={setInspected}
                    onClick={() => setInspected(card)}
                  />
                  <span className="font-mono-num text-[11px] text-slate-300">
                    {owned > 0 ? (
                      <span className="text-amber-300 font-semibold">
                        {owned} {owned === 1 ? 'cópia' : 'cópias'}
                      </span>
                    ) : (
                      <span className="text-slate-500">Bloqueada</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="lg:col-span-3">
          <div className="sticky top-6 rounded-xl border border-white/10 bg-[#131820] p-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-base font-bold text-[#f7f2e8]">
                {inspected.code}. {inspected.name}
              </h2>
              {inspected.baseAtk !== null && (
                <span className="font-mono-num text-sm font-bold text-amber-300">
                  ATK {inspected.baseAtk}
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {inspected.archetype} · {inspected.cardClass} ·{' '}
              {kindShortLabel(inspected.kind)}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-200">
              {inspected.effectText}
            </p>
            {inspected.counterpartText && (
              <p className="mt-2.5 text-xs leading-relaxed text-rose-300/90">
                {inspected.counterpartText}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
