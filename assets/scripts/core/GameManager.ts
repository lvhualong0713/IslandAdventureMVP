import { PlayerData } from '../models/PlayerData';
import { GameConfig } from '../config/GameConfig';
import { EventManager } from './EventManager';
import { SceneManager } from './SceneManager';
import { BattleSystem, BattleResult } from '../systems/BattleSystem';
import { GrowthSystem } from '../systems/GrowthSystem';
import { SkillSystem } from '../systems/SkillSystem';
import { EnemyConfigs } from '../config/EnemyConfigs';
import { EnemyData } from '../models/EnemyData';

/**
 * 游戏管理器
 * 全局单例，负责数据持久化、场景切换、系统协调
 */
export class GameManager {
    /** 单例实例 */
    private static _instance: GameManager | null = null;

    /** 玩家数据 */
    private playerData: PlayerData = new PlayerData();
    /** 战斗系统 */
    private battleSystem: BattleSystem = new BattleSystem();
    /** 成长系统 */
    private growthSystem: GrowthSystem = new GrowthSystem();
    /** 技能系统 */
    private skillSystem: SkillSystem = new SkillSystem();
    /** 事件管理器 */
    private eventMgr: EventManager = EventManager.instance;
    /** 场景管理器 */
    private sceneMgr: SceneManager = SceneManager.instance;

    /** 上次战斗结果 */
    private lastBattleResult: BattleResult | null = null;

    static get instance(): GameManager {
        if (!GameManager._instance) {
            GameManager._instance = new GameManager();
        }
        return GameManager._instance;
    }

    private constructor() {
        this.initEventListeners();
    }

    /**
     * 初始化游戏
     */
    init(): void {
        // 加载玩家数据
        this.loadPlayerData();

        // 初始化技能系统
        this.skillSystem.init(this.playerData);

        // 初始化成长系统的技能系统引用
        this.growthSystem.setSkillSystem(this.skillSystem);
    }

    /**
     * 获取玩家数据
     */
    getPlayerData(): PlayerData {
        return this.playerData;
    }

    /**
     * 获取战斗系统
     */
    getBattleSystem(): BattleSystem {
        return this.battleSystem;
    }

    /**
     * 获取成长系统
     */
    getGrowthSystem(): GrowthSystem {
        return this.growthSystem;
    }

    /**
     * 获取技能系统
     */
    getSkillSystem(): SkillSystem {
        return this.skillSystem;
    }

    /**
     * 获取上次战斗结果
     */
    getLastBattleResult(): BattleResult | null {
        return this.lastBattleResult;
    }

    /**
     * 开始战斗
     * @param enemyId 敌人配置ID，不传则随机选择
     */
    startBattle(enemyId?: string): void {
        // 选择敌人
        const targetId = enemyId || this.selectAppropriateEnemy();
        const enemyConfig = EnemyConfigs.getEnemy(targetId);
        if (!enemyConfig) {
            console.error('敌人配置不存在:', targetId);
            return;
        }

        // 创建敌人实例
        const enemyData = EnemyData.fromConfig(enemyConfig);

        // 恢复玩家HP/MP到满
        this.playerData.fullRestore();

        // 切换到战斗场景
        this.sceneMgr.goBattle();

        // 启动战斗
        this.battleSystem.startBattle(this.playerData, enemyData);
    }

    /**
     * 结束战斗处理
     * @param result 战斗结果
     */
    onBattleEnd(result: BattleResult): void {
        this.lastBattleResult = result;

        if (result.isVictory) {
            // 胜利：获得经验
            const leveledUp = this.growthSystem.addExp(this.playerData, result.expGained);
            // 战斗胜利后给予技能书奖励（简单实现：随机给一本）
            this.giveRandomSkillBook();
        }

        // 保存数据
        this.savePlayerData();

        // 切换到结算场景
        this.sceneMgr.goResult();
    }

    /**
     * 返回大厅
     */
    returnHome(): void {
        // 恢复玩家HP/MP
        this.playerData.fullRestore();
        this.savePlayerData();
        this.sceneMgr.goHome();
    }

