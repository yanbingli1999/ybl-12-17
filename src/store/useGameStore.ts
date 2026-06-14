import { create } from 'zustand';
import type { 
  BattleState, BattleRecord, BattleLogEntry, 
  Enemy, ReplayData, ReplayAction
} from '../types';
import { getRandomEnemy, generateEnemyIntent } from '../data/enemies';
import { useShipStore } from './useShipStore';
import { useDiceStore } from './useDiceStore';
import { useConfigStore } from './useConfigStore';
import { useReputationStore } from './useReputationStore';
import { 
  executePlayerActions, 
  executeEnemyIntent, 
  checkBattleEnd,
  calculateReward,
} from '../utils/battle';
import { calculateRewardWithReputation, checkSurrender, checkReinforcements } from '../utils/reputation';
import { addBattleRecord, loadBattleHistory, updateStats } from '../utils/storage';
import { unassignAllDice } from '../utils/dice';

interface GameState {
  battleState: BattleState | null;
  battleHistory: BattleRecord[];
  currentDifficulty: number;
  replayData: ReplayData | null;
  replayIndex: number;
  isReplaying: boolean;
  replaySpeed: number;
  canEnemySurrender: boolean;
  hasEnemyReinforcements: boolean;
  showSurrenderOption: boolean;
  
  startBattle: () => void;
  confirmTurn: () => void;
  fleeBattle: () => void;
  endBattle: (result: 'victory' | 'defeat' | 'fled' | 'surrendered') => void;
  acceptSurrender: () => void;
  addLog: (log: BattleLogEntry) => void;
  loadHistory: () => void;
  startReplay: (recordId: string) => void;
  nextReplayStep: () => void;
  prevReplayStep: () => void;
  stopReplay: () => void;
  setReplaySpeed: (speed: number) => void;
  setDifficulty: (difficulty: number) => void;
  resetBattle: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  battleState: null,
  battleHistory: [],
  currentDifficulty: 1,
  replayData: null,
  replayIndex: -1,
  isReplaying: false,
  replaySpeed: 1,
  canEnemySurrender: false,
  hasEnemyReinforcements: false,
  showSurrenderOption: false,
  
  startBattle: () => {
    const { currentDifficulty } = get();
    const shipStore = useShipStore.getState();
    const config = useConfigStore.getState().config;
    const reputationStore = useReputationStore.getState();
    const reputationEffects = reputationStore.getReputationEffects();
    
    shipStore.applyUpgradeEffects();
    const player = { ...shipStore.ship };
    player.hp = player.maxHp;
    player.shield = player.maxShield;
    player.energy = player.maxEnergy;
    player.cabins = player.cabins.map(c => ({ ...c, damaged: false, cooldown: 0 }));
    
    const enemy = getRandomEnemy(currentDifficulty, reputationEffects);
    
    const hasReinforcements = checkReinforcements(enemy, reputationEffects);
    const canSurrender = checkSurrender(enemy, reputationEffects);

    const battleState: BattleState = {
      id: `battle_${Date.now()}`,
      turn: 1,
      phase: 'player',
      player,
      enemy,
      logs: [{
        id: `log_${Date.now()}_start`,
        turn: 1,
        type: 'system',
        source: 'system',
        message: `战斗开始！遭遇 ${enemy.name}！`,
        timestamp: Date.now(),
      }],
      result: 'ongoing',
      startTime: Date.now(),
      rewardPoints: 0,
    };
    
    if (hasReinforcements) {
      battleState.logs.push({
        id: `log_${Date.now()}_reinforce`,
        turn: 1,
        type: 'system',
        source: 'system',
        message: `警告：检测到敌方增援信号！`,
        timestamp: Date.now(),
      });
    }
    
    const replayData: ReplayData = {
      initialState: JSON.parse(JSON.stringify(battleState)),
      actions: [],
    };
    
    set({ 
      battleState, 
      replayData,
      replayIndex: -1,
      isReplaying: false,
      hasEnemyReinforcements: hasReinforcements,
      canEnemySurrender: canSurrender,
      showSurrenderOption: false,
    });
    
    useDiceStore.getState().resetDice();
  },
  
