export type PlayerId = 'player' | 'ai';

export type Archetype = 'Forjadores' | 'Cinzas' | 'Colossos' | 'Neutro';

export type CardClass = 'Guerreiro' | 'Mago' | 'Guardião' | 'Ladino' | 'Monstro';

export type CardKind =
  | 'MONSTER'
  | 'INSTANT_SPELL'
  | 'PERMANENT_SPELL'
  | 'EQUIPMENT'
  | 'HAND_TRAP';

export type ColumnIndex = 0 | 1 | 2 | 3;

export interface CardDef {
  id: number; // 1..62
  code: string; // '01'..'62'
  name: string;
  archetype: Archetype;
  cardClass: CardClass;
  kind: CardKind;
  baseAtk: number | null; // null for non-monsters
  summary: string;
  effectText: string;
  counterpartText?: string;
}

export interface CardInstance {
  uid: string;
  defId: number;
  owner: PlayerId;
}

export interface PersistentModifier {
  id: string;
  sourceUid: string;
  sourceDefId: number;
  sourceName: string;
  value: number; // positive or negative
  expiresAtEndOfTurn: boolean;
  isContinuous: boolean;
}

export interface CombatModifier {
  sourceName: string;
  value: number;
}

export interface AttachedEquipment {
  instance: CardInstance;
  usedSaveOnce?: boolean; // Muralha de Pedra (34)
}

export interface MonsterOnBoard {
  instance: CardInstance;
  controller: PlayerId;
  summoner: PlayerId;
  column: ColumnIndex;
  enteredTurnNumber: number; // global turn number when placed on field
  enteredDuringControllerTurn: boolean;
  turnsSurvivedOpponent: number; // >= 1 means ready to attack & voluntary sacrifice
  hasAttackedThisTurn: boolean;
  persistentMod: PersistentModifier | null;
  combatMods: CombatModifier[];
  // Falha de Têmpera (12): suspends specific source for this target until EOT
  silencedSourceUidsUntilEot: string[];
  // Dissipar Encanto (53): cannot re-apply same continuous source in same resolution
  blockedContinuousSameBatch: string[];
  // Fratura Tectônica (36): suspends positive mods for next combat only
  positiveModsSuspendedNextCombat: boolean;
  // Oferenda de Rocha (35): cancels next LP-granting counterpart occurrence
  cancelNextCounterpartLp: boolean;
  // Raposa Astuta (46): once per turn action used
  usedOncePerTurnAbility: boolean;
  equipments: AttachedEquipment[];
}

export interface PermanentSpellOnBoard {
  instance: CardInstance;
  controller: PlayerId;
  column: ColumnIndex;
  markers: number; // Pira de Cinzas (22) max 3
  usedOncePerTurn: boolean; // Fosso de Espinhos (50)
}

export interface ColumnState {
  monster: MonsterOnBoard | null;
  spell: PermanentSpellOnBoard | null;
}

export interface PlayerState {
  id: PlayerId;
  name: string;
  pv: number;
  deck: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];
  columns: [ColumnState, ColumnState, ColumnState, ColumnState];
  personalTurnCount: number;
  normalSummonsUsedThisTurn: number;
  normalSummonsAllowedThisTurn: number;
  bonusActionUsedThisTurn: boolean;
  movedThisTurn: boolean; // Tracks Javali de Carga (42)
}

export type TurnPhase = 'DRAW' | 'MAINTENANCE' | 'ACTION' | 'COMBAT' | 'END';

export type HandTrapEventType =
  | 'SUMMON'
  | 'APPLY_EFFECT_MOVER'
  | 'APPLY_NEGATIVE_ATK_MOD'
  | 'ATTACK_DECLARE';

export interface HandTrapChainEntry {
  cardUid: string;
  defId: number;
  activator: PlayerId;
  targetMonsterUid?: string;
  swapTargetUid?: string;
  moveDestCol?: ColumnIndex;
}

