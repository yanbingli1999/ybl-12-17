import type { 
  Faction, 
  FactionId, 
  ReputationLevel, 
  FactionUpgrade,
  ReputationState,
  FactionEnemyModifier
} from '../types';

export const REPUTATION_LEVELS: Record<ReputationLevel, { min: number; max: number; color: string }> = {
  hated: { min: -500, max: -301, color: '#dc2626' },
  hostile: { min: -300, max: -101, color: '#ea580c' },
  unfriendly: { min: -100, max: -1, color: '#ca8a04' },
  neutral: { min: 0, max: 99, color: '#6b7280' },
  friendly: { min: 100, max: 299, color: '#22c55e' },
  honored: { min: 300, max: 499, color: '#06b6d4' },
  exalted: { min: 500, max: 9999, color: '#a855f7' },
};

export const FACTION_ENEMY_MAPPING: Record<FactionId, string[]> = {
  guild: ['scout_drone', 'fighter'],
  legion: ['fighter', 'cruiser'],
  smuggler: ['pirate_raider', 'scout_drone'],
  research: ['alien_mothership', 'cruiser'],
};

export const FACTION_ALLIES: Record<FactionId, FactionId[]> = {
  guild: ['research'],
  legion: ['guild'],
  smuggler: [],
  research: ['guild'],
};

export const FACTION_ENEMIES: Record<FactionId, FactionId[]> = {
  guild: ['smuggler'],
  legion: ['smuggler', 'research'],
  smuggler: ['guild', 'legion', 'research'],
  research: ['legion', 'smuggler'],
};

const guildUpgrades: FactionUpgrade[] = [
  {
    id: 'guild_trade_1',
    name: '贸易许可',
    description: '获得商会贸易许可，战斗奖励 +10%',
    requiredReputation: 100,
    effect: 'reward_multiplier:0.1',
    unlocked: false,
    icon: '📜',
  },
  {
    id: 'guild_trade_2',
    name: '高级贸易协定',
    description: '与商会签订高级协定，战斗奖励 +20%',
    requiredReputation: 300,
    effect: 'reward_multiplier:0.2',
    unlocked: false,
    icon: '🤝',
  },
  {
    id: 'guild_mercenary',
    name: '雇佣兵支援',
    description: '商会派遣雇佣兵，敌方战斗机出现率 -30%',
    requiredReputation: 200,
    effect: 'enemy_spawn:fighter:0.7',
    unlocked: false,
    icon: '⚔️',
  },
  {
    id: 'guild_discount',
    name: '会员折扣',
    description: '商会VIP会员，升级费用 -15%',
    requiredReputation: 400,
    effect: 'upgrade_discount:0.15',
    unlocked: false,
    icon: '🏷️',
  },
];

const legionUpgrades: FactionUpgrade[] = [
  {
    id: 'legion_training',
    name: '军事训练',
    description: '接受军团训练，基础攻击力 +5%',
    requiredReputation: 100,
    effect: 'attack_bonus:0.05',
    unlocked: false,
    icon: '🎖️',
  },
  {
    id: 'legion_armor',
    name: '军用装甲',
    description: '装备军团制式装甲，防御力 +10%',
    requiredReputation: 250,
    effect: 'defense_bonus:0.1',
    unlocked: false,
    icon: '🛡️',
  },
  {
    id: 'legion_intel',
    name: '军事情报',
    description: '获得军事情报支持，敌方巡洋舰出现率 -40%',
    requiredReputation: 350,
    effect: 'enemy_spawn:cruiser:0.6',
    unlocked: false,
    icon: '📡',
  },
  {
    id: 'legion_surrender',
    name: '战俘协定',
    description: '签订战俘协定，敌方军团单位生命值低于30%时可能投降',
    requiredReputation: 450,
    effect: 'surrender_chance:legion:0.3',
    unlocked: false,
    icon: '🏳️',
  },
];

