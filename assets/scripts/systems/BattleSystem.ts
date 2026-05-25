import { GameConfig } from '../config/GameConfig';
import { EventManager } from '../core/EventManager';
import { BoardSystem, MatchResult } from './BoardSystem';
import { PlayerData } from '../models/PlayerData';
import { EnemyData } from '../models/EnemyData';
import { SkillSystem, DamageInfo } from './SkillSystem';
import { AISystem } from './AISystem';

/**
 * 回合状态枚举
 */
export enum TurnState {
    /** 等待开始 */
    IDLE = 'idle',
    /** 玩家回合 */
    PLAYER_TURN = 'player_turn',
    /** 敌方回合 */
    ENEMY_TURN = 'enemy_turn',
    /** 消除处理中 */
    PROCESSING = 'processing',
    /** 战斗结束 */
    BATTLE_OVER = 'battle_over',
}

/**
 * 战斗结果
 */
export interface BattleResult {
    /** 是否胜利 */
    isVictory: boolean;
    /** 获得经验 */
    expGained: number;
}

// DamageInfo 从 SkillSystem 中导出，避免循环依赖

/**
 * 战斗系统
 * 管理回合制对战流程：回合切换、伤害计算、胜负判定
 */
export class BattleSystem {
    /** 棋盘系统 */
    private boardSystem: BoardSystem = new BoardSystem();
    /** 技能系统 */
    private skillSystem: SkillSystem = new SkillSystem();
    /** AI系统 */
    private aiSystem: AISystem = new AISystem();
    /** 玩家数据 */
    private playerData: PlayerData = new PlayerData();
    /** 敌人数据 */
    private enemyData: EnemyData = new EnemyData();
    /** 当前回合状态 */
    private turnState: TurnState = TurnState.IDLE;
    /** 回合剩余时间 */
    private turnTimeLeft: number = 0;
    /** 连击计数 */
    private comboCount: number = 0;
    /** 当前连击中最大消除数 */
    private maxMatchCount: number = 0;
    /** 事件管理器 */
    private eventMgr: EventManager = EventManager.instance;
    /** 是否正在处理消除链 */
    private isProcessingChain: boolean = false;
    /** 战斗是否激活 */
    private isActive: boolean = false;
    /** 回合计时器ID */
    private timerInterval: any = null;
    /** 当前消除链所属方：true=玩家，false=敌方 */
    private isPlayerChain: boolean = true;

    /**
     * 获取棋盘系统
     */
    getBoardSystem(): BoardSystem {
        return this.boardSystem;
    }

    /**
     * 获取技能系统
     */
    getSkillSystem(): SkillSystem {
        return this.skillSystem;
    }

    /**
     * 获取玩家数据
     */
    getPlayerData(): PlayerData {
        return this.playerData;
    }

    /**
     * 获取敌人数据
     */
    getEnemyData(): EnemyData {
        return this.enemyData;
    }

    /**
     * 获取当前回合状态
     */
    getTurnState(): TurnState {
        return this.turnState;
    }

    /**
     * 获取连击数
     */
    getComboCount(): number {
        return this.comboCount;
    }

    /**
     * 获取回合剩余时间
     */
    getTurnTimeLeft(): number {
        return this.turnTimeLeft;
    }

    /**
     * 开始战斗
     * @param player 玩家数据
     * @param enemy 敌人数据
     */
    startBattle(player: PlayerData, enemy: EnemyData): void {
        this.playerData = player;
        this.enemyData = enemy;
        this.turnState = TurnState.IDLE;
        this.comboCount = 0;
        this.maxMatchCount = 0;
        this.isProcessingChain = false;
        this.isActive = true;

        // 初始化棋盘
        this.boardSystem.initBoard();

        // 初始化技能系统
        this.skillSystem.init(player);

        // 发出战斗开始事件
        this.eventMgr.emit(EventManager.BATTLE_START);

        // 开始玩家回合
        this.startPlayerTurn();
    }

    /**
     * 开始玩家回合
     */
    startPlayerTurn(): void {
        if (!this.isActive) return;

        this.turnState = TurnState.PLAYER_TURN;
        this.comboCount = 0;
        this.maxMatchCount = 0;
        this.turnTimeLeft = GameConfig.TURN_TIME;

        // 启动倒计时
        this.startTurnTimer();

        this.eventMgr.emit(EventManager.PLAYER_TURN_START);
    }

