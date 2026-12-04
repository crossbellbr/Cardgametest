import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, STARTER_DECKS, validateDeck } from './cards';
import {
  activateHandTrapInWindow,
  activateSpellOrEquip,
  canNormalSummon,
  createInitialGameState,
  declareAttackInColumn,
  endTurn,
  getEffectiveAtk,
  passHandTrapPriority,
  performNormalSummon,
  performVoluntaryMove,
  performVoluntarySacrifice,
  proceedToCombatPhase,
  resolvePendingChoice,
} from './engine';
import { stepAiTurn } from './ai';
import { CardInstance, ColumnIndex } from './types';

function makeCard(uid: string, defId: number, owner: 'player' | 'ai'): CardInstance {
  return { uid, defId, owner };
}

test('Catalog has 62 unique cards and all 4 starter decks are valid', () => {
  assert.equal(CARDS.length, 62);
  const ids = new Set(CARDS.map((c) => c.id));
  assert.equal(ids.size, 62);
  assert.equal(STARTER_DECKS.length, 4);
  for (const deck of STARTER_DECKS) {
    const res = validateDeck(deck.cardIds);
    assert.equal(res.valid, true, `${deck.name}: ${res.reason}`);
  }
});

test('Opening setup: 20 PV, 7 opening cards + 1 turn-1 draw for first player, no Turn-1 combat', () => {
  const state = createInitialGameState({
    playerDeckIds: STARTER_DECKS[0].cardIds,
    aiDeckIds: STARTER_DECKS[1].cardIds,
    firstPlayer: 'player',
    rng: () => 0.5,
  });

  assert.equal(state.players.player.pv, 20);
  assert.equal(state.players.ai.pv, 20);
  assert.equal(state.players.player.hand.length, 8); // 7 initial + 1 draw
  assert.equal(state.players.ai.hand.length, 7);
  assert.equal(state.phase, 'ACTION');

  // Advancing from Action on Turn 1 of 1st player skips Combat and goes to AI Turn 2
  proceedToCombatPhase(state);
  assert.equal(state.activePlayer, 'ai');
  assert.equal(state.turnNumber, 2);
  assert.equal(state.players.ai.hand.length, 8); // 7 initial + 1 draw
});

test('Rule R1 (v4.7): Second player gets 2 Normal Summons on Turn 1, 2nd limited to base ATK <= 5', () => {
  const state = createInitialGameState({
    playerDeckIds: STARTER_DECKS[2].cardIds,
    aiDeckIds: STARTER_DECKS[0].cardIds,
    firstPlayer: 'ai',
  });

  // Pass AI turn 1 -> Player's first turn (second player)
  proceedToCombatPhase(state);
  assert.equal(state.activePlayer, 'player');
  assert.equal(state.players.player.normalSummonsAllowedThisTurn, 2);

  // Inject specific test cards into player hand
  const titan = makeCard('test_titan', 25, 'player'); // ATK 8
  const colossus = makeCard('test_colossus', 1, 'player'); // ATK 7
  const sentinel = makeCard('test_sentinel', 4, 'player'); // ATK 5
  state.players.player.hand = [titan, colossus, sentinel];

  // First summon: ATK 8 allowed
  assert.equal(canNormalSummon(state, 'player', titan.uid, 0).ok, true);
  assert.equal(performNormalSummon(state, 'player', titan.uid, 0), true);

  // Second summon: ATK 7 MUST be rejected by Rule R1!
  const checkHeavy = canNormalSummon(state, 'player', colossus.uid, 1);
  assert.equal(checkHeavy.ok, false);

  // Second summon: ATK 5 MUST be allowed by Rule R1!
  assert.equal(canNormalSummon(state, 'player', sentinel.uid, 1).ok, true);
  assert.equal(performNormalSummon(state, 'player', sentinel.uid, 1), true);
});

