import type { 
  FactionId, 
  ReputationLevel, 
  ReputationEffects,
  Enemy
} from '../types';
import { 
  REPUTATION_LEVELS, 
  factions, 
  FACTION_ENEMY_MAPPING,
  factionEnemyModifiers 
} from '../data/factions';
import { enemyTemplates } from '../data/enemies';

export function getReputationLevelColor(level: ReputationLevel): string {
  return REPUTATION_LEVELS[level].color;
}

export function getReputationLevelName(level: ReputationLevel): string {
  const names: Record<ReputationLevel, string> = {
    hated: '仇恨',
    hostile: '敌对',
    unfriendly: '不友好',
    neutral: '中立',
    friendly: '友好',
    honored: '尊敬',
    exalted: '崇敬',
  };
  return names[level];
}

export function getWantedLevelName(level: string): string {
  const names: Record<string, string> = {
    none: '无',
    low: '低',
    medium: '中',
    high: '高',
    extreme: '极高',
  };
  return names[level] || '无';
}

export function getWantedLevelColor(level: string): string {
  const colors: Record<string, string> = {
    none: 'text-gray-400',
    low: 'text-yellow-500',
    medium: 'text-orange-500',
    high: 'text-red-500',
    extreme: 'text-red-600',
  };
  return colors[level] || 'text-gray-400';
}

export function getProgressToNextLevel(value: number): { current: number; next: number; percentage: number } {
  let currentLevel = REPUTATION_LEVELS.neutral;
  let nextLevel = REPUTATION_LEVELS.friendly;

  const levels = Object.entries(REPUTATION_LEVELS) as [ReputationLevel, typeof REPUTATION_LEVELS[ReputationLevel]][];
  
  for (let i = 0; i < levels.length; i++) {
    const [, range] = levels[i];
    if (value >= range.min && value <= range.max) {
      currentLevel = range;
      if (i < levels.length - 1) {
        nextLevel = levels[i + 1][1];
      } else {
        nextLevel = range;
      }
      break;
    }
  }

  const current = value - currentLevel.min;
  const total = nextLevel.min - currentLevel.min;
  const percentage = total > 0 ? Math.min(100, (current / total) * 100) : 100;

  return {
    current,
    next: total > 0 ? total : 0,
    percentage,
  };
}

export function getNextUpgrade(reputationValue: number, factionId: FactionId) {
  const faction = factions.find(f => f.id === factionId);
  if (!faction) return null;

  const lockedUpgrades = faction.upgrades.filter(u => 
    reputationValue < u.requiredReputation
  );

  if (lockedUpgrades.length === 0) return null;

  return lockedUpgrades.reduce((nearest, upgrade) => 
    upgrade.requiredReputation < nearest.requiredReputation ? upgrade : nearest
  );
}

export function calculateRewardWithReputation(
  baseReward: number,
  effects: ReputationEffects
): number {
  return Math.floor(baseReward * effects.rewardMultiplier);
}

export function getEnemyFaction(enemyType: string): FactionId | null {
  const entries = Object.entries(FACTION_ENEMY_MAPPING) as [FactionId, string[]][];
  for (const [factionId, enemies] of entries) {
    if (enemies.includes(enemyType)) {
      return factionId;
    }
  }
  return null;
}

export function applyReputationToEnemy(
  enemy: Enemy,
  effects: ReputationEffects
): Enemy {
  const statModifier = effects.enemyStatModifiers[enemy.type] || 1;
  
  if (statModifier === 1) return enemy;

  return {
    ...enemy,
    hp: Math.floor(enemy.hp * statModifier),
    maxHp: Math.floor(enemy.maxHp * statModifier),
    shield: Math.floor(enemy.shield * statModifier),
    maxShield: Math.floor(enemy.maxShield * statModifier),
    attack: Math.floor(enemy.attack * statModifier),
  };
}

export function getAvailableEnemiesWithReputation(
  difficulty: number,
  effects: ReputationEffects
): string[] {
  let availableEnemies: string[];
  
  if (difficulty <= 1) {
    availableEnemies = ['scout_drone', 'fighter'];
  } else if (difficulty <= 2) {
    availableEnemies = ['scout_drone', 'fighter', 'pirate_raider'];
  } else if (difficulty <= 3) {
    availableEnemies = ['fighter', 'pirate_raider', 'cruiser'];
  } else {
    availableEnemies = enemyTemplates.map(e => e.id);
  }

  return availableEnemies;
}

export function calculateEnemyWeights(
  enemyIds: string[],
  effects: ReputationEffects
): { id: string; weight: number }[] {
  return enemyIds.map(id => {
    const modifier = effects.enemySpawnModifiers[id] || 1;
    const baseWeight = 1;
    return {
      id,
      weight: baseWeight * modifier,
    };
  });
}

export function selectEnemyByWeight(
  weightedEnemies: { id: string; weight: number }[]
): string {
  const totalWeight = weightedEnemies.reduce((sum, e) => sum + e.weight, 0);
  let random = Math.random() * totalWeight;

  for (const enemy of weightedEnemies) {
    random -= enemy.weight;
    if (random <= 0) {
      return enemy.id;
    }
  }

  return weightedEnemies[0]?.id || 'scout_drone';
}

export function checkSurrender(
  enemy: Enemy,
  effects: ReputationEffects
): boolean {
  const enemyFaction = getEnemyFaction(enemy.type);
  if (!enemyFaction) return false;

  const hpPercent = enemy.hp / enemy.maxHp;
  if (hpPercent > 0.3) return false;

  if (effects.canSurrender[enemyFaction]) {
    let baseChance = 0.3;
    const chanceBonus = effects.surrenderChanceBonus[enemyFaction] || 0;
    return Math.random() < (baseChance + chanceBonus);
  }

  return false;
}

export function checkReinforcements(
  enemy: Enemy,
  effects: ReputationEffects
): boolean {
  const enemyFaction = getEnemyFaction(enemy.type);
  if (!enemyFaction) return false;

  return effects.hasReinforcements[enemyFaction];
}

export function getReputationChangeDescription(
  factionId: FactionId,
  amount: number
): string {
  const faction = factions.find(f => f.id === factionId);
  const sign = amount > 0 ? '+' : '';
  return `${faction?.icon || ''} ${faction?.name || factionId} ${sign}${amount}`;
}

export function formatReputationValue(value: number): string {
  if (value >= 0) return `+${value}`;
  return `${value}`;
}