export interface PendingHandTrapWindow {
  eventType: HandTrapEventType;
  initiator: PlayerId;
  priorityPlayer: PlayerId; // alternates until both pass consecutively
  consecutivePasses: number;
  usedNamesThisEvent: Record<PlayerId, number[]>;
  chain: HandTrapChainEntry[];
  // Context of pending event
  subjectMonsterUid?: string;
  subjectController?: PlayerId;
  attackCol?: ColumnIndex;
  attackerUid?: string;
  defenderUid?: string;
  isDirectAttack?: boolean;
  negativeModValue?: number;
  negativeModSourceUid?: string;
  negativeModSourceDefId?: number;
  negativeModSourceName?: string;
  negativeModExpiresEot?: boolean;
  moverDestCol?: ColumnIndex;
  moverSourceController?: PlayerId;
  // Callback identifier to resume after chain resolves
  resumeTag:
    | 'POST_SUMMON_ENTRY'
    | 'POST_MOVER_EFFECT'
    | 'POST_NEGATIVE_MOD'
    | 'POST_ATTACK_DECLARE';
  resumePayload?: Record<string, unknown>;
}

export interface PendingChoice {
  id: string;
  chooser: PlayerId;
  kind:
    | 'COLOSSUS_EQUIP_SEARCH'
    | 'FORGE_MASTER_SPELL_SEARCH'
    | 'ASH_HERALD_DESTROY_SPELL'
    | 'CORUJA_REORDER_TOP2'
    | 'FALCON_CHOOSE_COLUMN'
    | 'SOOT_HOUND_CHOOSE_TARGET'
    | 'SOOT_HOUND_CHOOSE_DEST'
    | 'EMBER_TRACKER_MOVE'
    | 'VIPER_CHOOSE_TARGET'
    | 'SEISMIC_HERALD_SWAP'
    | 'APPRENTICE_SACRIFICE_BURN'
    | 'HAND_TRAP_SUBCHOICE';
  title: string;
  description: string;
  optional: boolean;
  sourceUid?: string;
  sourceDefId?: number;
  options: Array<{
    id: string;
    label: string;
    sublabel?: string;
    defId?: number;
    column?: ColumnIndex;
    monsterUid?: string;
    spellUid?: string;
  }>;
  // For Coruja Vigia top-2 cards
  topCards?: CardInstance[];
  payload?: Record<string, unknown>;
}

export interface GameVisualEvent {
  id: number;
  type:
    | 'DRAW'
    | 'SUMMON'
    | 'ATTACK_CLASH'
    | 'DIRECT_HIT'
    | 'DAMAGE_PV'
    | 'HEAL_PV'
    | 'DESTROY'
    | 'SACRIFICE'
    | 'MOVER'
    | 'SWAP'
    | 'EQUIP'
    | 'SPELL'
    | 'HAND_TRAP'
    | 'BUFF'
    | 'DEBUFF';
  player?: PlayerId;
  column?: ColumnIndex;
  fromColumn?: ColumnIndex;
  toColumn?: ColumnIndex;
  amount?: number;
  label?: string;
  cardDefId?: number;
}

export interface LogEntry {
  id: number;
  turn: number;
  phase: TurnPhase;
  text: string;
  tone: 'neutral' | 'damage' | 'heal' | 'buff' | 'alert';
}

export interface GameState {
  turnNumber: number;
  firstPlayer: PlayerId;
  activePlayer: PlayerId;
  phase: TurnPhase;
  combatColumnCursor: ColumnIndex | 4; // 0..3 during combat, 4 when finished
  players: Record<PlayerId, PlayerState>;
  pendingHandTrap: PendingHandTrapWindow | null;
  pendingChoice: PendingChoice | null;
  // Queue of post-resolution actions when choices/handtraps interrupt flow
  actionQueue: Array<{
    type: string;
    payload: Record<string, unknown>;
  }>;
  winner: PlayerId | 'DRAW' | null;
  endReason: string | null;
  logs: LogEntry[];
  visualEvents: GameVisualEvent[];
  nextUidCounter: number;
  nextEventId: number;
}

export interface DeckDefinition {
  id: string;
  name: string;
  description: string;
  primaryArchetype: Archetype | 'Híbrido';
  isStarter: boolean;
  cardIds: number[]; // length 30
}

export interface MatchRecord {
  id: string;
  dateIso: string;
  playerDeckName: string;
  aiDeckName: string;
  result: 'WIN' | 'LOSS' | 'DRAW';
  turns: number;
  playerPv: number;
  aiPv: number;
  reason: string;
}

export interface PlayerProfile {
  gold: number;
  collection: Record<number, number>; // cardId -> owned copies (0..2+)
  customDecks: DeckDefinition[];
  history: MatchRecord[];
}
