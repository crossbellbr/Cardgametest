import { CARDS, STARTER_DECKS } from './cards';
import { MatchRecord, PlayerProfile } from './types';

const STORAGE_KEY = 'forja_cinzas_profile_v47';

export const BOOSTER_COST = 50;
export const REWARD_WIN = 60;
export const REWARD_DRAW = 30;
export const REWARD_LOSS = 25;

export function createDefaultProfile(): PlayerProfile {
  // Starter deck 01 (Aço da Bigorna) + core Neutros start unlocked in the player's
  // Deck Builder collection (~26 unique cards). All 4 starter decks are always
  // selectable in Duel mode, while Booster Packs unlock the remaining Cinzas,
  // Colossos, and rare Hand Traps for custom deck building!
  const collection: Record<number, number> = {};
  for (const card of CARDS) {
    collection[card.id] = 0;
  }
  const starterPool = [STARTER_DECKS[0], STARTER_DECKS[3]];
  for (const deck of starterPool) {
    const counts: Record<number, number> = {};
    for (const id of deck.cardIds) {
      counts[id] = (counts[id] ?? 0) + 1;
    }
    for (const [idStr, count] of Object.entries(counts)) {
      const id = Number(idStr);
      collection[id] = Math.max(collection[id] ?? 0, count);
    }
  }

  return {
    gold: 150, // Enough for 3 immediate booster packs!
    collection,
    customDecks: [],
    history: [],
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultProfile();
      saveProfile(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as PlayerProfile;
    if (!parsed || typeof parsed.gold !== 'number' || !parsed.collection) {
      return createDefaultProfile();
    }
    return parsed;
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function openBoosterPack(
  profile: PlayerProfile,
  rng: () => number = Math.random
): { updatedProfile: PlayerProfile; pulledCardIds: number[] } | null {
  if (profile.gold < BOOSTER_COST) return null;

  const baseMonstersAndSpells = CARDS.filter((c) => c.id <= 54);
  const rareOrHandTrapPool = CARDS.filter(
    (c) => c.id >= 55 || (c.baseAtk ?? 0) >= 6 || c.kind === 'PERMANENT_SPELL'
  );

  const pulled: number[] = [];
  // First 4 slots: weighted toward unowned or <2 copies, from general pool
  for (let i = 0; i < 4; i++) {
    const missing = CARDS.filter((c) => (profile.collection[c.id] ?? 0) < 2);
    const pool =
      missing.length > 0 && rng() < 0.55 ? missing : baseMonstersAndSpells;
    const pick = pool[Math.floor(rng() * pool.length)];
    pulled.push(pick.id);
  }
  // 5th slot: guaranteed Hand Trap or Heavy / Permanent card
  const missingRare = rareOrHandTrapPool.filter(
    (c) => (profile.collection[c.id] ?? 0) < 2
  );
  const slot5Pool =
    missingRare.length > 0 && rng() < 0.65 ? missingRare : rareOrHandTrapPool;
  const pick5 = slot5Pool[Math.floor(rng() * slot5Pool.length)];
  pulled.push(pick5.id);

  const nextCollection = { ...profile.collection };
  for (const id of pulled) {
    nextCollection[id] = (nextCollection[id] ?? 0) + 1;
  }

  const updatedProfile: PlayerProfile = {
    ...profile,
    gold: profile.gold - BOOSTER_COST,
    collection: nextCollection,
  };
  saveProfile(updatedProfile);
  return { updatedProfile, pulledCardIds: pulled };
}

export function recordMatchOutcome(
  profile: PlayerProfile,
  record: MatchRecord
): { updatedProfile: PlayerProfile; goldEarned: number } {
  const goldEarned =
    record.result === 'WIN'
      ? REWARD_WIN
      : record.result === 'DRAW'
        ? REWARD_DRAW
        : REWARD_LOSS;

  const updatedProfile: PlayerProfile = {
    ...profile,
    gold: profile.gold + goldEarned,
    history: [record, ...profile.history].slice(0, 50),
  };
  saveProfile(updatedProfile);
  return { updatedProfile, goldEarned };
}