  confirmTurn: () => {
    const { battleState, replayData, canEnemySurrender } = get();
    if (!battleState || battleState.phase !== 'player') return;
    
    const diceStore = useDiceStore.getState();
    const config = useConfigStore.getState().config;
    const shipStore = useShipStore.getState();
    const reputationStore = useReputationStore.getState();
    const reputationEffects = reputationStore.getReputationEffects();
    
    const { dice } = diceStore;
    const wasDefending = battleState.enemy.intent.type === 'defend';
    let originalDefense = battleState.enemy.defense;
    
    let preparedEnemy = { ...battleState.enemy };
    if (wasDefending) {
      preparedEnemy.defense = preparedEnemy.defense + 0.2;
    }
    
    const playerResult = executePlayerActions(
      dice,
      battleState.player,
      preparedEnemy,
      config
    );
    
    let newState: BattleState = {
      ...battleState,
      player: playerResult.newPlayer,
      enemy: playerResult.newEnemy,
      logs: [...battleState.logs, ...playerResult.logs.map(l => ({ ...l, turn: battleState.turn }))],
    };
    
    const result = checkBattleEnd(newState.player, newState.enemy);
    if (result !== 'ongoing') {
      get().endBattle(result);
      return;
    }

    if (canEnemySurrender) {
      const shouldSurrender = checkSurrender(newState.enemy, reputationEffects);
      if (shouldSurrender) {
        set({ showSurrenderOption: true });
        newState.logs.push({
          id: `log_${Date.now()}_surrender`,
          turn: battleState.turn,
          type: 'system',
          source: 'system',
          message: `${newState.enemy.name} 表示愿意投降！`,
          timestamp: Date.now(),
        });
      }
    }
    
    newState.phase = 'enemy';
    
    if (newState.enemy.intent.type === 'repair') {
      const healAmount = newState.enemy.intent.value;
      newState.enemy = {
        ...newState.enemy,
        hp: Math.min(newState.enemy.maxHp, newState.enemy.hp + healAmount),
      };
    }
    
    const enemyResult = executeEnemyIntent(
      newState.enemy,
      newState.player,
      config
    );
    
    if (newState.enemy.intent.type === 'special') {
      const abilityName = newState.enemy.intent.description.replace('准备释放 ', '');
      const ability = newState.enemy.abilities.find(a => a.name === abilityName && a.currentCooldown === 0);
      if (ability) {
        newState.enemy = {
          ...newState.enemy,
          abilities: newState.enemy.abilities.map(a => 
            a.id === ability.id ? { ...a, currentCooldown: a.cooldown } : a
          ),
        };
      }
    }
    
    let enemyHp = newState.player.hp;
    let enemyShield = newState.player.shield;
    
    if (enemyResult.effect === 'reduce_evasion') {
      newState.player = {
        ...newState.player,
        evasion: Math.max(0, newState.player.evasion - 0.1),
      };
    }
    
    if (enemyResult.effect === 'damage_cabin') {
      const undamagedCabins = newState.player.cabins.filter(c => !c.damaged);
      if (undamagedCabins.length > 0) {
        const randomCabin = undamagedCabins[Math.floor(Math.random() * undamagedCabins.length)];
        newState.player = {
          ...newState.player,
          cabins: newState.player.cabins.map(c => 
            c.id === randomCabin.id 
              ? { ...c, damaged: true, cooldown: config.repairCooldown }
              : c
          ),
        };
        enemyResult.logs.push({
          id: `log_${Date.now()}_cabin`,
          turn: battleState.turn,
          type: 'effect',
          source: 'enemy',
          message: `${randomCabin.name} 被损坏！`,
          timestamp: Date.now(),
        });
      }
    }
    
    if (enemyResult.effect === 'heal_hp') {
      const healAmount = Math.floor(newState.enemy.maxHp * 0.15);
      newState.enemy = {
        ...newState.enemy,
        hp: Math.min(newState.enemy.maxHp, newState.enemy.hp + healAmount),
      };
      enemyResult.logs.push({
        id: `log_${Date.now()}_heal`,
        turn: battleState.turn,
        type: 'heal',
        source: 'enemy',
        message: `敌方恢复 ${healAmount} HP`,
        value: healAmount,
        timestamp: Date.now(),
      });
    }
    
    if (enemyResult.effect === 'heal_shield') {
      const shieldAmount = Math.floor(newState.enemy.maxShield * 0.3);
      newState.enemy = {
        ...newState.enemy,
        shield: Math.min(newState.enemy.maxShield, newState.enemy.shield + shieldAmount),
      };
      enemyResult.logs.push({
        id: `log_${Date.now()}_shield`,
        turn: battleState.turn,
        type: 'shield',
        source: 'enemy',
        message: `敌方恢复 ${shieldAmount} 护盾`,
        value: shieldAmount,
        timestamp: Date.now(),
      });
    }
    
    enemyHp = enemyResult.newPlayerHp;
    enemyShield = enemyResult.newPlayerShield;
    
    newState = {
      ...newState,
      player: { ...newState.player, hp: enemyHp, shield: enemyShield },
      logs: [...newState.logs, ...enemyResult.logs.map(l => ({ ...l, turn: battleState.turn }))],
    };
    
    const finalResult = checkBattleEnd(newState.player, newState.enemy);
    if (finalResult !== 'ongoing') {
      get().endBattle(finalResult);
      return;
    }
    
    if (wasDefending) {
      newState.enemy = {
        ...newState.enemy,
        defense: originalDefense,
      };
    }

    // #region debug-point H4:defense-rollback
    fetch("http://127.0.0.1:7777/event",{method:"POST",body:JSON.stringify({sessionId:"battle-mechanics-bugs",runId:"pre-fix",hypothesisId:"H4",location:"useGameStore.ts:259",msg:"[DEBUG] Defense rollback",data:{wasDefending,defenseBeforeRollback:newState.enemy.defense,defenseAfterRollback:wasDefending?originalDefense:newState.enemy.defense,originalDefense,nextIntentWillBeGenerated:true},ts:Date.now()})}).catch(()=>{});
    // #endregion
    
    newState.enemy = generateEnemyIntent(newState.enemy);
    
    const playerEvasionReset = useShipStore.getState().ship.evasion;
    newState.player = {
      ...newState.player,
      evasion: playerEvasionReset,
    };
    
    newState.turn += 1;
    newState.phase = 'player';
    
    newState.player = {
      ...newState.player,
      energy: Math.min(newState.player.maxEnergy, newState.player.energy + Math.floor(newState.player.maxEnergy * 0.5)),
    };
    
    const replayAction: ReplayAction = {
      turn: battleState.turn,
      phase: 'player',
      action: 'turn',
      payload: { dice: JSON.parse(JSON.stringify(dice)) },
      resultingState: JSON.parse(JSON.stringify(newState)),
    };
    
    const newReplayData = replayData ? {
      ...replayData,
      actions: [...replayData.actions, replayAction],
    } : null;
    
    set({ 
      battleState: newState,
      replayData: newReplayData,
    });
    
    const newStats = {
      ...shipStore.stats,
      totalTurns: shipStore.stats.totalTurns + 1,
      totalDamageDealt: shipStore.stats.totalDamageDealt + playerResult.totalDamageDealt,
      totalDamageTaken: shipStore.stats.totalDamageTaken + (enemyResult.shieldResult.damage),
    };
    updateStats(newStats);
    shipStore.stats = newStats;
    
    diceStore.setDice(unassignAllDice(dice));
  },
  
