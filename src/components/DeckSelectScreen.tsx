import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Play, Swords } from 'lucide-react';
import { getCardDef, STARTER_DECKS } from '../game/cards';
import { DeckDefinition } from '../game/types';
import { BOUNCY_SPRING, SNAPPY_SPRING } from '../utils/springMath';
import { ARCHETYPE_ASSETS } from './CardView';

interface DeckSelectScreenProps {
  customDecks: DeckDefinition[];
  selectedPlayerDeckId: string;
  selectedAiDeckId: string;
  onSelectPlayerDeck: (id: string) => void;
  onSelectAiDeck: (id: string) => void;
  onStartMatch: () => void;
  onBack: () => void;
}

export const DeckSelectScreen: React.FC<DeckSelectScreenProps> = ({
  customDecks,
  selectedPlayerDeckId,
  selectedAiDeckId,
  onSelectPlayerDeck,
  onSelectAiDeck,
  onStartMatch,
  onBack,
}) => {
  const allDecks = [...STARTER_DECKS, ...customDecks];

  const renderDeckStats = (deck: DeckDefinition) => {
    let monsters = 0;
    let spells = 0;
    let handTraps = 0;
    for (const id of deck.cardIds) {
      const k = getCardDef(id).kind;
      if (k === 'MONSTER') monsters++;
      else if (k === 'HAND_TRAP') handTraps++;
      else spells++;
    }
    return `${monsters} Monstros · ${spells} Magias/Equip · ${handTraps} Hand Traps`;
  };

  const getCrestForDeck = (deck: DeckDefinition) => {
    if (deck.primaryArchetype === 'Híbrido') {
      return ARCHETYPE_ASSETS.Neutro.crestImg;
    }
    return ARCHETYPE_ASSETS[deck.primaryArchetype].crestImg;
  };

  return (
    <div className="min-h-screen bg-[#0d1015] px-6 py-8 text-[#f3efe6]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#161b23] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-[#1e2530] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#f7f2e8]">
                Seleção de Decks
              </h1>
              <p className="text-xs text-slate-400">
                Escolha seu deck (30 cartas) e o deck do Autômato Tático.
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            data-start="true"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={SNAPPY_SPRING}
            onClick={onStartMatch}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-[#111317] shadow-lg shadow-amber-500/20 hover:bg-amber-400 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            Iniciar Partida
          </motion.button>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Player Deck Selection */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-amber-300">
              <Swords className="h-4 w-4" />
              Seu Deck
            </h2>
            <div className="grid gap-3">
              {allDecks.map((deck) => {
                const selected = deck.id === selectedPlayerDeckId;
                return (
                  <motion.button
                    key={deck.id}
                    type="button"
                    whileHover={{ x: 4 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => onSelectPlayerDeck(deck.id)}
                    className={`flex items-center gap-4 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-500/10'
                        : 'border-white/10 bg-[#141921] hover:border-white/25'
                    }`}
                  >
                    <img
                      src={getCrestForDeck(deck)}
                      alt={deck.primaryArchetype}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-lg border border-white/10 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#f5efe4]">
                          {deck.name}
                        </span>
                        <span className="text-[11px] font-medium text-amber-300/90">
                          {deck.isStarter ? 'Básico' : 'Personalizado'}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">
                        {deck.description}
                      </p>
                      <div className="mt-1.5 font-mono-num text-[11px] text-slate-300/80">
                        {renderDeckStats(deck)}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* AI Deck Selection */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-cyan-300">
              Deck do Oponente (IA Local)
            </h2>
            <div className="grid gap-3">
              {allDecks.map((deck) => {
                const selected = deck.id === selectedAiDeckId;
                return (
                  <motion.button
                    key={deck.id}
                    type="button"
                    whileHover={{ x: 4 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => onSelectAiDeck(deck.id)}
                    className={`flex items-center gap-4 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/10'
                        : 'border-white/10 bg-[#141921] hover:border-white/25'
                    }`}
                  >
                    <img
                      src={getCrestForDeck(deck)}
                      alt={deck.primaryArchetype}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-lg border border-white/10 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#f5efe4]">
                          {deck.name}
                        </span>
                        <span className="text-[11px] font-medium text-cyan-300/90">
                          {deck.primaryArchetype}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">
                        {deck.description}
                      </p>
                      <div className="mt-1.5 font-mono-num text-[11px] text-slate-300/80">
                        {renderDeckStats(deck)}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