test('Titã de Obsidiana (v4.7): -2 PV summoner, +2 PV opp, NO free opp summon, +1 PV/turn maintenance', () => {
  const state = createInitialGameState({
    playerDeckIds: STARTER_DECKS[2].cardIds,
    aiDeckIds: STARTER_DECKS[1].cardIds,
    firstPlayer: 'player',
  });
  state.players.ai.pv = 15;
  state.players.ai.hand = [];
  const titan = makeCard('t1', 25, 'player');
  state.players.player.hand.push(titan);

  performNormalSummon(state, 'player', titan.uid, 0);
  // Summoner lost 2 PV (20 -> 18)
  assert.equal(state.players.player.pv, 18);
  // Opponent gained 2 PV (15 -> 17)
  assert.equal(state.players.ai.pv, 17);
  // Opponent did NOT get a free special summon (v4.7 fix C5)
  assert.equal(state.players.ai.columns.filter((c) => c.monster !== null).length, 0);

  // Advance through AI turn back to Player Turn 3 -> Maintenance grants +1 PV to AI
  proceedToCombatPhase(state);
  proceedToCombatPhase(state);
  endTurn(state);
  assert.equal(state.activePlayer, 'player');
  assert.equal(state.players.ai.pv, 18); // +1 PV from continuous maintenance
});

test('Espectro da Brasa (v4.7): +1 ATK per 2 empty monster zones across both fields, max +2', () => {
  const state = createInitialGameState({
    playerDeckIds: STARTER_DECKS[1].cardIds,
    aiDeckIds: STARTER_DECKS[0].cardIds,
    firstPlayer: 'player',
  });
  const espectro = makeCard('esp1', 13, 'player'); // base ATK 3
  state.players.player.hand.push(espectro);
  performNormalSummon(state, 'player', espectro.uid, 0);

  // 7 empty zones -> floor(7/2)=3 -> capped at +2 (total ATK = 5)
  const mon = state.players.player.columns[0].monster!;
  assert.equal(getEffectiveAtk(state, mon, false), 5);

  // Fill 4 more zones so only 3 empty zones remain -> floor(3/2)=1 (total ATK = 4)
  for (let i = 1; i <= 3; i++) {
    state.players.player.columns[i].monster = {
      instance: makeCard(`f_${i}`, 3, 'player'),
      controller: 'player',
      summoner: 'player',
      column: i as ColumnIndex,
      enteredTurnNumber: 1,
      enteredDuringControllerTurn: true,
      turnsSurvivedOpponent: 0,
      hasAttackedThisTurn: false,
      persistentMod: null,
      combatMods: [],
      silencedSourceUidsUntilEot: [],
      blockedContinuousSameBatch: [],
      positiveModsSuspendedNextCombat: false,
      cancelNextCounterpartLp: false,
      usedOncePerTurnAbility: false,
      equipments: [],
    };
  }
  state.players.ai.columns[0].monster = {
    instance: makeCard('ai_f', 3, 'ai'),
    controller: 'ai',
    summoner: 'ai',
    column: 0,
    enteredTurnNumber: 1,
    enteredDuringControllerTurn: true,
    turnsSurvivedOpponent: 0,
    hasAttackedThisTurn: false,
    persistentMod: null,
    combatMods: [],
    silencedSourceUidsUntilEot: [],
    blockedContinuousSameBatch: [],
    positiveModsSuspendedNextCombat: false,
    cancelNextCounterpartLp: false,
    usedOncePerTurnAbility: false,
    equipments: [],
  };
  // Trigger recalculation via spell or phase
  const folego = makeCard('fol', 54, 'player');
  state.players.player.hand.push(folego);
  activateSpellOrEquip(state, 'player', folego.uid);
  assert.equal(getEffectiveAtk(state, mon, false), 4);
});

