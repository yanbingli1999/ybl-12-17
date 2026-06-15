export type CabinType = 'engine' | 'shield' | 'weapon' | 'repair' | 'scanner';

export interface Die {
  id: string;
  value: number;
  locked: boolean;
  assignedTo: CabinType | null;
  isRolling: boolean;
}

export interface Cabin {
  id: string;
  type: CabinType;
  name: string;
  level: number;
  damaged: boolean;
  cooldown: number;
  bonus: number;
  description: string;
  icon: string;
}

export interface Ship {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  attack: number;
  defense: number;
  evasion: number;
  critRate: number;
  cabins: Cabin[];
}

export type EnemyIntentType = 'attack' | 'defend' | 'charge' | 'special' | 'repair';

export interface EnemyIntent {
  type: EnemyIntentType;
  value: number;
  description: string;
  icon: string;
}

export interface EnemyAbility {
  id: string;
  name: string;
  description: string;
  cooldown: number;
  currentCooldown: number;
  damage?: number;
  effect?: string;
}

export interface Enemy {
  id: string;
  name: string;
  type: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  attack: number;
  defense: number;
  evasion: number;
  intent: EnemyIntent;
  abilities: EnemyAbility[];
  description: string;
  sprite: string;
}

export type BattleLogType = 'damage' | 'heal' | 'shield' | 'effect' | 'system' | 'crit' | 'miss';

export interface BattleLogEntry {
  id: string;
  turn: number;
  type: BattleLogType;
  source: 'player' | 'enemy' | 'system';
  message: string;
  value?: number;
  timestamp: number;
  isCrit?: boolean;
}

export type BattleResult = 'ongoing' | 'victory' | 'defeat' | 'fled' | 'surrendered';
export type BattlePhase = 'player' | 'enemy' | 'ended';

export interface BattleState {
  id: string;
  turn: number;
  phase: BattlePhase;
  player: Ship;
  enemy: Enemy;
  logs: BattleLogEntry[];
  result: BattleResult;
  startTime: number;
  endTime?: number;
  rewardPoints: number;
}

export interface GameConfig {
  overheatThreshold: number;
  shieldAbsorptionRate: number;
  critMultiplier: number;
  critBonusRate: number;
  repairCooldown: number;
  energyCostPerPoint: number;
  scanEvasionReduction: number;
  engineEvasionBonus: number;
  maxRerolls: number;
  diceCount: number;
  enemyDamageVariance: number;
}

export interface Upgrade {
  id: string;
  name: string;
  type: 'hp' | 'shield' | 'attack' | 'defense' | 'evasion' | 'crit' | 'energy' | 'cabin';
  cost: number;
  costMultiplier: number;
  effect: number;
  maxLevel: number;
  currentLevel: number;
  description: string;
  cabinType?: CabinType;
}

export interface ReplayAction {
  turn: number;
  phase: 'player' | 'enemy';
  action: string;
  payload: Record<string, unknown>;
  resultingState: BattleState;
}

export interface ReplayData {
  initialState: BattleState;
  actions: ReplayAction[];
}

export interface BattleRecord {
  id: string;
  startTime: number;
  endTime: number;
  result: BattleResult;
  turns: number;
  enemyType: string;
  enemyName: string;
  playerHpRemaining: number;
  enemyHpRemaining: number;
  replayData: ReplayData;
  rewardEarned: number;
}

export interface GameStats {
  totalBattles: number;
  victories: number;
  defeats: number;
  totalTurns: number;
  totalRewardPoints: number;
  totalDamageDealt: number;
  totalDamageTaken: number;
  currentStreak: number;
  longestStreak: number;
}

export interface GameSaveData {
  ship: Ship;
  upgrades: Upgrade[];
  config: GameConfig;
  battleHistory: BattleRecord[];
  stats: GameStats;
  rewardPoints: number;
  reputation: ReputationState;
}

export interface DiceFace {
  value: number;
  type: 'normal' | 'critical' | 'energy' | 'wild';
  effect?: string;
  color: string;
}

export interface AllocationResult {
  cabinType: CabinType;
  totalPoints: number;
  diceIds: string[];
  isOverheated: boolean;
}

export interface DamageResult {
  damage: number;
  shieldAbsorbed: number;
  isCrit: boolean;
  isMiss: boolean;
}

export type FactionId = 'guild' | 'legion' | 'smuggler' | 'research';

export type ReputationLevel = 
  | 'hated' 
  | 'hostile' 
  | 'unfriendly' 
  | 'neutral' 
  | 'friendly' 
  | 'honored' 
  | 'exalted';

export interface FactionReputation {
  factionId: FactionId;
  value: number;
  level: ReputationLevel;
}

export interface FactionUpgrade {
  id: string;
  name: string;
  description: string;
  requiredReputation: number;
  effect: string;
  unlocked: boolean;
  icon: string;
}

export interface Faction {
  id: FactionId;
  name: string;
  description: string;
  icon: string;
  color: string;
  enemies: string[];
  allies: string[];
  upgrades: FactionUpgrade[];
}

export interface ReputationChange {
  factionId: FactionId;
  amount: number;
  reason: string;
}

export interface WantedStatus {
  factionId: FactionId;
  level: 'none' | 'low' | 'medium' | 'high' | 'extreme';
  bounty: number;
}

export interface ReputationState {
  reputations: Record<FactionId, FactionReputation>;
  wantedStatuses: Record<FactionId, WantedStatus>;
  unlockedUpgrades: string[];
}

export interface ReputationEffects {
  rewardMultiplier: number;
  upgradeDiscount: number;
  attackBonus: number;
  defenseBonus: number;
  evasionBonus: number;
  shieldBonus: number;
  critDamageBonus: number;
  autoHealPercent: number;
  surrenderChanceBonus: Record<FactionId, number>;
  playerReinforcements: Record<FactionId, boolean>;
  blackMarketUnlocked: boolean;
  enemySpawnModifiers: Record<string, number>;
  enemyStatModifiers: Record<string, number>;
  hasReinforcements: Record<FactionId, boolean>;
  canSurrender: Record<FactionId, boolean>;
}

export type BattleActionType = 'victory' | 'defeat' | 'flee' | 'salvage' | 'special_event';

export interface FactionEnemyModifier {
  enemyId: string;
  spawnWeightMultiplier: number;
  statMultiplier: number;
  hasReinforcements: boolean;
  canSurrender: boolean;
}