  fleeBattle: () => {
    get().endBattle('fled');
  },
  
  acceptSurrender: () => {
    const { battleState } = get();
    if (!battleState) return;

    const newLog: BattleLogEntry = {
      id: `log_${Date.now()}_accept`,
      turn: battleState.turn,
      type: 'system',
      source: 'system',
      message: `接受了 ${battleState.enemy.name} 的投降！`,
      timestamp: Date.now(),
    };

    set({
      battleState: {
        ...battleState,
        logs: [...battleState.logs, newLog],
      },
      showSurrenderOption: false,
    });

    get().endBattle('surrendered');
  },

  endBattle: (result) => {
    const { battleState, replayData } = get();
    if (!battleState) return;
    
    const shipStore = useShipStore.getState();
    const config = useConfigStore.getState().config;
    const reputationStore = useReputationStore.getState();
    const reputationEffects = reputationStore.getReputationEffects();
    
    let baseReward = 0;
    if (result === 'victory' || result === 'surrendered') {
      baseReward = calculateReward('victory', battleState.turn, get().currentDifficulty);
    }
    
    const reward = calculateRewardWithReputation(baseReward, reputationEffects);
    
    const newState: BattleState = {
      ...battleState,
      result,
      phase: 'ended',
      endTime: Date.now(),
      rewardPoints: reward,
    };
    
    const newRecord: BattleRecord = {
      id: battleState.id,
      startTime: battleState.startTime,
      endTime: Date.now(),
      result,
      turns: battleState.turn,
      enemyType: battleState.enemy.type,
      enemyName: battleState.enemy.name,
      playerHpRemaining: battleState.player.hp,
      enemyHpRemaining: battleState.enemy.hp,
      replayData: replayData || { initialState: newState, actions: [] },
      rewardEarned: reward,
    };
    
    addBattleRecord(newRecord);
    
    if (reward > 0) {
      shipStore.addRewardPoints(reward);
    }
    
    const newStats = { ...shipStore.stats };
    newStats.totalBattles += 1;
    
    if (result === 'victory' || result === 'surrendered') {
      newStats.victories += 1;
      newStats.currentStreak += 1;
      newStats.longestStreak = Math.max(newStats.longestStreak, newStats.currentStreak);
    } else {
      newStats.defeats += 1;
      newStats.currentStreak = 0;
    }
    
    updateStats(newStats);
    shipStore.stats = newStats;

    if (result === 'victory' || result === 'surrendered') {
      reputationStore.updateReputationFromBattle('victory', battleState.enemy.type, get().currentDifficulty);
    } else if (result === 'defeat') {
      reputationStore.updateReputationFromBattle('defeat', battleState.enemy.type, get().currentDifficulty);
    } else if (result === 'fled') {
      reputationStore.updateReputationFromBattle('flee', battleState.enemy.type, get().currentDifficulty);
    }
    
    set({ 
      battleState: newState,
      battleHistory: [newRecord, ...get().battleHistory],
      showSurrenderOption: false,
    });
  },
  