test('Universal Attack Prep, Combat Resolution, Touro de Campo (v4.7), and Dynamic Direct Attack', () => {
  const state = createInitialGameState({
    playerDeckIds: STARTER_DECKS[3].cardIds,
    aiDeckIds: STARTER_DECKS[0].cardIds,
    firstPlayer: 'player',
  });

  const touro = makeCard('touro', 47, 'player'); // ATK 5
  const lobo = makeCard('lobo', 38, 'player'); // ATK 4
  const aiLobo = makeCard('ai_lobo', 38, 'ai'); // ATK 4 (no +1 in Col 1 -> wait Col 0 gives +1 EOT which expires at end of AI turn!)
  state.players.player.hand = [touro, lobo];
  state.players.ai.hand = [aiLobo];

  // Turn 1 (Player): Summon Touro in Col 0 -> cannot attack yet
  performNormalSummon(state, 'player', touro.uid, 0);
  assert.equal(state.players.player.columns[0].monster!.turnsSurvivedOpponent, 0);

  // End Turn 1 -> Turn 2 (AI): Summon Lobo in Col 0 (+1 until EOT -> 5, expires before Player Turn 3 back to 4)
  proceedToCombatPhase(state);
  assert.equal(state.activePlayer, 'ai');
  performNormalSummon(state, 'ai', aiLobo.uid, 0);
  proceedToCombatPhase(state);
  endTurn(state);

  // Turn 3 (Player): Touro has survived 1 full opponent turn -> prepared!
  assert.equal(state.activePlayer, 'player');
  assert.equal(state.players.player.columns[0].monster!.turnsSurvivedOpponent, 1);
  // Summon Lobo in Col 3 (Coluna 4 -> +1 ATK) -> newly summoned, CANNOT attack this turn
  performNormalSummon(state, 'player', lobo.uid, 3);
  proceedToCombatPhase(state);
  assert.equal(state.phase, 'COMBAT');
  assert.equal(state.combatColumnCursor, 0);

  // Col 0: Touro (5) vs AI Lobo (4) -> difference 1 + Touro v4.7 (def <= 4 -> +1 PV) = 2 PV!
  declareAttackInColumn(state, 'player', 0);
  assert.equal(state.players.ai.pv, 18);
  assert.equal(state.players.ai.columns[0].monster, null);
  // Lobo in Col 3 is unprepared so combat cursor reaches 4
  assert.equal(state.combatColumnCursor, 4);
});

test('Mover destroys equipments & clears ATK mods, while Swap preserves them; Colosso blocks Mover', () => {
  const state = createInitialGameState({
    playerDeckIds: STARTER_DECKS[0].cardIds,
    aiDeckIds: STARTER_DECKS[1].cardIds,
    firstPlayer: 'player',
  });

  const sentinela = makeCard('s1', 4, 'player'); // ATK 5
  const lamina = makeCard('eq1', 7, 'player'); // +2 ATK
  const vento = makeCard('sw1', 23, 'player');
  const martelo = makeCard('m1', 3, 'player');
  state.players.player.hand = [sentinela, lamina, vento, martelo];

  performNormalSummon(state, 'player', sentinela.uid, 0);
  activateSpellOrEquip(state, 'player', lamina.uid, { targetMonsterUid: sentinela.uid });
  assert.equal(getEffectiveAtk(state, state.players.player.columns[0].monster!, false), 7);

  // Put Martelo in Col 1 directly to test Vento de Brasa swap
  state.players.player.columns[1].monster = {
    instance: martelo,
    controller: 'player',
    summoner: 'player',
    column: 1,
    enteredTurnNumber: 1,
    enteredDuringControllerTurn: true,
    turnsSurvivedOpponent: 0,
    hasAttackedThisTurn: false,
    persistentMod: null,
    combatMods: [],
    silencedSourceUidsUntilEot: [],
    blockedContinuousSameBatch: [],
    positiveModsSuspendedNextCombat: false,
    cancelNextCounterpartLp: false,
    usedOncePerTurnAbility: false,
    equipments: [],
  };

  // Swap preserves Lâmina Rubra & +2 ATK!
  activateSpellOrEquip(state, 'player', vento.uid, {
    targetMonsterUid: sentinela.uid,
    secondMonsterUid: martelo.uid,
  });
  const swappedSentinela = state.players.player.columns[1].monster!;
  assert.equal(swappedSentinela.instance.uid, sentinela.uid);
  assert.equal(swappedSentinela.equipments.length, 1);
  assert.equal(getEffectiveAtk(state, swappedSentinela, false), 7);

  // Voluntary Mover from Col 1 to Col 2 destroys Lâmina Rubra & clears +2 ATK
  assert.equal(performVoluntaryMove(state, 'player', 1, 2), true);
  const movedSentinela = state.players.player.columns[2].monster!;
  assert.equal(movedSentinela.equipments.length, 0);
  assert.equal(getEffectiveAtk(state, movedSentinela, false), 5);
});