    /**
     * 玩家交换操作
     * @param r1 第一个位置行
     * @param c1 第一个位置列
     * @param r2 第二个位置行
     * @param c2 第二个位置列
     * @returns 是否成功执行交换
     */
    playerSwap(r1: number, c1: number, r2: number, c2: number): boolean {
        if (this.turnState !== TurnState.PLAYER_TURN) return false;
        if (this.isProcessingChain) return false;

        // 验证相邻
        if (!this.boardSystem.isAdjacent(r1, c1, r2, c2)) return false;

        // 执行交换
        const swapped = this.boardSystem.swapGems(r1, c1, r2, c2);
        if (!swapped) return false;

        // 检查是否产生消除
        const matches = this.boardSystem.detectMatches();
        if (matches.length === 0) {
            // 无消除，交换回来
            this.boardSystem.swapGems(r1, c1, r2, c2);
            return false;
        }

        // 停止回合计时
        this.stopTurnTimer();

        // 进入消除处理
        this.turnState = TurnState.PROCESSING;
        this.isPlayerChain = true;
        this.eventMgr.emit(EventManager.PLAYER_SWAP, r1, c1, r2, c2);

        // 处理消除链
        this.processMatchChain();

        return true;
    }

    /**
     * 玩家使用主动技能
     * @param skillId 技能ID
     */
    playerUseSkill(skillId: string): boolean {
        if (this.turnState !== TurnState.PLAYER_TURN) return false;

        const result = this.skillSystem.castActiveSkill(skillId, this.playerData, this.enemyData);
        if (!result.success) return false;

        // 停止回合计时
        this.stopTurnTimer();
        this.turnState = TurnState.PROCESSING;

        // 发出技能释放事件
        this.eventMgr.emit(EventManager.SKILL_CAST, result.damageInfo, result.mpCost);

        // 对敌方造成伤害
        this.enemyData.takeDamage(result.damageInfo.amount);
        this.eventMgr.emit(EventManager.DAMAGE_TO_ENEMY, result.damageInfo);

        // 检查胜负
        if (this.checkBattleEnd()) return true;

        // 技能使用后结束玩家回合
        this.endPlayerTurn();
        return true;
    }

    /**
     * 处理消除链
     * 循环：检测→消除→下落→补充→再检测，直到无新消除
     */
    private processMatchChain(): void {
        this.isProcessingChain = true;
        this.processOneStep();
    }

    /**
     * 处理一次消除步骤
     */
    private processOneStep(): void {
        if (!this.isActive) return;

        const matches = this.boardSystem.detectMatches();
        if (matches.length === 0) {
            // 无新消除，结束连锁
            this.isProcessingChain = false;

            // 检查是否有可用步骤
            if (!this.boardSystem.hasValidMove()) {
                this.boardSystem.shuffle();
            }

            // 根据当前回合状态决定下一步
            this.onChainComplete();
            return;
        }

        // 连击数+1
        this.comboCount++;
        this.maxMatchCount = Math.max(this.maxMatchCount, ...matches.map(m => m.count));

        // 合并重叠匹配
        const mergedMatches = this.boardSystem.mergeMatches(matches);

        // 发出检测到消除事件
        this.eventMgr.emit(EventManager.MATCH_DETECTED, mergedMatches, this.comboCount);

        // 计算本次消除的效果
        this.resolveMatchEffects(mergedMatches);

        // 消除棋子
        this.boardSystem.removeMatches(mergedMatches);

        // 发出消除完成事件
        this.eventMgr.emit(EventManager.MATCH_COMPLETE, mergedMatches);

        // 下落
        this.boardSystem.applyGravity();

        // 补充
        this.boardSystem.fillEmpty();

        // 发出下落补充完成事件
        this.eventMgr.emit(EventManager.FALL_COMPLETE);

        // 继续检测下一轮（在动画完成后调用）
        // 这里用 setTimeout 模拟动画等待
        // 实际项目中应该等动画完成后回调
        setTimeout(() => {
            this.processOneStep();
        }, (GameConfig.MATCH_DURATION + GameConfig.FALL_DURATION) * 1000);
    }