  addLog: (log) => {
    const { battleState } = get();
    if (!battleState) return;
    
    set({
      battleState: {
        ...battleState,
        logs: [...battleState.logs, log],
      },
    });
  },
  
  loadHistory: () => {
    const history = loadBattleHistory();
    set({ battleHistory: history });
  },
  
  startReplay: (recordId) => {
    const { battleHistory } = get();
    const record = battleHistory.find(r => r.id === recordId);
    if (!record) return;
    
    set({
      replayData: record.replayData,
      replayIndex: -1,
      isReplaying: true,
      battleState: JSON.parse(JSON.stringify(record.replayData.initialState)),
    });
  },
  
  nextReplayStep: () => {
    const { replayData, replayIndex } = get();
    if (!replayData || replayIndex >= replayData.actions.length - 1) return;
    
    const nextIndex = replayIndex + 1;
    const action = replayData.actions[nextIndex];
    
    set({
      replayIndex: nextIndex,
      battleState: JSON.parse(JSON.stringify(action.resultingState)),
    });
  },
  
  prevReplayStep: () => {
    const { replayData, replayIndex } = get();
    if (!replayData || replayIndex <= 0) {
      if (replayIndex === 0) {
        set({
          replayIndex: -1,
          battleState: JSON.parse(JSON.stringify(replayData.initialState)),
        });
      }
      return;
    }
    
    const prevIndex = replayIndex - 1;
    const action = replayData.actions[prevIndex];
    
    set({
      replayIndex: prevIndex,
      battleState: JSON.parse(JSON.stringify(action.resultingState)),
    });
  },
  
  stopReplay: () => {
    set({
      replayData: null,
      replayIndex: -1,
      isReplaying: false,
      battleState: null,
    });
  },
  
  setReplaySpeed: (speed) => {
    set({ replaySpeed: speed });
  },
  
  setDifficulty: (difficulty) => {
    set({ currentDifficulty: difficulty });
  },
  
  resetBattle: () => {
    set({
      battleState: null,
      replayData: null,
      replayIndex: -1,
      isReplaying: false,
    });
    useDiceStore.getState().resetDice();
  },
}));
