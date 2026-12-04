import { useCallback, useEffect, useMemo, useState } from 'react';
import { CARDS, STARTER_DECKS } from './game/cards';
import {
  loadProfile,
  openBoosterPack,
  recordMatchOutcome,
  saveProfile,
} from './game/storage';
import { DeckDefinition, PlayerId, PlayerProfile } from './game/types';
import { BattleArena } from './components/BattleArena';
import { CollectionScreen } from './components/CollectionScreen';
import { DeckBuilderScreen } from './components/DeckBuilderScreen';
import { DeckSelectScreen } from './components/DeckSelectScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { TitleScreen } from './components/TitleScreen';
import { TutorialScreen } from './components/TutorialScreen';

type AppScreen =
  | 'TITLE'
  | 'DECK_SELECT'
  | 'DECK_BUILDER'
  | 'COLLECTION'
  | 'TUTORIAL'
  | 'HISTORY'
  | 'PLAYING';

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'PLAYING';
      }
    }
    return 'TITLE';
  });
  const [previousScreenBeforeTutorial, setPreviousScreenBeforeTutorial] =
    useState<AppScreen>('TITLE');

  const [selectedPlayerDeckId, setSelectedPlayerDeckId] = useState<string>(
    STARTER_DECKS[0].id
  );
  const [selectedAiDeckId, setSelectedAiDeckId] = useState<string>(
    STARTER_DECKS[1].id
  );
  const [matchKey, setMatchKey] = useState(1);

  useEffect(() => {
    if (screen === 'TITLE') {
      document.body.dataset.state = 'title';
    } else if (screen !== 'PLAYING') {
      document.body.dataset.state = 'menu';
    }
  }, [screen]);

  const allDecks = useMemo(
    () => [...STARTER_DECKS, ...profile.customDecks],
    [profile.customDecks]
  );

  const playerDeck =
    allDecks.find((d) => d.id === selectedPlayerDeckId) ?? STARTER_DECKS[0];
  const aiDeck =
    allDecks.find((d) => d.id === selectedAiDeckId) ?? STARTER_DECKS[1];

  const ownedUniqueCount = useMemo(
    () => CARDS.filter((c) => (profile.collection[c.id] ?? 0) > 0).length,
    [profile.collection]
  );

  const startQuickDuel = useCallback(() => {
    setMatchKey((k) => k + 1);
    setScreen('PLAYING');
  }, []);

  const handleSaveCustomDeck = useCallback((deck: DeckDefinition) => {
    setProfile((prev) => {
      const exists = prev.customDecks.some((d) => d.id === deck.id);
      const customDecks = exists
        ? prev.customDecks.map((d) => (d.id === deck.id ? deck : d))
        : [...prev.customDecks, deck];
      const next = { ...prev, customDecks };
      saveProfile(next);
      return next;
    });
  }, []);

  const handleDeleteCustomDeck = useCallback((deckId: string) => {
    setProfile((prev) => {
      const next = {
        ...prev,
        customDecks: prev.customDecks.filter((d) => d.id !== deckId),
      };
      saveProfile(next);
      return next;
    });
  }, []);

  const handleOpenBooster = useCallback(() => {
    const res = openBoosterPack(profile);
    if (!res) return null;
    setProfile(res.updatedProfile);
    return res.pulledCardIds;
  }, [profile]);

  const handleMatchFinished = useCallback(
    (result: {
      winner: PlayerId | 'DRAW';
      turns: number;
      playerPv: number;
      aiPv: number;
      reason: string;
    }): number => {
      const outcome =
        result.winner === 'player'
          ? 'WIN'
          : result.winner === 'ai'
            ? 'LOSS'
            : 'DRAW';

      let earned = 0;
      setProfile((prev) => {
        const res = recordMatchOutcome(prev, {
          id: `match_${Date.now()}`,
          dateIso: new Date().toISOString(),
          playerDeckName: playerDeck.name,
          aiDeckName: aiDeck.name,
          result: outcome,
          turns: result.turns,
          playerPv: result.playerPv,
          aiPv: result.aiPv,
          reason: result.reason,
        });
        earned = res.goldEarned;
        return res.updatedProfile;
      });
      return earned || (outcome === 'WIN' ? 60 : outcome === 'DRAW' ? 30 : 25);
    },
    [playerDeck.name, aiDeck.name]
  );

  if (screen === 'PLAYING') {
    return (
      <BattleArena
        key={matchKey}
        playerDeckIds={playerDeck.cardIds}
        aiDeckIds={aiDeck.cardIds}
        playerDeckName={playerDeck.name}
        aiDeckName={aiDeck.name}
        onMatchFinished={handleMatchFinished}
        onExitToTitle={() => setScreen('TITLE')}
        onOpenTutorial={() => {
          setPreviousScreenBeforeTutorial('PLAYING');
          setScreen('TUTORIAL');
        }}
      />
    );
  }

  if (screen === 'DECK_SELECT') {
    return (
      <DeckSelectScreen
        customDecks={profile.customDecks}
        selectedPlayerDeckId={selectedPlayerDeckId}
        selectedAiDeckId={selectedAiDeckId}
        onSelectPlayerDeck={setSelectedPlayerDeckId}
        onSelectAiDeck={setSelectedAiDeckId}
        onStartMatch={startQuickDuel}
        onBack={() => setScreen('TITLE')}
      />
    );
  }

  if (screen === 'DECK_BUILDER') {
    return (
      <DeckBuilderScreen
        collection={profile.collection}
        customDecks={profile.customDecks}
        onSaveDeck={handleSaveCustomDeck}
        onDeleteDeck={handleDeleteCustomDeck}
        onBack={() => setScreen('TITLE')}
      />
    );
  }

  if (screen === 'COLLECTION') {
    return (
      <CollectionScreen
        gold={profile.gold}
        collection={profile.collection}
        onOpenBooster={handleOpenBooster}
        onBack={() => setScreen('TITLE')}
      />
    );
  }

  if (screen === 'TUTORIAL') {
    return (
      <TutorialScreen
        onBack={() => setScreen(previousScreenBeforeTutorial)}
      />
    );
  }

  if (screen === 'HISTORY') {
    return (
      <HistoryScreen
        history={profile.history}
        onBack={() => setScreen('TITLE')}
      />
    );
  }

  return (
    <TitleScreen
      gold={profile.gold}
      ownedUniqueCount={ownedUniqueCount}
      onQuickPlay={startQuickDuel}
      onOpenDeckSelect={() => setScreen('DECK_SELECT')}
      onOpenDeckBuilder={() => setScreen('DECK_BUILDER')}
      onOpenCollection={() => setScreen('COLLECTION')}
      onOpenTutorial={() => {
        setPreviousScreenBeforeTutorial('TITLE');
        setScreen('TUTORIAL');
      }}
      onOpenHistory={() => setScreen('HISTORY')}
    />
  );
}
