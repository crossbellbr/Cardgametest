import { getCardDef } from './cards';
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
  declareAttackInColumn,
  endTurn,
  findMonsterByUid,
  getAdjacentColumns,
  getAllMonsters,
  getEffectiveAtk,
  getPlayableHandTraps,
  isProtectedFromOpponentMover,
  opponentOf,
  passHandTrapPriority,
  performNormalSummon,
  performRaposaSwap,
  performVoluntaryMove,
  performVoluntarySacrifice,
  proceedToCombatPhase,
  skipCombatColumn,
} from './engine';
import { ColumnIndex, GameState, MonsterOnBoard } from './types';

export interface AiStepResult {
  acted: boolean;
  description?: string;
}

/**
 * Evaluates and executes a single Hand Trap decision for the AI if a Hand Trap window
 * currently gives priority to 'ai'.
 */
export function stepAiHandTrap(state: GameState): AiStepResult {
  const win = state.pendingHandTrap;
  if (!win || win.priorityPlayer !== 'ai') return { acted: false };

  const playable = getPlayableHandTraps(state, 'ai', win);
  if (playable.length === 0) {
    passHandTrapPriority(state, 'ai');
    return { acted: true, description: 'IA passou a janela de Hand Trap' };
  }

  for (const card of playable) {
    switch (card.defId) {
      case 57: {
        // Passo de Fuligem: push opponent's 6+ ATK summon away from Fornalha or into Terreno Instável
        if (win.subjectMonsterUid) {
          const found = findMonsterByUid(state, win.subjectMonsterUid);
          if (found) {
            const adj = getAdjacentColumns(found.column).filter(
              (c) => state.players.player.columns[c].monster === null
            );
            if (adj.length > 0) {
              // Prefer moving into Terreno Instável (49) or away from Fornalha (9)
              const scored = adj
                .map((c) => {
                  let score = 0;
                  if (state.players.ai.columns[c].spell?.instance.defId === 49) score += 4;
                  if (state.players.player.columns[c].spell?.instance.defId === 49) score += 4;
                  if (state.players.player.columns[found.column].spell?.instance.defId === 9) score += 3;
                  if (state.players.ai.columns[c].monster === null) score += 1;
                  return { col: c, score };
                })
                .sort((a, b) => b.score - a.score);
              activateHandTrapInWindow(state, 'ai', card.uid, {
                moveDestCol: scored[0].col,
              });
              return { acted: true, description: 'IA ativou Passo de Fuligem' };
            }
          }
        }
        break;
      }
      case 56: {
        // Contrapeso da Forja (+2 combat ATK on equipped defender)
        if (win.attackerUid && win.defenderUid) {
          const atkF = findMonsterByUid(state, win.attackerUid);
          const defF = findMonsterByUid(state, win.defenderUid);
          if (atkF && defF) {
            const aAtk = getEffectiveAtk(state, atkF.monster, true);
            const dAtk = getEffectiveAtk(state, defF.monster, true);
            if (dAtk < aAtk && dAtk + 2 >= aAtk) {
              activateHandTrapInWindow(state, 'ai', card.uid);
              return { acted: true, description: 'IA ativou Contrapeso da Forja' };
            }
          }
        }
        break;
      }
      case 58: {
        // Véu de Cinzas (-2 combat ATK on attacker with ATK >= 6)
        if (win.attackerUid && win.defenderUid) {
          const atkF = findMonsterByUid(state, win.attackerUid);
          const defF = findMonsterByUid(state, win.defenderUid);
          if (atkF && defF) {
            const aAtk = getEffectiveAtk(state, atkF.monster, true);
            const dAtk = getEffectiveAtk(state, defF.monster, true);
            if (aAtk >= 6 && (dAtk < aAtk && aAtk - 2 <= dAtk)) {
              activateHandTrapInWindow(state, 'ai', card.uid);
              return { acted: true, description: 'IA ativou Véu de Cinzas' };
            }
          }
        }
        break;
      }
      case 61: {
        // Instinto de Sobrevivência (-3 direct attack damage)
        if (win.attackerUid && win.isDirectAttack) {
          const atkF = findMonsterByUid(state, win.attackerUid);
          const dmg = atkF ? getEffectiveAtk(state, atkF.monster, true) : 0;
          if (dmg >= 3 || state.players.ai.pv <= dmg + 2) {
            activateHandTrapInWindow(state, 'ai', card.uid);
            return { acted: true, description: 'IA ativou Instinto de Sobrevivência' };
          }
        }
        break;
      }
      case 62: {
        // Esquiva Instintiva: swap attacked monster with stronger adjacent ally if winning/saving
        if (win.attackerUid && win.defenderUid) {
          const atkF = findMonsterByUid(state, win.attackerUid);
          const defF = findMonsterByUid(state, win.defenderUid);
          if (atkF && defF) {
            const aAtk = getEffectiveAtk(state, atkF.monster, true);
            const dAtk = getEffectiveAtk(state, defF.monster, true);
            const adj = getAdjacentColumns(defF.column)
              .map((c) => state.players.ai.columns[c].monster)
              .filter((m): m is MonsterOnBoard => m !== null);
            const better = adj.find((m) => getEffectiveAtk(state, m, true) > aAtk);
            if (dAtk < aAtk && better) {
              activateHandTrapInWindow(state, 'ai', card.uid, {
                swapTargetUid: better.instance.uid,
              });
              return { acted: true, description: 'IA ativou Esquiva Instintiva' };
            }
          }
        }
        break;
      }
      case 55: {
        // Rebitagem de Emergência: protect buffed/equipped monster from opponent Mover
        if (win.subjectMonsterUid) {
          const found = findMonsterByUid(state, win.subjectMonsterUid);
          if (
            found &&
            (found.monster.equipments.length > 0 ||
              (found.monster.persistentMod?.value ?? 0) > 0)
          ) {
            activateHandTrapInWindow(state, 'ai', card.uid);
            return { acted: true, description: 'IA ativou Rebitagem de Emergência' };
          }
        }
        break;
      }
      case 60: {
        // Juramento do Monólito: swap instead of Mover
        if (win.subjectMonsterUid) {
          const found = findMonsterByUid(state, win.subjectMonsterUid);
          if (found) {
            const adj = getAdjacentColumns(found.column)
              .map((c) => state.players.ai.columns[c].monster)
              .filter((m): m is MonsterOnBoard => m !== null);
            if (adj.length > 0) {
              activateHandTrapInWindow(state, 'ai', card.uid, {
                swapTargetUid: adj[0].instance.uid,
              });
              return { acted: true, description: 'IA ativou Juramento do Monólito' };
            }
          }
        }
        break;
      }
      case 59: {
        // Lastro de Basalto
        if (win.subjectMonsterUid) {
          const found = findMonsterByUid(state, win.subjectMonsterUid);
          if (found && state.players.player.pv < 19) {
            activateHandTrapInWindow(state, 'ai', card.uid);
            return { acted: true, description: 'IA ativou Lastro de Basalto' };
          }
        }
        break;
      }
    }
  }

  passHandTrapPriority(state, 'ai');
  return { acted: true, description: 'IA passou prioridade' };
}