    /**
     * 计算消除效果（伤害/MP获取）
     * @param matches 匹配结果
     */
    private resolveMatchEffects(matches: MatchResult[]): void {
        const isPlayerTurn = this.isPlayerChain;

        // 计算连击加成
        const comboMultiplier = 1 + (this.comboCount - 1) * GameConfig.COMBO_BONUS_RATE;

        for (const match of matches) {
            const gemType = match.gemType;
            const count = match.count;

            // 基础元素：获得MP
            if (gemType === GameConfig.GEM_FIRE || gemType === GameConfig.GEM_WATER || gemType === GameConfig.GEM_WIND) {
                const mpPerGem = GameConfig.ELEMENT_MP_VALUES[gemType] || 0;
                const totalMp = Math.floor(mpPerGem * count * comboMultiplier);

                if (isPlayerTurn) {
                    this.playerData.currentMp = Math.min(
                        this.playerData.currentMp + totalMp,
                        this.playerData.maxMp
                    );
                    this.eventMgr.emit(EventManager.PLAYER_MP_GAIN, totalMp);
                }
            }

            // 物理攻击元素：造成物理伤害
            if (gemType === GameConfig.GEM_SWORD) {
                const attacker = isPlayerTurn ? this.playerData : this.enemyData;
                const defender = isPlayerTurn ? this.enemyData : this.playerData;

                // 计算被动技能加成
                let bonusMultiplier = 1.0;
                if (isPlayerTurn && count >= 4) {
                    bonusMultiplier += this.skillSystem.getPassiveBonus(count);
                }

                const damage = this.calculatePhysicalDamage(
                    attacker.physicalAttack,
                    count,
                    defender.physicalResistance,
                    comboMultiplier,
                    bonusMultiplier
                );

                const damageInfo: DamageInfo = {
                    amount: damage,
                    damageType: 'physical',
                    isCritical: count >= 4,
                    skillId: '',
                };

                if (isPlayerTurn) {
                    this.enemyData.takeDamage(damage);
                    this.eventMgr.emit(EventManager.DAMAGE_TO_ENEMY, damageInfo);
                } else {
                    this.playerData.currentHp = Math.max(0, this.playerData.currentHp - damage);
                    this.eventMgr.emit(EventManager.DAMAGE_TO_PLAYER, damageInfo);
                }
            }

            // 魔法攻击元素：造成魔法伤害
            if (gemType === GameConfig.GEM_STAR) {
                const attacker = isPlayerTurn ? this.playerData : this.enemyData;
                const defender = isPlayerTurn ? this.enemyData : this.playerData;

                // 计算被动技能加成
                let bonusMultiplier = 1.0;
                if (isPlayerTurn && count >= 4) {
                    bonusMultiplier += this.skillSystem.getPassiveBonus(count);
                }

                const damage = this.calculateMagicDamage(
                    attacker.magicAttack,
                    count,
                    defender.magicResistance,
                    comboMultiplier,
                    bonusMultiplier
                );

                const damageInfo: DamageInfo = {
                    amount: damage,
                    damageType: 'magic',
                    isCritical: count >= 4,
                    skillId: '',
                };

                if (isPlayerTurn) {
                    this.enemyData.takeDamage(damage);
                    this.eventMgr.emit(EventManager.DAMAGE_TO_ENEMY, damageInfo);
                } else {
                    this.playerData.currentHp = Math.max(0, this.playerData.currentHp - damage);
                    this.eventMgr.emit(EventManager.DAMAGE_TO_PLAYER, damageInfo);
                }
            }

            // 5+连触发被动技能2
            if (isPlayerTurn && count >= 5) {
                const passiveResult = this.skillSystem.triggerPassive5Plus(
                    this.playerData, this.enemyData
                );
                if (passiveResult) {
                    this.eventMgr.emit(EventManager.PASSIVE_SKILL_TRIGGER, passiveResult);
                    this.enemyData.takeDamage(passiveResult.amount);
                    this.eventMgr.emit(EventManager.DAMAGE_TO_ENEMY, passiveResult);
                }
            }
        }
    }

    /**
     * 计算物理伤害
     * 公式：玩家物理攻击 × 消除数量 × (1 - 目标物理抗性%) × 连击加成 × 被动加成
     */
    calculatePhysicalDamage(
        attack: number,
        matchCount: number,
        resistance: number,
        comboMultiplier: number = 1.0,
        bonusMultiplier: number = 1.0
    ): number {
        const effectiveResistance = Math.min(resistance, GameConfig.RESISTANCE_CAP);
        const baseDamage = attack * matchCount * (1 - effectiveResistance);
        return Math.max(1, Math.floor(baseDamage * comboMultiplier * bonusMultiplier));
    }

    /**
     * 计算魔法伤害
     * 公式：玩家魔法攻击 × 消除数量 × (1 - 目标魔法抗性%) × 连击加成 × 被动加成
     */
    calculateMagicDamage(
        attack: number,
        matchCount: number,
        resistance: number,
        comboMultiplier: number = 1.0,
        bonusMultiplier: number = 1.0
    ): number {
        const effectiveResistance = Math.min(resistance, GameConfig.RESISTANCE_CAP);
        const baseDamage = attack * matchCount * (1 - effectiveResistance);
        return Math.max(1, Math.floor(baseDamage * comboMultiplier * bonusMultiplier));
    }

    /**
     * 连锁完成后，切换回合
     */
    private onChainComplete(): void {
        if (this.checkBattleEnd()) return;

        // 根据消除链所属方决定切换到哪个回合
        if (this.isPlayerChain) {
            this.endPlayerTurn();
        } else {
            this.endEnemyTurn();
        }
    }

