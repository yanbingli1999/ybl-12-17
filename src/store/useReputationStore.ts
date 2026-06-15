import { create } from 'zustand';
import type { 
  FactionId, 
  ReputationState, 
  ReputationChange,
  WantedStatus,
  ReputationEffects
} from '../types';
import { 
  createDefaultReputationState, 
  getReputationLevel,
  factions,
  FACTION_ENEMY_MAPPING,
  factionEnemyModifiers,
  getReputationActions
} from '../data/factions';
import {
  loadReputation,
  saveReputation,
  loadWantedStatuses,
  saveWantedStatuses,
  loadUnlockedUpgrades,
  saveUnlockedUpgrades
} from '../utils/storage';

interface ReputationStore extends ReputationState {
  loadSavedData: () => void;
  changeReputation: (changes: ReputationChange[]) => void;
  updateReputationFromBattle: (
    actionType: 'victory' | 'defeat' | 'flee' | 'salvage' | 'special_event',
    enemyType: string,
    difficulty: number
  ) => void;
  checkUpgradeUnlocks: () => string[];
  getReputationEffects: () => ReputationEffects;
  getWantedLevel: (factionId: FactionId) => WantedStatus['level'];
  updateWantedStatus: (factionId: FactionId, reputationValue: number) => void;
  resetReputation: () => void;
}