const smugglerUpgrades: FactionUpgrade[] = [
  {
    id: 'smuggler_stealth',
    name: '隐身涂层',
    description: '应用走私者隐身技术，闪避率 +5%',
    requiredReputation: 100,
    effect: 'evasion_bonus:0.05',
    unlocked: false,
    icon: '👻',
  },
  {
    id: 'smuggler_market',
    name: '黑市渠道',
    description: '打通黑市渠道，获得稀有改装件渠道',
    requiredReputation: 200,
    effect: 'black_market_unlock',
    unlocked: false,
    icon: '🔌',
  },
  {
    id: 'smuggler_intel',
    name: '地下情报网',
    description: '地下情报网支持，海盗突袭者出现率 -50%',
    requiredReputation: 350,
    effect: 'enemy_spawn:pirate_raider:0.5',
    unlocked: false,
    icon: '🕵️',
  },
  {
    id: 'smuggler_reinforce',
    name: '帮派支援',
    description: '交火时可召唤走私者帮派支援',
    requiredReputation: 450,
    effect: 'reinforcement:smuggler',
    unlocked: false,
    icon: '🤙',
  },
];

const researchUpgrades: FactionUpgrade[] = [
  {
    id: 'research_shield',
    name: '实验护盾',
    description: '装备科研站实验护盾，护盾上限 +15%',
    requiredReputation: 100,
    effect: 'shield_bonus:0.15',
    unlocked: false,
    icon: '🔮',
  },
  {
    id: 'research_weapon',
    name: '等离子武器',
    description: '装备等离子武器，暴击伤害 +20%',
    requiredReputation: 250,
    effect: 'crit_damage:0.2',
    unlocked: false,
    icon: '⚡',
  },
  {
    id: 'research_scanner',
    name: '高级扫描仪',
    description: '高级扫描仪，异形母舰出现率 -30%',
    requiredReputation: 350,
    effect: 'enemy_spawn:alien_mothership:0.7',
    unlocked: false,
    icon: '📡',
  },
  {
    id: 'research_nano',
    name: '纳米修复',
    description: '纳米修复系统，每回合自动恢复 5% HP',
    requiredReputation: 500,
    effect: 'auto_heal:0.05',
    unlocked: false,
    icon: '🧬',
  },
];

export const factions: Faction[] = [
  {
    id: 'guild',
    name: '星际商会',
    description: '银河最大的商业联盟，控制着大部分贸易航线。与商会保持良好关系可以获得丰厚的贸易奖励。',
    icon: '🏛️',
    color: '#f59e0b',
    enemies: ['smuggler'],
    allies: ['research'],
    upgrades: guildUpgrades,
  },
  {
    id: 'legion',
    name: '星际军团',
    description: '银河联邦的正规军事力量，军纪严明，战力强大。与军团合作可以获得军事援助。',
    icon: '⚔️',
    color: '#dc2626',
    enemies: ['smuggler', 'research'],
    allies: ['guild'],
    upgrades: legionUpgrades,
  },
  {
    id: 'smuggler',
    name: '走私者联盟',
    description: '游离于法律之外的地下组织，控制着黑市贸易。虽然名声不佳，但能提供一些独特的装备。',
    icon: '🏴‍☠️',
    color: '#6b7280',
    enemies: ['guild', 'legion', 'research'],
    allies: [],
    upgrades: smugglerUpgrades,
  },
  {
    id: 'research',
    name: '科研站',
    description: '独立的科学研究机构，致力于探索未知科技。他们的研究成果可以大幅提升战舰性能。',
    icon: '🔬',
    color: '#06b6d4',
    enemies: ['legion', 'smuggler'],
    allies: ['guild'],
    upgrades: researchUpgrades,
  },
];