    /**
     * 结束玩家回合，切换到敌方回合
     */
    private endPlayerTurn(): void {
        if (!this.isActive) return;
        this.stopTurnTimer();
        this.turnState = TurnState.ENEMY_TURN;
        this.comboCount = 0;
        this.eventMgr.emit(EventManager.PLAYER_TURN_END);
        this.startEnemyTurn();
    }

    /**
     * 开始敌方回合
     */
    private startEnemyTurn(): void {
        if (!this.isActive) return;
        this.turnState = TurnState.ENEMY_TURN;
        this.comboCount = 0;
        this.eventMgr.emit(EventManager.ENEMY_TURN_START);

        // AI延迟操作
        setTimeout(() => {
            this.executeAITurn();
        }, GameConfig.AI_DELAY * 1000);
    }

    /**
     * 执行AI回合操作
     */
    private executeAITurn(): void {
        if (!this.isActive) return;

        // AI选择交换
        const swap = this.aiSystem.chooseSwap(this.boardSystem);
        if (!swap) {
            // AI无法操作，洗牌
            this.boardSystem.shuffle();
            this.endEnemyTurn();
            return;
        }

        // 执行交换
        this.boardSystem.swapGems(swap.r1, swap.c1, swap.r2, swap.c2);
        this.eventMgr.emit(EventManager.ENEMY_SWAP, swap.r1, swap.c1, swap.r2, swap.c2);

        // 处理消除链
        this.turnState = TurnState.PROCESSING;
        this.isPlayerChain = false;
        this.processEnemyMatchChain();
    }

    /**
     * 处理敌方消除链
     */
    private processEnemyMatchChain(): void {
        this.processEnemyOneStep();
    }

    /**
     * 处理敌方一次消除步骤
     */
    private processEnemyOneStep(): void {
        if (!this.isActive) return;

        const matches = this.boardSystem.detectMatches();
        if (matches.length === 0) {
            this.isProcessingChain = false;

            if (!this.boardSystem.hasValidMove()) {
                this.boardSystem.shuffle();
            }

            this.endEnemyTurn();
            return;
        }

        this.comboCount++;
        const mergedMatches = this.boardSystem.mergeMatches(matches);

        // 计算消除效果（敌方消除对玩家造成伤害）
        this.resolveMatchEffects(mergedMatches);

        this.boardSystem.removeMatches(mergedMatches);
        this.eventMgr.emit(EventManager.MATCH_COMPLETE, mergedMatches);

        this.boardSystem.applyGravity();
        this.boardSystem.fillEmpty();
        this.eventMgr.emit(EventManager.FALL_COMPLETE);

        if (this.checkBattleEnd()) return;

        setTimeout(() => {
            this.processEnemyOneStep();
        }, (GameConfig.MATCH_DURATION + GameConfig.FALL_DURATION) * 1000);
    }

    /**
     * 结束敌方回合，切换到玩家回合
     */
    private endEnemyTurn(): void {
        if (!this.isActive) return;
        this.turnState = TurnState.PLAYER_TURN;
        this.comboCount = 0;
        this.eventMgr.emit(EventManager.ENEMY_TURN_END);
        this.startPlayerTurn();
    }

    /**
     * 检查战斗是否结束
     * @returns 是否结束
     */
    private checkBattleEnd(): boolean {
        if (this.enemyData.isDead()) {
            this.endBattle(true);
            return true;
        }
        if (this.playerData.currentHp <= 0) {
            this.endBattle(false);
            return true;
        }
        return false;
    }

    /**
     * 结束战斗
     * @param isVictory 是否胜利
     */
    private endBattle(isVictory: boolean): void {
        this.isActive = false;
        this.turnState = TurnState.BATTLE_OVER;
        this.stopTurnTimer();
        this.isProcessingChain = false;

        const expGained = isVictory ? this.enemyData.expReward : 0;
        const result: BattleResult = {
            isVictory,
            expGained,
        };

        this.eventMgr.emit(EventManager.BATTLE_END, result);
    }

    /**
     * 启动回合计时器
     */
    private startTurnTimer(): void {
        this.stopTurnTimer();
        this.turnTimeLeft = GameConfig.TURN_TIME;

        this.timerInterval = setInterval(() => {
            this.turnTimeLeft -= 1;
            this.eventMgr.emit(EventManager.TURN_TIMER_UPDATE, this.turnTimeLeft);

            if (this.turnTimeLeft <= 0) {
                this.stopTurnTimer();
                // 超时自动结束玩家回合
                this.endPlayerTurn();
            }
        }, 1000);
    }

    /**
     * 停止回合计时器
     */
    private stopTurnTimer(): void {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
}
