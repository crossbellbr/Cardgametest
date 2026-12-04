import { getCardDef } from './cards';
import {
  AttachedEquipment,
  CardDef,
  CardInstance,
  ColumnIndex,
  GameState,
  GameVisualEvent,
  HandTrapChainEntry,
  HandTrapEventType,
  MonsterOnBoard,
  PendingChoice,
  PendingHandTrapWindow,
  PermanentSpellOnBoard,
  PersistentModifier,
  PlayerId,
  PlayerState,
} from './types';

export function opponentOf(p: PlayerId): PlayerId {
  return p === 'player' ? 'ai' : 'player';
}

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function shuffleArray<T>(arr: T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function addLog(
  state: GameState,
  text: string,
  tone: 'neutral' | 'damage' | 'heal' | 'buff' | 'alert' = 'neutral'
) {
  state.logs.push({
    id: state.nextEventId++,
    turn: state.turnNumber,
    phase: state.phase,
    text,
    tone,
  });
  if (state.logs.length > 120) {
    state.logs.shift();
  }
}

function emitVisual(
  state: GameState,
  ev: Omit<GameVisualEvent, 'id'>
) {
  state.visualEvents.push({
    id: state.nextEventId++,
    ...ev,
  });
}

function createDeckInstances(
  state: GameState,
  cardIds: number[],
  owner: PlayerId,
  rng: () => number
): CardInstance[] {
  const instances: CardInstance[] = cardIds.map((defId) => ({
    uid: `${owner}_${state.nextUidCounter++}`,
    defId,
    owner,
  }));
  return shuffleArray(instances, rng);
}

function emptyColumns(): PlayerState['columns'] {
  return [
    { monster: null, spell: null },
    { monster: null, spell: null },
    { monster: null, spell: null },
    { monster: null, spell: null },
  ];
}

export function createInitialGameState(params: {
  playerDeckIds: number[];
  aiDeckIds: number[];
  firstPlayer?: PlayerId;
  rng?: () => number;
  playerName?: string;
  aiName?: string;
}): GameState {
  const rng = params.rng ?? Math.random;
  const firstPlayer: PlayerId =
    params.firstPlayer ?? (rng() < 0.5 ? 'player' : 'ai');

  const state: GameState = {
    turnNumber: 1,
    firstPlayer,
    activePlayer: firstPlayer,
    phase: 'DRAW',
    combatColumnCursor: 0,
    players: {
      player: {
        id: 'player',
        name: params.playerName ?? 'Você',
        pv: 20,
        deck: [],
        hand: [],
        discard: [],
        columns: emptyColumns(),
        personalTurnCount: 0,
        normalSummonsUsedThisTurn: 0,
        normalSummonsAllowedThisTurn: 1,
        bonusActionUsedThisTurn: false,
        movedThisTurn: false,
      },
      ai: {
        id: 'ai',
        name: params.aiName ?? 'Autômato Tático',
        pv: 20,
        deck: [],
        hand: [],
        discard: [],
        columns: emptyColumns(),
        personalTurnCount: 0,
        normalSummonsUsedThisTurn: 0,
        normalSummonsAllowedThisTurn: 1,
        bonusActionUsedThisTurn: false,
        movedThisTurn: false,
      },
    },
    pendingHandTrap: null,
    pendingChoice: null,
    actionQueue: [],
    winner: null,
    endReason: null,
    logs: [],
    visualEvents: [],
    nextUidCounter: 1,
    nextEventId: 1,
  };

  state.players.player.deck = createDeckInstances(state, params.playerDeckIds, 'player', rng);
  state.players.ai.deck = createDeckInstances(state, params.aiDeckIds, 'ai', rng);

  // Opening hand: 7 cards each (no mulligan)
  for (let i = 0; i < 7; i++) {
    const pCard = state.players.player.deck.pop();
    if (pCard) state.players.player.hand.push(pCard);
    const aCard = state.players.ai.deck.pop();
    if (aCard) state.players.ai.hand.push(aCard);
  }

  addLog(
    state,
    `Sorteio de iniciativa: ${state.players[firstPlayer].name} começa a partida.`,
    'alert'
  );

  // Begin Turn 1 for firstPlayer (Draw -> Maintenance -> Action)
  beginTurn(state);
  return state;
}

// ============================================================================
// QUERIES & CALCULATIONS
// ============================================================================

export function getAdjacentColumns(col: ColumnIndex): ColumnIndex[] {
  const res: ColumnIndex[] = [];
  if (col > 0) res.push((col - 1) as ColumnIndex);
  if (col < 3) res.push((col + 1) as ColumnIndex);
  return res;
}

export function getAllMonsters(state: GameState, side?: PlayerId): MonsterOnBoard[] {
  const list: MonsterOnBoard[] = [];
  const sides: PlayerId[] = side ? [side] : ['player', 'ai'];
  for (const s of sides) {
    for (let c = 0; c < 4; c++) {
      const m = state.players[s].columns[c].monster;
      if (m) list.push(m);
    }
  }
  return list;
}

export function findMonsterByUid(
  state: GameState,
  uid: string
): { monster: MonsterOnBoard; controller: PlayerId; column: ColumnIndex } | null {
  for (const side of ['player', 'ai'] as PlayerId[]) {
    for (let c = 0; c < 4; c++) {
      const m = state.players[side].columns[c].monster;
      if (m && m.instance.uid === uid) {
        return { monster: m, controller: side, column: c as ColumnIndex };
      }
    }
  }
  return null;
}

export function controlsPermanentSpellInField(state: GameState, side: PlayerId): boolean {
  for (let c = 0; c < 4; c++) {
    const col = state.players[side].columns[c];
    if (col.spell) return true;
    if (col.monster && col.monster.equipments.length > 0) return true;
  }
  return false;
}

export function columnHasFriendlyPermanentSpell(
  state: GameState,
  side: PlayerId,
  col: ColumnIndex
): boolean {
  const column = state.players[side].columns[col];
  if (column.spell) return true;
  if (column.monster && column.monster.equipments.length > 0) return true;
  return false;
}

export function hasBasaltBulwarkProtection(
  state: GameState,
  monster: MonsterOnBoard
): boolean {
  const def = getCardDef(monster.instance.defId);
  if ((def.baseAtk ?? 0) < 7) return false;
  return getAllMonsters(state, monster.controller).some(
    (m) => m.instance.defId === 30 // Baluarte de Basalto
  );
}

export function isProtectedFromOpponentMover(
  state: GameState,
  monster: MonsterOnBoard
): boolean {
  // 04. Sentinela de Aço: while friendly Magia Permanente in same column
  if (
    monster.instance.defId === 4 &&
    columnHasFriendlyPermanentSpell(state, monster.controller, monster.column)
  ) {
    return true;
  }
  // 28. Guardião do Monólito: adjacent allied monsters cannot be targeted by opponent Mover effects
  const adj = getAdjacentColumns(monster.column);
  for (const a of adj) {
    const neighbor = state.players[monster.controller].columns[a].monster;
    if (neighbor && neighbor.instance.defId === 28) {
      return true;
    }
  }
  return false;
}

export function canControllerUseMover(state: GameState, controller: PlayerId): boolean {
  // 01. Colosso da Bigorna: controller cannot perform voluntary Mover or control Mover effects on allied monsters
  return !getAllMonsters(state, controller).some((m) => m.instance.defId === 1);
}

export function getEffectiveAtk(
  state: GameState,
  monster: MonsterOnBoard,
  includeCombatMods: boolean = true
): number {
  const def = getCardDef(monster.instance.defId);
  let total = def.baseAtk ?? 0;

  if (monster.persistentMod) {
    const val = monster.persistentMod.value;
    if (includeCombatMods && monster.positiveModsSuspendedNextCombat && val > 0) {
      // Fratura Tectônica (36): suspends positive modifiers during next combat
    } else {
      total += val;
    }
  }

  if (includeCombatMods) {
    for (const cm of monster.combatMods) {
      if (monster.positiveModsSuspendedNextCombat && cm.value > 0) {
        continue;
      }
      total += cm.value;
    }
  }

  return Math.max(0, total);
}

export function isPreparedForCombatOrSacrifice(monster: MonsterOnBoard): boolean {
  return monster.turnsSurvivedOpponent >= 1;
}

export function recalculateBoard(state: GameState): void {
  // Count empty monster zones across both fields for Espectro da Brasa (13)
  let totalEmptyMonsterZones = 0;
  for (const s of ['player', 'ai'] as PlayerId[]) {
    for (let c = 0; c < 4; c++) {
      if (!state.players[s].columns[c].monster) {
        totalEmptyMonsterZones++;
      }
    }
  }

  for (const s of ['player', 'ai'] as PlayerId[]) {
    const hasAnyPerm = controlsPermanentSpellInField(state, s);
    for (let c = 0; c < 4; c++) {
      const m = state.players[s].columns[c].monster;
      if (!m) continue;

      // 13. Espectro da Brasa: +1 ATK per 2 empty monster zones on both fields, max +2
      if (m.instance.defId === 13) {
        const expected = Math.min(2, Math.floor(totalEmptyMonsterZones / 2));
        const silenced =
          m.silencedSourceUidsUntilEot.includes(m.instance.uid) ||
          m.blockedContinuousSameBatch.includes(m.instance.uid);

        if (m.persistentMod && m.persistentMod.sourceUid === m.instance.uid) {
          if (expected <= 0 || silenced) {
            m.persistentMod = null;
          } else {
            m.persistentMod.value = expected;
          }
        } else if (!m.persistentMod && expected > 0 && !silenced) {
          m.persistentMod = {
            id: `cont_${m.instance.uid}`,
            sourceUid: m.instance.uid,
            sourceDefId: 13,
            sourceName: 'Espectro da Brasa',
            value: expected,
            expiresAtEndOfTurn: false,
            isContinuous: true,
          };
        }
      }

      // 18. Vigia das Cinzas: +1 ATK while controller controls no Magia Permanente
      if (m.instance.defId === 18) {
        const expected = hasAnyPerm ? 0 : 1;
        const silenced =
          m.silencedSourceUidsUntilEot.includes(m.instance.uid) ||
          m.blockedContinuousSameBatch.includes(m.instance.uid);

        if (m.persistentMod && m.persistentMod.sourceUid === m.instance.uid) {
          if (expected <= 0 || silenced) {
            m.persistentMod = null;
          } else {
            m.persistentMod.value = expected;
          }
        } else if (!m.persistentMod && expected > 0 && !silenced) {
          m.persistentMod = {
            id: `cont_${m.instance.uid}`,
            sourceUid: m.instance.uid,
            sourceDefId: 18,
            sourceName: 'Vigia das Cinzas',
            value: expected,
            expiresAtEndOfTurn: false,
            isContinuous: true,
          };
        }
      }
    }
  }
}

export function checkEndConditions(state: GameState): boolean {
  if (state.winner) return true;
  const pPv = state.players.player.pv;
  const aPv = state.players.ai.pv;

  if (pPv <= 0 && aPv <= 0) {
    state.winner = 'DRAW';
    state.endReason = 'Ambos os jogadores chegaram a 0 PV ou menos no mesmo lote de resolução.';
    addLog(state, 'Empate simultâneo! Ambos os jogadores atingiram 0 PV ou menos.', 'alert');
    return true;
  }
  if (pPv <= 0) {
    state.winner = 'ai';
    state.endReason = 'Seus PV chegaram a 0 ou menos.';
    addLog(state, 'Derrota: seus PV chegaram a 0 ou menos.', 'damage');
    return true;
  }
  if (aPv <= 0) {
    state.winner = 'player';
    state.endReason = 'Os PV do oponente chegaram a 0 ou menos.';
    addLog(state, 'Vitória! Os PV do oponente chegaram a 0 ou menos.', 'heal');
    return true;
  }
  return false;
}

// ============================================================================
// LOW-LEVEL PRIMITIVES (PV, DRAW, DESTROY, SACRIFICE, MOVER, SWAP, MODS)
// ============================================================================

export function applyPvLoss(
  state: GameState,
  target: PlayerId,
  amount: number,
  reason?: string
): void {
  if (amount <= 0) return;
  state.players[target].pv -= amount;
  emitVisual(state, {
    type: 'DAMAGE_PV',
    player: target,
    amount,
    label: `-${amount} PV`,
  });
  addLog(
    state,
    `${state.players[target].name} perde ${amount} PV${reason ? ` (${reason})` : ''}.`,
    'damage'
  );
}

export function applyPvGain(
  state: GameState,
  target: PlayerId,
  amount: number,
  reason?: string
): void {
  if (amount <= 0) return;
  const before = state.players[target].pv;
  const after = Math.min(20, before + amount);
  const actual = after - before;
  state.players[target].pv = after;
  if (actual > 0) {
    emitVisual(state, {
      type: 'HEAL_PV',
      player: target,
      amount: actual,
      label: `+${actual} PV`,
    });
  }
  addLog(
    state,
    `${state.players[target].name} ganha ${actual} PV${reason ? ` (${reason})` : ''} (total: ${after}/20).`,
    'heal'
  );
}

export function drawOneCard(
  state: GameState,
  player: PlayerId,
  reason?: string
): CardInstance | null {
  if (state.winner) return null;
  const pState = state.players[player];
  if (pState.deck.length === 0) {
    // Section 10: attempting to draw with empty deck causes immediate defeat
    state.winner = opponentOf(player);
    state.endReason = `${pState.name} tentou comprar uma carta sem cartas disponíveis no deck.`;
    addLog(
      state,
      `${pState.name} tentou comprar com deck vazio e perdeu imediatamente!`,
      'alert'
    );
    return null;
  }
  const card = pState.deck.pop()!;
  pState.hand.push(card);
  emitVisual(state, {
    type: 'DRAW',
    player,
    cardDefId: card.defId,
  });
  addLog(
    state,
    `${pState.name} compra 1 carta${reason ? ` (${reason})` : ''}.`,
    'neutral'
  );
  return card;
}

export function drawMultipleCards(
  state: GameState,
  player: PlayerId,
  count: number,
  reason?: string
): void {
  for (let i = 0; i < count; i++) {
    if (state.winner) return;
    drawOneCard(state, player, reason);
  }
}

export function sendEquipmentToDiscard(
  state: GameState,
  equip: AttachedEquipment
): void {
  const owner = equip.instance.owner;
  state.players[owner].discard.push(equip.instance);
}

export function destroySpellInZone(
  state: GameState,
  side: PlayerId,
  col: ColumnIndex,
  reason?: string
): boolean {
  const spell = state.players[side].columns[col].spell;
  if (!spell) return false;
  state.players[side].columns[col].spell = null;
  state.players[spell.instance.owner].discard.push(spell.instance);
  emitVisual(state, {
    type: 'DESTROY',
    player: side,
    column: col,
    cardDefId: spell.instance.defId,
  });
  addLog(
    state,
    `${getCardDef(spell.instance.defId).name} na Coluna ${col + 1} de ${state.players[side].name} foi destruída${reason ? ` (${reason})` : ''}.`,
    'neutral'
  );
  recalculateBoard(state);
  return true;
}

export function destroyMonster(
  state: GameState,
  side: PlayerId,
  col: ColumnIndex,
  reason?: string
): MonsterOnBoard | null {
  const monster = state.players[side].columns[col].monster;
  if (!monster) return null;

  state.players[side].columns[col].monster = null;
  // Send attached equipments to owner discard
  for (const eq of monster.equipments) {
    sendEquipmentToDiscard(state, eq);
  }
  state.players[monster.instance.owner].discard.push(monster.instance);

  emitVisual(state, {
    type: 'DESTROY',
    player: side,
    column: col,
    cardDefId: monster.instance.defId,
    label: 'DESTRUÍDO',
  });
  addLog(
    state,
    `${getCardDef(monster.instance.defId).name} (Col. ${col + 1} de ${state.players[side].name}) foi destruído${reason ? ` (${reason})` : ''}.`,
    'damage'
  );

  // Trigger 22. Pira de Cinzas on BOTH fields for monster destruction
  triggerPiraDeCinzasOnMonsterDestroy(state);

  recalculateBoard(state);
  return monster;
}

function triggerPiraDeCinzasOnMonsterDestroy(state: GameState): void {
  // Priority: active player first, then opponent; Col 1..4
  const order: PlayerId[] = [state.activePlayer, opponentOf(state.activePlayer)];
  for (const s of order) {
    for (let c = 0; c < 4; c++) {
      const sp = state.players[s].columns[c].spell;
      if (sp && sp.instance.defId === 22) {
        if (sp.markers < 3) {
          sp.markers += 1;
          addLog(
            state,
            `Pira de Cinzas (${state.players[s].name}, Col. ${c + 1}) ganha 1 marcador (${sp.markers}/3).`,
            'buff'
          );
          if (sp.markers >= 3) {
            state.players[s].columns[c].spell = null;
            state.players[sp.instance.owner].discard.push(sp.instance);
            addLog(
              state,
              `Pira de Cinzas atingiu 3 marcadores e é enviada ao descarte!`,
              'alert'
            );
            applyPvLoss(state, opponentOf(s), 2, 'Pira de Cinzas');
          }
        }
      }
    }
  }
}

export function sacrificeMonster(
  state: GameState,
  side: PlayerId,
  col: ColumnIndex,
  isVoluntaryDraw: boolean
): boolean {
  const monster = state.players[side].columns[col].monster;
  if (!monster) return false;

  const controllerBefore = monster.controller;
  state.players[side].columns[col].monster = null;
  for (const eq of monster.equipments) {
    sendEquipmentToDiscard(state, eq);
  }
  state.players[monster.instance.owner].discard.push(monster.instance);

  emitVisual(state, {
    type: 'SACRIFICE',
    player: side,
    column: col,
    cardDefId: monster.instance.defId,
    label: 'SACRIFICADO',
  });
  addLog(
    state,
    `${getCardDef(monster.instance.defId).name} foi sacrificado por ${state.players[controllerBefore].name}.`,
    'neutral'
  );

  // If voluntary sacrifice for draw: draw 1 normal card first
  if (isVoluntaryDraw) {
    drawOneCard(state, controllerBefore, 'Sacrifício voluntário');
  }

  // 37. Corvo Carniceiro: draws 1 additional card whenever sacrificed by any method
  if (monster.instance.defId === 37 && !state.winner) {
    drawOneCard(state, controllerBefore, 'Corvo Carniceiro');
  }

  // 05. Aprendiz da Bigorna: when sacrificed for voluntary draw, controller MAY deal 1 direct PV damage
  if (monster.instance.defId === 5 && isVoluntaryDraw && !state.winner) {
    if (controllerBefore === 'ai') {
      applyPvLoss(state, 'player', 1, 'Aprendiz da Bigorna');
    } else {
      state.pendingChoice = {
        id: `choice_${state.nextEventId++}`,
        chooser: 'player',
        kind: 'APPRENTICE_SACRIFICE_BURN',
        title: 'Aprendiz da Bigorna',
        description:
          'Aprendiz da Bigorna foi sacrificado na compra voluntária. Deseja causar 1 PV de dano direto ao oponente?',
        optional: true,
        sourceUid: monster.instance.uid,
        sourceDefId: 5,
        options: [
          {
            id: 'burn',
            label: 'Causar 1 PV de dano',
            sublabel: 'Aplica 1 de dano direto ao oponente',
          },
        ],
      };
    }
  }

  recalculateBoard(state);
  return true;
}

export function executeMoverInternal(
  state: GameState,
  side: PlayerId,
  fromCol: ColumnIndex,
  toCol: ColumnIndex,
  moverController: PlayerId,
  resetPrepForPassoDeFuligem: boolean = false
): boolean {
  if (fromCol === toCol) return false;
  const monster = state.players[side].columns[fromCol].monster;
  if (!monster) return false;
  if (state.players[side].columns[toCol].monster !== null) return false;

  // Move monster
  state.players[side].columns[fromCol].monster = null;
  monster.column = toCol;
  state.players[side].columns[toCol].monster = monster;
  state.players[moverController].movedThisTurn = true;

  // Mover destroys all attached equipments and removes all persistent ATK modifiers
  const eqCount = monster.equipments.length;
  for (const eq of monster.equipments) {
    sendEquipmentToDiscard(state, eq);
  }
  monster.equipments = [];
  monster.persistentMod = null;
  monster.combatMods = [];
  monster.positiveModsSuspendedNextCombat = false;

  if (resetPrepForPassoDeFuligem) {
    monster.turnsSurvivedOpponent = 0;
    monster.enteredTurnNumber = state.turnNumber;
    monster.enteredDuringControllerTurn = state.activePlayer === monster.controller;
  }

  emitVisual(state, {
    type: 'MOVER',
    player: side,
    fromColumn: fromCol,
    toColumn: toCol,
    cardDefId: monster.instance.defId,
  });
  addLog(
    state,
    `${getCardDef(monster.instance.defId).name} sofreu Mover da Coluna ${fromCol + 1} para a Coluna ${toCol + 1}${eqCount > 0 ? ` (${eqCount} equip. destruído(s))` : ''}.`,
    'neutral'
  );

  // Check 49. Terreno Instável at destination column (either side in that column index)
  checkTerrenoInstavelOnColumnEntry(state, side, toCol, true);

  recalculateBoard(state);
  return true;
}

export function executeSwapInternal(
  state: GameState,
  side: PlayerId,
  colA: ColumnIndex,
  colB: ColumnIndex
): boolean {
  if (colA === colB) return false;
  const mA = state.players[side].columns[colA].monster;
  const mB = state.players[side].columns[colB].monster;
  if (!mA || !mB) return false;

  state.players[side].columns[colA].monster = mB;
  state.players[side].columns[colB].monster = mA;
  mA.column = colB;
  mB.column = colA;

  emitVisual(state, {
    type: 'SWAP',
    player: side,
    fromColumn: colA,
    toColumn: colB,
  });
  addLog(
    state,
    `Troca de Posição (${state.players[side].name}): ${getCardDef(mA.instance.defId).name} (Col. ${colA + 1}) ↔ ${getCardDef(mB.instance.defId).name} (Col. ${colB + 1}). Equipamentos e modificadores preservados.`,
    'buff'
  );

  recalculateBoard(state);
  return true;
}

export function applyPersistentModifier(
  state: GameState,
  monster: MonsterOnBoard,
  mod: Omit<PersistentModifier, 'id'>,
  sourceController: PlayerId
): boolean {
  // Check 30. Baluarte de Basalto if negative modifier from opponent
  if (
    mod.value < 0 &&
    sourceController !== monster.controller &&
    hasBasaltBulwarkProtection(state, monster)
  ) {
    addLog(
      state,
      `Baluarte de Basalto impede redução de ATK em ${getCardDef(monster.instance.defId).name}!`,
      'buff'
    );
    return false;
  }

  // Check silenced source until EOT (Falha de Têmpera)
  if (monster.silencedSourceUidsUntilEot.includes(mod.sourceUid)) {
    return false;
  }

  // Single Persistent Modifier Rule (9.2)
  if (monster.persistentMod !== null) {
    addLog(
      state,
      `${getCardDef(monster.instance.defId).name} já possui modificador persistente único; novo modificador de ${mod.sourceName} ignorado.`,
      'neutral'
    );
    return false;
  }

  monster.persistentMod = {
    id: `mod_${state.nextEventId++}`,
    ...mod,
  };

  emitVisual(state, {
    type: mod.value >= 0 ? 'BUFF' : 'DEBUFF',
    player: monster.controller,
    column: monster.column,
    amount: mod.value,
    label: `${mod.value >= 0 ? '+' : ''}${mod.value} ATK`,
  });
  addLog(
    state,
    `${getCardDef(monster.instance.defId).name} recebe ${mod.value >= 0 ? '+' : ''}${mod.value} ATK (${mod.sourceName}).`,
    mod.value >= 0 ? 'buff' : 'damage'
  );
  return true;
}

function checkTerrenoInstavelOnColumnEntry(
  state: GameState,
  monsterSide: PlayerId,
  col: ColumnIndex,
  isMover: boolean
): void {
  const monster = state.players[monsterSide].columns[col].monster;
  if (!monster) return;

  // Check Terreno Instável (49) in the same column index on either side
  for (const spellSide of ['player', 'ai'] as PlayerId[]) {
    const sp = state.players[spellSide].columns[col].spell;
    if (sp && sp.instance.defId === 49) {
      applyPersistentModifier(
        state,
        monster,
        {
          sourceUid: sp.instance.uid,
          sourceDefId: 49,
          sourceName: 'Terreno Instável',
          value: -1,
          expiresAtEndOfTurn: true,
          isContinuous: false,
        },
        spellSide
      );
      if (isMover) break;
    }
  }
}

function checkFornalhaDaLinhaOnSummon(
  state: GameState,
  monsterSide: PlayerId,
  col: ColumnIndex
): void {
  const monster = state.players[monsterSide].columns[col].monster;
  const sp = state.players[monsterSide].columns[col].spell;
  if (monster && sp && sp.instance.defId === 9) {
    applyPersistentModifier(
      state,
      monster,
      {
        sourceUid: sp.instance.uid,
        sourceDefId: 9,
        sourceName: 'Fornalha da Linha',
        value: 1,
        expiresAtEndOfTurn: true,
        isContinuous: false,
      },
      monsterSide
    );
  }
}

// ============================================================================
// HAND TRAP VALIDATION & RESPONSE WINDOWS (Section 8.2 & Cards 55–62)
// ============================================================================

export function getPlayableHandTraps(
  state: GameState,
  player: PlayerId,
  window: PendingHandTrapWindow
): CardInstance[] {
  const pState = state.players[player];
  const used = window.usedNamesThisEvent[player];
  const valid: CardInstance[] = [];

  for (const card of pState.hand) {
    const def = getCardDef(card.defId);
    if (def.kind !== 'HAND_TRAP') continue;
    if (used.includes(card.defId)) continue; // 1 copy per name per event

    if (isHandTrapLegalForWindow(state, player, card.defId, window)) {
      valid.push(card);
    }
  }
  return valid;
}

export function isHandTrapLegalForWindow(
  state: GameState,
  player: PlayerId,
  defId: number,
  window: PendingHandTrapWindow
): boolean {
  switch (defId) {
    case 55: {
      // Rebitagem de Emergência: opponent effect tries to Mover an allied monster
      if (window.eventType !== 'APPLY_EFFECT_MOVER') return false;
      if (window.moverSourceController === player) return false;
      if (!window.subjectMonsterUid) return false;
      const found = findMonsterByUid(state, window.subjectMonsterUid);
      return !!found && found.controller === player;
    }
    case 56: {
      // Contrapeso da Forja: opponent declares attack against allied monster with >= 1 attached equipment
      if (window.eventType !== 'ATTACK_DECLARE') return false;
      if (window.initiator === player) return false;
      if (window.isDirectAttack || !window.defenderUid) return false;
      const found = findMonsterByUid(state, window.defenderUid);
      return !!found && found.controller === player && found.monster.equipments.length >= 1;
    }
    case 57: {
      // Passo de Fuligem: opponent initiates summon of monster with base ATK >= 6 & empty adjacent space exists
      if (window.eventType !== 'SUMMON') return false;
      if (window.initiator === player) return false;
      if (!window.subjectMonsterUid) return false;
      const found = findMonsterByUid(state, window.subjectMonsterUid);
      if (!found || found.controller === player) return false;
      const def = getCardDef(found.monster.instance.defId);
      if ((def.baseAtk ?? 0) < 6) return false;
      const adj = getAdjacentColumns(found.column);
      return adj.some((c) => state.players[found.controller].columns[c].monster === null);
    }
    case 58: {
      // Véu de Cinzas: opponent monster with current ATK >= 6 declares attack against your monster in that column
      if (window.eventType !== 'ATTACK_DECLARE') return false;
      if (window.initiator === player) return false;
      if (window.isDirectAttack || !window.attackerUid || !window.defenderUid) return false;
      const atkFound = findMonsterByUid(state, window.attackerUid);
      const defFound = findMonsterByUid(state, window.defenderUid);
      if (!atkFound || !defFound || defFound.controller !== player) return false;
      return getEffectiveAtk(state, atkFound.monster, true) >= 6;
    }
    case 59: {
      // Lastro de Basalto: opponent effect tries to apply negative ATK mod to allied monster with base ATK >= 7
      if (window.eventType !== 'APPLY_NEGATIVE_ATK_MOD') return false;
      if (window.initiator === player) return false;
      if (!window.subjectMonsterUid) return false;
      const found = findMonsterByUid(state, window.subjectMonsterUid);
      if (!found || found.controller !== player) return false;
      const def = getCardDef(found.monster.instance.defId);
      return (def.baseAtk ?? 0) >= 7;
    }
    case 60: {
      // Juramento do Monólito: opponent effect tries to Mover allied monster base ATK >= 7 & adjacent ally exists
      if (window.eventType !== 'APPLY_EFFECT_MOVER') return false;
      if (window.moverSourceController === player) return false;
      if (!window.subjectMonsterUid) return false;
      const found = findMonsterByUid(state, window.subjectMonsterUid);
      if (!found || found.controller !== player) return false;
      const def = getCardDef(found.monster.instance.defId);
      if ((def.baseAtk ?? 0) < 7) return false;
      const adj = getAdjacentColumns(found.column);
      return adj.some((c) => state.players[player].columns[c].monster !== null);
    }
    case 61: {
      // Instinto de Sobrevivência: opponent declares direct attack while you control NO monsters
      if (window.eventType !== 'ATTACK_DECLARE') return false;
      if (window.initiator === player) return false;
      if (!window.isDirectAttack) return false;
      return getAllMonsters(state, player).length === 0;
    }
    case 62: {
      // Esquiva Instintiva: opponent declares attack against your monster and another ally in adjacent column
      if (window.eventType !== 'ATTACK_DECLARE') return false;
      if (window.initiator === player) return false;
      if (window.isDirectAttack || !window.defenderUid) return false;
      const found = findMonsterByUid(state, window.defenderUid);
      if (!found || found.controller !== player) return false;
      const adj = getAdjacentColumns(found.column);
      return adj.some((c) => state.players[player].columns[c].monster !== null);
    }
    default:
      return false;
  }
}

export function openHandTrapWindowOrResume(
  state: GameState,
  window: PendingHandTrapWindow
): void {
  const nonInitiator = opponentOf(window.initiator);
  const nonInitCan = getPlayableHandTraps(state, nonInitiator, window).length > 0;
  const initCan = getPlayableHandTraps(state, window.initiator, window).length > 0;

  if (!nonInitCan && !initCan) {
    // Nobody has a legal Hand Trap -> resolve immediately without stalling!
    resumeAfterHandTrapWindow(state, window);
    return;
  }

  window.priorityPlayer = nonInitCan ? nonInitiator : window.initiator;
  window.consecutivePasses = nonInitCan ? 0 : 1;
  state.pendingHandTrap = window;
}

export function passHandTrapPriority(state: GameState, player: PlayerId): void {
  const win = state.pendingHandTrap;
  if (!win || win.priorityPlayer !== player) return;

  win.consecutivePasses += 1;
  if (win.consecutivePasses >= 2) {
    resolveHandTrapChainAndResume(state);
    return;
  }

  const nextPlayer = opponentOf(player);
  const nextHas = getPlayableHandTraps(state, nextPlayer, win).length > 0;
  if (!nextHas) {
    // Opponent has no playable Hand Trap -> auto-pass and resolve
    resolveHandTrapChainAndResume(state);
    return;
  }

  win.priorityPlayer = nextPlayer;
}

export function activateHandTrapInWindow(
  state: GameState,
  player: PlayerId,
  cardUid: string,
  extra?: { swapTargetUid?: string; moveDestCol?: ColumnIndex }
): boolean {
  const win = state.pendingHandTrap;
  if (!win || win.priorityPlayer !== player) return false;

  const pState = state.players[player];
  const idx = pState.hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return false;
  const card = pState.hand[idx];
  if (!isHandTrapLegalForWindow(state, player, card.defId, win)) return false;
  if (win.usedNamesThisEvent[player].includes(card.defId)) return false;

  // Remove from hand, put in owner's discard after resolution (track on chain first, discard on resolve)
  pState.hand.splice(idx, 1);
  win.usedNamesThisEvent[player].push(card.defId);

  const entry: HandTrapChainEntry = {
    cardUid: card.uid,
    defId: card.defId,
    activator: player,
    targetMonsterUid:
      card.defId === 58
        ? win.attackerUid
        : card.defId === 56 || card.defId === 62
          ? win.defenderUid
          : win.subjectMonsterUid,
    swapTargetUid: extra?.swapTargetUid,
    moveDestCol: extra?.moveDestCol,
  };
  win.chain.push(entry);
  win.consecutivePasses = 0;

  emitVisual(state, {
    type: 'HAND_TRAP',
    player,
    cardDefId: card.defId,
    label: getCardDef(card.defId).name,
  });
  addLog(
    state,
    `${pState.name} ativa Hand Trap: ${getCardDef(card.defId).name}!`,
    'alert'
  );

  // Move card to owner discard immediately or upon resolution? Section 8.2: goes to discard after resolving.
  // Let's discard it when resolving each chain item in LIFO order.
  const nextPlayer = opponentOf(player);
  const nextHas = getPlayableHandTraps(state, nextPlayer, win).length > 0;
  if (nextHas) {
    win.priorityPlayer = nextPlayer;
  } else {
    // Opponent cannot respond; check if activator has another different Hand Trap
    const selfHasMore = getPlayableHandTraps(state, player, win).length > 0;
    if (selfHasMore) {
      win.priorityPlayer = player;
      win.consecutivePasses = 1;
    } else {
      resolveHandTrapChainAndResume(state);
    }
  }
  return true;
}

function resolveHandTrapChainAndResume(state: GameState): void {
  const win = state.pendingHandTrap;
  if (!win) return;
  state.pendingHandTrap = null;

  let moverCancelled = false;
  let negativeModCancelled = false;
  let directDamageReduction = 0;

  // Resolve LIFO (last activated resolves first)
  for (let i = win.chain.length - 1; i >= 0; i--) {
    const entry = win.chain[i];
    // Send physical Hand Trap card to owner discard
    const owner = entry.activator;
    state.players[owner].discard.push({
      uid: entry.cardUid,
      defId: entry.defId,
      owner,
    });

    switch (entry.defId) {
      case 55: {
        // Rebitagem de Emergência
        if (!moverCancelled && win.subjectMonsterUid) {
          const found = findMonsterByUid(state, win.subjectMonsterUid);
          if (found && found.controller === entry.activator) {
            moverCancelled = true;
            addLog(
              state,
              `Rebitagem de Emergência cancela o Mover em ${getCardDef(found.monster.instance.defId).name}.`,
              'buff'
            );
          }
        }
        break;
      }
      case 56: {
        // Contrapeso da Forja
        if (win.attackCol !== undefined) {
          const defenderSide = opponentOf(win.initiator);
          const currentDef = state.players[defenderSide].columns[win.attackCol].monster;
          if (
            currentDef &&
            currentDef.controller === entry.activator &&
            currentDef.equipments.length >= 1
          ) {
            currentDef.combatMods.push({
              sourceName: 'Contrapeso da Forja',
              value: 2,
            });
            addLog(
              state,
              `Contrapeso da Forja concede +2 ATK de combate a ${getCardDef(currentDef.instance.defId).name}.`,
              'buff'
            );
          }
        }
        break;
      }
      case 57: {
        // Passo de Fuligem
        if (win.subjectMonsterUid) {
          const found = findMonsterByUid(state, win.subjectMonsterUid);
          if (found) {
            const adj = getAdjacentColumns(found.column).filter(
              (c) => state.players[found.controller].columns[c].monster === null
            );
            if (adj.length > 0) {
              const destCol =
                entry.moveDestCol !== undefined && adj.includes(entry.moveDestCol)
                  ? entry.moveDestCol
                  : adj[0];
              executeMoverInternal(
                state,
                found.controller,
                found.column,
                destCol,
                entry.activator,
                true // resets preparation per v4.4.8/v4.7!
              );
            }
          }
        }
        break;
      }
      case 58: {
        // Véu de Cinzas
        if (win.attackerUid && win.attackCol !== undefined) {
          const atkFound = findMonsterByUid(state, win.attackerUid);
          const defenderSide = opponentOf(win.initiator);
          const defCurrent = state.players[defenderSide].columns[win.attackCol].monster;
          if (
            atkFound &&
            defCurrent &&
            getEffectiveAtk(state, atkFound.monster, true) >= 6
          ) {
            atkFound.monster.combatMods.push({
              sourceName: 'Véu de Cinzas',
              value: -2,
            });
            addLog(
              state,
              `Véu de Cinzas reduz em 2 o ATK de combate de ${getCardDef(atkFound.monster.instance.defId).name}.`,
              'damage'
            );
          }
        }
        break;
      }
      case 59: {
        // Lastro de Basalto
        if (!negativeModCancelled && win.subjectMonsterUid) {
          const found = findMonsterByUid(state, win.subjectMonsterUid);
          if (
            found &&
            found.controller === entry.activator &&
            (getCardDef(found.monster.instance.defId).baseAtk ?? 0) >= 7
          ) {
            negativeModCancelled = true;
            addLog(
              state,
              `Lastro de Basalto cancela o modificador negativo em ${getCardDef(found.monster.instance.defId).name}.`,
              'buff'
            );
            applyPvGain(state, opponentOf(entry.activator), 2, 'Lastro de Basalto');
          }
        }
        break;
      }
      case 60: {
        // Juramento do Monólito
        if (!moverCancelled && win.subjectMonsterUid) {
          const found = findMonsterByUid(state, win.subjectMonsterUid);
          if (
            found &&
            found.controller === entry.activator &&
            (getCardDef(found.monster.instance.defId).baseAtk ?? 0) >= 7
          ) {
            const adj = getAdjacentColumns(found.column).filter(
              (c) => state.players[entry.activator].columns[c].monster !== null
            );
            if (adj.length > 0) {
              let partnerCol = adj[0];
              if (entry.swapTargetUid) {
                const partner = findMonsterByUid(state, entry.swapTargetUid);
                if (partner && adj.includes(partner.column)) {
                  partnerCol = partner.column;
                }
              }
              moverCancelled = true;
              executeSwapInternal(state, entry.activator, found.column, partnerCol);
            }
          }
        }
        break;
      }
      case 61: {
        // Instinto de Sobrevivência
        if (win.isDirectAttack && getAllMonsters(state, entry.activator).length === 0) {
          directDamageReduction += 3;
          addLog(
            state,
            `Instinto de Sobrevivência reduz em 3 o dano do ataque direto.`,
            'buff'
          );
        }
        break;
      }
      case 62: {
        // Esquiva Instintiva
        if (win.attackCol !== undefined && win.defenderUid) {
          const defFound = findMonsterByUid(state, win.defenderUid);
          if (
            defFound &&
            defFound.controller === entry.activator &&
            defFound.column === win.attackCol
          ) {
            const adj = getAdjacentColumns(defFound.column).filter(
              (c) => state.players[entry.activator].columns[c].monster !== null
            );
            if (adj.length > 0) {
              let partnerCol = adj[0];
              if (entry.swapTargetUid) {
                const partner = findMonsterByUid(state, entry.swapTargetUid);
                if (partner && adj.includes(partner.column)) {
                  partnerCol = partner.column;
                }
              }
              executeSwapInternal(state, entry.activator, defFound.column, partnerCol);
            }
          }
        }
        break;
      }
    }
  }

  win.resumePayload = {
    ...(win.resumePayload ?? {}),
    moverCancelled,
    negativeModCancelled,
    directDamageReduction,
  };

  resumeAfterHandTrapWindow(state, win);
}

function resumeAfterHandTrapWindow(
  state: GameState,
  win: PendingHandTrapWindow
): void {
  const payload = win.resumePayload ?? {};

  switch (win.resumeTag) {
    case 'POST_SUMMON_ENTRY': {
      const uid = win.subjectMonsterUid;
      if (uid) {
        const found = findMonsterByUid(state, uid);
        if (found) {
          resolveMonsterEntryEffects(state, found.monster);
        }
      }
      checkEndConditions(state);
      break;
    }
    case 'POST_MOVER_EFFECT': {
      if (!payload.moverCancelled && win.subjectMonsterUid && win.moverDestCol !== undefined) {
        const found = findMonsterByUid(state, win.subjectMonsterUid);
        if (found && state.players[found.controller].columns[win.moverDestCol].monster === null) {
          executeMoverInternal(
            state,
            found.controller,
            found.column,
            win.moverDestCol,
            win.moverSourceController ?? win.initiator,
            false
          );
        }
      }
      checkEndConditions(state);
      break;
    }
    case 'POST_NEGATIVE_MOD': {
      if (!payload.negativeModCancelled && win.subjectMonsterUid) {
        const found = findMonsterByUid(state, win.subjectMonsterUid);
        if (found) {
          applyPersistentModifier(
            state,
            found.monster,
            {
              sourceUid: win.negativeModSourceUid ?? 'spell',
              sourceDefId: win.negativeModSourceDefId ?? 0,
              sourceName: win.negativeModSourceName ?? 'Efeito',
              value: win.negativeModValue ?? -1,
              expiresAtEndOfTurn: win.negativeModExpiresEot ?? true,
              isContinuous: false,
            },
            win.initiator
          );
        }
      }
      checkEndConditions(state);
      break;
    }
    case 'POST_ATTACK_DECLARE': {
      const directReduction = (payload.directDamageReduction as number) ?? 0;
      if (win.attackerUid && win.attackCol !== undefined) {
        resolveCombatAfterResponses(state, win.attackerUid, win.attackCol, directReduction);
      }
      checkEndConditions(state);
      break;
    }
  }
}

// ============================================================================
// TURN LIFECYCLE
// ============================================================================

export function beginTurn(state: GameState): void {
  if (state.winner) return;

  const active = state.activePlayer;
  const pState = state.players[active];

  pState.personalTurnCount += 1;
  pState.normalSummonsUsedThisTurn = 0;
  // Rule R1 (v4.7): 2nd player gets 2 normal summons on personal turn 1 (2nd limited to base ATK <= 5)
  pState.normalSummonsAllowedThisTurn =
    active !== state.firstPlayer && pState.personalTurnCount === 1 ? 2 : 1;
  pState.bonusActionUsedThisTurn = false;
  pState.movedThisTurn = false;

  // Reset active player's once-per-turn counters & attack flags
  for (let c = 0; c < 4; c++) {
    const m = pState.columns[c].monster;
    if (m) {
      m.hasAttackedThisTurn = false;
      m.usedOncePerTurnAbility = false;
    }
    const sp = pState.columns[c].spell;
    if (sp) {
      sp.usedOncePerTurn = false;
    }
  }
  // Reset Fosso de Espinhos on opponent too since its text says "uma vez por turno"
  const opp = opponentOf(active);
  for (let c = 0; c < 4; c++) {
    const sp = state.players[opp].columns[c].spell;
    if (sp && sp.instance.defId === 50) {
      sp.usedOncePerTurn = false;
    }
  }

  state.phase = 'DRAW';
  addLog(
    state,
    `--- Turno ${state.turnNumber} (${pState.name}) ---`,
    'alert'
  );

  // Start of turn Draw (including Turn 1!)
  drawOneCard(state, active, 'Compra do turno');
  if (state.winner) return;

  // Maintenance Phase
  state.phase = 'MAINTENANCE';
  resolveMaintenanceTriggers(state);
  if (checkEndConditions(state)) return;

  // Enter Action Phase
  state.phase = 'ACTION';
  resolveStartOfActionTriggers(state);
  recalculateBoard(state);
  checkEndConditions(state);
}

function resolveMaintenanceTriggers(state: GameState): void {
  const active = state.activePlayer;
  // Titã de Obsidiana (25) and Devorador de Pedra (27) continuous PV gain to summoner's opponent
  // Check across BOTH fields because summoner might be active player even if monster switched sides
  const all = getAllMonsters(state);
  for (const m of all) {
    if ((m.instance.defId === 25 || m.instance.defId === 27) && m.summoner === active) {
      const opp = opponentOf(m.summoner);
      if (m.cancelNextCounterpartLp) {
        m.cancelNextCounterpartLp = false;
        addLog(
          state,
          `Oferenda de Rocha cancelou a contrapartida de PV de ${getCardDef(m.instance.defId).name}.`,
          'buff'
        );
      } else {
        applyPvGain(state, opp, 1, getCardDef(m.instance.defId).name);
      }
    }
  }
}

function resolveStartOfActionTriggers(state: GameState): void {
  const active = state.activePlayer;
  const opp = opponentOf(active);

  for (let c = 0; c < 4; c++) {
    const m = state.players[active].columns[c].monster;
    if (!m) continue;

    // 03. Martelo de Escória: +2 ATK until EOT if no persistent modifier
    if (m.instance.defId === 3) {
      applyPersistentModifier(
        state,
        m,
        {
          sourceUid: m.instance.uid,
          sourceDefId: 3,
          sourceName: 'Martelo de Escória',
          value: 2,
          expiresAtEndOfTurn: true,
          isContinuous: false,
        },
        active
      );
    }

    // 16. Piromante da Fenda: if opponent has >= 3 cards in hand, opponent loses 1 PV
    if (m.instance.defId === 16) {
      if (state.players[opp].hand.length >= 3) {
        applyPvLoss(state, opp, 1, 'Piromante da Fenda');
      }
    }
  }
}

export function proceedToCombatPhase(state: GameState): void {
  if (state.winner || state.phase !== 'ACTION') return;
  if (state.pendingChoice || state.pendingHandTrap) return;

  const active = state.activePlayer;
  const pState = state.players[active];

  // End of Action triggers: 44. Javali Escavador (if <= 2 cards in hand, draw 1)
  for (let c = 0; c < 4; c++) {
    const m = pState.columns[c].monster;
    if (m && m.instance.defId === 44 && pState.hand.length <= 2) {
      drawOneCard(state, active, 'Javali Escavador');
      if (state.winner) return;
    }
  }

  // First player cannot attack on Turn 1 (Section 3.2)
  if (active === state.firstPlayer && state.turnNumber === 1) {
    addLog(state, 'Primeiro jogador não realiza ataques no 1º turno. Indo para Fase Final.', 'neutral');
    endTurn(state);
    return;
  }

  state.phase = 'COMBAT';
  state.combatColumnCursor = 0;
  advanceCombatCursorToNextAttackable(state);
}

export function advanceCombatCursorToNextAttackable(state: GameState): void {
  if (state.phase !== 'COMBAT') return;
  const active = state.activePlayer;
  while (state.combatColumnCursor < 4) {
    const col = state.combatColumnCursor as ColumnIndex;
    const m = state.players[active].columns[col].monster;
    if (m && !m.hasAttackedThisTurn && isPreparedForCombatOrSacrifice(m)) {
      return;
    }
    state.combatColumnCursor = (state.combatColumnCursor + 1) as ColumnIndex | 4;
  }
}

export function endTurn(state: GameState): void {
  if (state.winner) return;
  if (state.pendingChoice || state.pendingHandTrap) return;

  state.phase = 'END';
  const endingPlayer = state.activePlayer;
  const opp = opponentOf(endingPlayer);

  // 14. Arauto da Cinza: at start of controller's End Phase, destroy 1 Magia Permanente controlled by controller
  const heralds = getAllMonsters(state, endingPlayer).filter((m) => m.instance.defId === 14);
  for (const herald of heralds) {
    if (controlsPermanentSpellInField(state, endingPlayer)) {
      if (endingPlayer === 'ai') {
        // AI destroys least valuable permanent spell or equipment
        let destroyed = false;
        for (let c = 0; c < 4; c++) {
          if (state.players.ai.columns[c].spell) {
            destroySpellInZone(state, 'ai', c as ColumnIndex, 'Arauto da Cinza');
            destroyed = true;
            break;
          }
        }
        if (!destroyed) {
          for (let c = 0; c < 4; c++) {
            const m = state.players.ai.columns[c].monster;
            if (m && m.equipments.length > 0) {
              const eq = m.equipments.pop()!;
              sendEquipmentToDiscard(state, eq);
              addLog(
                state,
                `Arauto da Cinza destruiu ${getCardDef(eq.instance.defId).name}.`,
                'neutral'
              );
              break;
            }
          }
        }
      } else {
        const opts: PendingChoice['options'] = [];
        for (let c = 0; c < 4; c++) {
          const sp = state.players.player.columns[c].spell;
          if (sp) {
            opts.push({
              id: `spell_${sp.instance.uid}`,
              label: `${getCardDef(sp.instance.defId).name} (Zona de Magia Col. ${c + 1})`,
              column: c as ColumnIndex,
              spellUid: sp.instance.uid,
            });
          }
          const mon = state.players.player.columns[c].monster;
          if (mon) {
            for (const eq of mon.equipments) {
              opts.push({
                id: `equip_${eq.instance.uid}`,
                label: `${getCardDef(eq.instance.defId).name} (Equipado em ${getCardDef(mon.instance.defId).name})`,
                column: c as ColumnIndex,
                spellUid: eq.instance.uid,
                monsterUid: mon.instance.uid,
              });
            }
          }
        }
        if (opts.length > 0) {
          state.pendingChoice = {
            id: `choice_${state.nextEventId++}`,
            chooser: 'player',
            kind: 'ASH_HERALD_DESTROY_SPELL',
            title: 'Contrapartida: Arauto da Cinza',
            description:
              'Escolha uma Magia Permanente ou equipamento que você controla para destruir.',
            optional: false,
            sourceUid: herald.instance.uid,
            sourceDefId: 14,
            options: opts,
          };
          return; // Finish endTurn after player chooses!
        }
      }
    }
  }

  finalizeEndTurn(state, endingPlayer, opp);
}

export function finalizeEndTurn(
  state: GameState,
  endingPlayer: PlayerId,
  nextPlayer: PlayerId
): void {
  // Expire "até o fim do turno" modifiers and suspensions across both fields
  for (const m of getAllMonsters(state)) {
    if (m.persistentMod && m.persistentMod.expiresAtEndOfTurn) {
      m.persistentMod = null;
    }
    m.combatMods = [];
    m.silencedSourceUidsUntilEot = [];
    m.blockedContinuousSameBatch = [];
    m.positiveModsSuspendedNextCombat = false;
  }

  // Update universal attack/sacrifice preparation for opponent's monsters that survived endingPlayer's full turn
  for (const m of getAllMonsters(state, nextPlayer)) {
    if (m.enteredTurnNumber < state.turnNumber) {
      m.turnsSurvivedOpponent += 1;
    }
  }

  recalculateBoard(state);
  if (checkEndConditions(state)) return;

  state.turnNumber += 1;
  state.activePlayer = nextPlayer;
  beginTurn(state);
}

// ============================================================================
// SUMMONING (Section 4.1, Rule R1, Cards 01..62 Entry Effects)
// ============================================================================

export function canNormalSummon(
  state: GameState,
  player: PlayerId,
  cardUid: string,
  col: ColumnIndex
): { ok: boolean; reason?: string } {
  if (state.winner) return { ok: false, reason: 'Partida encerrada.' };
  if (state.activePlayer !== player || state.phase !== 'ACTION') {
    return { ok: false, reason: 'Só é possível invocar na sua Fase de Ação.' };
  }
  if (state.pendingChoice || state.pendingHandTrap) {
    return { ok: false, reason: 'Resolva a janela pendente primeiro.' };
  }
  const pState = state.players[player];
  if (pState.normalSummonsUsedThisTurn >= pState.normalSummonsAllowedThisTurn) {
    return { ok: false, reason: 'Limite de Invocação Normal deste turno atingido.' };
  }
  const card = pState.hand.find((c) => c.uid === cardUid);
  if (!card) return { ok: false, reason: 'Carta não encontrada na mão.' };
  const def = getCardDef(card.defId);
  if (def.kind !== 'MONSTER') return { ok: false, reason: 'Apenas monstros podem ser invocados.' };

  // Rule R1 (v4.7): 2nd player's 2nd invocation on Turn 1 limited to base ATK <= 5
  if (
    player !== state.firstPlayer &&
    pState.personalTurnCount === 1 &&
    pState.normalSummonsUsedThisTurn === 1 &&
    (def.baseAtk ?? 0) > 5
  ) {
    return {
      ok: false,
      reason: 'Regra v4.7: a 2ª invocação do 2º jogador no 1º turno é limitada a ATK base ≤ 5.',
    };
  }

  if (pState.columns[col].monster !== null) {
    return { ok: false, reason: 'Zona de monstro ocupada.' };
  }

  // 26. Golias Rúnico: Coluna 4 blocked while on field
  if (col === 3 && getAllMonsters(state, player).some((m) => m.instance.defId === 26)) {
    return { ok: false, reason: 'Golias Rúnico bloqueia invocações na Coluna 4.' };
  }

  return { ok: true };
}

export function performNormalSummon(
  state: GameState,
  player: PlayerId,
  cardUid: string,
  col: ColumnIndex
): boolean {
  const check = canNormalSummon(state, player, cardUid, col);
  if (!check.ok) return false;

  const pState = state.players[player];
  const idx = pState.hand.findIndex((c) => c.uid === cardUid);
  const card = pState.hand.splice(idx, 1)[0];
  pState.normalSummonsUsedThisTurn += 1;

  const monster: MonsterOnBoard = {
    instance: card,
    controller: player,
    summoner: player,
    column: col,
    enteredTurnNumber: state.turnNumber,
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

  pState.columns[col].monster = monster;

  emitVisual(state, {
    type: 'SUMMON',
    player,
    column: col,
    cardDefId: card.defId,
  });
  addLog(
    state,
    `${pState.name} invoca ${getCardDef(card.defId).name} na Coluna ${col + 1}.`,
    'neutral'
  );

  recalculateBoard(state);

  // Open Hand Trap response window for SUMMON (Passo de Fuligem 57)
  openHandTrapWindowOrResume(state, {
    eventType: 'SUMMON',
    initiator: player,
    priorityPlayer: opponentOf(player),
    consecutivePasses: 0,
    usedNamesThisEvent: { player: [], ai: [] },
    chain: [],
    subjectMonsterUid: monster.instance.uid,
    subjectController: player,
    resumeTag: 'POST_SUMMON_ENTRY',
  });

  return true;
}

function resolveMonsterEntryEffects(state: GameState, monster: MonsterOnBoard): void {
  const controller = monster.controller;
  const summoner = monster.summoner;
  const opp = opponentOf(controller);
  const col = monster.column;

  // Column spells that trigger on entry (09. Fornalha da Linha, 49. Terreno Instável)
  checkFornalhaDaLinhaOnSummon(state, controller, col);
  checkTerrenoInstavelOnColumnEntry(state, controller, col, false);

  switch (monster.instance.defId) {
    case 1: {
      // Colosso da Bigorna: summoner may search deck for Lâmina Rubra (7) or Placa de Têmpera (8) and attach
      const deck = state.players[summoner].deck;
      const eligible = deck.filter((c) => c.defId === 7 || c.defId === 8);
      if (eligible.length > 0) {
        if (summoner === 'ai') {
          const preferred = eligible.find((c) => c.defId === 7) ?? eligible[0];
          attachSearchedEquipmentToMonster(state, summoner, monster, preferred.uid);
        } else {
          const uniqueDefs = Array.from(new Set(eligible.map((c) => c.defId)));
          state.pendingChoice = {
            id: `choice_${state.nextEventId++}`,
            chooser: 'player',
            kind: 'COLOSSUS_EQUIP_SEARCH',
            title: 'Colosso da Bigorna',
            description:
              'Escolha um equipamento comum de Forjadores no seu deck para anexar ao Colosso da Bigorna (opcional).',
            optional: true,
            sourceUid: monster.instance.uid,
            sourceDefId: 1,
            options: uniqueDefs.map((defId) => {
              const inst = eligible.find((c) => c.defId === defId)!;
              return {
                id: inst.uid,
                label: getCardDef(defId).name,
                sublabel: getCardDef(defId).summary,
                defId,
              };
            }),
          };
        }
      }
      break;
    }
    case 2: {
      // Mestre da Forja: add 1 Magia Permanente of Forjadores (7, 8, 9) from deck to hand
      const deck = state.players[controller].deck;
      const eligible = deck.filter((c) => c.defId === 7 || c.defId === 8 || c.defId === 9);
      if (eligible.length > 0) {
        if (controller === 'ai') {
          const pick = eligible.find((c) => c.defId === 7) ?? eligible[0];
          const idx = deck.findIndex((c) => c.uid === pick.uid);
          deck.splice(idx, 1);
          state.players.ai.hand.push(pick);
          state.players.ai.deck = shuffleArray(deck);
          addLog(
            state,
            `Mestre da Forja buscou ${getCardDef(pick.defId).name} do deck para a mão.`,
            'buff'
          );
        } else {
          const uniqueDefs = Array.from(new Set(eligible.map((c) => c.defId)));
          state.pendingChoice = {
            id: `choice_${state.nextEventId++}`,
            chooser: 'player',
            kind: 'FORGE_MASTER_SPELL_SEARCH',
            title: 'Mestre da Forja',
            description:
              'Adicione uma Magia Permanente de Forjadores do seu deck à sua mão.',
            optional: false,
            sourceUid: monster.instance.uid,
            sourceDefId: 2,
            options: uniqueDefs.map((defId) => {
              const inst = eligible.find((c) => c.defId === defId)!;
              return {
                id: inst.uid,
                label: getCardDef(defId).name,
                sublabel: getCardDef(defId).summary,
                defId,
              };
            }),
          };
        }
      }
      break;
    }
    case 6: {
      // Operário Fundidor: if controls another allied Guerreiro or Guardião, +2 ATK persistent
      const others = getAllMonsters(state, controller).filter(
        (m) =>
          m.instance.uid !== monster.instance.uid &&
          (getCardDef(m.instance.defId).cardClass === 'Guerreiro' ||
            getCardDef(m.instance.defId).cardClass === 'Guardião')
      );
      if (others.length > 0) {
        applyPersistentModifier(
          state,
          monster,
          {
            sourceUid: monster.instance.uid,
            sourceDefId: 6,
            sourceName: 'Operário Fundidor',
            value: 2,
            expiresAtEndOfTurn: false,
            isContinuous: false,
          },
          controller
        );
      }
      break;
    }
    case 15: {
      // Cão de Fuligem: optional Mover opponent monster to empty adjacent column on opponent side
      if (!canControllerUseMover(state, controller)) {
        addLog(
          state,
          `Colosso da Bigorna impede Cão de Fuligem de realizar Mover.`,
          'neutral'
        );
        break;
      }
      const validTargets = getAllMonsters(state, opp).filter((m) => {
        if (isProtectedFromOpponentMover(state, m)) return false;
        return getAdjacentColumns(m.column).some(
          (c) => state.players[opp].columns[c].monster === null
        );
      });
      if (validTargets.length > 0) {
        if (controller === 'ai') {
          // AI picks strongest opponent monster (preferably with equipment/buff) and moves it
          const target = validTargets.sort(
            (a, b) =>
              getEffectiveAtk(state, b, false) - getEffectiveAtk(state, a, false)
          )[0];
          const dests = getAdjacentColumns(target.column).filter(
            (c) => state.players[opp].columns[c].monster === null
          );
          if (dests.length > 0) {
            initiateEffectMover(state, controller, target, dests[0], 'Cão de Fuligem');
          }
        } else {
          state.pendingChoice = {
            id: `choice_${state.nextEventId++}`,
            chooser: 'player',
            kind: 'SOOT_HOUND_CHOOSE_TARGET',
            title: 'Cão de Fuligem',
            description:
              'Escolha um monstro do oponente para realizar Mover para coluna adjacente vazia (opcional).',
            optional: true,
            sourceUid: monster.instance.uid,
            sourceDefId: 15,
            options: validTargets.map((m) => ({
              id: m.instance.uid,
              label: `${getCardDef(m.instance.defId).name} (Col. ${m.column + 1})`,
              sublabel: `ATK ${getEffectiveAtk(state, m, false)}`,
              column: m.column,
              monsterUid: m.instance.uid,
            })),
          };
        }
      }
      break;
    }
    case 25: {
      // Titã de Obsidiana (v4.7): summoner loses 2 PV, summoner's opponent gains 2 PV (up to 20). No free summon!
      applyPvLoss(state, summoner, 2, 'Contrapartida: Titã de Obsidiana');
      applyPvGain(state, opponentOf(summoner), 2, 'Contrapartida: Titã de Obsidiana');
      break;
    }
    case 27: {
      // Devorador de Pedra: summoner's opponent draws 1 card immediately after summon responses
      drawOneCard(state, opponentOf(summoner), 'Contrapartida: Devorador de Pedra');
      break;
    }
    case 29: {
      // Escavador de Rocha: if controls another monster with base ATK >= 7, draw 1 card
      const hasTitan = getAllMonsters(state, controller).some(
        (m) =>
          m.instance.uid !== monster.instance.uid &&
          (getCardDef(m.instance.defId).baseAtk ?? 0) >= 7
      );
      if (hasTitan) {
        drawOneCard(state, controller, 'Escavador de Rocha');
      }
      break;
    }
    case 32: {
      // Arauto Sísmico: optional Swap between 2 occupied allied monsters
      const allies = getAllMonsters(state, controller);
      if (allies.length >= 2) {
        if (controller === 'ai') {
          // AI swaps if beneficial (e.g., moves high ATK in front of an opponent monster)
          // For simplicity, skip if already optimal or swap if high ATK faces empty while low ATK faces threat
        } else {
          state.pendingChoice = {
            id: `choice_${state.nextEventId++}`,
            chooser: 'player',
            kind: 'SEISMIC_HERALD_SWAP',
            title: 'Arauto Sísmico',
            description:
              'Escolha o primeiro monstro aliado para Trocar de Posição (opcional).',
            optional: true,
            sourceUid: monster.instance.uid,
            sourceDefId: 32,
            options: allies.map((m) => ({
              id: m.instance.uid,
              label: `${getCardDef(m.instance.defId).name} (Col. ${m.column + 1})`,
              sublabel: `ATK ${getEffectiveAtk(state, m, false)}`,
              column: m.column,
              monsterUid: m.instance.uid,
            })),
          };
        }
      }
      break;
    }
    case 38: {
      // Lobo das Colunas: +1 ATK until EOT if summoned in Col 1 or Col 4
      if (col === 0 || col === 3) {
        applyPersistentModifier(
          state,
          monster,
          {
            sourceUid: monster.instance.uid,
            sourceDefId: 38,
            sourceName: 'Lobo das Colunas',
            value: 1,
            expiresAtEndOfTurn: true,
            isContinuous: false,
          },
          controller
        );
      }
      break;
    }
    case 40: {
      // Víbora da Fenda: may choose opponent monster in SAME column without active persistent mod -> -1 ATK EOT
      const target = state.players[opp].columns[col].monster;
      if (target && target.persistentMod === null) {
        if (controller === 'ai') {
          initiateNegativeAtkModifier(
            state,
            controller,
            target,
            -1,
            monster.instance.uid,
            40,
            'Víbora da Fenda',
            true
          );
        } else {
          state.pendingChoice = {
            id: `choice_${state.nextEventId++}`,
            chooser: 'player',
            kind: 'VIPER_CHOOSE_TARGET',
            title: 'Víbora da Fenda',
            description: `Aplicar -1 ATK até o fim do turno em ${getCardDef(target.instance.defId).name} (Col. ${col + 1})?`,
            optional: true,
            sourceUid: monster.instance.uid,
            sourceDefId: 40,
            options: [
              {
                id: target.instance.uid,
                label: `Enfraquecer ${getCardDef(target.instance.defId).name}`,
                sublabel: `ATK ${getEffectiveAtk(state, target, false)} → ${Math.max(0, getEffectiveAtk(state, target, false) - 1)}`,
                column: col,
                monsterUid: target.instance.uid,
              },
            ],
          };
        }
      }
      break;
    }
    case 41: {
      // Coruja Vigia: look at up to 2 top cards of own deck, reorder, and draw 1
      const deck = state.players[controller].deck;
      if (deck.length === 0) {
        drawOneCard(state, controller, 'Coruja Vigia');
      } else if (deck.length === 1 || controller === 'ai') {
        // AI keeps stronger card on top to draw immediately
        if (deck.length >= 2 && controller === 'ai') {
          const top1 = deck[deck.length - 1];
          const top2 = deck[deck.length - 2];
          if ((getCardDef(top2.defId).baseAtk ?? 3) > (getCardDef(top1.defId).baseAtk ?? 3)) {
            deck[deck.length - 1] = top2;
            deck[deck.length - 2] = top1;
          }
        }
        drawOneCard(state, controller, 'Coruja Vigia');
      } else {
        const top1 = deck[deck.length - 1];
        const top2 = deck[deck.length - 2];
        state.pendingChoice = {
          id: `choice_${state.nextEventId++}`,
          chooser: 'player',
          kind: 'CORUJA_REORDER_TOP2',
          title: 'Coruja Vigia — Topo do Deck',
          description:
            'Escolha qual carta ficará no topo para ser comprada agora (a outra ficará logo abaixo).',
          optional: false,
          sourceUid: monster.instance.uid,
          sourceDefId: 41,
          topCards: [top1, top2],
          options: [
            {
              id: 'keep_top1',
              label: `Comprar: ${getCardDef(top1.defId).name}`,
              sublabel: `Deixar ${getCardDef(top2.defId).name} em seguida`,
              defId: top1.defId,
            },
            {
              id: 'swap_top2',
              label: `Comprar: ${getCardDef(top2.defId).name}`,
              sublabel: `Deixar ${getCardDef(top1.defId).name} em seguida`,
              defId: top2.defId,
            },
          ],
        };
      }
      break;
    }
    case 43: {
      // Falcão Batedor: optional choose 1 of 4 columns; if opponent controls perm spell or equip there, draw 1
      const matchingCols = ([0, 1, 2, 3] as ColumnIndex[]).filter((c) =>
        columnHasFriendlyPermanentSpell(state, opp, c)
      );
      if (controller === 'ai') {
        if (matchingCols.length > 0) {
          drawOneCard(state, 'ai', 'Falcão Batedor');
        }
      } else {
        state.pendingChoice = {
          id: `choice_${state.nextEventId++}`,
          chooser: 'player',
          kind: 'FALCON_CHOOSE_COLUMN',
          title: 'Falcão Batedor',
          description:
            'Escolha uma coluna. Se o oponente tiver Magia Permanente ou equipamento nessa coluna, você compra 1 carta.',
          optional: true,
          sourceUid: monster.instance.uid,
          sourceDefId: 43,
          options: ([0, 1, 2, 3] as ColumnIndex[]).map((c) => {
            const has = columnHasFriendlyPermanentSpell(state, opp, c);
            return {
              id: `col_${c}`,
              label: `Coluna ${c + 1}`,
              sublabel: has
                ? 'Oponente possui Magia/Equipamento aqui (+1 carta)'
                : 'Sem Magia/Equipamento adversário',
              column: c,
            };
          }),
        };
      }
      break;
    }
  }

  recalculateBoard(state);
}

export function attachSearchedEquipmentToMonster(
  state: GameState,
  deckOwner: PlayerId,
  monster: MonsterOnBoard,
  equipUid: string
): boolean {
  const deck = state.players[deckOwner].deck;
  const idx = deck.findIndex((c) => c.uid === equipUid);
  if (idx === -1) return false;
  const eqCard = deck.splice(idx, 1)[0];
  state.players[deckOwner].deck = shuffleArray(deck);

  monster.equipments.push({ instance: eqCard });
  emitVisual(state, {
    type: 'EQUIP',
    player: monster.controller,
    column: monster.column,
    cardDefId: eqCard.defId,
  });
  addLog(
    state,
    `${getCardDef(eqCard.defId).name} foi buscado do deck e anexado a ${getCardDef(monster.instance.defId).name}.`,
    'buff'
  );
  if (eqCard.defId === 7) {
    applyPersistentModifier(
      state,
      monster,
      {
        sourceUid: eqCard.uid,
        sourceDefId: 7,
        sourceName: 'Lâmina Rubra',
        value: 2,
        expiresAtEndOfTurn: false,
        isContinuous: false,
      },
      deckOwner
    );
  }
  recalculateBoard(state);
  return true;
}

export function resolvePendingChoice(
  state: GameState,
  choiceId: string,
  optionId: string | null // null when skipping optional choice
): boolean {
  const ch = state.pendingChoice;
  if (!ch || ch.id !== choiceId) return false;
  if (optionId === null && !ch.optional) return false;

  state.pendingChoice = null;

  if (optionId !== null) {
    const opt = ch.options.find((o) => o.id === optionId);
    if (!opt) return false;

    switch (ch.kind) {
      case 'COLOSSUS_EQUIP_SEARCH': {
        if (ch.sourceUid) {
          const found = findMonsterByUid(state, ch.sourceUid);
          if (found) {
            attachSearchedEquipmentToMonster(state, ch.chooser, found.monster, opt.id);
          }
        }
        break;
      }
      case 'FORGE_MASTER_SPELL_SEARCH': {
        const deck = state.players[ch.chooser].deck;
        const idx = deck.findIndex((c) => c.uid === opt.id);
        if (idx !== -1) {
          const picked = deck.splice(idx, 1)[0];
          state.players[ch.chooser].hand.push(picked);
          state.players[ch.chooser].deck = shuffleArray(deck);
          addLog(
            state,
            `Mestre da Forja adicionou ${getCardDef(picked.defId).name} à mão.`,
            'buff'
          );
        }
        break;
      }
      case 'ASH_HERALD_DESTROY_SPELL': {
        if (opt.column !== undefined) {
          if (opt.monsterUid) {
            const mon = state.players[ch.chooser].columns[opt.column].monster;
            if (mon) {
              const eIdx = mon.equipments.findIndex((e) => e.instance.uid === opt.spellUid);
              if (eIdx !== -1) {
                const eq = mon.equipments.splice(eIdx, 1)[0];
                sendEquipmentToDiscard(state, eq);
                if (mon.persistentMod?.sourceUid === eq.instance.uid) {
                  mon.persistentMod = null;
                }
                addLog(
                  state,
                  `Arauto da Cinza destruiu ${getCardDef(eq.instance.defId).name}.`,
                  'neutral'
                );
              }
            }
          } else {
            destroySpellInZone(state, ch.chooser, opt.column, 'Arauto da Cinza');
          }
        }
        // Resume endTurn
        const endingPlayer = state.activePlayer;
        finalizeEndTurn(state, endingPlayer, opponentOf(endingPlayer));
        return true;
      }
      case 'CORUJA_REORDER_TOP2': {
        const deck = state.players[ch.chooser].deck;
        if (opt.id === 'swap_top2' && deck.length >= 2) {
          const a = deck[deck.length - 1];
          const b = deck[deck.length - 2];
          deck[deck.length - 1] = b;
          deck[deck.length - 2] = a;
        }
        drawOneCard(state, ch.chooser, 'Coruja Vigia');
        break;
      }
      case 'FALCON_CHOOSE_COLUMN': {
        if (opt.column !== undefined) {
          const opp = opponentOf(ch.chooser);
          if (columnHasFriendlyPermanentSpell(state, opp, opt.column)) {
            drawOneCard(state, ch.chooser, 'Falcão Batedor');
          } else {
            addLog(state, `Falcão Batedor verificou a Coluna ${opt.column + 1} (vazia).`, 'neutral');
          }
        }
        break;
      }
      case 'SOOT_HOUND_CHOOSE_TARGET': {
        if (opt.monsterUid) {
          const found = findMonsterByUid(state, opt.monsterUid);
          if (found) {
            const dests = getAdjacentColumns(found.column).filter(
              (c) => state.players[found.controller].columns[c].monster === null
            );
            if (dests.length === 1) {
              initiateEffectMover(
                state,
                ch.chooser,
                found.monster,
                dests[0],
                'Cão de Fuligem'
              );
            } else if (dests.length > 1) {
              state.pendingChoice = {
                id: `choice_${state.nextEventId++}`,
                chooser: ch.chooser,
                kind: 'SOOT_HOUND_CHOOSE_DEST',
                title: 'Cão de Fuligem — Destino',
                description: `Escolha a coluna vazia adjacente para mover ${getCardDef(found.monster.instance.defId).name}.`,
                optional: false,
                sourceUid: ch.sourceUid,
                sourceDefId: 15,
                payload: { targetUid: found.monster.instance.uid },
                options: dests.map((c) => ({
                  id: `dest_${c}`,
                  label: `Coluna ${c + 1}`,
                  column: c,
                })),
              };
            }
          }
        }
        break;
      }
      case 'SOOT_HOUND_CHOOSE_DEST': {
        const targetUid = ch.payload?.targetUid as string | undefined;
        if (targetUid && opt.column !== undefined) {
          const found = findMonsterByUid(state, targetUid);
          if (found) {
            initiateEffectMover(
              state,
              ch.chooser,
              found.monster,
              opt.column,
              'Cão de Fuligem'
            );
          }
        }
        break;
      }
      case 'EMBER_TRACKER_MOVE': {
        if (ch.sourceUid && opt.column !== undefined) {
          const found = findMonsterByUid(state, ch.sourceUid);
          if (found) {
            initiateEffectMover(
              state,
              ch.chooser,
              found.monster,
              opt.column,
              'Rastreador de Brasas'
            );
          }
        }
        break;
      }
      case 'VIPER_CHOOSE_TARGET': {
        if (opt.monsterUid) {
          const found = findMonsterByUid(state, opt.monsterUid);
          if (found) {
            initiateNegativeAtkModifier(
              state,
              ch.chooser,
              found.monster,
              -1,
              ch.sourceUid ?? 'viper',
              40,
              'Víbora da Fenda',
              true
            );
          }
        }
        break;
      }
      case 'SEISMIC_HERALD_SWAP': {
        const firstUid = ch.payload?.firstUid as string | undefined;
        if (!firstUid && opt.monsterUid) {
          const others = getAllMonsters(state, ch.chooser).filter(
            (m) => m.instance.uid !== opt.monsterUid
          );
          if (others.length > 0) {
            state.pendingChoice = {
              id: `choice_${state.nextEventId++}`,
              chooser: ch.chooser,
              kind: 'SEISMIC_HERALD_SWAP',
              title: 'Arauto Sísmico — Segundo Monstro',
              description: 'Escolha o segundo monstro aliado para Trocar de Posição.',
              optional: true,
              sourceUid: ch.sourceUid,
              sourceDefId: 32,
              payload: { firstUid: opt.monsterUid },
              options: others.map((m) => ({
                id: m.instance.uid,
                label: `${getCardDef(m.instance.defId).name} (Col. ${m.column + 1})`,
                column: m.column,
                monsterUid: m.instance.uid,
              })),
            };
          }
        } else if (firstUid && opt.monsterUid) {
          const f1 = findMonsterByUid(state, firstUid);
          const f2 = findMonsterByUid(state, opt.monsterUid);
          if (f1 && f2 && f1.controller === f2.controller) {
            executeSwapInternal(state, f1.controller, f1.column, f2.column);
          }
        }
        break;
      }
      case 'APPRENTICE_SACRIFICE_BURN': {
        applyPvLoss(state, opponentOf(ch.chooser), 1, 'Aprendiz da Bigorna');
        break;
      }
    }
  } else {
    // Skipped optional choice
    if (ch.kind === 'CORUJA_REORDER_TOP2') {
      drawOneCard(state, ch.chooser, 'Coruja Vigia');
    }
  }

  recalculateBoard(state);
  checkEndConditions(state);
  return true;
}

// ============================================================================
// EFFECT INITIATION WITH HAND TRAP HOOKS
// ============================================================================

export function initiateEffectMover(
  state: GameState,
  moverSourceController: PlayerId,
  targetMonster: MonsterOnBoard,
  destCol: ColumnIndex,
  sourceName: string
): boolean {
  if (targetMonster.controller === moverSourceController && !canControllerUseMover(state, moverSourceController)) {
    return false;
  }
  if (targetMonster.controller !== moverSourceController && isProtectedFromOpponentMover(state, targetMonster)) {
    return false;
  }
  if (state.players[targetMonster.controller].columns[destCol].monster !== null) {
    return false;
  }

  openHandTrapWindowOrResume(state, {
    eventType: 'APPLY_EFFECT_MOVER',
    initiator: moverSourceController,
    priorityPlayer: opponentOf(moverSourceController),
    consecutivePasses: 0,
    usedNamesThisEvent: { player: [], ai: [] },
    chain: [],
    subjectMonsterUid: targetMonster.instance.uid,
    subjectController: targetMonster.controller,
    moverDestCol: destCol,
    moverSourceController,
    resumeTag: 'POST_MOVER_EFFECT',
    resumePayload: { sourceName },
  });
  return true;
}

export function initiateNegativeAtkModifier(
  state: GameState,
  sourceController: PlayerId,
  targetMonster: MonsterOnBoard,
  value: number,
  sourceUid: string,
  sourceDefId: number,
  sourceName: string,
  expiresAtEndOfTurn: boolean
): void {
  if (
    sourceController !== targetMonster.controller &&
    hasBasaltBulwarkProtection(state, targetMonster)
  ) {
    addLog(
      state,
      `Baluarte de Basalto protege ${getCardDef(targetMonster.instance.defId).name} contra modificador negativo.`,
      'buff'
    );
    return;
  }

  openHandTrapWindowOrResume(state, {
    eventType: 'APPLY_NEGATIVE_ATK_MOD',
    initiator: sourceController,
    priorityPlayer: opponentOf(sourceController),
    consecutivePasses: 0,
    usedNamesThisEvent: { player: [], ai: [] },
    chain: [],
    subjectMonsterUid: targetMonster.instance.uid,
    subjectController: targetMonster.controller,
    negativeModValue: value,
    negativeModSourceUid: sourceUid,
    negativeModSourceDefId: sourceDefId,
    negativeModSourceName: sourceName,
    negativeModExpiresEot: expiresAtEndOfTurn,
    resumeTag: 'POST_NEGATIVE_MOD',
  });
}

// ============================================================================
// BONUS ACTIONS (Voluntary Mover / Voluntary Sacrifice) & RAPOSA ASTUTA (46)
// ============================================================================

export function canVoluntaryMove(
  state: GameState,
  player: PlayerId,
  fromCol: ColumnIndex,
  toCol: ColumnIndex
): { ok: boolean; reason?: string } {
  if (state.winner || state.activePlayer !== player || state.phase !== 'ACTION') {
    return { ok: false, reason: 'Disponível apenas na sua Fase de Ação.' };
  }
  if (state.pendingChoice || state.pendingHandTrap) {
    return { ok: false, reason: 'Resolva a janela pendente primeiro.' };
  }
  const pState = state.players[player];
  if (pState.bonusActionUsedThisTurn) {
    return { ok: false, reason: 'Ação bônus já utilizada neste turno.' };
  }
  if (!canControllerUseMover(state, player)) {
    return { ok: false, reason: 'Colosso da Bigorna impede Mover voluntário.' };
  }
  if (fromCol === toCol) return { ok: false, reason: 'Escolha uma coluna diferente.' };
  if (!pState.columns[fromCol].monster) return { ok: false, reason: 'Nenhum monstro na origem.' };
  if (pState.columns[toCol].monster !== null) return { ok: false, reason: 'Destino ocupado.' };
  return { ok: true };
}

export function performVoluntaryMove(
  state: GameState,
  player: PlayerId,
  fromCol: ColumnIndex,
  toCol: ColumnIndex
): boolean {
  if (!canVoluntaryMove(state, player, fromCol, toCol).ok) return false;
  state.players[player].bonusActionUsedThisTurn = true;
  return executeMoverInternal(state, player, fromCol, toCol, player, false);
}

export function canVoluntarySacrifice(
  state: GameState,
  player: PlayerId,
  col: ColumnIndex
): { ok: boolean; reason?: string } {
  if (state.winner || state.activePlayer !== player || state.phase !== 'ACTION') {
    return { ok: false, reason: 'Disponível apenas na sua Fase de Ação.' };
  }
  if (state.pendingChoice || state.pendingHandTrap) {
    return { ok: false, reason: 'Resolva a janela pendente primeiro.' };
  }
  const pState = state.players[player];
  if (pState.bonusActionUsedThisTurn) {
    return { ok: false, reason: 'Ação bônus já utilizada neste turno.' };
  }
  const m = pState.columns[col].monster;
  if (!m) return { ok: false, reason: 'Nenhum monstro nesta coluna.' };
  if (!isPreparedForCombatOrSacrifice(m)) {
    return {
      ok: false,
      reason: 'Só pode sacrificar voluntariamente após o monstro sobreviver a 1 turno completo do oponente.',
    };
  }
  return { ok: true };
}

export function performVoluntarySacrifice(
  state: GameState,
  player: PlayerId,
  col: ColumnIndex
): boolean {
  if (!canVoluntarySacrifice(state, player, col).ok) return false;
  state.players[player].bonusActionUsedThisTurn = true;
  const ok = sacrificeMonster(state, player, col, true);
  checkEndConditions(state);
  return ok;
}

export function canActivateRaposaSwap(
  state: GameState,
  player: PlayerId,
  foxCol: ColumnIndex,
  adjCol: ColumnIndex
): boolean {
  if (state.winner || state.activePlayer !== player || state.phase !== 'ACTION') return false;
  if (state.pendingChoice || state.pendingHandTrap) return false;
  const fox = state.players[player].columns[foxCol].monster;
  if (!fox || fox.instance.defId !== 46 || fox.usedOncePerTurnAbility) return false;
  if (!getAdjacentColumns(foxCol).includes(adjCol)) return false;
  return state.players[player].columns[adjCol].monster !== null;
}

export function performRaposaSwap(
  state: GameState,
  player: PlayerId,
  foxCol: ColumnIndex,
  adjCol: ColumnIndex
): boolean {
  if (!canActivateRaposaSwap(state, player, foxCol, adjCol)) return false;
  const fox = state.players[player].columns[foxCol].monster!;
  fox.usedOncePerTurnAbility = true;
  return executeSwapInternal(state, player, foxCol, adjCol);
}

// ============================================================================
// SPELLS & EQUIPMENTS ACTIVATION (Section 7 & Cards 07–12, 19–24, 33–36, 49–54)
// ============================================================================

export interface SpellActivationTarget {
  column?: ColumnIndex;
  targetSide?: PlayerId;
  targetMonsterUid?: string;
  secondMonsterUid?: string;
  destColumn?: ColumnIndex;
  targetSpellUid?: string;
}

export function canActivateSpellOrEquip(
  state: GameState,
  player: PlayerId,
  cardUid: string,
  target?: SpellActivationTarget
): { ok: boolean; reason?: string } {
  if (state.winner) return { ok: false, reason: 'Partida encerrada.' };
  if (state.activePlayer !== player || state.phase !== 'ACTION') {
    return { ok: false, reason: 'Magias e equipamentos só podem ser ativados na sua Fase de Ação.' };
  }
  if (state.pendingChoice || state.pendingHandTrap) {
    return { ok: false, reason: 'Resolva a janela pendente primeiro.' };
  }

  const pState = state.players[player];
  const opp = opponentOf(player);
  const card = pState.hand.find((c) => c.uid === cardUid);
  if (!card) return { ok: false, reason: 'Carta não encontrada na mão.' };

  const def = getCardDef(card.defId);
  if (def.kind === 'MONSTER' || def.kind === 'HAND_TRAP') {
    return { ok: false, reason: 'Este tipo de carta não é ativado como magia de ação.' };
  }

  // Permanent Spells occupying spell zone: 09, 22, 49, 50
  if (def.kind === 'PERMANENT_SPELL') {
    const validCols = ([0, 1, 2, 3] as ColumnIndex[]).filter((c) => {
      if (pState.columns[c].spell !== null) return false;
      // 28. Guardião do Monólito blocks spell zone in its column
      const m = pState.columns[c].monster;
      if (m && m.instance.defId === 28) return false;
      return true;
    });
    if (validCols.length === 0) {
      return { ok: false, reason: 'Nenhuma zona de magia disponível.' };
    }
    if (target?.column !== undefined && !validCols.includes(target.column)) {
      return { ok: false, reason: 'Zona de magia indisponível nesta coluna.' };
    }
    return { ok: true };
  }

  // Equipments: 07, 08, 34
  if (def.kind === 'EQUIPMENT') {
    const allies = getAllMonsters(state, player);
    if (allies.length === 0) {
      return { ok: false, reason: 'Você precisa controlar um monstro para equipar.' };
    }
    if (def.id === 7) {
      // Lâmina Rubra: monster must have NO active persistent modifier
      const elig = allies.filter((m) => m.persistentMod === null);
      if (elig.length === 0) {
        return { ok: false, reason: 'Nenhum monstro aliado sem modificador persistente ativo.' };
      }
      if (target?.targetMonsterUid) {
        const m = elig.find((x) => x.instance.uid === target.targetMonsterUid);
        if (!m) return { ok: false, reason: 'Alvo já possui modificador persistente ativo.' };
      }
    }
    return { ok: true };
  }

  // Instant Spells
  switch (def.id) {
    case 10: {
      // Desmontar Peça: always legal (destroys opp permanent spell/equip, or draws 1 if none)
      return { ok: true };
    }
    case 11: {
      // Reparo de Campo: requires >= 1 allied monster with equipment attached
      const hasEq = getAllMonsters(state, player).some((m) => m.equipments.length > 0);
      if (!hasEq) return { ok: false, reason: 'Exige controlar pelo menos 1 monstro equipado.' };
      return { ok: true };
    }
    case 12: {
      // Falha de Têmpera: target opp monster with active persistent ATK mod
      const elig = getAllMonsters(state, opp).filter((m) => m.persistentMod !== null);
      if (elig.length === 0) {
        return { ok: false, reason: 'Oponente não possui monstros com modificador persistente.' };
      }
      return { ok: true };
    }
    case 19: {
      // Rajada Repulsora: Mover opp monster to empty space on opp side
      const elig = getAllMonsters(state, opp).filter(
        (m) => !isProtectedFromOpponentMover(state, m)
      );
      const oppEmpty = ([0, 1, 2, 3] as ColumnIndex[]).filter(
        (c) => state.players[opp].columns[c].monster === null
      );
      if (elig.length === 0 || oppEmpty.length === 0) {
        return { ok: false, reason: 'Sem monstro adversário movível ou sem espaço vazio do oponente.' };
      }
      return { ok: true };
    }
    case 20: {
      // Fagulha de Ruptura: if controls Mago or Ladino, opponent loses 2 PV
      const hasClass = getAllMonsters(state, player).some((m) => {
        const c = getCardDef(m.instance.defId).cardClass;
        return c === 'Mago' || c === 'Ladino';
      });
      if (!hasClass) {
        return { ok: false, reason: 'Exige controlar um monstro de classe Mago ou Ladino.' };
      }
      return { ok: true };
    }
    case 21: {
      // Fumaça Cegante: target opp monster WITHOUT persistent mod -> -2 ATK EOT
      const elig = getAllMonsters(state, opp).filter((m) => m.persistentMod === null);
      if (elig.length === 0) {
        return { ok: false, reason: 'Todos os monstros adversários já possuem modificador persistente.' };
      }
      return { ok: true };
    }
    case 23: {
      // Vento de Brasa: Swap 2 occupied allied monsters
      if (getAllMonsters(state, player).length < 2) {
        return { ok: false, reason: 'Exige pelo menos 2 monstros aliados em campo.' };
      }
      return { ok: true };
    }
    case 24: {
      // Extinção de Chamas: at least 1 column has perm spell or equipment on either side
      const cols = ([0, 1, 2, 3] as ColumnIndex[]).filter(
        (c) =>
          columnHasFriendlyPermanentSpell(state, 'player', c) ||
          columnHasFriendlyPermanentSpell(state, 'ai', c)
      );
      if (cols.length === 0) {
        return { ok: false, reason: 'Nenhuma Magia Permanente ou equipamento em campo.' };
      }
      return { ok: true };
    }
    case 33: {
      // Tremor de Terra: always activatable (affects monsters <= 3 ATK if any)
      if (getAllMonsters(state).filter((m) => getEffectiveAtk(state, m, false) <= 3).length === 0) {
        return { ok: false, reason: 'Nenhum monstro em campo com ATK atual ≤ 3.' };
      }
      return { ok: true };
    }
    case 35: {
      // Oferenda de Rocha: allied monster base ATK >= 7 with future PV-granting counterpart (25 or 27)
      const elig = getAllMonsters(state, player).filter(
        (m) =>
          (m.instance.defId === 25 || m.instance.defId === 27) && !m.cancelNextCounterpartLp
      );
      if (elig.length === 0) {
        return {
          ok: false,
          reason: 'Nenhum aliado ATK 7+ com contrapartida futura de PV ao oponente.',
        };
      }
      return { ok: true };
    }
    case 36: {
      // Fratura Tectônica: opp monster with active positive ATK mod
      const elig = getAllMonsters(state, opp).filter(
        (m) => m.persistentMod !== null && m.persistentMod.value > 0
      );
      if (elig.length === 0) {
        return { ok: false, reason: 'Nenhum monstro inimigo com modificador positivo ativo.' };
      }
      return { ok: true };
    }
    case 51: {
      // Instinto de Matilha: allied Monstro-class without persistent mod
      const elig = getAllMonsters(state, player).filter(
        (m) => getCardDef(m.instance.defId).cardClass === 'Monstro' && m.persistentMod === null
      );
      if (elig.length === 0) {
        return { ok: false, reason: 'Nenhum aliado de classe Monstro sem modificador persistente.' };
      }
      return { ok: true };
    }
    case 52: {
      // Troca de Trilha: Mover allied monster to empty allied space
      if (!canControllerUseMover(state, player)) {
        return { ok: false, reason: 'Colosso da Bigorna impede efeitos Mover aliados.' };
      }
      const allies = getAllMonsters(state, player);
      if (allies.length === 0 || allies.length >= 4) {
        return { ok: false, reason: 'Precisa de aliado em campo e espaço vazio aliado.' };
      }
      return { ok: true };
    }
    case 53: {
      // Dissipar Encanto: any monster on field with active persistent ATK mod
      const elig = getAllMonsters(state).filter((m) => m.persistentMod !== null);
      if (elig.length === 0) {
        return { ok: false, reason: 'Nenhum monstro em campo com modificador persistente ativo.' };
      }
      return { ok: true };
    }
    case 54: {
      // Fôlego do Caçador: if controls NO monster with base ATK >= 7, gain 2 PV
      const hasBig = getAllMonsters(state, player).some(
        (m) => (getCardDef(m.instance.defId).baseAtk ?? 0) >= 7
      );
      if (hasBig) {
        return { ok: false, reason: 'Você controla um monstro com ATK base 7 ou mais.' };
      }
      return { ok: true };
    }
    default:
      return { ok: false, reason: 'Carta não implementada.' };
  }
}

export function activateSpellOrEquip(
  state: GameState,
  player: PlayerId,
  cardUid: string,
  target: SpellActivationTarget = {}
): boolean {
  const check = canActivateSpellOrEquip(state, player, cardUid, target);
  if (!check.ok) return false;

  const pState = state.players[player];
  const opp = opponentOf(player);
  const idx = pState.hand.findIndex((c) => c.uid === cardUid);
  const card = pState.hand.splice(idx, 1)[0];
  const def = getCardDef(card.defId);

  // Permanent Spells occupying spell zone
  if (def.kind === 'PERMANENT_SPELL') {
    const col =
      target.column ??
      (([0, 1, 2, 3] as ColumnIndex[]).find((c) => {
        if (pState.columns[c].spell !== null) return false;
        const m = pState.columns[c].monster;
        return !(m && m.instance.defId === 28);
      }) as ColumnIndex);

    pState.columns[col].spell = {
      instance: card,
      controller: player,
      column: col,
      markers: 0,
      usedOncePerTurn: false,
    };
    emitVisual(state, {
      type: 'SPELL',
      player,
      column: col,
      cardDefId: card.defId,
    });
    addLog(
      state,
      `${pState.name} ativou ${def.name} na Coluna ${col + 1}.`,
      'buff'
    );
    recalculateBoard(state);
    return true;
  }

  // Equipments
  if (def.kind === 'EQUIPMENT') {
    const targetMon = target.targetMonsterUid
      ? findMonsterByUid(state, target.targetMonsterUid)?.monster
      : getAllMonsters(state, player).find((m) =>
          def.id === 7 ? m.persistentMod === null : true
        );
    if (!targetMon) {
      pState.hand.push(card);
      return false;
    }

    targetMon.equipments.push({ instance: card });
    emitVisual(state, {
      type: 'EQUIP',
      player: targetMon.controller,
      column: targetMon.column,
      cardDefId: card.defId,
    });
    addLog(
      state,
      `${pState.name} equipou ${def.name} em ${getCardDef(targetMon.instance.defId).name}.`,
      'buff'
    );
    if (def.id === 7) {
      applyPersistentModifier(
        state,
        targetMon,
        {
          sourceUid: card.uid,
          sourceDefId: 7,
          sourceName: 'Lâmina Rubra',
          value: 2,
          expiresAtEndOfTurn: false,
          isContinuous: false,
        },
        player
      );
    }
    recalculateBoard(state);
    return true;
  }

  // Instant Spells -> always go to owner discard after resolving
  state.players[card.owner].discard.push(card);
  emitVisual(state, {
    type: 'SPELL',
    player,
    cardDefId: card.defId,
    label: def.name,
  });
  addLog(state, `${pState.name} ativou ${def.name}.`, 'neutral');

  switch (def.id) {
    case 10: {
      // Desmontar Peça
      const hasOppPerm = controlsPermanentSpellInField(state, opp);
      if (!hasOppPerm) {
        drawOneCard(state, player, 'Desmontar Peça');
      } else {
        let destroyed = false;
        if (target.targetSpellUid) {
          for (let c = 0; c < 4; c++) {
            const sp = state.players[opp].columns[c].spell;
            if (sp && sp.instance.uid === target.targetSpellUid) {
              destroySpellInZone(state, opp, c as ColumnIndex, 'Desmontar Peça');
              destroyed = true;
              break;
            }
            const mon = state.players[opp].columns[c].monster;
            if (mon) {
              const eIdx = mon.equipments.findIndex(
                (e) => e.instance.uid === target.targetSpellUid
              );
              if (eIdx !== -1) {
                const eq = mon.equipments.splice(eIdx, 1)[0];
                sendEquipmentToDiscard(state, eq);
                if (mon.persistentMod?.sourceUid === eq.instance.uid) {
                  mon.persistentMod = null;
                }
                addLog(
                  state,
                  `Desmontar Peça destruiu ${getCardDef(eq.instance.defId).name}.`,
                  'damage'
                );
                destroyed = true;
                break;
              }
            }
          }
        }
        if (!destroyed) {
          // Fallback pick first opponent permanent spell or equipment
          for (let c = 0; c < 4 && !destroyed; c++) {
            if (state.players[opp].columns[c].spell) {
              destroySpellInZone(state, opp, c as ColumnIndex, 'Desmontar Peça');
              destroyed = true;
            } else {
              const mon = state.players[opp].columns[c].monster;
              if (mon && mon.equipments.length > 0) {
                const eq = mon.equipments.pop()!;
                sendEquipmentToDiscard(state, eq);
                if (mon.persistentMod?.sourceUid === eq.instance.uid) {
                  mon.persistentMod = null;
                }
                destroyed = true;
              }
            }
          }
        }
      }
      break;
    }
    case 11: {
      // Reparo de Campo
      const equippedCount = getAllMonsters(state, player).filter(
        (m) => m.equipments.length > 0
      ).length;
      const heal = equippedCount >= 2 ? 3 : 2;
      applyPvGain(state, player, heal, 'Reparo de Campo');
      break;
    }
    case 12: {
      // Falha de Têmpera
      const mon = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : getAllMonsters(state, opp).find((m) => m.persistentMod !== null);
      if (mon && mon.persistentMod) {
        if (
          mon.persistentMod.value > 0 &&
          hasBasaltBulwarkProtection(state, mon)
        ) {
          addLog(
            state,
            `Baluarte de Basalto impede Falha de Têmpera em ${getCardDef(mon.instance.defId).name}!`,
            'buff'
          );
        } else {
          mon.silencedSourceUidsUntilEot.push(mon.persistentMod.sourceUid);
          addLog(
            state,
            `Falha de Têmpera removeu modificador de ${getCardDef(mon.instance.defId).name} e silenciou a fonte até o fim do turno.`,
            'damage'
          );
          mon.persistentMod = null;
        }
      }
      break;
    }
    case 19: {
      // Rajada Repulsora
      const mon = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : getAllMonsters(state, opp).find((m) => !isProtectedFromOpponentMover(state, m));
      const dest =
        target.destColumn !== undefined &&
        state.players[opp].columns[target.destColumn].monster === null
          ? target.destColumn
          : (([0, 1, 2, 3] as ColumnIndex[]).find(
              (c) => state.players[opp].columns[c].monster === null
            ) as ColumnIndex | undefined);
      if (mon && dest !== undefined) {
        initiateEffectMover(state, player, mon, dest, 'Rajada Repulsora');
      }
      break;
    }
    case 20: {
      // Fagulha de Ruptura
      applyPvLoss(state, opp, 2, 'Fagulha de Ruptura');
      break;
    }
    case 21: {
      // Fumaça Cegante
      const mon = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : getAllMonsters(state, opp).find((m) => m.persistentMod === null);
      if (mon && mon.persistentMod === null) {
        initiateNegativeAtkModifier(
          state,
          player,
          mon,
          -2,
          card.uid,
          21,
          'Fumaça Cegante',
          true
        );
      }
      break;
    }
    case 23: {
      // Vento de Brasa
      const allies = getAllMonsters(state, player);
      const m1 = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : allies[0];
      const m2 = target.secondMonsterUid
        ? findMonsterByUid(state, target.secondMonsterUid)?.monster
        : allies.find((m) => m.instance.uid !== m1?.instance.uid);
      if (m1 && m2 && m1.controller === player && m2.controller === player) {
        executeSwapInternal(state, player, m1.column, m2.column);
      }
      break;
    }
    case 24: {
      // Extinção de Chamas
      const col =
        target.column ??
        (([0, 1, 2, 3] as ColumnIndex[]).find(
          (c) =>
            columnHasFriendlyPermanentSpell(state, 'player', c) ||
            columnHasFriendlyPermanentSpell(state, 'ai', c)
        ) as ColumnIndex);
      for (const s of ['player', 'ai'] as PlayerId[]) {
        destroySpellInZone(state, s, col, 'Extinção de Chamas');
        const m = state.players[s].columns[col].monster;
        if (m && m.equipments.length > 0) {
          for (const eq of m.equipments) {
            sendEquipmentToDiscard(state, eq);
            if (m.persistentMod?.sourceUid === eq.instance.uid) {
              m.persistentMod = null;
            }
          }
          m.equipments = [];
          addLog(
            state,
            `Equipamentos na Coluna ${col + 1} de ${state.players[s].name} foram destruídos por Extinção de Chamas.`,
            'damage'
          );
        }
      }
      break;
    }
    case 33: {
      // Tremor de Terra: all monsters <= 3 ATK get -1 ATK until EOT
      const targets = getAllMonsters(state).filter(
        (m) => getEffectiveAtk(state, m, false) <= 3
      );
      for (const m of targets) {
        applyPersistentModifier(
          state,
          m,
          {
            sourceUid: card.uid,
            sourceDefId: 33,
            sourceName: 'Tremor de Terra',
            value: -1,
            expiresAtEndOfTurn: true,
            isContinuous: false,
          },
          player
        );
      }
      break;
    }
    case 35: {
      // Oferenda de Rocha
      const mon = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : getAllMonsters(state, player).find(
            (m) =>
              (m.instance.defId === 25 || m.instance.defId === 27) &&
              !m.cancelNextCounterpartLp
          );
      if (mon) {
        mon.cancelNextCounterpartLp = true;
        addLog(
          state,
          `Oferenda de Rocha cancelará a próxima contrapartida de PV de ${getCardDef(mon.instance.defId).name}.`,
          'buff'
        );
      }
      break;
    }
    case 36: {
      // Fratura Tectônica
      const mon = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : getAllMonsters(state, opp).find(
            (m) => m.persistentMod !== null && m.persistentMod.value > 0
          );
      if (mon) {
        if (hasBasaltBulwarkProtection(state, mon)) {
          addLog(
            state,
            `Baluarte de Basalto protege ${getCardDef(mon.instance.defId).name} contra Fratura Tectônica.`,
            'buff'
          );
        } else {
          mon.positiveModsSuspendedNextCombat = true;
          addLog(
            state,
            `Fratura Tectônica suspende modificadores positivos de ${getCardDef(mon.instance.defId).name} no próximo combate deste turno.`,
            'damage'
          );
        }
      }
      break;
    }
    case 51: {
      // Instinto de Matilha
      const mon = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : getAllMonsters(state, player).find(
            (m) =>
              getCardDef(m.instance.defId).cardClass === 'Monstro' &&
              m.persistentMod === null
          );
      if (mon) {
        applyPersistentModifier(
          state,
          mon,
          {
            sourceUid: card.uid,
            sourceDefId: 51,
            sourceName: 'Instinto de Matilha',
            value: 1,
            expiresAtEndOfTurn: true,
            isContinuous: false,
          },
          player
        );
      }
      break;
    }
    case 52: {
      // Troca de Trilha
      const mon = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : getAllMonsters(state, player)[0];
      const dest =
        target.destColumn !== undefined &&
        state.players[player].columns[target.destColumn].monster === null
          ? target.destColumn
          : (([0, 1, 2, 3] as ColumnIndex[]).find(
              (c) => state.players[player].columns[c].monster === null
            ) as ColumnIndex | undefined);
      if (mon && dest !== undefined) {
        initiateEffectMover(state, player, mon, dest, 'Troca de Trilha');
      }
      break;
    }
    case 53: {
      // Dissipar Encanto
      const mon = target.targetMonsterUid
        ? findMonsterByUid(state, target.targetMonsterUid)?.monster
        : getAllMonsters(state).find((m) => m.persistentMod !== null);
      if (mon && mon.persistentMod) {
        if (
          mon.controller !== player &&
          mon.persistentMod.value > 0 &&
          hasBasaltBulwarkProtection(state, mon)
        ) {
          addLog(
            state,
            `Baluarte de Basalto impede Dissipar Encanto em ${getCardDef(mon.instance.defId).name}!`,
            'buff'
          );
        } else {
          if (mon.persistentMod.isContinuous) {
            mon.blockedContinuousSameBatch.push(mon.persistentMod.sourceUid);
          }
          addLog(
            state,
            `Dissipar Encanto removeu ${mon.persistentMod.sourceName} de ${getCardDef(mon.instance.defId).name}.`,
            'neutral'
          );
          mon.persistentMod = null;
          // Note: do NOT call recalculateBoard immediately with blocked cleared; clear blocked after this resolution
          recalculateBoard(state);
          mon.blockedContinuousSameBatch = [];
          return true;
        }
      }
      break;
    }
    case 54: {
      // Fôlego do Caçador
      applyPvGain(state, player, 2, 'Fôlego do Caçador');
      break;
    }
  }

  recalculateBoard(state);
  checkEndConditions(state);
  return true;
}

// ============================================================================
// COMBAT PHASE (Section 5, Column 1 -> Column 4 Sequential Resolution)
// ============================================================================

export function canDeclareAttackInColumn(
  state: GameState,
  player: PlayerId,
  col: ColumnIndex
): boolean {
  if (state.winner || state.activePlayer !== player || state.phase !== 'COMBAT') return false;
  if (state.pendingChoice || state.pendingHandTrap) return false;
  if (col !== state.combatColumnCursor) return false;
  const m = state.players[player].columns[col].monster;
  if (!m || m.hasAttackedThisTurn) return false;
  return isPreparedForCombatOrSacrifice(m);
}

export function skipCombatColumn(state: GameState, player: PlayerId): boolean {
  if (state.winner || state.activePlayer !== player || state.phase !== 'COMBAT') return false;
  if (state.pendingChoice || state.pendingHandTrap) return false;
  if (state.combatColumnCursor >= 4) return false;

  state.combatColumnCursor = (state.combatColumnCursor + 1) as ColumnIndex | 4;
  advanceCombatCursorToNextAttackable(state);
  return true;
}

export function declareAttackInColumn(
  state: GameState,
  player: PlayerId,
  col: ColumnIndex
): boolean {
  if (!canDeclareAttackInColumn(state, player, col)) return false;

  const opp = opponentOf(player);
  const attacker = state.players[player].columns[col].monster!;
  attacker.hasAttackedThisTurn = true;

  const defender = state.players[opp].columns[col].monster;
  const oppHasAnyMonster = getAllMonsters(state, opp).length > 0;
  const isDirectAttack = !defender && !oppHasAnyMonster;

  addLog(
    state,
    `${getCardDef(attacker.instance.defId).name} declara ataque na Coluna ${col + 1}${isDirectAttack ? ' (ataque direto!)' : ''}.`,
    'alert'
  );

  // 50. Fosso de Espinhos (v4.7): once per turn, when opp monster with current ATK <= 4 declares attack in this column
  const pit = state.players[opp].columns[col].spell;
  if (pit && pit.instance.defId === 50 && !pit.usedOncePerTurn) {
    const curAtk = getEffectiveAtk(state, attacker, true);
    if (curAtk <= 4) {
      pit.usedOncePerTurn = true;
      applyPvLoss(state, player, 1, 'Fosso de Espinhos');
      if (checkEndConditions(state)) return true;
    }
  }

  // Open Hand Trap response window for ATTACK_DECLARE
  openHandTrapWindowOrResume(state, {
    eventType: 'ATTACK_DECLARE',
    initiator: player,
    priorityPlayer: opp,
    consecutivePasses: 0,
    usedNamesThisEvent: { player: [], ai: [] },
    chain: [],
    attackCol: col,
    attackerUid: attacker.instance.uid,
    defenderUid: defender?.instance.uid,
    isDirectAttack,
    resumeTag: 'POST_ATTACK_DECLARE',
  });

  return true;
}

function resolveCombatAfterResponses(
  state: GameState,
  attackerUid: string,
  attackCol: ColumnIndex,
  directDamageReduction: number
): void {
  const atkFound = findMonsterByUid(state, attackerUid);
  if (!atkFound) {
    // Attacker left the field during response
    addLog(state, 'Ataque cancelado: o atacante deixou o campo.', 'neutral');
    advanceCombatAfterSingleAttack(state, attackCol);
    return;
  }

  const attacker = atkFound.monster;
  const atkSide = attacker.controller;
  const defSide = opponentOf(atkSide);
  const col = atkFound.column;

  // Apply conditional combat-only bonuses upon combat evaluation:
  // 42. Javali de Carga: +1 combat ATK if controller did NOT Mover this turn
  if (attacker.instance.defId === 42 && !state.players[atkSide].movedThisTurn) {
    attacker.combatMods.push({ sourceName: 'Javali de Carga', value: 1 });
  }

  // Reevaluate defender in the attacked column (note: Esquiva Instintiva may have swapped occupant)
  const defender = state.players[defSide].columns[attackCol].monster;
  const oppHasAnyMonster = getAllMonsters(state, defSide).length > 0;

  if (!defender) {
    if (!oppHasAnyMonster) {
      // Dynamic Direct Attack!
      // 48. Serpente da Cinza: +1 combat ATK if opponent controls 0 monsters
      if (attacker.instance.defId === 48) {
        attacker.combatMods.push({ sourceName: 'Serpente da Cinza', value: 1 });
      }
      const rawDamage = getEffectiveAtk(state, attacker, true);
      const finalDamage = Math.max(0, rawDamage - directDamageReduction);

      emitVisual(state, {
        type: 'DIRECT_HIT',
        player: defSide,
        column: attackCol,
        amount: finalDamage,
      });
      if (finalDamage > 0) {
        applyPvLoss(state, defSide, finalDamage, `Ataque direto de ${getCardDef(attacker.instance.defId).name}`);
      } else {
        addLog(state, 'Ataque direto não causou dano aos PV após reduções.', 'neutral');
      }
    } else {
      addLog(
        state,
        `Coluna ${attackCol + 1} vazia e oponente ainda controla monstros em outras colunas; sem dano direto.`,
        'neutral'
      );
    }
    clearPostCombatFlags(attacker, null);
    advanceCombatAfterSingleAttack(state, attackCol);
    return;
  }

  // 31. Demolidor de Colunas: +2 combat ATK when attacking opp monster with current ATK >= 5
  if (attacker.instance.defId === 31 && getEffectiveAtk(state, defender, true) >= 5) {
    attacker.combatMods.push({ sourceName: 'Demolidor de Colunas', value: 2 });
  }

  const atkVal = getEffectiveAtk(state, attacker, true);
  const defVal = getEffectiveAtk(state, defender, true);

  emitVisual(state, {
    type: 'ATTACK_CLASH',
    player: atkSide,
    column: attackCol,
    amount: Math.abs(atkVal - defVal),
    label: `${atkVal} vs ${defVal}`,
  });

  if (atkVal > defVal) {
    const diff = atkVal - defVal;
    const defCurrentAtkBeforeDestroy = getEffectiveAtk(state, defender, false);
    const defenderDefId = defender.instance.defId;

    // Check 34. Muralha de Pedra on defender
    const muralhaIdx = defender.equipments.findIndex((e) => e.instance.defId === 34);
    if (muralhaIdx !== -1) {
      const muralha = defender.equipments.splice(muralhaIdx, 1)[0];
      sendEquipmentToDiscard(state, muralha);
      addLog(
        state,
        `Muralha de Pedra é destruída para salvar ${getCardDef(defenderDefId).name} e evitar perda de PV!`,
        'buff'
      );
    } else {
      // Calculate PV loss & reductions (08. Placa de Têmpera, 45. Tartaruga Couraçada)
      let totalPvLoss = diff;
      // Linked additional damage: 47. Touro de Campo (v4.7: destroyed opp current ATK <= 4 -> +1 PV)
      if (attacker.instance.defId === 47 && defCurrentAtkBeforeDestroy <= 4) {
        totalPvLoss += 1;
        addLog(state, 'Touro de Campo adiciona +1 PV de dano!', 'damage');
      }
      // 39. Urso de Pedra on defender deals 1 PV to attacker's controller when destroyed in combat
      let ursoDamageToAttacker = 0;
      if (defenderDefId === 39) {
        ursoDamageToAttacker = 1;
      }

      // Apply Placa de Têmpera & Tartaruga Couraçada reductions on defender controller
      let reduction = 0;
      for (const eq of defender.equipments) {
        if (eq.instance.defId === 8) reduction += 1;
      }
      if (defenderDefId === 45) reduction += 1;

      const finalDefenderPvLoss = Math.max(0, totalPvLoss - reduction);
      destroyMonster(state, defSide, attackCol, 'Combate');
      if (finalDefenderPvLoss > 0) {
        applyPvLoss(
          state,
          defSide,
          finalDefenderPvLoss,
          `Combate (${atkVal} vs ${defVal}${reduction > 0 ? `, reduzido em ${reduction}` : ''})`
        );
      }
      if (ursoDamageToAttacker > 0) {
        applyPvLoss(state, atkSide, ursoDamageToAttacker, 'Urso de Pedra');
      }

      // 17. Rastreador de Brasas: after destroying opp monster in combat, may Mover to empty allied space
      if (attacker.instance.defId === 17 && canControllerUseMover(state, atkSide)) {
        const emptyAlliedCols = ([0, 1, 2, 3] as ColumnIndex[]).filter(
          (c) => state.players[atkSide].columns[c].monster === null
        );
        if (emptyAlliedCols.length > 0) {
          if (atkSide === 'ai') {
            // AI only moves if beneficial (avoid leaving buffs unless fleeing threat)
          } else {
            state.pendingChoice = {
              id: `choice_${state.nextEventId++}`,
              chooser: 'player',
              kind: 'EMBER_TRACKER_MOVE',
              title: 'Rastreador de Brasas',
              description:
                'Rastreador de Brasas destruiu um monstro em combate. Deseja realizar Mover para um espaço vazio aliado (opcional)?',
              optional: true,
              sourceUid: attacker.instance.uid,
              sourceDefId: 17,
              options: emptyAlliedCols.map((c) => ({
                id: `move_${c}`,
                label: `Mover para Coluna ${c + 1}`,
                column: c,
              })),
            };
          }
        }
      }
    }
  } else if (defVal > atkVal) {
    const diff = defVal - atkVal;
    const attackerDefId = attacker.instance.defId;

    const muralhaIdx = attacker.equipments.findIndex((e) => e.instance.defId === 34);
    if (muralhaIdx !== -1) {
      const muralha = attacker.equipments.splice(muralhaIdx, 1)[0];
      sendEquipmentToDiscard(state, muralha);
      addLog(
        state,
        `Muralha de Pedra é destruída para salvar ${getCardDef(attackerDefId).name} e evitar perda de PV!`,
        'buff'
      );
    } else {
      let totalPvLoss = diff;
      let ursoDamageToDefender = 0;
      if (attackerDefId === 39) {
        ursoDamageToDefender = 1;
      }

      let reduction = 0;
      for (const eq of attacker.equipments) {
        if (eq.instance.defId === 8) reduction += 1;
      }
      if (attackerDefId === 45) reduction += 1;

      const finalAttackerPvLoss = Math.max(0, totalPvLoss - reduction);
      destroyMonster(state, atkSide, col, 'Combate');
      if (finalAttackerPvLoss > 0) {
        applyPvLoss(
          state,
          atkSide,
          finalAttackerPvLoss,
          `Combate (${atkVal} vs ${defVal}${reduction > 0 ? `, reduzido em ${reduction}` : ''})`
        );
      }
      if (ursoDamageToDefender > 0) {
        applyPvLoss(state, defSide, ursoDamageToDefender, 'Urso de Pedra');
      }
    }
  } else {
    // Tie: both destroyed, NO difference damage! (Note: Muralha can still save equipped monster; Urso still deals 1 PV!)
    const atkUrso = attacker.instance.defId === 39;
    const defUrso = defender.instance.defId === 39;

    const atkMuralhaIdx = attacker.equipments.findIndex((e) => e.instance.defId === 34);
    if (atkMuralhaIdx !== -1) {
      const m = attacker.equipments.splice(atkMuralhaIdx, 1)[0];
      sendEquipmentToDiscard(state, m);
      addLog(state, `Muralha de Pedra salvou ${getCardDef(attacker.instance.defId).name} no empate!`, 'buff');
    } else {
      destroyMonster(state, atkSide, col, 'Empate em combate');
    }

    const defMuralhaIdx = defender.equipments.findIndex((e) => e.instance.defId === 34);
    if (defMuralhaIdx !== -1) {
      const m = defender.equipments.splice(defMuralhaIdx, 1)[0];
      sendEquipmentToDiscard(state, m);
      addLog(state, `Muralha de Pedra salvou ${getCardDef(defender.instance.defId).name} no empate!`, 'buff');
    } else {
      destroyMonster(state, defSide, attackCol, 'Empate em combate');
    }

    if (atkUrso && atkMuralhaIdx === -1) {
      applyPvLoss(state, defSide, 1, 'Urso de Pedra');
    }
    if (defUrso && defMuralhaIdx === -1) {
      applyPvLoss(state, atkSide, 1, 'Urso de Pedra');
    }
  }

  clearPostCombatFlags(attacker, defender);
  recalculateBoard(state);
  advanceCombatAfterSingleAttack(state, attackCol);
}

function clearPostCombatFlags(
  attacker: MonsterOnBoard | null,
  defender: MonsterOnBoard | null
): void {
  if (attacker) {
    attacker.combatMods = [];
    attacker.positiveModsSuspendedNextCombat = false;
  }
  if (defender) {
    defender.combatMods = [];
    defender.positiveModsSuspendedNextCombat = false;
  }
}

function advanceCombatAfterSingleAttack(state: GameState, resolvedCol: ColumnIndex): void {
  if (state.phase !== 'COMBAT') return;
  if (state.combatColumnCursor === resolvedCol) {
    state.combatColumnCursor = (resolvedCol + 1) as ColumnIndex | 4;
  }
  advanceCombatCursorToNextAttackable(state);
}
