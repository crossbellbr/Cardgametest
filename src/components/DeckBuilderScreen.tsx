import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Copy, Minus, Plus, Save, Search, Trash2 } from 'lucide-react';
import { CARDS, getCardDef, STARTER_DECKS, validateDeck } from '../game/cards';
import { Archetype, CardDef, CardKind, DeckDefinition } from '../game/types';
import { SNAPPY_SPRING } from '../utils/springMath';
import { CardView, kindShortLabel } from './CardView';

interface DeckBuilderScreenProps {
  collection: Record<number, number>;
  customDecks: DeckDefinition[];
  onSaveDeck: (deck: DeckDefinition) => void;
  onDeleteDeck: (deckId: string) => void;
  onBack: () => void;
}

export const DeckBuilderScreen: React.FC<DeckBuilderScreenProps> = ({
  collection,
  customDecks,
  onSaveDeck,
  onDeleteDeck,
  onBack,
}) => {
  const [editingId, setEditingId] = useState<string | null>(
    customDecks[0]?.id ?? null
  );
  const [deckName, setDeckName] = useState<string>(
    customDecks[0]?.name ?? 'Meu Deck Tático'
  );
  const [deckCardIds, setDeckCardIds] = useState<number[]>(
    customDecks[0]?.cardIds ?? [...STARTER_DECKS[0].cardIds]
  );
  const [archetypeFilter, setArchetypeFilter] = useState<Archetype | 'Todos'>('Todos');
  const [kindFilter, setKindFilter] = useState<CardKind | 'Todos'>('Todos');
  const [query, setQuery] = useState('');
  const [inspected, setInspected] = useState<CardDef>(CARDS[0]);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const countInDeck = useMemo(() => {
    const map: Record<number, number> = {};
    for (const id of deckCardIds) {
      map[id] = (map[id] ?? 0) + 1;
    }
    return map;
  }, [deckCardIds]);

  const filteredCatalog = useMemo(() => {
    return CARDS.filter((c) => {
      if (archetypeFilter !== 'Todos' && c.archetype !== archetypeFilter) return false;
      if (kindFilter !== 'Todos' && c.kind !== kindFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        if (
          !c.name.toLowerCase().includes(q) &&
          !c.effectText.toLowerCase().includes(q) &&
          !c.cardClass.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [archetypeFilter, kindFilter, query]);

  const uniqueInDeck = useMemo(() => {
    return Object.entries(countInDeck)
      .map(([id, qty]) => ({ def: getCardDef(Number(id)), qty }))
      .sort((a, b) => a.def.id - b.def.id);
  }, [countInDeck]);

  const validation = validateDeck(deckCardIds);

  const addCard = (cardId: number) => {
    const current = countInDeck[cardId] ?? 0;
    const owned = collection[cardId] ?? 0;
    if (deckCardIds.length >= 30 || current >= 2 || current >= owned) return;
    setDeckCardIds((prev) => [...prev, cardId]);
    setSaveMessage(null);
  };

  const removeCard = (cardId: number) => {
    const idx = deckCardIds.indexOf(cardId);
    if (idx === -1) return;
    setDeckCardIds((prev) => {
      const copy = [...prev];
      copy.splice(idx, 1);
      return copy;
    });
    setSaveMessage(null);
  };

  const loadTemplate = (deck: DeckDefinition, asNew: boolean) => {
    if (asNew) {
      setEditingId(null);
      setDeckName(`${deck.name} (Cópia)`);
    } else {
      setEditingId(deck.id);
      setDeckName(deck.name);
    }
    setDeckCardIds([...deck.cardIds]);
    setSaveMessage(null);
  };

  const handleSave = () => {
    if (!validation.valid) {
      setSaveMessage(validation.reason ?? 'Deck inválido.');
      return;
    }
    const countsByArch: Record<Archetype, number> = {
      Forjadores: 0,
      Cinzas: 0,
      Colossos: 0,
      Neutro: 0,
    };
    for (const id of deckCardIds) {
      countsByArch[getCardDef(id).archetype] += 1;
    }
    const topArch = (Object.entries(countsByArch) as Array<[Archetype, number]>).sort(
      (a, b) => b[1] - a[1]
    )[0][0];

    const id = editingId ?? `custom_${Date.now()}`;
    const newDeck: DeckDefinition = {
      id,
      name: deckName.trim() || 'Deck Personalizado',
      description: 'Deck personalizado de 30 cartas.',
      primaryArchetype: countsByArch[topArch] >= 16 ? topArch : 'Híbrido',
      isStarter: false,
      cardIds: [...deckCardIds],
    };
    onSaveDeck(newDeck);
    setEditingId(id);
    setSaveMessage('Deck salvo com sucesso no PC.');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0d1015] text-[#f3efe6]">
      {/* Top Bar */}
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
              Construtor de Decks
            </h1>
            <p className="text-xs text-slate-400">
              Exatamente 30 cartas · Máximo 2 cópias por nome · Misture livremente os grupos
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STARTER_DECKS.map((sd) => (
            <button
              key={sd.id}
              type="button"
              onClick={() => loadTemplate(sd, true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#171c25] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-amber-500/40 cursor-pointer"
            >
              <Copy className="h-3 w-3 text-amber-400" />
              Base: {sd.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-6 p-6 lg:grid-cols-12">
        {/* Left: Catalog */}
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#131820] p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar carta, classe ou efeito..."
                aria-label="Buscar carta"
                className="w-full rounded-lg border border-white/10 bg-[#0d1015] py-2 pl-9 pr-3 text-xs text-[#f3efe6] placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(['Todos', 'Forjadores', 'Cinzas', 'Colossos', 'Neutro'] as const).map(
                (arch) => (
                  <button
                    key={arch}
                    type="button"
                    onClick={() => setArchetypeFilter(arch)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      archetypeFilter === arch
                        ? 'bg-amber-500 text-[#111317]'
                        : 'bg-[#1a202b] text-slate-300 hover:text-white'
                    }`}
                  >
                    {arch}
                  </button>
                )
              )}
            </div>

            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as CardKind | 'Todos')}
              aria-label="Filtrar por tipo"
              className="rounded-lg border border-white/10 bg-[#0d1015] px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
            >
              <option value="Todos">Todos os tipos</option>
              <option value="MONSTER">Monstro</option>
              <option value="INSTANT_SPELL">Magia Instantânea</option>
              <option value="PERMANENT_SPELL">Magia Permanente</option>
              <option value="EQUIPMENT">Equipamento</option>
              <option value="HAND_TRAP">Hand Trap</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {filteredCatalog.map((card) => {
              const owned = collection[card.id] ?? 0;
              const inDeck = countInDeck[card.id] ?? 0;
              const canAdd =
                deckCardIds.length < 30 && inDeck < 2 && inDeck < owned;
              return (
                <div
                  key={card.id}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-white/5 bg-[#12161e] p-2"
                >
                  <CardView
                    defId={card.id}
                    disabled={owned === 0}
                    onInspect={setInspected}
                    onClick={() => (canAdd ? addCard(card.id) : setInspected(card))}
                  />
                  <div className="flex w-full items-center justify-between px-1 text-[11px] font-mono-num">
                    <span className="text-slate-400">
                      Possui: <strong className="text-slate-200">{owned}</strong>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => removeCard(card.id)}
                        disabled={inDeck === 0}
                        aria-label={`Remover ${card.name}`}
                        className="rounded border border-white/10 bg-[#1a202a] p-1 text-slate-300 disabled:opacity-35 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-bold text-amber-300">
                        {inDeck}/2
                      </span>
                      <button
                        type="button"
                        onClick={() => addCard(card.id)}
                        disabled={!canAdd}
                        aria-label={`Adicionar ${card.name}`}
                        className="rounded border border-white/10 bg-[#1a202a] p-1 text-slate-300 disabled:opacity-35 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Deck List & Inspector */}
        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="rounded-xl border border-white/10 bg-[#131820] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">
                Decks Salvos ({customDecks.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setDeckName('Novo Deck Tático');
                  setDeckCardIds([]);
                  setSaveMessage(null);
                }}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                + Novo em Branco
              </button>
            </div>
            {customDecks.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {customDecks.map((cd) => (
                  <div key={cd.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => loadTemplate(cd, false)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        editingId === cd.id
                          ? 'bg-amber-500 text-[#111317]'
                          : 'bg-[#1b222e] text-slate-300'
                      }`}
                    >
                      {cd.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDeck(cd.id)}
                      aria-label={`Excluir deck ${cd.name}`}
                      className="rounded p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="block text-xs font-medium text-slate-400">
              Nome do Deck
              <input
                type="text"
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1015] px-3 py-2 text-sm text-[#f3efe6] focus:border-amber-400 focus:outline-none"
              />
            </label>

            <div className="mt-4 flex items-center justify-between">
              <span className="font-mono-num text-sm font-bold">
                Cartas:{' '}
                <span className={deckCardIds.length === 30 ? 'text-emerald-400' : 'text-amber-300'}>
                  {deckCardIds.length}/30
                </span>
              </span>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SNAPPY_SPRING}
                onClick={handleSave}
                disabled={!validation.valid}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-[#111317] disabled:opacity-40 hover:bg-amber-400 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                Salvar Deck
              </motion.button>
            </div>

            {saveMessage && (
              <p className="mt-2 text-xs text-emerald-300">{saveMessage}</p>
            )}
            {!validation.valid && (
              <p className="mt-2 text-xs text-amber-300/90">{validation.reason}</p>
            )}

            {/* Current Deck Cards */}
            <div className="mt-4 max-h-[260px] space-y-1 overflow-y-auto pr-1">
              {uniqueInDeck.map(({ def, qty }) => (
                <div
                  key={def.id}
                  onMouseEnter={() => setInspected(def)}
                  className="flex items-center justify-between rounded-lg border border-white/5 bg-[#0f131a] px-2.5 py-1.5 text-xs"
                >
                  <div className="min-w-0 flex-1 truncate">
                    <span className="font-mono-num text-slate-500 mr-1.5">{def.code}</span>
                    <span className="font-medium text-slate-200">{def.name}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono-num">
                    {def.baseAtk !== null && (
                      <span className="text-[11px] text-slate-400">ATK {def.baseAtk}</span>
                    )}
                    <span className="font-bold text-amber-300">×{qty}</span>
                    <button
                      type="button"
                      onClick={() => removeCard(def.id)}
                      aria-label={`Remover uma cópia de ${def.name}`}
                      className="rounded px-1.5 py-0.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 cursor-pointer"
                    >
                      −
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card Inspector */}
          <div className="rounded-xl border border-white/10 bg-[#131820] p-4">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-base font-bold text-[#f7f2e8]">
                {inspected.code}. {inspected.name}
              </h3>
              {inspected.baseAtk !== null && (
                <span className="font-mono-num text-sm font-bold text-amber-300">
                  ATK {inspected.baseAtk}
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {inspected.archetype} · {inspected.cardClass} · {kindShortLabel(inspected.kind)}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-200">
              {inspected.effectText}
            </p>
            {inspected.counterpartText && (
              <p className="mt-2 text-xs leading-relaxed text-rose-300/90">
                {inspected.counterpartText}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