export const useReputationStore = create<ReputationStore>((set, get) => ({
  reputations: createDefaultReputationState().reputations,
  wantedStatuses: createDefaultReputationState().wantedStatuses,
  unlockedUpgrades: [],

  loadSavedData: () => {
    const reputations = loadReputation();
    const wantedStatuses = loadWantedStatuses();
    const unlockedUpgrades = loadUnlockedUpgrades();

    set({ reputations, wantedStatuses, unlockedUpgrades });
  },

  changeReputation: (changes) => {
    const { reputations, wantedStatuses } = get();
    const newReputations = { ...reputations };
    const newWantedStatuses = { ...wantedStatuses };

    changes.forEach(change => {
      const current = newReputations[change.factionId];
      const newValue = Math.max(-500, Math.min(9999, current.value + change.amount));
      const newLevel = getReputationLevel(newValue);

      newReputations[change.factionId] = {
        ...current,
        value: newValue,
        level: newLevel,
      };

      if (newValue < -100) {
        let wantedLevel: WantedStatus['level'] = 'low';
        let bounty = Math.abs(newValue) * 2;

        if (newValue < -400) {
          wantedLevel = 'extreme';
          bounty = Math.abs(newValue) * 5;
        } else if (newValue < -300) {
          wantedLevel = 'high';
          bounty = Math.abs(newValue) * 4;
        } else if (newValue < -200) {
          wantedLevel = 'medium';
          bounty = Math.abs(newValue) * 3;
        }

        newWantedStatuses[change.factionId] = {
          ...newWantedStatuses[change.factionId],
          level: wantedLevel,
          bounty,
        };
      } else {
        newWantedStatuses[change.factionId] = {
          ...newWantedStatuses[change.factionId],
          level: 'none',
          bounty: 0,
        };
      }
    });

    set({ reputations: newReputations, wantedStatuses: newWantedStatuses });
    saveReputation(newReputations);
    saveWantedStatuses(newWantedStatuses);

    get().checkUpgradeUnlocks();
  },

  updateReputationFromBattle: (actionType, enemyType, difficulty) => {
    const changes = getReputationActions(actionType, enemyType, difficulty);
    const reputationChanges: ReputationChange[] = [];

    const reasonMap: Record<string, string> = {
      victory: `击败 ${enemyType}`,
      defeat: `被 ${enemyType} 击败`,
      flee: `从 ${enemyType} 处撤退`,
      salvage: '打捞战利品',
      special_event: '特殊事件',
    };

    (Object.keys(changes) as FactionId[]).forEach(factionId => {
      if (changes[factionId] !== 0) {
        reputationChanges.push({
          factionId,
          amount: changes[factionId],
          reason: reasonMap[actionType],
        });
      }
    });

    if (reputationChanges.length > 0) {
      get().changeReputation(reputationChanges);
    }
  },

  checkUpgradeUnlocks: () => {
    const { reputations, unlockedUpgrades } = get();
    const newUnlocks: string[] = [];

    factions.forEach(faction => {
      const rep = reputations[faction.id];
      faction.upgrades.forEach(upgrade => {
        if (
          rep.value >= upgrade.requiredReputation && 
          !unlockedUpgrades.includes(upgrade.id)
        ) {
          newUnlocks.push(upgrade.id);
        }
      });
    });

    if (newUnlocks.length > 0) {
      const allUnlocks = [...unlockedUpgrades, ...newUnlocks];
      set({ unlockedUpgrades: allUnlocks });
      saveUnlockedUpgrades(allUnlocks);
    }

    return newUnlocks;
  },

  getReputationEffects: () => {
    const { reputations, unlockedUpgrades } = get();
    const effects: ReputationEffects = {
      rewardMultiplier: 1,
      upgradeDiscount: 0,
      attackBonus: 0,
      defenseBonus: 0,
      evasionBonus: 0,
      shieldBonus: 0,
      critDamageBonus: 0,
      autoHealPercent: 0,
      surrenderChanceBonus: {
        guild: 0,
        legion: 0,
        smuggler: 0,
        research: 0,
      },
      playerReinforcements: {
        guild: false,
        legion: false,
        smuggler: false,
        research: false,
      },
      blackMarketUnlocked: false,
      enemySpawnModifiers: {},
      enemyStatModifiers: {},
      hasReinforcements: {
        guild: false,
        legion: false,
        smuggler: false,
        research: false,
      },
      canSurrender: {
        guild: false,
        legion: false,
        smuggler: false,
        research: false,
      },
    };

    factions.forEach(faction => {
      const rep = reputations[faction.id];
      const repValue = rep.value;

      if (repValue >= 100) {
        effects.rewardMultiplier += 0.05;
      }
      if (repValue >= 300) {
        effects.rewardMultiplier += 0.1;
      }
      if (repValue >= 500) {
        effects.rewardMultiplier += 0.1;
      }

      if (repValue <= -100) {
        const modifiers = factionEnemyModifiers[faction.id];
        modifiers.forEach(mod => {
          const currentSpawn = effects.enemySpawnModifiers[mod.enemyId] || 1;
          const currentStat = effects.enemyStatModifiers[mod.enemyId] || 1;
          
          const spawnMultiplier = repValue <= -300 ? mod.spawnWeightMultiplier * 1.5 : mod.spawnWeightMultiplier;
          const statMultiplier = repValue <= -300 ? mod.statMultiplier * 1.2 : mod.statMultiplier;

          effects.enemySpawnModifiers[mod.enemyId] = Math.max(currentSpawn, spawnMultiplier);
          effects.enemyStatModifiers[mod.enemyId] = Math.max(currentStat, statMultiplier);

          if (repValue <= -200 && mod.hasReinforcements) {
            effects.hasReinforcements[faction.id] = true;
          }
        });
      }

      if (repValue >= 300) {
        effects.canSurrender[faction.id] = true;
      }
    });

    unlockedUpgrades.forEach(upgradeId => {
      const upgrade = factions
        .flatMap(f => f.upgrades)
        .find(u => u.id === upgradeId);
      
      if (upgrade) {
        const [effectType, ...effectParams] = upgrade.effect.split(':');
        
        switch (effectType) {
          case 'reward_multiplier':
            effects.rewardMultiplier += parseFloat(effectParams[0]);
            break;
          case 'enemy_spawn':
            effects.enemySpawnModifiers[effectParams[0]] = parseFloat(effectParams[1]);
            break;
          case 'upgrade_discount':
            effects.upgradeDiscount += parseFloat(effectParams[0]);
            break;
          case 'attack_bonus':
            effects.attackBonus += parseFloat(effectParams[0]);
            break;
          case 'defense_bonus':
            effects.defenseBonus += parseFloat(effectParams[0]);
            break;
          case 'evasion_bonus':
            effects.evasionBonus += parseFloat(effectParams[0]);
            break;
          case 'shield_bonus':
            effects.shieldBonus += parseFloat(effectParams[0]);
            break;
          case 'crit_damage':
            effects.critDamageBonus += parseFloat(effectParams[0]);
            break;
          case 'auto_heal':
            effects.autoHealPercent += parseFloat(effectParams[0]);
            break;
          case 'surrender_chance':
            const surrenderFaction = effectParams[0] as FactionId;
            if (effects.surrenderChanceBonus[surrenderFaction] !== undefined) {
              effects.surrenderChanceBonus[surrenderFaction] += parseFloat(effectParams[1]);
            }
            break;
          case 'reinforcement':
            const reinforceFaction = effectParams[0] as FactionId;
            if (effects.playerReinforcements[reinforceFaction] !== undefined) {
              effects.playerReinforcements[reinforceFaction] = true;
            }
            break;
          case 'black_market_unlock':
            effects.blackMarketUnlocked = true;
            break;
        }
      }
    });

    return effects;
  },

  getWantedLevel: (factionId) => {
    return get().wantedStatuses[factionId].level;
  },

  updateWantedStatus: (factionId, reputationValue) => {
    const { wantedStatuses } = get();
    const status = wantedStatuses[factionId];

    let level: WantedStatus['level'] = 'none';
    let bounty = 0;

    if (reputationValue < -100) {
      level = 'low';
      bounty = Math.abs(reputationValue) * 2;

      if (reputationValue < -400) {
        level = 'extreme';
        bounty = Math.abs(reputationValue) * 5;
      } else if (reputationValue < -300) {
        level = 'high';
        bounty = Math.abs(reputationValue) * 4;
      } else if (reputationValue < -200) {
        level = 'medium';
        bounty = Math.abs(reputationValue) * 3;
      }
    }

    const newStatuses = {
      ...wantedStatuses,
      [factionId]: { ...status, level, bounty },
    };

    set({ wantedStatuses: newStatuses });
    saveWantedStatuses(newStatuses);
  },

  resetReputation: () => {
    const defaultState = createDefaultReputationState();
    set({
      reputations: defaultState.reputations,
      wantedStatuses: defaultState.wantedStatuses,
      unlockedUpgrades: [],
    });
    saveReputation(defaultState.reputations);
    saveWantedStatuses(defaultState.wantedStatuses);
    saveUnlockedUpgrades([]);
  },
}));