export const factionEnemyModifiers: Record<FactionId, FactionEnemyModifier[]> = {
  guild: [
    { enemyId: 'scout_drone', spawnWeightMultiplier: 1.2, statMultiplier: 1.0, hasReinforcements: false, canSurrender: false },
    { enemyId: 'fighter', spawnWeightMultiplier: 1.2, statMultiplier: 1.0, hasReinforcements: false, canSurrender: false },
  ],
  legion: [
    { enemyId: 'fighter', spawnWeightMultiplier: 1.3, statMultiplier: 1.1, hasReinforcements: true, canSurrender: true },
    { enemyId: 'cruiser', spawnWeightMultiplier: 1.3, statMultiplier: 1.15, hasReinforcements: true, canSurrender: true },
  ],
  smuggler: [
    { enemyId: 'pirate_raider', spawnWeightMultiplier: 1.5, statMultiplier: 1.2, hasReinforcements: true, canSurrender: false },
    { enemyId: 'scout_drone', spawnWeightMultiplier: 1.1, statMultiplier: 1.0, hasReinforcements: false, canSurrender: false },
  ],
  research: [
    { enemyId: 'alien_mothership', spawnWeightMultiplier: 1.4, statMultiplier: 1.25, hasReinforcements: true, canSurrender: false },
    { enemyId: 'cruiser', spawnWeightMultiplier: 1.1, statMultiplier: 1.1, hasReinforcements: false, canSurrender: false },
  ],
};

export function getFactionById(id: FactionId): Faction {
  return factions.find(f => f.id === id) || factions[0];
}

export function getReputationLevel(value: number): ReputationLevel {
  if (value <= -301) return 'hated';
  if (value <= -101) return 'hostile';
  if (value <= -1) return 'unfriendly';
  if (value <= 99) return 'neutral';
  if (value <= 299) return 'friendly';
  if (value <= 499) return 'honored';
  return 'exalted';
}

export function createDefaultReputationState(): ReputationState {
  const factionIds: FactionId[] = ['guild', 'legion', 'smuggler', 'research'];
  
  const reputations = factionIds.reduce((acc, id) => {
    acc[id] = {
      factionId: id,
      value: 0,
      level: 'neutral',
    };
    return acc;
  }, {} as Record<FactionId, typeof reputations[FactionId]>);

  const wantedStatuses = factionIds.reduce((acc, id) => {
    acc[id] = {
      factionId: id,
      level: 'none',
      bounty: 0,
    };
    return acc;
  }, {} as Record<FactionId, typeof wantedStatuses[FactionId]>);

  return {
    reputations,
    wantedStatuses,
    unlockedUpgrades: [],
  };
}

export function getReputationActions(
  actionType: 'victory' | 'defeat' | 'flee' | 'salvage' | 'special_event',
  enemyType: string,
  difficulty: number
): Record<FactionId, number> {
  const factionIds: FactionId[] = ['guild', 'legion', 'smuggler', 'research'];
  const changes: Record<FactionId, number> = {
    guild: 0,
    legion: 0,
    smuggler: 0,
    research: 0,
  };

  const enemyFactions = factionIds.filter(fId => 
    FACTION_ENEMY_MAPPING[fId].includes(enemyType)
  );

  const difficultyMultiplier = 1 + (difficulty - 1) * 0.3;

  switch (actionType) {
    case 'victory': {
      enemyFactions.forEach(fId => {
        changes[fId] = Math.floor(15 * difficultyMultiplier);
        FACTION_ALLIES[fId].forEach(allyId => {
          changes[allyId as FactionId] += Math.floor(5 * difficultyMultiplier);
        });
        FACTION_ENEMIES[fId].forEach(enemyId => {
          changes[enemyId as FactionId] -= Math.floor(10 * difficultyMultiplier);
        });
      });
      break;
    }
    case 'defeat': {
      enemyFactions.forEach(fId => {
        changes[fId] = -Math.floor(10 * difficultyMultiplier);
        FACTION_ALLIES[fId].forEach(allyId => {
          changes[allyId as FactionId] -= Math.floor(3 * difficultyMultiplier);
        });
      });
      break;
    }
    case 'flee': {
      enemyFactions.forEach(fId => {
        changes[fId] = -Math.floor(5 * difficultyMultiplier);
      });
      break;
    }
    case 'salvage': {
      changes.guild += Math.floor(10 * difficultyMultiplier);
      changes.research += Math.floor(8 * difficultyMultiplier);
      changes.smuggler -= Math.floor(5 * difficultyMultiplier);
      break;
    }
    case 'special_event': {
      changes.guild += 25;
      changes.research += 20;
      changes.legion += 15;
      changes.smuggler += 10;
      break;
    }
  }

  return changes;
}