/**
 * Performs ONE discrete tactical decision for the AI during its own turn.
 * Calling this repeatedly on a 450ms–600ms interval lets the human player watch
 * every summon, spell, equipment, movement, and attack cleanly!
 */
export function stepAiTurn(state: GameState): AiStepResult {
  if (state.winner) return { acted: false };

  if (state.pendingHandTrap) {
    if (state.pendingHandTrap.priorityPlayer === 'ai') {
      return stepAiHandTrap(state);
    }
    return { acted: false };
  }

  if (state.activePlayer !== 'ai' || state.pendingChoice) {
    return { acted: false };
  }

  const ai = state.players.ai;
  const player = state.players.player;

  if (state.phase === 'ACTION') {
    // 1. Place high-value Permanent Spells first (Fornalha da Linha 9 before summoning!)
    const permSpells = ai.hand.filter((c) => getCardDef(c.defId).kind === 'PERMANENT_SPELL');
    for (const sp of permSpells) {
      if (!canActivateSpellOrEquip(state, 'ai', sp.uid).ok) continue;
      const validCols = ([0, 1, 2, 3] as ColumnIndex[]).filter((c) => {
        if (ai.columns[c].spell !== null) return false;
        const m = ai.columns[c].monster;
        return !(m && m.instance.defId === 28);
      });
      if (validCols.length === 0) continue;

      let chosenCol = validCols[0];
      if (sp.defId === 9) {
        // Prefer column with empty monster zone so we can summon into Fornalha immediately
        chosenCol =
          validCols.find((c) => ai.columns[c].monster === null) ?? validCols[0];
      } else if (sp.defId === 49 || sp.defId === 50) {
        // Prefer column facing opponent empty slot or low-ATK monster
        chosenCol =
          validCols.find(
            (c) =>
              !player.columns[c].monster ||
              getEffectiveAtk(state, player.columns[c].monster!, false) <= 4
          ) ?? validCols[0];
      }
      if (activateSpellOrEquip(state, 'ai', sp.uid, { column: chosenCol })) {
        return { acted: true, description: `IA ativou ${getCardDef(sp.defId).name}` };
      }
    }

    // 2. Normal Summon decision (respecting Rule R1 & synergies)
    if (ai.normalSummonsUsedThisTurn < ai.normalSummonsAllowedThisTurn) {
      const monstersInHand = ai.hand.filter((c) => getCardDef(c.defId).kind === 'MONSTER');
      const summonable = monstersInHand.filter((c) =>
        ([0, 1, 2, 3] as ColumnIndex[]).some((col) => canNormalSummon(state, 'ai', c.uid, col).ok)
      );

      if (summonable.length > 0) {
        // Score each (monster, column) pair
        let bestScore = -999;
        let bestPair: { cardUid: string; col: ColumnIndex; name: string } | null = null;

        const hasTitan = getAllMonsters(state, 'ai').some(
          (m) => (getCardDef(m.instance.defId).baseAtk ?? 0) >= 7
        );
        const hasWarriorOrGuard = getAllMonsters(state, 'ai').some((m) => {
          const cl = getCardDef(m.instance.defId).cardClass;
          return cl === 'Guerreiro' || cl === 'Guardião';
        });

        for (const card of summonable) {
          const def = getCardDef(card.defId);
          for (const col of [0, 1, 2, 3] as ColumnIndex[]) {
            if (!canNormalSummon(state, 'ai', card.uid, col).ok) continue;
            let score = (def.baseAtk ?? 0) * 10;

            // Synergy bonuses
            if (def.id === 29 && hasTitan) score += 22; // Escavador de Rocha draw
            if (def.id === 6 && hasWarriorOrGuard) score += 20; // Operário Fundidor +2
            if (def.id === 38 && (col === 0 || col === 3)) score += 12; // Lobo das Colunas
            if (def.id === 1) score += 18; // Colosso da Bigorna tutor
            if (def.id === 2) score += 14; // Mestre da Forja tutor
            if (def.id === 25 && ai.pv <= 5) score -= 40; // Avoid Titã suicide at low PV
            if (def.id === 26 && col === 3) score -= 5;
            if (def.id === 15) {
              // Cão de Fuligem better if opponent has buffed/equipped monster to Mover
              const hasOppThreat = getAllMonsters(state, 'player').some(
                (m) => !isProtectedFromOpponentMover(state, m)
              );
              if (hasOppThreat) score += 15;
            }
            if (def.id === 40 && player.columns[col].monster?.persistentMod === null) {
              score += 12; // Víbora da Fenda hits same column
            }

            // Column scoring
            if (ai.columns[col].spell?.instance.defId === 9) score += 10; // Fornalha
            if (
              ai.columns[col].spell?.instance.defId === 49 ||
              player.columns[col].spell?.instance.defId === 49
            ) {
              score -= 10; // Avoid Terreno Instável
            }
            const oppMon = player.columns[col].monster;
            if (oppMon) {
              const oppAtk = getEffectiveAtk(state, oppMon, false);
              if ((def.baseAtk ?? 0) > oppAtk) score += 14;
              else if ((def.baseAtk ?? 0) === oppAtk) score += 2;
              else score -= 6;
            } else {
              score += 6; // Open lane
            }

            if (score > bestScore) {
              bestScore = score;
              bestPair = { cardUid: card.uid, col, name: def.name };
            }
          }
        }

        if (bestPair && performNormalSummon(state, 'ai', bestPair.cardUid, bestPair.col)) {
          return { acted: true, description: `IA invocou ${bestPair.name}` };
        }
      }
    }

    // 3. Equipments & Beneficial Instant Spells
    for (const card of [...ai.hand]) {
      const def = getCardDef(card.defId);
      if (def.kind === 'EQUIPMENT') {
        if (!canActivateSpellOrEquip(state, 'ai', card.uid).ok) continue;
        const allies = getAllMonsters(state, 'ai').filter((m) =>
          def.id === 7 ? m.persistentMod === null : true
        );
        if (allies.length === 0) continue;
        // Prefer Sentinela de Aço (4) for Mover immunity, or highest ATK / threatened ally
        const target =
          allies.sort((a, b) => {
            const aBonus = a.instance.defId === 4 ? 10 : 0;
            const bBonus = b.instance.defId === 4 ? 10 : 0;
            return (
              bBonus +
              getEffectiveAtk(state, b, false) -
              (aBonus + getEffectiveAtk(state, a, false))
            );
          })[0];
        if (
          activateSpellOrEquip(state, 'ai', card.uid, {
            targetMonsterUid: target.instance.uid,
          })
        ) {
          return { acted: true, description: `IA equipou ${def.name}` };
        }
      }

      if (def.kind === 'INSTANT_SPELL') {
        if (!canActivateSpellOrEquip(state, 'ai', card.uid).ok) continue;
        switch (def.id) {
          case 10: {
            // Desmontar Peça
            if (activateSpellOrEquip(state, 'ai', card.uid)) {
              return { acted: true, description: 'IA ativou Desmontar Peça' };
            }
            break;
          }
          case 11: {
            // Reparo de Campo: use when missing PV >= 2
            if (ai.pv <= 18 && activateSpellOrEquip(state, 'ai', card.uid)) {
              return { acted: true, description: 'IA ativou Reparo de Campo' };
            }
            break;
          }
          case 12: {
            // Falha de Têmpera: target enemy with positive persistent mod
            const target = getAllMonsters(state, 'player')
              .filter((m) => (m.persistentMod?.value ?? 0) > 0)
              .sort((a, b) => getEffectiveAtk(state, b, false) - getEffectiveAtk(state, a, false))[0];
            if (
              target &&
              activateSpellOrEquip(state, 'ai', card.uid, {
                targetMonsterUid: target.instance.uid,
              })
            ) {
              return { acted: true, description: 'IA ativou Falha de Têmpera' };
            }
            break;
          }
          case 19: {
            // Rajada Repulsora: target enemy with equipment or positive mod
            const elig = getAllMonsters(state, 'player').filter(
              (m) => !isProtectedFromOpponentMover(state, m)
            );
            const target = elig.sort(
              (a, b) =>
                b.equipments.length * 10 +
                (b.persistentMod?.value ?? 0) * 5 -
                (a.equipments.length * 10 + (a.persistentMod?.value ?? 0) * 5)
            )[0];
            const emptyCol = ([0, 1, 2, 3] as ColumnIndex[]).find(
              (c) => player.columns[c].monster === null
            );
            if (
              target &&
              emptyCol !== undefined &&
              (target.equipments.length > 0 || (target.persistentMod?.value ?? 0) > 0) &&
              activateSpellOrEquip(state, 'ai', card.uid, {
                targetMonsterUid: target.instance.uid,
                destColumn: emptyCol,
              })
            ) {
              return { acted: true, description: 'IA ativou Rajada Repulsora' };
            }
            break;
          }
          case 20: {
            // Fagulha de Ruptura
            if (activateSpellOrEquip(state, 'ai', card.uid)) {
              return { acted: true, description: 'IA ativou Fagulha de Ruptura' };
            }
            break;
          }
          case 21: {
            // Fumaça Cegante
            const target = getAllMonsters(state, 'player')
              .filter((m) => m.persistentMod === null)
              .sort((a, b) => getEffectiveAtk(state, b, false) - getEffectiveAtk(state, a, false))[0];
            if (
              target &&
              activateSpellOrEquip(state, 'ai', card.uid, {
                targetMonsterUid: target.instance.uid,
              })
            ) {
              return { acted: true, description: 'IA ativou Fumaça Cegante' };
            }
            break;
          }
          case 24: {
            // Extinção de Chamas: pick column where player has perm spell/equip and AI doesn't
            const goodCol = ([0, 1, 2, 3] as ColumnIndex[]).find((c) => {
              const pHas =
                player.columns[c].spell !== null ||
                (player.columns[c].monster?.equipments.length ?? 0) > 0;
              const aHas =
                ai.columns[c].spell !== null ||
                (ai.columns[c].monster?.equipments.length ?? 0) > 0;
              return pHas && !aHas;
            });
            if (
              goodCol !== undefined &&
              activateSpellOrEquip(state, 'ai', card.uid, { column: goodCol })
            ) {
              return { acted: true, description: 'IA ativou Extinção de Chamas' };
            }
            break;
          }
          case 33: {
            // Tremor de Terra: only if more player monsters <= 3 ATK than AI monsters <= 3 ATK
            const pWeak = getAllMonsters(state, 'player').filter(
              (m) => getEffectiveAtk(state, m, false) <= 3
            ).length;
            const aWeak = getAllMonsters(state, 'ai').filter(
              (m) => getEffectiveAtk(state, m, false) <= 3
            ).length;
            if (pWeak > aWeak && activateSpellOrEquip(state, 'ai', card.uid)) {
              return { acted: true, description: 'IA ativou Tremor de Terra' };
            }
            break;
          }
          case 35: {
            // Oferenda de Rocha
            if (activateSpellOrEquip(state, 'ai', card.uid)) {
              return { acted: true, description: 'IA ativou Oferenda de Rocha' };
            }
            break;
          }
          case 36: {
            // Fratura Tectônica
            const target = getAllMonsters(state, 'player')
              .filter((m) => (m.persistentMod?.value ?? 0) > 0)
              .sort((a, b) => getEffectiveAtk(state, b, false) - getEffectiveAtk(state, a, false))[0];
            if (
              target &&
              activateSpellOrEquip(state, 'ai', card.uid, {
                targetMonsterUid: target.instance.uid,
              })
            ) {
              return { acted: true, description: 'IA ativou Fratura Tectônica' };
            }
            break;
          }
          case 51: {
            // Instinto de Matilha
            const target = getAllMonsters(state, 'ai').find(
              (m) =>
                getCardDef(m.instance.defId).cardClass === 'Monstro' &&
                m.persistentMod === null
            );
            if (
              target &&
              activateSpellOrEquip(state, 'ai', card.uid, {
                targetMonsterUid: target.instance.uid,
              })
            ) {
              return { acted: true, description: 'IA ativou Instinto de Matilha' };
            }
            break;
          }
          case 53: {
            // Dissipar Encanto: target opponent monster with positive persistent mod
            const target = getAllMonsters(state, 'player').find(
              (m) => (m.persistentMod?.value ?? 0) > 0
            );
            if (
              target &&
              activateSpellOrEquip(state, 'ai', card.uid, {
                targetMonsterUid: target.instance.uid,
              })
            ) {
              return { acted: true, description: 'IA ativou Dissipar Encanto' };
            }
            break;
          }
          case 54: {
            // Fôlego do Caçador
            if (ai.pv <= 18 && activateSpellOrEquip(state, 'ai', card.uid)) {
              return { acted: true, description: 'IA ativou Fôlego do Caçador' };
            }
            break;
          }
        }
      }
    }

    // 4. Raposa Astuta (46) Swap if it creates a winning clash
    for (let c = 0; c < 4; c++) {
      const m = ai.columns[c].monster;
      if (m && m.instance.defId === 46 && !m.usedOncePerTurnAbility) {
        for (const adj of getAdjacentColumns(c as ColumnIndex)) {
          if (canActivateRaposaSwap(state, 'ai', c as ColumnIndex, adj)) {
            const partner = ai.columns[adj].monster!;
            const oppAtFox = player.columns[c].monster;
            const oppAtPartner = player.columns[adj].monster;
            const partnerAtk = getEffectiveAtk(state, partner, false);
            if (
              oppAtFox &&
              partnerAtk > getEffectiveAtk(state, oppAtFox, false) &&
              (!oppAtPartner || getEffectiveAtk(state, m, false) >= getEffectiveAtk(state, oppAtPartner, false))
            ) {
              performRaposaSwap(state, 'ai', c as ColumnIndex, adj);
              return { acted: true, description: 'IA usou Troca de Posição da Raposa Astuta' };
            }
          }
        }
      }
    }

    // 5. Bonus Action: Sacrifice Corvo Carniceiro / Aprendiz da Bigorna (prepared) or Mover if helpful
    if (!ai.bonusActionUsedThisTurn) {
      for (let c = 0; c < 4; c++) {
        const m = ai.columns[c].monster;
        if (
          m &&
          (m.instance.defId === 37 || m.instance.defId === 5) &&
          canVoluntarySacrifice(state, 'ai', c as ColumnIndex).ok
        ) {
          performVoluntarySacrifice(state, 'ai', c as ColumnIndex);
          return {
            acted: true,
            description: `IA sacrificou ${getCardDef(m.instance.defId).name}`,
          };
        }
      }

      // Check voluntary Mover only when monster has no equipments and current lane is unfavorable while empty lane wins
      if (canControllerUseMover(state, 'ai')) {
        for (let c = 0; c < 4; c++) {
          const m = ai.columns[c].monster;
          if (!m || m.equipments.length > 0 || m.persistentMod !== null) continue;
          if (m.instance.defId === 42) continue; // Keep Javali de Carga combat buff
          const oppHere = player.columns[c].monster;
          if (!oppHere) continue;
          const mAtk = getEffectiveAtk(state, m, false);
          const oAtk = getEffectiveAtk(state, oppHere, false);
          if (mAtk < oAtk) {
            const betterEmpty = ([0, 1, 2, 3] as ColumnIndex[]).find((dest) => {
              if (!canVoluntaryMove(state, 'ai', c as ColumnIndex, dest).ok) return false;
              const oppThere = player.columns[dest].monster;
              return oppThere !== null && mAtk > getEffectiveAtk(state, oppThere, false);
            });
            if (betterEmpty !== undefined) {
              performVoluntaryMove(state, 'ai', c as ColumnIndex, betterEmpty);
              return { acted: true, description: 'IA realizou Mover tático' };
            }
          }
        }
      }
    }

    // End Action Phase -> go to Combat (or End Turn if Turn 1 & first player)
    proceedToCombatPhase(state);
    return { acted: true, description: 'IA encerrou a Fase de Ação' };
  }

  if (state.phase === 'COMBAT') {
    if (state.combatColumnCursor >= 4) {
      endTurn(state);
      return { acted: true, description: 'IA encerrou o turno' };
    }

    const col = state.combatColumnCursor as ColumnIndex;
    const attacker = ai.columns[col].monster;
    if (!attacker || !canDeclareAttackInColumn(state, 'ai', col)) {
      skipCombatColumn(state, 'ai');
      return { acted: true };
    }

    const oppHasMonsters = getAllMonsters(state, 'player').length > 0;
    const defender = player.columns[col].monster;

    if (!defender) {
      if (!oppHasMonsters) {
        // Direct attack!
        declareAttackInColumn(state, 'ai', col);
        return { acted: true, description: `IA declarou ataque direto na Coluna ${col + 1}` };
      } else {
        // Empty column while player has monsters elsewhere -> skip so we don't trigger Fosso de Espinhos needlessly
        skipCombatColumn(state, 'ai');
        return { acted: true, description: `IA pulou ataque na Coluna ${col + 1}` };
      }
    }

    // Evaluate combat clash
    let aiAtk = getEffectiveAtk(state, attacker, true);
    if (attacker.instance.defId === 42 && !ai.movedThisTurn) aiAtk += 1;
    const defAtk = getEffectiveAtk(state, defender, true);
    if (attacker.instance.defId === 31 && defAtk >= 5) aiAtk += 2;

    const shouldAttack =
      aiAtk > defAtk ||
      (aiAtk === defAtk && (getCardDef(defender.instance.defId).baseAtk ?? 0) >= (getCardDef(attacker.instance.defId).baseAtk ?? 0)) ||
      (aiAtk < defAtk && attacker.instance.defId === 39 && player.pv <= 1);

    if (shouldAttack) {
      declareAttackInColumn(state, 'ai', col);
      return { acted: true, description: `IA atacou na Coluna ${col + 1}` };
    } else {
      skipCombatColumn(state, 'ai');
      return { acted: true, description: `IA manteve posição na Coluna ${col + 1}` };
    }
  }

  return { acted: false };
}