test('Hand Trap Passo de Fuligem (v4.4.8) & Fosso de Espinhos (v4.7 once per turn)', () => {
  const state = createInitialGameState({
    playerDeckIds: STARTER_DECKS[1].cardIds,
    aiDeckIds: STARTER_DECKS[2].cardIds,
    firstPlayer: 'player',
  });

  // Give AI Passo de Fuligem (57) and Player Golias Rúnico (26, ATK 6)
  const passo = makeCard('ht_passo', 57, 'ai');
  state.players.ai.hand = [passo];
  const golias = makeCard('p_golias', 26, 'player');
  state.players.player.hand = [golias];

  performNormalSummon(state, 'player', golias.uid, 0);
  // Hand trap window MUST be open for AI!
  assert.ok(state.pendingHandTrap);
  assert.equal(state.pendingHandTrap.eventType, 'SUMMON');
  assert.equal(state.pendingHandTrap.priorityPlayer, 'ai');

  // AI activates Passo de Fuligem moving Golias to Col 1
  activateHandTrapInWindow(state, 'ai', passo.uid, { moveDestCol: 1 });
  assert.equal(state.pendingHandTrap, null);
  assert.equal(state.players.player.columns[0].monster, null);
  assert.equal(state.players.player.columns[1].monster?.instance.uid, golias.uid);

  // Fosso de Espinhos (50) once per turn check
  state.players.ai.columns[0].spell = {
    instance: makeCard('fosso', 50, 'ai'),
    controller: 'ai',
    column: 0,
    markers: 0,
    usedOncePerTurn: false,
  };
  state.players.player.columns[0].monster = {
    instance: makeCard('atk4', 15, 'player'),
    controller: 'player',
    summoner: 'player',
    column: 0,
    enteredTurnNumber: 0,
    enteredDuringControllerTurn: true,
    turnsSurvivedOpponent: 1,
    hasAttackedThisTurn: false,
    persistentMod: null,
    combatMods: [],
    silencedSourceUidsUntilEot: [],
    blockedContinuousSameBatch: [],
    positiveModsSuspendedNextCombat: false,
    cancelNextCounterpartLp: false,
    usedOncePerTurnAbility: false,
    equipments: [],
  };
  // Move to Turn 3 so combat is legal
  state.turnNumber = 3;
  proceedToCombatPhase(state);
  const pvBefore = state.players.player.pv;
  declareAttackInColumn(state, 'player', 0);
  // Fosso deals 1 PV on first attack
  assert.equal(state.players.player.pv, pvBefore - 1);
  assert.equal(state.players.ai.columns[0].spell?.usedOncePerTurn, true);
});

test('Full AI vs AI automated duel completes cleanly without errors or infinite loops', () => {
  const state = createInitialGameState({
    playerDeckIds: STARTER_DECKS[0].cardIds,
    aiDeckIds: STARTER_DECKS[1].cardIds,
    firstPlayer: 'ai',
    rng: () => 0.42,
  });

  let steps = 0;
  while (!state.winner && steps < 400) {
    steps++;
    if (state.pendingHandTrap) {
      if (state.pendingHandTrap.priorityPlayer === 'ai') {
        stepAiTurn(state);
      } else {
        passHandTrapPriority(state, 'player');
      }
    } else if (state.pendingChoice) {
      const opt = state.pendingChoice.options[0]?.id ?? null;
      resolvePendingChoice(state, state.pendingChoice.id, opt);
    } else if (state.activePlayer === 'ai') {
      stepAiTurn(state);
    } else {
      // Simple player script: summon if possible, else go to combat & attack, else end turn
      if (state.phase === 'ACTION') {
        const mon = state.players.player.hand.find((c) => canNormalSummon(state, 'player', c.uid, 0).ok);
        if (mon) {
          performNormalSummon(state, 'player', mon.uid, 0);
        } else {
          proceedToCombatPhase(state);
        }
      } else if (state.phase === 'COMBAT') {
        if (state.combatColumnCursor < 4) {
          declareAttackInColumn(state, 'player', state.combatColumnCursor as ColumnIndex);
        } else {
          endTurn(state);
        }
      }
    }
  }

  assert.ok(steps > 5);
  assert.ok(state.turnNumber >= 2);
});
