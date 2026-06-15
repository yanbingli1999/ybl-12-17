import React, { useState } from 'react';
import { 
  Star, 
  AlertTriangle, 
  Lock, 
  Unlock, 
  ChevronDown, 
  ChevronUp,
  Users,
  Swords,
  Handshake,
  Target
} from 'lucide-react';
import { useReputationStore } from '../store/useReputationStore';
import { factions, REPUTATION_LEVELS, FACTION_ALLIES, FACTION_ENEMIES } from '../data/factions';
import { 
  getReputationLevelName, 
  getWantedLevelName, 
  getWantedLevelColor,
  getProgressToNextLevel,
  getNextUpgrade,
  formatReputationValue
} from '../utils/reputation';
import type { FactionId } from '../types';

const factionIcons: Record<FactionId, React.ReactNode> = {
  guild: <Users className="w-5 h-5" />,
  legion: <Swords className="w-5 h-5" />,
  smuggler: <Target className="w-5 h-5" />,
  research: <Handshake className="w-5 h-5" />,
};

export const ReputationPage: React.FC = () => {
  const { reputations, wantedStatuses, unlockedUpgrades, getReputationEffects } = useReputationStore();
  const [expandedFaction, setExpandedFaction] = useState<FactionId | null>(null);
  const effects = getReputationEffects();

  const toggleFaction = (factionId: FactionId) => {
    setExpandedFaction(expandedFaction === factionId ? null : factionId);
  };

  const getRelationColor = (value: number): string => {
    if (value >= 300) return 'text-neon-cyan';
    if (value >= 100) return 'text-neon-green';
    if (value >= 0) return 'text-gray-400';
    if (value >= -100) return 'text-yellow-500';
    if (value >= -300) return 'text-orange-500';
    return 'text-red-500';
  };

  const getProgressBarColor = (value: number): string => {
    if (value >= 500) return 'bg-purple-500';
    if (value >= 300) return 'bg-cyan-500';
    if (value >= 100) return 'bg-green-500';
    if (value >= 0) return 'bg-gray-500';
    if (value >= -100) return 'bg-yellow-500';
    if (value >= -300) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const totalWantedBounty = Object.values(wantedStatuses).reduce((sum, w) => sum + w.bounty, 0);
  const hasAnyWanted = Object.values(wantedStatuses).some(w => w.level !== 'none');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-display font-bold text-neon-blue">
          星际派系声望
        </h2>
        <div className="flex items-center gap-4">
          {hasAnyWanted && (
            <div className="flex items-center gap-2 bg-red-900/30 border border-red-500/50 px-4 py-2 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <span className="text-red-400 font-display">
                通缉赏金: <span className="text-neon-yellow">{totalWantedBounty}</span>
              </span>
            </div>
          )}
          <div className="flex items-center gap-2 bg-space-800 px-4 py-2 rounded-lg">
            <Star className="w-5 h-5 text-neon-purple" />
            <span className="text-sm text-gray-400">奖励倍率:</span>
            <span className="text-xl font-display font-bold text-neon-purple">
              x{effects.rewardMultiplier.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        {factions.map(faction => {
          const rep = reputations[faction.id];
          const wanted = wantedStatuses[faction.id];
          const progress = getProgressToNextLevel(rep.value);
          const nextUpgrade = getNextUpgrade(rep.value, faction.id);
          const isExpanded = expandedFaction === faction.id;

          return (
            <div 
              key={faction.id}
              className="glass-panel neon-border rounded-xl overflow-hidden"
              style={{ borderColor: faction.color + '50' }}
            >
              <div 
                className="p-4 cursor-pointer hover:bg-space-800/50 transition-colors"
                onClick={() => toggleFaction(faction.id)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{faction.icon}</span>
                    <div>
                      <h3 className="font-display font-bold" style={{ color: faction.color }}>
                        {faction.name}
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${getRelationColor(rep.value)}`}>
                          {getReputationLevelName(rep.level)}
                        </span>
                        <span className={`text-sm font-display ${getRelationColor(rep.value)}`}>
                          {formatReputationValue(rep.value)}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </div>

                <div className="space-y-2">
                  <div className="h-2 bg-space-900 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${getProgressBarColor(rep.value)}`}
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                  {progress.next > 0 && (
                    <div className="text-xs text-gray-500 text-right">
                      下一阶段还需: {progress.next - progress.current}
                    </div>
                  )}
                </div>

                {wanted.level !== 'none' && (
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <AlertTriangle className={`w-4 h-4 ${getWantedLevelColor(wanted.level)}`} />
                    <span className={getWantedLevelColor(wanted.level)}>
                      通缉等级: {getWantedLevelName(wanted.level)}
                    </span>
                    <span className="text-neon-yellow">
                      赏金: {wanted.bounty}
                    </span>
                  </div>
                )}
              </div>

              {isExpanded && (
                <div className="border-t border-space-700 p-4 bg-space-900/50">
                  <p className="text-sm text-gray-400 mb-4">{faction.description}</p>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <h4 className="text-xs font-medium text-neon-green mb-2">盟友</h4>
                      <div className="flex flex-wrap gap-1">
                        {FACTION_ALLIES[faction.id].length > 0 ? (
                          FACTION_ALLIES[faction.id].map(allyId => {
                            const ally = factions.find(f => f.id === allyId);
                            return (
                              <span 
                                key={allyId}
                                className="text-xs bg-green-900/30 text-green-400 px-2 py-1 rounded"
                              >
                                {ally?.icon} {ally?.name}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-xs text-gray-600">无</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-medium text-neon-red mb-2">敌对</h4>
                      <div className="flex flex-wrap gap-1">
                        {FACTION_ENEMIES[faction.id].length > 0 ? (
                          FACTION_ENEMIES[faction.id].map(enemyId => {
                            const enemy = factions.find(f => f.id === enemyId);
                            return (
                              <span 
                                key={enemyId}
                                className="text-xs bg-red-900/30 text-red-400 px-2 py-1 rounded"
                              >
                                {enemy?.icon} {enemy?.name}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-xs text-gray-600">无</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <h4 className="text-sm font-display font-bold text-neon-purple mb-3">
                    派系升级
                  </h4>
                  <div className="space-y-2">
                    {faction.upgrades.map(upgrade => {
                      const isUnlocked = unlockedUpgrades.includes(upgrade.id);
                      const canUnlock = rep.value >= upgrade.requiredReputation;

                      return (
                        <div 
                          key={upgrade.id}
                          className={`p-3 rounded-lg border transition-all ${
                            isUnlocked 
                              ? 'bg-green-900/20 border-green-500/30' 
                              : canUnlock
                                ? 'bg-yellow-900/20 border-yellow-500/30'
                                : 'bg-space-800/50 border-space-700'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-2xl">{upgrade.icon}</span>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <h5 className={`font-medium ${
                                  isUnlocked ? 'text-green-400' : canUnlock ? 'text-yellow-400' : 'text-gray-400'
                                }`}>
                                  {upgrade.name}
                                </h5>
                                {isUnlocked ? (
                                  <Unlock className="w-4 h-4 text-green-400" />
                                ) : (
                                  <Lock className={`w-4 h-4 ${canUnlock ? 'text-yellow-400' : 'text-gray-600'}`} />
                                )}
                              </div>
                              <p className="text-xs text-gray-500 mt-1">{upgrade.description}</p>
                              <div className="flex items-center justify-between mt-2">
                                <span className="text-xs text-gray-500">
                                  需要声望: {upgrade.requiredReputation}
                                </span>
                                {!isUnlocked && !canUnlock && (
                                  <span className="text-xs text-gray-600">
                                    还差: {upgrade.requiredReputation - rep.value}
                                  </span>
                                )}
                                {canUnlock && !isUnlocked && (
                                  <span className="text-xs text-yellow-400">
                                    已达成条件！
                                  </span>
                                )}
                                {isUnlocked && (
                                  <span className="text-xs text-green-400">
                                    已解锁
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {nextUpgrade && !unlockedUpgrades.includes(nextUpgrade.id) && (
                    <div className="mt-4 p-3 bg-space-800 rounded-lg border border-neon-purple/30">
                      <div className="flex items-center gap-2 mb-2">
                        <Star className="w-4 h-4 text-neon-purple" />
                        <span className="text-sm font-medium text-neon-purple">下一解锁</span>
                      </div>
                      <p className="text-xs text-gray-400">
                        声望达到 {nextUpgrade.requiredReputation} 时解锁: {nextUpgrade.name}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel neon-border p-4 rounded-xl">
          <h3 className="text-lg font-display font-bold text-neon-green mb-4">
            声望效果
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-space-800/50 rounded-lg">
              <span className="text-gray-300">奖励倍率</span>
              <span className="text-neon-purple font-display font-bold">
                x{effects.rewardMultiplier.toFixed(2)}
              </span>
            </div>

            {(effects.attackBonus > 0 || effects.defenseBonus > 0 || effects.evasionBonus > 0 || 
              effects.shieldBonus > 0 || effects.critDamageBonus > 0 || effects.autoHealPercent > 0 ||
              effects.upgradeDiscount > 0) && (
              <div className="p-3 bg-green-900/10 border border-green-500/30 rounded-lg">
                <h4 className="text-sm font-medium text-neon-green mb-2">派系加成效果</h4>
                <div className="space-y-1">
                  {effects.attackBonus > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">攻击力加成</span>
                      <span className="text-green-400">+{(effects.attackBonus * 100).toFixed(0)}%</span>
                    </div>
                  )}
                  {effects.defenseBonus > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">防御力加成</span>
                      <span className="text-green-400">+{(effects.defenseBonus * 100).toFixed(0)}%</span>
                    </div>
                  )}
                  {effects.evasionBonus > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">闪避率加成</span>
                      <span className="text-green-400">+{(effects.evasionBonus * 100).toFixed(0)}%</span>
                    </div>
                  )}
                  {effects.shieldBonus > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">护盾上限加成</span>
                      <span className="text-green-400">+{(effects.shieldBonus * 100).toFixed(0)}%</span>
                    </div>
                  )}
                  {effects.critDamageBonus > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">暴击率加成</span>
                      <span className="text-green-400">+{(effects.critDamageBonus * 100).toFixed(0)}%</span>
                    </div>
                  )}
                  {effects.autoHealPercent > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">每回合自动治疗</span>
                      <span className="text-green-400">+{(effects.autoHealPercent * 100).toFixed(0)}% HP</span>
                    </div>
                  )}
                  {effects.upgradeDiscount > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">升级费用折扣</span>
                      <span className="text-green-400">-{(effects.upgradeDiscount * 100).toFixed(0)}%</span>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {Object.entries(effects.enemySpawnModifiers).length > 0 && (
              <div className="p-3 bg-space-800/50 rounded-lg">
                <h4 className="text-sm font-medium text-neon-yellow mb-2">敌人出现率修改</h4>
                <div className="space-y-1">
                  {Object.entries(effects.enemySpawnModifiers).map(([enemyId, modifier]) => (
                    <div key={enemyId} className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">{enemyId}</span>
                      <span className={modifier > 1 ? 'text-red-400' : 'text-green-400'}>
                        {modifier > 1 ? '+' : ''}{((modifier - 1) * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {Object.entries(effects.enemyStatModifiers).length > 0 && (
              <div className="p-3 bg-space-800/50 rounded-lg">
                <h4 className="text-sm font-medium text-neon-red mb-2">敌人属性强化</h4>
                <div className="space-y-1">
                  {Object.entries(effects.enemyStatModifiers).map(([enemyId, modifier]) => (
                    <div key={enemyId} className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">{enemyId}</span>
                      <span className="text-red-400">
                        +{((modifier - 1) * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {effects.blackMarketUnlocked && (
              <div className="p-3 bg-purple-900/20 border border-purple-500/50 rounded-lg">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-purple-400">🔌 黑市渠道已解锁</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel neon-border p-4 rounded-xl">
          <h3 className="text-lg font-display font-bold text-neon-yellow mb-4">
            特殊状态
          </h3>
          <div className="space-y-3">
            <div className="p-3 bg-space-800/50 rounded-lg">
              <h4 className="text-sm font-medium text-neon-red mb-2">敌方增援</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(effects.hasReinforcements).map(([factionId, hasReinforce]) => (
                  hasReinforce && (
                    <span 
                      key={factionId}
                      className="text-xs bg-red-900/30 text-red-400 px-2 py-1 rounded flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {factions.find(f => f.id === factionId)?.name} 可能增援
                    </span>
                  )
                ))}
                {!Object.values(effects.hasReinforcements).some(v => v) && (
                  <span className="text-sm text-gray-500">暂无增援威胁</span>
                )}
              </div>
            </div>

            <div className="p-3 bg-space-800/50 rounded-lg">
              <h4 className="text-sm font-medium text-neon-green mb-2">受降协议</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(effects.canSurrender).map(([factionId, canSurrender]) => (
                  canSurrender && (
                    <span 
                      key={factionId}
                      className="text-xs bg-green-900/30 text-green-400 px-2 py-1 rounded flex items-center gap-1"
                    >
                      <Handshake className="w-3 h-3" />
                      {factions.find(f => f.id === factionId)?.name} 单位可投降
                    </span>
                  )
                ))}
                {!Object.values(effects.canSurrender).some(v => v) && (
                  <span className="text-sm text-gray-500">暂无受降协议（声望≥300解锁）</span>
                )}
              </div>
            </div>

            {Object.values(effects.playerReinforcements).some(v => v) && (
              <div className="p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                <h4 className="text-sm font-medium text-neon-blue mb-2">我方增援</h4>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(effects.playerReinforcements).map(([factionId, hasReinforce]) => (
                    hasReinforce && (
                      <span 
                        key={factionId}
                        className="text-xs bg-blue-900/30 text-blue-400 px-2 py-1 rounded flex items-center gap-1"
                      >
                        <Swords className="w-3 h-3" />
                        {factions.find(f => f.id === factionId)?.name} 支援可召唤
                      </span>
                    )
                  ))}
                </div>
              </div>
            )}

            {Object.values(effects.surrenderChanceBonus).some(v => v > 0) && (
              <div className="p-3 bg-yellow-900/20 border border-yellow-500/30 rounded-lg">
                <h4 className="text-sm font-medium text-neon-yellow mb-2">投降概率加成</h4>
                <div className="space-y-1">
                  {Object.entries(effects.surrenderChanceBonus).map(([factionId, chance]) => (
                    chance > 0 && (
                      <div key={factionId} className="flex items-center justify-between text-sm">
                        <span className="text-gray-400">{factions.find(f => f.id === factionId)?.name}</span>
                        <span className="text-yellow-400">+{(chance * 100).toFixed(0)}%</span>
                      </div>
                    )
                  ))}
                </div>
              </div>
            )}

            <div className="p-3 bg-space-800/50 rounded-lg">
              <h4 className="text-sm font-medium text-gray-300 mb-2">声望等级说明</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(Object.entries(REPUTATION_LEVELS) as [string, typeof REPUTATION_LEVELS[keyof typeof REPUTATION_LEVELS]][]).map(([level, range]) => (
                  <div key={level} className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: range.color }}
                    />
                    <span className="text-gray-400">
                      {getReputationLevelName(level as any)}: {range.min} ~ {range.max}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