    /**
     * 分配技能点
     * @param statType 属性类型
     * @param points 点数
     */
    allocateStatPoint(statType: string, points: number = 1): boolean {
        const result = this.growthSystem.allocateStatPoint(this.playerData, statType as any, points);
        if (result) {
            this.savePlayerData();
        }
        return result;
    }

    /**
     * 使用技能书学习技能
     * @param skillBookId 技能书ID
     */
    learnSkillFromBook(skillBookId: string): boolean {
        this.skillSystem.init(this.playerData);
        const result = this.skillSystem.learnSkillFromBook(skillBookId);
        if (result) {
            this.savePlayerData();
        }
        return result;
    }

    /**
     * 装备技能
     * @param skillId 技能ID
     */
    equipSkill(skillId: string): boolean {
        this.skillSystem.init(this.playerData);
        const result = this.skillSystem.equipSkill(skillId);
        if (result) {
            this.savePlayerData();
        }
        return result;
    }

    /**
     * 保存玩家数据到localStorage
     */
    savePlayerData(): void {
        try {
            const data = this.playerData.toJSON();
            const jsonStr = JSON.stringify(data);
            if (typeof wx !== 'undefined') {
                wx.setStorageSync(GameConfig.STORAGE_KEY_PLAYER, jsonStr);
            } else if (typeof localStorage !== 'undefined') {
                localStorage.setItem(GameConfig.STORAGE_KEY_PLAYER, jsonStr);
            }
        } catch (e) {
            console.error('保存玩家数据失败:', e);
        }
    }

    /**
     * 从localStorage加载玩家数据
     */
    loadPlayerData(): void {
        try {
            let jsonStr: string | null = null;
            if (typeof wx !== 'undefined') {
                jsonStr = wx.getStorageSync(GameConfig.STORAGE_KEY_PLAYER) || null;
            } else if (typeof localStorage !== 'undefined') {
                jsonStr = localStorage.getItem(GameConfig.STORAGE_KEY_PLAYER);
            }

            if (jsonStr) {
                const data = JSON.parse(jsonStr);
                this.playerData = PlayerData.fromJSON(data);
            } else {
                this.playerData = new PlayerData();
                this.playerData.refreshAttributes();
                this.playerData.fullRestore();
                this.savePlayerData();
            }
        } catch (e) {
            console.error('加载玩家数据失败:', e);
            this.playerData = new PlayerData();
            this.playerData.refreshAttributes();
            this.playerData.fullRestore();
        }
    }

    /**
     * 重置玩家数据（测试用）
     */
    resetPlayerData(): void {
        this.playerData = new PlayerData();
        this.playerData.refreshAttributes();
        this.playerData.fullRestore();
        this.skillSystem.init(this.playerData);
        this.savePlayerData();
    }

    // ==================== 私有方法 ====================

    /**
     * 初始化事件监听
     */
    private initEventListeners(): void {
        this.eventMgr.on(EventManager.BATTLE_END, this.onBattleEndEvent, this);
    }

    /**
     * 战斗结束事件处理
     */
    private onBattleEndEvent(result: BattleResult): void {
        this.onBattleEnd(result);
    }

    /**
     * 选择适合玩家等级的敌人
     */
    private selectAppropriateEnemy(): string {
        const allIds = EnemyConfigs.getAllEnemyIds();
        if (allIds.length === 0) return 'slime';

        // 简单策略：根据玩家等级选择
        const playerLevel = this.playerData.level;
        if (playerLevel <= 2) return 'slime';
        if (playerLevel <= 4) return 'goblin';
        if (playerLevel <= 7) return 'skeleton';
        if (playerLevel <= 11) return 'dark_mage';
        return 'dragon';
    }

    /**
     * 给予随机技能书奖励
     */
    private giveRandomSkillBook(): void {
        // 获取需要技能书学习的技能列表
        const bookSkillIds = ['flame_strike', 'ice_storm', 'critical_fury', 'heavenly_judgment'];
        const randomId = bookSkillIds[Math.floor(Math.random() * bookSkillIds.length)];

        if (!this.playerData.skillBooks[randomId]) {
            this.playerData.skillBooks[randomId] = 0;
        }
        this.playerData.skillBooks[randomId] += 1;
    }
}
