import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  BookOpen,
  Flame,
  Move,
  Pause,
  ShieldAlert,
  SkipForward,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { stepAiTurn } from '../game/ai';
import { getCardDef } from '../game/cards';
import {
  activateHandTrapInWindow,
  activateSpellOrEquip,
  canActivateRaposaSwap,
  canActivateSpellOrEquip,
  canControllerUseMover,
  canDeclareAttackInColumn,
  canNormalSummon,
  canVoluntaryMove,
  canVoluntarySacrifice,
  cloneState,
  createInitialGameState,
  declareAttackInColumn,
  endTurn,
  findMonsterByUid,
  getAdjacentColumns,
  getAllMonsters,
  getEffectiveAtk,
  getPlayableHandTraps,
  isPreparedForCombatOrSacrifice,
  isProtectedFromOpponentMover,
  passHandTrapPriority,
  performNormalSummon,
  performRaposaSwap,
  performVoluntaryMove,
  performVoluntarySacrifice,
  proceedToCombatPhase,
  resolvePendingChoice,
  skipCombatColumn,
} from '../game/engine';
import {
  CardDef,
  CardInstance,
  ColumnIndex,
  GameState,
  GameVisualEvent,
  PlayerId,
} from '../game/types';
import { soundFx } from '../utils/soundFx';
import {
  BOUNCY_SPRING,
  computeHandCardTransform,
  computeTraumaShake,
  HEAVY_SLAM_SPRING,
  SNAPPY_SPRING,
} from '../utils/springMath';
import { ARCHETYPE_ASSETS, CARD_BACK_IMG, CardView, kindShortLabel } from './CardView';
import { VfxCanvas, VfxHandle } from './VfxCanvas';

interface BattleArenaProps {
  playerDeckIds: number[];
  aiDeckIds: number[];
  playerDeckName: string;
  aiDeckName: string;
  onMatchFinished: (result: {
    winner: PlayerId | 'DRAW';
    turns: number;
    playerPv: number;
    aiPv: number;
    reason: string;
  }) => number; // returns gold earned
  onExitToTitle: () => void;
  onOpenTutorial: () => void;
}

type InteractionMode =
  | { kind: 'IDLE' }
  | { kind: 'CARD_SELECTED'; card: CardInstance; stepTwoUid?: string }
  | { kind: 'VOLUNTARY_MOVE'; fromCol?: ColumnIndex }
  | { kind: 'VOLUNTARY_SACRIFICE' }
  | { kind: 'RAPOSA_SWAP'; foxCol: ColumnIndex };

interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'damage' | 'heal' | 'buff' | 'alert';
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  playerDeckIds,
  aiDeckIds,
  playerDeckName,
  aiDeckName,
  onMatchFinished,
  onExitToTitle,
  onOpenTutorial,
}) => {
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialGameState({
      playerDeckIds,
      aiDeckIds,
      playerName: 'Você',
      aiName: `IA (${aiDeckName})`,
    })
  );

  const [mode, setMode] = useState<InteractionMode>({ kind: 'IDLE' });
  const [hoveredHandIdx, setHoveredHandIdx] = useState<number | null>(null);
  const [inspectedDef, setInspectedDef] = useState<CardDef | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(soundFx.isMuted());
  const [discardViewer, setDiscardViewer] = useState<PlayerId | null>(null);
  const [goldEarned, setGoldEarned] = useState<number | null>(null);
  const [handTrapSubChoice, setHandTrapSubChoice] = useState<{
    cardUid: string;
    defId: number;
  } | null>(null);

  // Physics / juice state
  const vfxRef = useRef<VfxHandle | null>(null);
  const zoneRefs = useRef<Record<string, HTMLElement | null>>({});
  const pvRefs = useRef<Record<PlayerId, HTMLElement | null>>({
    player: null,
    ai: null,
  });
  const processedEventIdRef = useRef<number>(0);
  const reportedEndRef = useRef<boolean>(false);

  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [hitstopFlash, setHitstopFlash] = useState(false);
  const [shakeOffset, setShakeOffset] = useState({ x: 0, y: 0, rot: 0 });
  const traumaRef = useRef(0);

  // Sync document.body.dataset.state for game shell
  useEffect(() => {
    if (gameState.winner) {
      document.body.dataset.state = 'gameover';
    } else if (paused) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [gameState.winner, paused]);

  // Escape / P pause hotkey
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (discardViewer) {
          setDiscardViewer(null);
          return;
        }
        if (mode.kind !== 'IDLE') {
          setMode({ kind: 'IDLE' });
          return;
        }
        if (!gameState.winner) {
          setPaused((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [discardViewer, mode.kind, gameState.winner]);

  // Camera Trauma Decay loop (runs only while trauma > 0)
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (traumaRef.current > 0.01) {
        traumaRef.current = Math.max(0, traumaRef.current - dt * 2.4);
        setShakeOffset(computeTraumaShake(traumaRef.current, now / 1000, 12));
        rafId = requestAnimationFrame(step);
      } else if (traumaRef.current !== 0) {
        traumaRef.current = 0;
        setShakeOffset({ x: 0, y: 0, rot: 0 });
      }
    };
    if (traumaRef.current > 0) {
      rafId = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(rafId);
  });

  const triggerTrauma = useCallback((amount: number) => {
    traumaRef.current = Math.min(1, traumaRef.current + amount);
    setShakeOffset(computeTraumaShake(traumaRef.current, performance.now() / 1000, 12));
  }, []);

  // Process newly emitted visual events from gameState for particles, hitstop, shake & SFX
  useEffect(() => {
    const fresh = gameState.visualEvents.filter(
      (ev) => ev.id > processedEventIdRef.current
    );
    if (fresh.length === 0) return;
    processedEventIdRef.current = fresh[fresh.length - 1].id;

    const getZoneCenter = (side: PlayerId | undefined, col: ColumnIndex | undefined) => {
      if (side && col !== undefined) {
        const el = zoneRefs.current[`${side}_mon_${col}`];
        if (el) {
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }
      }
      if (side) {
        const pvEl = pvRefs.current[side];
        if (pvEl) {
          const r = pvEl.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }
      }
      return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    };

    const spawnCallout = (
      x: number,
      y: number,
      text: string,
      tone: FloatingCallout['tone']
    ) => {
      const id = Date.now() + Math.random();
      setCallouts((prev) => [...prev.slice(-8), { id, x, y, text, tone }]);
      setTimeout(() => {
        setCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 950);
    };

    fresh.forEach((ev: GameVisualEvent) => {
      const pos = getZoneCenter(ev.player, ev.column);
      switch (ev.type) {
        case 'DRAW':
          soundFx.playDraw();
          break;
        case 'SUMMON': {
          const def = ev.cardDefId ? getCardDef(ev.cardDefId) : null;
          const atk = def?.baseAtk ?? 4;
          const color = def ? ARCHETYPE_ASSETS[def.archetype].accentHex : '#f59e0b';
          soundFx.playSummon(atk);
          vfxRef.current?.burst(pos.x, pos.y, color, atk >= 6 ? 26 : 16, atk >= 6 ? 290 : 210);
          vfxRef.current?.shockwave(pos.x, pos.y, color, atk >= 6 ? 120 : 85);
          if (atk >= 6) triggerTrauma(0.45);
          break;
        }
        case 'ATTACK_CLASH': {
          soundFx.playClash((ev.amount ?? 0) >= 3);
          vfxRef.current?.burst(pos.x, pos.y, '#fbbf24', 24, 320);
          vfxRef.current?.shockwave(pos.x, pos.y, '#f59e0b', 130);
          triggerTrauma(0.55);
          setHitstopFlash(true);
          setTimeout(() => setHitstopFlash(false), 65);
          break;
        }
        case 'DIRECT_HIT': {
          soundFx.playClash(true);
          vfxRef.current?.burst(pos.x, pos.y, '#f43f5e', 28, 340);
          vfxRef.current?.shockwave(pos.x, pos.y, '#f43f5e', 140);
          triggerTrauma(0.65);
          break;
        }
        case 'DAMAGE_PV': {
          const pvPos = getZoneCenter(ev.player, undefined);
          vfxRef.current?.burst(pvPos.x, pvPos.y, '#f43f5e', 14, 200);
          if (ev.label) spawnCallout(pvPos.x, pvPos.y, ev.label, 'damage');
          break;
        }
        case 'HEAL_PV': {
          soundFx.playBuff();
          const pvPos = getZoneCenter(ev.player, undefined);
          vfxRef.current?.burst(pvPos.x, pvPos.y, '#10b981', 14, 180);
          if (ev.label) spawnCallout(pvPos.x, pvPos.y, ev.label, 'heal');
          break;
        }
        case 'DESTROY': {
          soundFx.playDestroy();
          vfxRef.current?.burst(pos.x, pos.y, '#ef4444', 22, 260);
          if (ev.label) spawnCallout(pos.x, pos.y - 10, ev.label, 'damage');
          break;
        }
        case 'BUFF': {
          soundFx.playBuff();
          vfxRef.current?.burst(pos.x, pos.y, '#34d399', 12, 160);
          if (ev.label) spawnCallout(pos.x, pos.y - 14, ev.label, 'buff');
          break;
        }
        case 'DEBUFF': {
          vfxRef.current?.burst(pos.x, pos.y, '#fb7185', 12, 160);
          if (ev.label) spawnCallout(pos.x, pos.y - 14, ev.label, 'damage');
          break;
        }
        case 'EQUIP':
        case 'SPELL': {
          soundFx.playBuff();
          vfxRef.current?.burst(pos.x, pos.y, '#38bdf8', 14, 190);
          break;
        }
        case 'HAND_TRAP': {
          soundFx.playHandTrap();
          vfxRef.current?.shockwave(window.innerWidth / 2, window.innerHeight / 2, '#f59e0b', 190);
          triggerTrauma(0.35);
          break;
        }
        case 'MOVER':
        case 'SWAP': {
          soundFx.playDraw();
          break;
        }
      }
    });
  }, [gameState.visualEvents, triggerTrauma]);

  // Report match outcome once when winner is decided
  useEffect(() => {
    if (gameState.winner && !reportedEndRef.current) {
      reportedEndRef.current = true;
      const earned = onMatchFinished({
        winner: gameState.winner,
        turns: gameState.turnNumber,
        playerPv: gameState.players.player.pv,
        aiPv: gameState.players.ai.pv,
        reason: gameState.endReason ?? 'Fim de duelo.',
      });
      setGoldEarned(earned);
    }
  }, [gameState.winner, gameState.turnNumber, gameState.players, gameState.endReason, onMatchFinished]);

  // AI automated turn / response stepper (realistic readable pacing)
  useEffect(() => {
    if (paused || gameState.winner) return;
    if (gameState.pendingChoice?.chooser === 'player') return;

    const aiNeedsToAct =
      (gameState.pendingHandTrap && gameState.pendingHandTrap.priorityPlayer === 'ai') ||
      (gameState.activePlayer === 'ai' && !gameState.pendingHandTrap && !gameState.pendingChoice);

    if (!aiNeedsToAct) return;

    const timer = setTimeout(() => {
      setGameState((prev) => {
        const next = cloneState(prev);
        stepAiTurn(next);
        return next;
      });
    }, 520);

    return () => clearTimeout(timer);
  }, [gameState, paused]);

  const mutateGame = useCallback((fn: (draft: GameState) => void) => {
    setGameState((prev) => {
      const next = cloneState(prev);
      fn(next);
      return next;
    });
  }, []);

  const restartDuel = () => {
    processedEventIdRef.current = 0;
    reportedEndRef.current = false;
    setGoldEarned(null);
    setPaused(false);
    setMode({ kind: 'IDLE' });
    setHandTrapSubChoice(null);
    setGameState(
      createInitialGameState({
        playerDeckIds,
        aiDeckIds,
        playerName: 'Você',
        aiName: `IA (${aiDeckName})`,
      })
    );
  };

  const playerState = gameState.players.player;
  const aiState = gameState.players.ai;
  const isPlayerAction =
    !gameState.winner &&
    gameState.activePlayer === 'player' &&
    gameState.phase === 'ACTION' &&
    !gameState.pendingChoice &&
    !gameState.pendingHandTrap;

  const isPlayerCombat =
    !gameState.winner &&
    gameState.activePlayer === 'player' &&
    gameState.phase === 'COMBAT' &&
    !gameState.pendingChoice &&
    !gameState.pendingHandTrap;

  // Determine which hand cards are currently playable by the player
  const isHandCardPlayable = useCallback(
    (card: CardInstance): boolean => {
      if (!isPlayerAction) return false;
      const def = getCardDef(card.defId);
      if (def.kind === 'MONSTER') {
        return ([0, 1, 2, 3] as ColumnIndex[]).some(
          (c) => canNormalSummon(gameState, 'player', card.uid, c).ok
        );
      }
      if (def.kind === 'HAND_TRAP') return false;
      return canActivateSpellOrEquip(gameState, 'player', card.uid).ok;
    },
    [gameState, isPlayerAction]
  );

  const selectedCard =
    mode.kind === 'CARD_SELECTED' ? mode.card : null;
  const selectedDef = selectedCard ? getCardDef(selectedCard.defId) : null;

  // Handle clicking a card in hand
  const handleHandCardClick = (card: CardInstance) => {
    const def = getCardDef(card.defId);
    setInspectedDef(def);

    if (!isPlayerAction) return;
    if (selectedCard?.uid === card.uid) {
      setMode({ kind: 'IDLE' });
      return;
    }
    if (!isHandCardPlayable(card)) return;

    // Non-targeted instant spells activate immediately on click!
    if (
      def.kind === 'INSTANT_SPELL' &&
      [10, 11, 20, 33, 54].includes(def.id) &&
      def.id !== 10 // Desmontar Peça might let user pick opp spell if opp has one; if none, activate immediately
    ) {
      mutateGame((d) => {
        activateSpellOrEquip(d, 'player', card.uid);
      });
      setMode({ kind: 'IDLE' });
      return;
    }

    if (def.id === 10) {
      // Check if opponent has multiple permanent spells/equips; if none, draw immediately!
      const oppHasAny =
        aiState.columns.some((c) => c.spell !== null || (c.monster?.equipments.length ?? 0) > 0);
      if (!oppHasAny) {
        mutateGame((d) => {
          activateSpellOrEquip(d, 'player', card.uid);
        });
        setMode({ kind: 'IDLE' });
        return;
      }
    }

    setMode({ kind: 'CARD_SELECTED', card });
  };

  // Handle clicking an allied Monster Zone
  const handlePlayerMonsterZoneClick = (col: ColumnIndex) => {
    const monster = playerState.columns[col].monster;
    if (monster) {
      setInspectedDef(getCardDef(monster.instance.defId));
    }

    if (mode.kind === 'VOLUNTARY_SACRIFICE') {
      if (canVoluntarySacrifice(gameState, 'player', col).ok) {
        mutateGame((d) => {
          performVoluntarySacrifice(d, 'player', col);
        });
        setMode({ kind: 'IDLE' });
      }
      return;
    }

    if (mode.kind === 'VOLUNTARY_MOVE') {
      if (mode.fromCol === undefined) {
        if (monster && canControllerUseMover(gameState, 'player')) {
          setMode({ kind: 'VOLUNTARY_MOVE', fromCol: col });
        }
      } else {
        if (canVoluntaryMove(gameState, 'player', mode.fromCol, col).ok) {
          const from = mode.fromCol;
          mutateGame((d) => {
            performVoluntaryMove(d, 'player', from, col);
          });
          setMode({ kind: 'IDLE' });
        } else if (monster) {
          setMode({ kind: 'VOLUNTARY_MOVE', fromCol: col });
        }
      }
      return;
    }

    if (mode.kind === 'RAPOSA_SWAP') {
      if (canActivateRaposaSwap(gameState, 'player', mode.foxCol, col)) {
        const foxCol = mode.foxCol;
        mutateGame((d) => {
          performRaposaSwap(d, 'player', foxCol, col);
        });
        setMode({ kind: 'IDLE' });
      }
      return;
    }

    if (mode.kind === 'CARD_SELECTED' && selectedDef) {
      // Summon monster into empty allied monster zone
      if (selectedDef.kind === 'MONSTER') {
        if (canNormalSummon(gameState, 'player', selectedCard!.uid, col).ok) {
          mutateGame((d) => {
            performNormalSummon(d, 'player', selectedCard!.uid, col);
          });
          setMode({ kind: 'IDLE' });
        }
        return;
      }

      // Equip onto allied monster
      if (selectedDef.kind === 'EQUIPMENT' && monster) {
        if (
          canActivateSpellOrEquip(gameState, 'player', selectedCard!.uid, {
            targetMonsterUid: monster.instance.uid,
          }).ok
        ) {
          mutateGame((d) => {
            activateSpellOrEquip(d, 'player', selectedCard!.uid, {
              targetMonsterUid: monster.instance.uid,
            });
          });
          setMode({ kind: 'IDLE' });
        }
        return;
      }

      // Instant spells targeting allied monsters
      if (selectedDef.kind === 'INSTANT_SPELL') {
        if (selectedDef.id === 23 && monster) {
          // Vento de Brasa: 2-step selection
          if (!mode.stepTwoUid) {
            setMode({ ...mode, stepTwoUid: monster.instance.uid });
          } else if (mode.stepTwoUid !== monster.instance.uid) {
            const firstUid = mode.stepTwoUid;
            mutateGame((d) => {
              activateSpellOrEquip(d, 'player', selectedCard!.uid, {
                targetMonsterUid: firstUid,
                secondMonsterUid: monster.instance.uid,
              });
            });
            setMode({ kind: 'IDLE' });
          }
          return;
        }
        if (selectedDef.id === 52) {
          // Troca de Trilha: 2-step (select monster, then empty col)
          if (!mode.stepTwoUid && monster) {
            setMode({ ...mode, stepTwoUid: monster.instance.uid });
          } else if (mode.stepTwoUid && !monster) {
            const targetUid = mode.stepTwoUid;
            mutateGame((d) => {
              activateSpellOrEquip(d, 'player', selectedCard!.uid, {
                targetMonsterUid: targetUid,
                destColumn: col,
              });
            });
            setMode({ kind: 'IDLE' });
          }
          return;
        }
        if (selectedDef.id === 35 && monster) {
          if (
            (monster.instance.defId === 25 || monster.instance.defId === 27) &&
            !monster.cancelNextCounterpartLp
          ) {
            mutateGame((d) => {
              activateSpellOrEquip(d, 'player', selectedCard!.uid, {
                targetMonsterUid: monster.instance.uid,
              });
            });
            setMode({ kind: 'IDLE' });
          }
          return;
        }
        if (selectedDef.id === 51 && monster) {
          if (
            getCardDef(monster.instance.defId).cardClass === 'Monstro' &&
            monster.persistentMod === null
          ) {
            mutateGame((d) => {
              activateSpellOrEquip(d, 'player', selectedCard!.uid, {
                targetMonsterUid: monster.instance.uid,
              });
            });
            setMode({ kind: 'IDLE' });
          }
          return;
        }
        if (selectedDef.id === 53 && monster && monster.persistentMod !== null) {
          mutateGame((d) => {
            activateSpellOrEquip(d, 'player', selectedCard!.uid, {
              targetMonsterUid: monster.instance.uid,
            });
          });
          setMode({ kind: 'IDLE' });
          return;
        }
        if (selectedDef.id === 24) {
          // Extinção de Chamas: click column containing spell or equipment
          mutateGame((d) => {
            activateSpellOrEquip(d, 'player', selectedCard!.uid, { column: col });
          });
          setMode({ kind: 'IDLE' });
          return;
        }
      }
    }
  };

  // Handle clicking an allied Spell Zone
  const handlePlayerSpellZoneClick = (col: ColumnIndex) => {
    const sp = playerState.columns[col].spell;
    if (sp) {
      setInspectedDef(getCardDef(sp.instance.defId));
    }

    if (mode.kind === 'CARD_SELECTED' && selectedDef?.kind === 'PERMANENT_SPELL') {
      if (
        canActivateSpellOrEquip(gameState, 'player', selectedCard!.uid, {
          column: col,
        }).ok
      ) {
        mutateGame((d) => {
          activateSpellOrEquip(d, 'player', selectedCard!.uid, { column: col });
        });
        setMode({ kind: 'IDLE' });
      }
    } else if (mode.kind === 'CARD_SELECTED' && selectedDef?.id === 24) {
      mutateGame((d) => {
        activateSpellOrEquip(d, 'player', selectedCard!.uid, { column: col });
      });
      setMode({ kind: 'IDLE' });
    }
  };

  // Handle clicking an opponent Monster Zone
  const handleAiMonsterZoneClick = (col: ColumnIndex) => {
    const monster = aiState.columns[col].monster;
    if (monster) {
      setInspectedDef(getCardDef(monster.instance.defId));
    }

    if (mode.kind !== 'CARD_SELECTED' || !selectedDef) return;

    if (selectedDef.id === 10 && monster && monster.equipments.length > 0) {
      mutateGame((d) => {
        activateSpellOrEquip(d, 'player', selectedCard!.uid, {
          targetSpellUid: monster.equipments[0].instance.uid,
        });
      });
      setMode({ kind: 'IDLE' });
      return;
    }

    if (selectedDef.id === 12 && monster && monster.persistentMod !== null) {
      mutateGame((d) => {
        activateSpellOrEquip(d, 'player', selectedCard!.uid, {
          targetMonsterUid: monster.instance.uid,
        });
      });
      setMode({ kind: 'IDLE' });
      return;
    }

    if (selectedDef.id === 19) {
      if (!mode.stepTwoUid && monster && !isProtectedFromOpponentMover(gameState, monster)) {
        setMode({ ...mode, stepTwoUid: monster.instance.uid });
      } else if (mode.stepTwoUid && !monster) {
        const uid = mode.stepTwoUid;
        mutateGame((d) => {
          activateSpellOrEquip(d, 'player', selectedCard!.uid, {
            targetMonsterUid: uid,
            destColumn: col,
          });
        });
        setMode({ kind: 'IDLE' });
      }
      return;
    }

    if (selectedDef.id === 21 && monster && monster.persistentMod === null) {
      mutateGame((d) => {
        activateSpellOrEquip(d, 'player', selectedCard!.uid, {
          targetMonsterUid: monster.instance.uid,
        });
      });
      setMode({ kind: 'IDLE' });
      return;
    }

    if (selectedDef.id === 24) {
      mutateGame((d) => {
        activateSpellOrEquip(d, 'player', selectedCard!.uid, { column: col });
      });
      setMode({ kind: 'IDLE' });
      return;
    }

    if (
      selectedDef.id === 36 &&
      monster &&
      monster.persistentMod !== null &&
      monster.persistentMod.value > 0
    ) {
      mutateGame((d) => {
        activateSpellOrEquip(d, 'player', selectedCard!.uid, {
          targetMonsterUid: monster.instance.uid,
        });
      });
      setMode({ kind: 'IDLE' });
      return;
    }

    if (selectedDef.id === 53 && monster && monster.persistentMod !== null) {
      mutateGame((d) => {
        activateSpellOrEquip(d, 'player', selectedCard!.uid, {
          targetMonsterUid: monster.instance.uid,
        });
      });
      setMode({ kind: 'IDLE' });
    }
  };

  // Handle clicking an opponent Spell Zone
  const handleAiSpellZoneClick = (col: ColumnIndex) => {
    const sp = aiState.columns[col].spell;
    if (sp) setInspectedDef(getCardDef(sp.instance.defId));

    if (mode.kind === 'CARD_SELECTED' && selectedDef) {
      if (selectedDef.id === 10 && sp) {
        mutateGame((d) => {
          activateSpellOrEquip(d, 'player', selectedCard!.uid, {
            targetSpellUid: sp.instance.uid,
          });
        });
        setMode({ kind: 'IDLE' });
      } else if (selectedDef.id === 24) {
        mutateGame((d) => {
          activateSpellOrEquip(d, 'player', selectedCard!.uid, { column: col });
        });
        setMode({ kind: 'IDLE' });
      }
    }
  };

  // Targeting instruction banner text
  const actionBannerText = useMemo(() => {
    if (mode.kind === 'VOLUNTARY_MOVE') {
      return mode.fromCol === undefined
        ? 'Ação Bônus (Mover): clique no monstro aliado que deseja mover.'
        : `Mover Coluna ${mode.fromCol + 1}: clique em uma zona de monstro vazia aliada (destrói equipamentos e modificadores).`;
    }
    if (mode.kind === 'VOLUNTARY_SACRIFICE') {
      return 'Ação Bônus (Sacrificar): clique em um monstro aliado preparado para sacrificar e comprar 1 carta.';
    }
    if (mode.kind === 'RAPOSA_SWAP') {
      return `Raposa Astuta: clique em um monstro aliado adjacente à Coluna ${mode.foxCol + 1} para Trocar de Posição.`;
    }
    if (mode.kind === 'CARD_SELECTED' && selectedDef) {
      if (selectedDef.kind === 'MONSTER') {
        return `Invocar ${selectedDef.name}: clique em uma zona de monstro vazia aliada.`;
      }
      if (selectedDef.kind === 'PERMANENT_SPELL') {
        return `Ativar ${selectedDef.name}: clique em uma zona de magia vazia aliada.`;
      }
      if (selectedDef.kind === 'EQUIPMENT') {
        return `Equipar ${selectedDef.name}: clique no monstro aliado alvo.`;
      }
      if (selectedDef.id === 19) {
        return mode.stepTwoUid
          ? 'Rajada Repulsora: agora clique no espaço vazio do oponente para Mover o monstro.'
          : 'Rajada Repulsora: clique no monstro do oponente que deseja Mover.';
      }
      if (selectedDef.id === 52) {
        return mode.stepTwoUid
          ? 'Troca de Trilha: agora clique no espaço vazio aliado de destino.'
          : 'Troca de Trilha: clique no monstro aliado que deseja Mover.';
      }
      if (selectedDef.id === 23) {
        return mode.stepTwoUid
          ? 'Vento de Brasa: clique no segundo monstro aliado para Trocar de Posição.'
          : 'Vento de Brasa: clique no primeiro monstro aliado.';
      }
      return `Ativar ${selectedDef.name}: clique em um alvo destacado no campo.`;
    }
    return null;
  }, [mode, selectedDef]);

  const playableHandTrapsForPlayer = useMemo(() => {
    if (!gameState.pendingHandTrap || gameState.pendingHandTrap.priorityPlayer !== 'player') {
      return [];
    }
    return getPlayableHandTraps(gameState, 'player', gameState.pendingHandTrap);
  }, [gameState]);

  const handleTriggerHandTrap = (card: CardInstance) => {
    const win = gameState.pendingHandTrap;
    if (!win) return;

    // Cards requiring a sub-choice if multiple options exist:
    if (card.defId === 57 && win.subjectMonsterUid) {
      const found = findMonsterByUid(gameState, win.subjectMonsterUid);
      if (found) {
        const adj = getAdjacentColumns(found.column).filter(
          (c) => gameState.players[found.controller].columns[c].monster === null
        );
        if (adj.length > 1) {
          setHandTrapSubChoice({ cardUid: card.uid, defId: 57 });
          return;
        }
      }
    }
    if ((card.defId === 60 || card.defId === 62)) {
      const refUid = card.defId === 60 ? win.subjectMonsterUid : win.defenderUid;
      if (refUid) {
        const found = findMonsterByUid(gameState, refUid);
        if (found) {
          const adj = getAdjacentColumns(found.column).filter(
            (c) => gameState.players.player.columns[c].monster !== null
          );
          if (adj.length > 1) {
            setHandTrapSubChoice({ cardUid: card.uid, defId: card.defId });
            return;
          }
        }
      }
    }

    mutateGame((d) => {
      activateHandTrapInWindow(d, 'player', card.uid);
    });
  };

  const renderPvMeter = (side: PlayerId) => {
    const p = gameState.players[side];
    const pct = Math.max(0, Math.min(100, (p.pv / 20) * 100));
    const isDanger = p.pv <= 6;
    return (
      <div
        ref={(el) => {
          pvRefs.current[side] = el;
        }}
        className="flex items-center gap-3"
      >
        <div className="min-w-[84px]">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {side === 'player' ? 'Seus PV' : 'PV Oponente'}
          </div>
          <div className="font-mono-num text-xl font-bold leading-none text-[#f8f4ea]">
            <span className={isDanger ? 'text-rose-400' : ''}>{p.pv}</span>
            <span className="text-xs font-normal text-slate-400"> / 20</span>
          </div>
        </div>
        <div className="relative h-3 w-32 overflow-hidden rounded-full border border-white/10 bg-[#0b0d12]">
          {/* Delayed trailing ghost bar */}
          <div
            className="absolute inset-y-0 left-0 bg-amber-400/35 transition-all duration-700 ease-out"
            style={{ width: `${pct}%` }}
          />
          <div
            className={`relative h-full transition-all duration-200 ${
              isDanger
                ? 'bg-rose-500'
                : side === 'player'
                  ? 'bg-emerald-500'
                  : 'bg-rose-500/85'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  };

  const hasPreparedAlly = getAllMonsters(gameState, 'player').some(isPreparedForCombatOrSacrifice);

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-[#0d1015] text-[#f3efe6] select-none">
      {/* Tabletop Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src="/src/assets/images/arena_backdrop_1796349611895.jpg"
          alt="Arena tática"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-[#0d1015]/70" />
      </div>

      {/* Hitstop brief impact flash */}
      {hitstopFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-amber-200/10"
        />
      )}

      {/* Canvas VFX Overlay */}
      <VfxCanvas ref={vfxRef} />

      {/* Floating Callouts */}
      <div className="pointer-events-none fixed inset-0 z-50">
        <AnimatePresence>
          {callouts.map((c) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: c.y, x: c.x - 36, scale: 0.7 }}
              animate={{ opacity: 1, y: c.y - 38, scale: 1.05 }}
              exit={{ opacity: 0, y: c.y - 58 }}
              transition={BOUNCY_SPRING}
              className={`fixed font-mono-num text-sm font-extrabold drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${
                c.tone === 'damage'
                  ? 'text-rose-400'
                  : c.tone === 'heal'
                    ? 'text-emerald-300'
                    : c.tone === 'buff'
                      ? 'text-amber-300'
                      : 'text-white'
              }`}
            >
              {c.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Left Sidebar: Card Inspector & Match Log */}
      <aside className="relative z-20 hidden w-[268px] shrink-0 flex-col justify-between border-r border-white/10 bg-[#10141c]/95 p-3.5 xl:flex">
        <div>
          <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-display text-xs font-bold tracking-wider text-amber-300 uppercase">
              Inspetor de Carta
            </span>
            <span className="text-[10px] text-slate-400">{playerDeckName}</span>
          </div>

          {inspectedDef ? (
            <div className="rounded-xl border border-white/10 bg-[#151a24] p-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-[#f7f2e8]">
                  {inspectedDef.code}. {inspectedDef.name}
                </h2>
                {inspectedDef.baseAtk !== null && (
                  <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
                    ATK {inspectedDef.baseAtk}
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {inspectedDef.archetype} · {inspectedDef.cardClass} ·{' '}
                {kindShortLabel(inspectedDef.kind)}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
                {inspectedDef.effectText}
              </p>
              {inspectedDef.counterpartText && (
                <p className="mt-2 text-xs leading-relaxed text-rose-300">
                  {inspectedDef.counterpartText}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-white/5 bg-[#131720] p-4 text-xs text-slate-400">
              Passe o mouse sobre qualquer carta na mão ou no tabuleiro para inspecionar regras
              e contrapartidas.
            </div>
          )}
        </div>

        {/* Turn Event Feed */}
        <div className="mt-3 flex min-h-0 flex-1 flex-col">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Registro do Duelo
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto rounded-xl border border-white/10 bg-[#0c0f15] p-2.5 text-[11px]">
            {[...gameState.logs].reverse().map((log) => (
              <div
                key={log.id}
                className={`leading-snug ${
                  log.tone === 'damage'
                    ? 'text-rose-300'
                    : log.tone === 'heal'
                      ? 'text-emerald-300'
                      : log.tone === 'buff'
                        ? 'text-amber-300'
                        : log.tone === 'alert'
                          ? 'font-semibold text-slate-100'
                          : 'text-slate-400'
                }`}
              >
                <span className="font-mono-num text-[10px] text-slate-500 mr-1">
                  T{log.turn}
                </span>
                {log.text}
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Tabletop Column Arena (with Trauma Shake transform) */}
      <div
        className="relative z-10 flex flex-1 flex-col justify-between px-3 py-2.5 sm:px-5"
        style={{
          transform: `translate3d(${shakeOffset.x.toFixed(1)}px, ${shakeOffset.y.toFixed(
            1
          )}px, 0) rotate(${shakeOffset.rot.toFixed(2)}deg)`,
        }}
      >
        {/* Top Opponent Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12161f]/90 px-4 py-2">
          <div className="flex items-center gap-5">
            {renderPvMeter('ai')}
            <div className="hidden items-center gap-3 text-xs font-mono-num text-slate-300 sm:flex">
              <span>Deck: {aiState.deck.length}</span>
              <span aria-hidden="true">·</span>
              <span>Mão: {aiState.hand.length}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setDiscardViewer('ai')}
                className="text-amber-300/90 underline-offset-2 hover:underline cursor-pointer"
              >
                Descarte: {aiState.discard.length}
              </button>
            </div>
          </div>

          {/* Opponent hidden hand miniature fan */}
          <div className="hidden items-center -space-x-2 md:flex" aria-hidden="true">
            {aiState.hand.slice(0, 9).map((c) => (
              <img
                key={c.uid}
                src={CARD_BACK_IMG}
                alt=""
                referrerPolicy="no-referrer"
                className="h-9 w-6 rounded border border-amber-500/35 object-cover shadow"
              />
            ))}
          </div>

          {/* Utility Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                soundFx.setMuted(next);
              }}
              tabIndex={-1}
              aria-label={muted ? 'Ativar som' : 'Silenciar som'}
              className="rounded-lg border border-white/10 bg-[#181e28] p-2 text-slate-300 hover:bg-[#222937] cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenTutorial}
              tabIndex={-1}
              aria-label="Abrir Tutorial"
              className="rounded-lg border border-white/10 bg-[#181e28] p-2 text-slate-300 hover:bg-[#222937] cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPaused(true)}
              tabIndex={-1}
              aria-label="Pausar Partida"
              className="rounded-lg border border-white/10 bg-[#181e28] p-2 text-slate-300 hover:bg-[#222937] cursor-pointer"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Contextual Action Prompt Banner */}
        {actionBannerText && (
          <div className="mx-auto mt-1.5 flex items-center gap-3 rounded-lg border border-amber-400/50 bg-[#1c1710]/95 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg">
            <span>{actionBannerText}</span>
            <button
              type="button"
              onClick={() => setMode({ kind: 'IDLE' })}
              className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[11px] text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-3 w-3" />
              Cancelar
            </button>
          </div>
        )}

        {/* 4-COLUMN BATTLEFIELD GRID */}
        <div className="mx-auto my-auto flex w-full max-w-4xl flex-col gap-2 py-1">
          {/* AI Field: Spell Zones + Monster Zones */}
          <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
            {([0, 1, 2, 3] as ColumnIndex[]).map((col) => {
              const colState = aiState.columns[col];
              const m = colState.monster;
              const sp = colState.spell;
              const canTargetAiSpell =
                mode.kind === 'CARD_SELECTED' &&
                ((selectedDef?.id === 10 && sp !== null) || selectedDef?.id === 24);
              const canTargetAiMon =
                mode.kind === 'CARD_SELECTED' &&
                selectedDef &&
                ((selectedDef.id === 10 && (m?.equipments.length ?? 0) > 0) ||
                  (selectedDef.id === 12 && m?.persistentMod !== null && m !== null) ||
                  (selectedDef.id === 19 &&
                    ((!mode.stepTwoUid && m !== null && !isProtectedFromOpponentMover(gameState, m)) ||
                      (mode.stepTwoUid !== undefined && m === null))) ||
                  (selectedDef.id === 21 && m !== null && m.persistentMod === null) ||
                  selectedDef.id === 24 ||
                  (selectedDef.id === 36 &&
                    m !== null &&
                    m.persistentMod !== null &&
                    m.persistentMod.value > 0) ||
                  (selectedDef.id === 53 && m !== null && m.persistentMod !== null));

              return (
                <div key={`ai_col_${col}`} className="flex flex-col items-center gap-1.5">
                  {/* AI Spell Zone */}
                  <button
                    type="button"
                    onClick={() => handleAiSpellZoneClick(col)}
                    className={`flex h-9 w-full max-w-[132px] items-center justify-between rounded-md border px-2 text-[10px] transition-colors cursor-pointer ${
                      canTargetAiSpell
                        ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                        : sp
                          ? 'border-amber-500/35 bg-[#1b1716] text-amber-200'
                          : 'border-white/10 bg-[#10141c]/65 text-slate-500'
                    }`}
                  >
                    <span className="truncate font-medium">
                      {sp ? getCardDef(sp.instance.defId).name : `Magia C${col + 1}`}
                    </span>
                    {sp && sp.instance.defId === 22 && (
                      <span className="font-mono-num text-rose-300">{sp.markers}/3</span>
                    )}
                  </button>

                  {/* AI Monster Zone */}
                  <div
                    ref={(el) => {
                      zoneRefs.current[`ai_mon_${col}`] = el;
                    }}
                    className={`relative flex h-[132px] w-full max-w-[132px] flex-col items-center justify-center rounded-xl border transition-colors ${
                      canTargetAiMon
                        ? 'border-rose-400 bg-rose-500/15 ring-2 ring-rose-400/60'
                        : 'border-white/10 bg-[#11151d]/75'
                    }`}
                  >
                    {m ? (
                      <motion.div
                        key={m.instance.uid}
                        layoutId={`board_card_${m.instance.uid}`}
                        initial={{ scale: 0.72, y: -22, opacity: 0 }}
                        animate={{ scale: 1, y: 0, opacity: 1 }}
                        transition={HEAVY_SLAM_SPRING}
                        className="flex flex-col items-center"
                      >
                        <CardView
                          defId={m.instance.defId}
                          compact
                          currentAtk={getEffectiveAtk(gameState, m, true)}
                          persistentModValue={m.persistentMod?.value ?? 0}
                          combatModSum={m.combatMods.reduce((s, x) => s + x.value, 0)}
                          equippedCount={m.equipments.length}
                          highlight={canTargetAiMon ? 'rose' : null}
                          onInspect={setInspectedDef}
                          onClick={() => handleAiMonsterZoneClick(col)}
                        />
                        {m.equipments.length > 0 && (
                          <div className="mt-0.5 flex flex-wrap justify-center gap-1">
                            {m.equipments.map((eq) => (
                              <span
                                key={eq.instance.uid}
                                onMouseEnter={() => setInspectedDef(getCardDef(eq.instance.defId))}
                                className="text-[9px] font-semibold text-amber-300"
                              >
                                [{getCardDef(eq.instance.defId).name}]
                              </span>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAiMonsterZoneClick(col)}
                        aria-label={`Zona de monstro vazia oponente Coluna ${col + 1}`}
                        className="h-full w-full text-[11px] font-medium text-slate-600 cursor-pointer"
                      >
                        Coluna {col + 1}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* CENTER PHASE & ACTION BAR */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-[#141923]/95 px-4 py-2 shadow-inner">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-mono-num font-bold text-amber-300">
                Turno {gameState.turnNumber}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span
                className={`font-semibold ${
                  gameState.activePlayer === 'player' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {gameState.activePlayer === 'player' ? 'Seu Turno' : 'Turno da IA'}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-medium text-slate-200">
                {gameState.phase === 'ACTION'
                  ? 'Fase de Ação'
                  : gameState.phase === 'COMBAT'
                    ? `Fase de Combate (Col. ${Math.min(4, gameState.combatColumnCursor + 1)})`
                    : gameState.phase}
              </span>
              {gameState.activePlayer === 'player' && gameState.phase === 'ACTION' && (
                <>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-300">
                    Invocações:{' '}
                    {playerState.normalSummonsAllowedThisTurn -
                      playerState.normalSummonsUsedThisTurn}
                    /{playerState.normalSummonsAllowedThisTurn}
                    {playerState.id !== gameState.firstPlayer &&
                      playerState.personalTurnCount === 1 &&
                      playerState.normalSummonsUsedThisTurn === 1 && (
                        <span className="ml-1 text-amber-300">(2ª ATK ≤ 5)</span>
                      )}
                  </span>
                </>
              )}
            </div>

            {/* Phase / Bonus Action Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {isPlayerAction && (
                <>
                  <button
                    type="button"
                    disabled={
                      playerState.bonusActionUsedThisTurn ||
                      getAllMonsters(gameState, 'player').length === 0 ||
                      !canControllerUseMover(gameState, 'player')
                    }
                    onClick={() => setMode({ kind: 'VOLUNTARY_MOVE' })}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1b222e] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 disabled:opacity-35 hover:border-amber-400/50 cursor-pointer"
                  >
                    <Move className="h-3.5 w-3.5 text-amber-300" />
                    Mover
                  </button>
                  <button
                    type="button"
                    disabled={playerState.bonusActionUsedThisTurn || !hasPreparedAlly}
                    onClick={() => setMode({ kind: 'VOLUNTARY_SACRIFICE' })}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1b222e] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 disabled:opacity-35 hover:border-amber-400/50 cursor-pointer"
                  >
                    <Flame className="h-3.5 w-3.5 text-rose-400" />
                    Sacrificar (+1 Carta)
                  </button>

                  {gameState.activePlayer === gameState.firstPlayer &&
                  gameState.turnNumber === 1 ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SNAPPY_SPRING}
                      onClick={() =>
                        mutateGame((d) => {
                          setMode({ kind: 'IDLE' });
                          proceedToCombatPhase(d);
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-[#111317] hover:bg-amber-400 cursor-pointer"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      Encerrar 1º Turno
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SNAPPY_SPRING}
                      onClick={() =>
                        mutateGame((d) => {
                          setMode({ kind: 'IDLE' });
                          proceedToCombatPhase(d);
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-[#111317] hover:bg-amber-400 cursor-pointer"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      Ir para Combate
                    </motion.button>
                  )}
                </>
              )}

              {isPlayerCombat && (
                <>
                  {gameState.combatColumnCursor < 4 && (
                    <>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={SNAPPY_SPRING}
                        onClick={() => {
                          const col = gameState.combatColumnCursor as ColumnIndex;
                          mutateGame((d) => {
                            declareAttackInColumn(d, 'player', col);
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-400 cursor-pointer"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        Atacar Coluna {gameState.combatColumnCursor + 1}
                      </motion.button>
                      <button
                        type="button"
                        onClick={() =>
                          mutateGame((d) => {
                            skipCombatColumn(d, 'player');
                          })
                        }
                        className="rounded-md border border-white/15 bg-[#1b222e] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#242d3c] cursor-pointer"
                      >
                        Pular Coluna
                      </button>
                    </>
                  )}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={SNAPPY_SPRING}
                    onClick={() =>
                      mutateGame((d) => {
                        endTurn(d);
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-[#111317] hover:bg-amber-400 cursor-pointer"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    Encerrar Turno
                  </motion.button>
                </>
              )}
            </div>
          </div>

          {/* PLAYER FIELD: Monster Zones + Spell Zones */}
          <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
            {([0, 1, 2, 3] as ColumnIndex[]).map((col) => {
              const colState = playerState.columns[col];
              const m = colState.monster;
              const sp = colState.spell;
              const canAttackHere =
                isPlayerCombat && canDeclareAttackInColumn(gameState, 'player', col);

              const canSummonHere =
                mode.kind === 'CARD_SELECTED' &&
                selectedDef?.kind === 'MONSTER' &&
                canNormalSummon(gameState, 'player', selectedCard!.uid, col).ok;

              const canEquipHere =
                mode.kind === 'CARD_SELECTED' &&
                selectedDef?.kind === 'EQUIPMENT' &&
                m !== null &&
                canActivateSpellOrEquip(gameState, 'player', selectedCard!.uid, {
                  targetMonsterUid: m.instance.uid,
                }).ok;

              const canVolMoveTarget =
                mode.kind === 'VOLUNTARY_MOVE' &&
                ((mode.fromCol === undefined &&
                  m !== null &&
                  canControllerUseMover(gameState, 'player')) ||
                  (mode.fromCol !== undefined &&
                    canVoluntaryMove(gameState, 'player', mode.fromCol, col).ok));

              const canVolSacTarget =
                mode.kind === 'VOLUNTARY_SACRIFICE' &&
                canVoluntarySacrifice(gameState, 'player', col).ok;

              const canRaposaTarget =
                mode.kind === 'RAPOSA_SWAP' &&
                canActivateRaposaSwap(gameState, 'player', mode.foxCol, col);

              const canSpellMonsterTarget =
                mode.kind === 'CARD_SELECTED' &&
                selectedDef?.kind === 'INSTANT_SPELL' &&
                ((selectedDef.id === 23 && m !== null && mode.stepTwoUid !== m.instance.uid) ||
                  (selectedDef.id === 52 &&
                    ((!mode.stepTwoUid && m !== null) ||
                      (mode.stepTwoUid !== undefined && m === null))) ||
                  (selectedDef.id === 35 &&
                    m !== null &&
                    (m.instance.defId === 25 || m.instance.defId === 27) &&
                    !m.cancelNextCounterpartLp) ||
                  (selectedDef.id === 51 &&
                    m !== null &&
                    getCardDef(m.instance.defId).cardClass === 'Monstro' &&
                    m.persistentMod === null) ||
                  (selectedDef.id === 53 && m !== null && m.persistentMod !== null) ||
                  selectedDef.id === 24);

              const monsterHighlight = canAttackHere
                ? 'rose'
                : canSummonHere ||
                    canEquipHere ||
                    canVolMoveTarget ||
                    canVolSacTarget ||
                    canRaposaTarget ||
                    canSpellMonsterTarget
                  ? 'emerald'
                  : null;

              const canSpellZoneTarget =
                mode.kind === 'CARD_SELECTED' &&
                ((selectedDef?.kind === 'PERMANENT_SPELL' &&
                  canActivateSpellOrEquip(gameState, 'player', selectedCard!.uid, {
                    column: col,
                  }).ok) ||
                  selectedDef?.id === 24);

              const foxCanSwap =
                isPlayerAction &&
                m?.instance.defId === 46 &&
                !m.usedOncePerTurnAbility &&
                getAdjacentColumns(col).some((adj) =>
                  canActivateRaposaSwap(gameState, 'player', col, adj)
                );

              return (
                <div key={`p_col_${col}`} className="flex flex-col items-center gap-1.5">
                  {/* Player Monster Zone */}
                  <div
                    ref={(el) => {
                      zoneRefs.current[`player_mon_${col}`] = el;
                    }}
                    className={`relative flex h-[136px] w-full max-w-[132px] flex-col items-center justify-center rounded-xl border transition-colors ${
                      monsterHighlight === 'emerald'
                        ? 'border-emerald-400 bg-emerald-500/15 ring-2 ring-emerald-400/50'
                        : monsterHighlight === 'rose'
                          ? 'border-rose-400 bg-rose-500/15 ring-2 ring-rose-400/60'
                          : 'border-white/10 bg-[#11151d]/75'
                    }`}
                  >
                    {m ? (
                      <motion.div
                        key={m.instance.uid}
                        layoutId={`board_card_${m.instance.uid}`}
                        initial={{ scale: 0.72, y: 24, opacity: 0 }}
                        animate={{ scale: 1, y: 0, opacity: 1 }}
                        transition={HEAVY_SLAM_SPRING}
                        className="relative flex flex-col items-center"
                      >
                        <CardView
                          defId={m.instance.defId}
                          compact
                          currentAtk={getEffectiveAtk(gameState, m, true)}
                          persistentModValue={m.persistentMod?.value ?? 0}
                          combatModSum={m.combatMods.reduce((s, x) => s + x.value, 0)}
                          prepared={isPreparedForCombatOrSacrifice(m)}
                          showPrepStatus
                          equippedCount={m.equipments.length}
                          highlight={monsterHighlight}
                          onInspect={setInspectedDef}
                          onClick={() => {
                            if (canAttackHere) {
                              mutateGame((d) => {
                                declareAttackInColumn(d, 'player', col);
                              });
                            } else {
                              handlePlayerMonsterZoneClick(col);
                            }
                          }}
                        />
                        {m.equipments.length > 0 && (
                          <div className="mt-0.5 flex flex-wrap justify-center gap-1">
                            {m.equipments.map((eq) => (
                              <span
                                key={eq.instance.uid}
                                onMouseEnter={() => setInspectedDef(getCardDef(eq.instance.defId))}
                                className="text-[9px] font-semibold text-amber-300"
                              >
                                [{getCardDef(eq.instance.defId).name}]
                              </span>
                            ))}
                          </div>
                        )}
                        {foxCanSwap && mode.kind === 'IDLE' && (
                          <button
                            type="button"
                            onClick={() => setMode({ kind: 'RAPOSA_SWAP', foxCol: col })}
                            className="mt-0.5 inline-flex items-center gap-1 rounded bg-lime-500/20 px-1.5 py-0.5 text-[9px] font-bold text-lime-300 hover:bg-lime-500/35 cursor-pointer"
                          >
                            <ArrowLeftRight className="h-2.5 w-2.5" />
                            Trocar
                          </button>
                        )}
                      </motion.div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePlayerMonsterZoneClick(col)}
                        aria-label={`Zona de monstro vazia aliada Coluna ${col + 1}`}
                        className="h-full w-full text-[11px] font-medium text-slate-500 hover:text-amber-300 cursor-pointer"
                      >
                        {canSummonHere
                          ? `Invocar Col. ${col + 1}`
                          : canVolMoveTarget
                            ? `Mover p/ Col. ${col + 1}`
                            : `Coluna ${col + 1}`}
                      </button>
                    )}
                  </div>

                  {/* Player Spell Zone */}
                  <button
                    type="button"
                    onClick={() => handlePlayerSpellZoneClick(col)}
                    className={`flex h-9 w-full max-w-[132px] items-center justify-between rounded-md border px-2 text-[10px] transition-colors cursor-pointer ${
                      canSpellZoneTarget
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : sp
                          ? 'border-amber-500/40 bg-[#1c1812] text-amber-200'
                          : 'border-white/10 bg-[#10141c]/65 text-slate-500'
                    }`}
                  >
                    <span className="truncate font-medium">
                      {sp ? getCardDef(sp.instance.defId).name : `Magia C${col + 1}`}
                    </span>
                    {sp && sp.instance.defId === 22 && (
                      <span className="font-mono-num text-rose-300">{sp.markers}/3</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Player Status + Fanned Hand Arc */}
        <footer className="relative flex flex-col gap-1 pt-1">
          <div className="flex items-center justify-between px-2 text-xs">
            {renderPvMeter('player')}

            <div className="flex items-center gap-3 font-mono-num text-slate-300">
              <span>Deck: {playerState.deck.length}</span>
              <span aria-hidden="true">·</span>
              <span>Mão: {playerState.hand.length}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setDiscardViewer('player')}
                className="text-amber-300/90 underline-offset-2 hover:underline cursor-pointer"
              >
                Descarte: {playerState.discard.length}
              </button>
            </div>
          </div>

          {/* Fanned Hand with Polar Arc & Gaussian Neighbor Repulsion */}
          <div className="relative mx-auto flex h-[192px] w-full max-w-4xl items-end justify-center overflow-visible pb-6">
            {playerState.hand.map((card, index) => {
              const selectedIdx = selectedCard
                ? playerState.hand.findIndex((c) => c.uid === selectedCard.uid)
                : null;
              const tf = computeHandCardTransform(
                index,
                playerState.hand.length,
                hoveredHandIdx,
                selectedIdx !== -1 ? selectedIdx : null,
                false
              );
              const playable = isHandCardPlayable(card);

              return (
                <motion.div
                  key={card.uid}
                  initial={{ y: 80, opacity: 0, scale: 0.7 }}
                  animate={{
                    x: tf.x,
                    y: tf.y,
                    rotate: tf.rotate,
                    scale: tf.scale,
                    opacity: 1,
                    zIndex: tf.zIndex,
                  }}
                  transition={BOUNCY_SPRING}
                  onMouseEnter={() => {
                    setHoveredHandIdx(index);
                    setInspectedDef(getCardDef(card.defId));
                  }}
                  onMouseLeave={() => setHoveredHandIdx(null)}
                  className="absolute bottom-6 origin-bottom"
                >
                  <CardView
                    defId={card.defId}
                    selected={selectedCard?.uid === card.uid}
                    disabled={isPlayerAction && !playable}
                    highlight={playable && selectedCard?.uid !== card.uid ? 'amber' : null}
                    onInspect={setInspectedDef}
                    onClick={() => handleHandCardClick(card)}
                  />
                </motion.div>
              );
            })}
          </div>
        </footer>
      </div>

      {/* =================================================================== */}
      {/* HAND TRAP RESPONSE MODAL (Player Priority)                          */}
      {/* =================================================================== */}
      {gameState.pendingHandTrap &&
        gameState.pendingHandTrap.priorityPlayer === 'player' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={BOUNCY_SPRING}
              className="w-full max-w-2xl rounded-2xl border border-amber-500/45 bg-[#131822] p-6 shadow-2xl"
            >
              <div className="flex items-center gap-2 text-amber-300">
                <ShieldAlert className="h-5 w-5" />
                <h2 className="font-display text-xl font-bold">
                  Janela de Resposta — Hand Trap
                </h2>
              </div>
              <p className="mt-2 text-xs text-slate-300">
                {gameState.pendingHandTrap.eventType === 'SUMMON' &&
                  'O oponente invocou um monstro elegível. Deseja ativar uma Hand Trap da sua mão?'}
                {gameState.pendingHandTrap.eventType === 'ATTACK_DECLARE' &&
                  'O oponente declarou um ataque. Deseja responder com uma Hand Trap?'}
                {gameState.pendingHandTrap.eventType === 'APPLY_EFFECT_MOVER' &&
                  'Um efeito adversário tentou realizar Mover em um aliado seu.'}
                {gameState.pendingHandTrap.eventType === 'APPLY_NEGATIVE_ATK_MOD' &&
                  'Um efeito adversário tentou reduzir o ATK de um Colosso seu.'}
              </p>

              {handTrapSubChoice ? (
                <div className="mt-5">
                  <p className="mb-3 text-xs font-semibold text-amber-200">
                    Escolha a coluna de destino/troca para {getCardDef(handTrapSubChoice.defId).name}:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      const win = gameState.pendingHandTrap!;
                      const refUid =
                        handTrapSubChoice.defId === 57
                          ? win.subjectMonsterUid
                          : handTrapSubChoice.defId === 60
                            ? win.subjectMonsterUid
                            : win.defenderUid;
                      const found = refUid ? findMonsterByUid(gameState, refUid) : null;
                      if (!found) return null;
                      return getAdjacentColumns(found.column).map((adjCol) => {
                        if (handTrapSubChoice.defId === 57) {
                          if (gameState.players[found.controller].columns[adjCol].monster !== null) {
                            return null;
                          }
                          return (
                            <button
                              key={adjCol}
                              type="button"
                              onClick={() => {
                                const uid = handTrapSubChoice.cardUid;
                                setHandTrapSubChoice(null);
                                mutateGame((d) => {
                                  activateHandTrapInWindow(d, 'player', uid, {
                                    moveDestCol: adjCol,
                                  });
                                });
                              }}
                              className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                            >
                              Mover para Coluna {adjCol + 1}
                            </button>
                          );
                        } else {
                          const partner = gameState.players.player.columns[adjCol].monster;
                          if (!partner) return null;
                          return (
                            <button
                              key={adjCol}
                              type="button"
                              onClick={() => {
                                const uid = handTrapSubChoice.cardUid;
                                setHandTrapSubChoice(null);
                                mutateGame((d) => {
                                  activateHandTrapInWindow(d, 'player', uid, {
                                    swapTargetUid: partner.instance.uid,
                                  });
                                });
                              }}
                              className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                            >
                              Trocar com {getCardDef(partner.instance.defId).name} (Col.{' '}
                              {adjCol + 1})
                            </button>
                          );
                        }
                      });
                    })()}
                    <button
                      type="button"
                      onClick={() => setHandTrapSubChoice(null)}
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 cursor-pointer"
                    >
                      Voltar
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="my-5 flex flex-wrap justify-center gap-4">
                    {playableHandTrapsForPlayer.map((card) => (
                      <CardView
                        key={card.uid}
                        defId={card.defId}
                        highlight="amber"
                        onInspect={setInspectedDef}
                        onClick={() => handleTriggerHandTrap(card)}
                      />
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        mutateGame((d) => {
                          passHandTrapPriority(d, 'player');
                        })
                      }
                      className="rounded-lg border border-white/15 bg-[#1b222e] px-5 py-2.5 text-xs font-bold text-slate-200 hover:bg-[#252f3f] cursor-pointer"
                    >
                      Passar Prioridade
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}

      {/* =================================================================== */}
      {/* PENDING CHOICE MODAL (Coruja Vigia, Colosso, Mestre da Forja, etc.) */}
      {/* =================================================================== */}
      {gameState.pendingChoice && gameState.pendingChoice.chooser === 'player' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={BOUNCY_SPRING}
            className="w-full max-w-xl rounded-2xl border border-amber-500/40 bg-[#131822] p-6 shadow-2xl"
          >
            <h2 className="font-display text-lg font-bold text-amber-300">
              {gameState.pendingChoice.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {gameState.pendingChoice.description}
            </p>

            <div className="mt-4 grid gap-2.5">
              {gameState.pendingChoice.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const chId = gameState.pendingChoice!.id;
                    mutateGame((d) => {
                      resolvePendingChoice(d, chId, opt.id);
                    });
                  }}
                  className="flex flex-col rounded-xl border border-white/10 bg-[#1a202c] p-3 text-left transition-colors hover:border-amber-400 hover:bg-[#222938] cursor-pointer"
                >
                  <span className="text-sm font-bold text-[#f5efe4]">{opt.label}</span>
                  {opt.sublabel && (
                    <span className="mt-0.5 text-xs text-slate-400">{opt.sublabel}</span>
                  )}
                </button>
              ))}
            </div>

            {gameState.pendingChoice.optional && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const chId = gameState.pendingChoice!.id;
                    mutateGame((d) => {
                      resolvePendingChoice(d, chId, null);
                    });
                  }}
                  className="rounded-lg border border-white/15 bg-[#181e28] px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-[#222936] cursor-pointer"
                >
                  Pular Efeito
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PUBLIC DISCARD VIEWER MODAL                                         */}
      {/* =================================================================== */}
      {discardViewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="max-h-[80vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#131822] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#f7f2e8]">
                Descarte — {discardViewer === 'player' ? 'Seu Descarte' : 'Descarte do Oponente'}
              </h2>
              <button
                type="button"
                onClick={() => setDiscardViewer(null)}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Fechar
              </button>
            </div>
            {gameState.players[discardViewer].discard.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Nenhuma carta no descarte.
              </p>
            ) : (
              <div className="flex flex-wrap gap-3">
                {gameState.players[discardViewer].discard.map((c) => (
                  <CardView
                    key={c.uid}
                    defId={c.defId}
                    onInspect={setInspectedDef}
                    onClick={() => setInspectedDef(getCardDef(c.defId))}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PAUSE MODAL                                                         */}
      {/* =================================================================== */}
      {paused && !gameState.winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SNAPPY_SPRING}
            className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#131822] p-6 text-center shadow-2xl"
          >
            <h2 className="font-display text-2xl font-bold text-[#f7f2e8]">
              Partida Pausada
            </h2>
            <p className="mt-1 text-xs text-slate-400 font-mono-num">
              Turno {gameState.turnNumber} · {playerState.pv} PV × {aiState.pv} PV
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-[#111317] hover:bg-amber-400 cursor-pointer"
              >
                Continuar
              </button>
              <button
                type="button"
                onClick={restartDuel}
                className="rounded-lg border border-white/15 bg-[#1b222e] py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#232c3b] cursor-pointer"
              >
                Reiniciar Duelo
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="rounded-lg border border-white/10 bg-[#141820] py-2.5 text-sm font-semibold text-slate-300 hover:bg-[#1c222e] cursor-pointer"
              >
                Menu Principal
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VICTORY / DEFEAT / DRAW MODAL                                       */}
      {/* =================================================================== */}
      {gameState.winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={BOUNCY_SPRING}
            className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-[#131822] p-7 text-center shadow-2xl"
          >
            <h2
              className={`font-display text-3xl font-extrabold ${
                gameState.winner === 'player'
                  ? 'text-emerald-300'
                  : gameState.winner === 'ai'
                    ? 'text-rose-400'
                    : 'text-amber-300'
              }`}
            >
              {gameState.winner === 'player'
                ? 'Vitória!'
                : gameState.winner === 'ai'
                  ? 'Derrota'
                  : 'Empate'}
            </h2>
            <p className="mt-2 text-xs text-slate-300">{gameState.endReason}</p>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#0d1015] p-3 font-mono-num">
              <div>
                <div className="text-[10px] text-slate-400 uppercase">Seus PV</div>
                <div className="text-lg font-bold text-[#f7f2e8]">{playerState.pv}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase">Turnos</div>
                <div className="text-lg font-bold text-[#f7f2e8]">
                  {gameState.turnNumber}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase">Ouro</div>
                <div className="text-lg font-bold text-amber-300">
                  +{goldEarned ?? 0}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                data-start="true"
                onClick={restartDuel}
                className="flex-1 rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-[#111317] hover:bg-amber-400 cursor-pointer"
              >
                Jogar Novamente
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="flex-1 rounded-lg border border-white/15 bg-[#1b222e] py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#232c3b] cursor-pointer"
              >
                Menu Principal
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
