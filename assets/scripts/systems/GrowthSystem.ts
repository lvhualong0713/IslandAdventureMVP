import { GameConfig } from '../config/GameConfig';
import { LevelConfigs } from '../config/LevelConfigs';
import { PlayerData } from '../models/PlayerData';
import { EventManager } from '../core/EventManager';
import { SkillSystem } from './SkillSystem';

/**
 * 属性枚举（技能点分配用）
 */
export enum StatType {
    HP = 'hp',
    MP = 'mp',
    PHYSICAL_ATTACK = 'physical_attack',
    MAGIC_ATTACK = 'magic_attack',
    PHYSICAL_RESISTANCE = 'physical_resistance',
    MAGIC_RESISTANCE = 'magic_resistance',
}

/**
 * 成长系统
 * 管理经验、升级、技能点分配
 */
export class GrowthSystem {
    /** 技能系统引用 */
    private skillSystem: SkillSystem | null = null;
    /** 事件管理器 */
    private eventMgr: EventManager = EventManager.instance;

    /**
     * 设置技能系统引用
     * @param skillSystem 技能系统实例
     */
    setSkillSystem(skillSystem: SkillSystem): void {
        this.skillSystem = skillSystem;
    }

    /**
     * 增加经验值
     * @param player 玩家数据
     * @param exp 获得的经验值
     * @returns 是否升级了
     */
    addExp(player: PlayerData, exp: number): boolean {
        player.exp += exp;
        this.eventMgr.emit(EventManager.EXP_GAIN, exp);

        let leveledUp = false;
        // 可能连续升多级
        while (player.level < GameConfig.MAX_LEVEL && this.canLevelUp(player)) {
            this.levelUp(player);
            leveledUp = true;
        }

        return leveledUp;
    }

    /**
     * 检查是否可以升级
     * @param player 玩家数据
     */
    canLevelUp(player: PlayerData): boolean {
        if (player.level >= GameConfig.MAX_LEVEL) return false;
        const expNeeded = LevelConfigs.getExpToNextLevel(player.level);
        return player.exp >= expNeeded;
    }

    /**
     * 升级
     * @param player 玩家数据
     */
    levelUp(player: PlayerData): void {
        if (player.level >= GameConfig.MAX_LEVEL) return;

        const expNeeded = LevelConfigs.getExpToNextLevel(player.level);
        player.exp -= expNeeded;
        player.level += 1;

        // 获得技能点
        player.skillPoints += GameConfig.SKILL_POINTS_PER_LEVEL;

        // 刷新属性（通过公式自动计算升级带来的属性增长）
        player.refreshAttributes();

        // 检查等级解锁技能
        if (this.skillSystem) {
            this.skillSystem.init(player);
            const unlockedSkills = this.skillSystem.checkLevelUnlockSkills(player.level);
            this.eventMgr.emit(EventManager.LEVEL_UP, player.level, unlockedSkills);
        } else {
            this.eventMgr.emit(EventManager.LEVEL_UP, player.level, []);
        }
    }

    /**
     * 分配技能点
     * @param player 玩家数据
     * @param statType 属性类型
     * @param points 分配点数
     * @returns 是否成功分配
     */
    allocateStatPoint(player: PlayerData, statType: StatType, points: number = 1): boolean {
        if (player.skillPoints < points) return false;

        switch (statType) {
            case StatType.HP:
                player.allocatedHp += points;
                break;
            case StatType.MP:
                player.allocatedMp += points;
                break;
            case StatType.PHYSICAL_ATTACK:
                player.allocatedPhysicalAttack += points;
                break;
            case StatType.MAGIC_ATTACK:
                player.allocatedMagicAttack += points;
                break;
            case StatType.PHYSICAL_RESISTANCE:
                player.allocatedPhysicalResistance += points;
                break;
            case StatType.MAGIC_RESISTANCE:
                player.allocatedMagicResistance += points;
                break;
            default:
                return false;
        }

        player.skillPoints -= points;
        player.refreshAttributes();

        this.eventMgr.emit(EventManager.STAT_POINT_ALLOCATED, statType, points);
        return true;
    }

    /**
     * 获取当前等级升级所需经验
     * @param player 玩家数据
     */
    getExpToNextLevel(player: PlayerData): number {
        return LevelConfigs.getExpToNextLevel(player.level);
    }

    /**
     * 获取当前经验进度（0~1）
     * @param player 玩家数据
     */
    getExpProgress(player: PlayerData): number {
        const expNeeded = this.getExpToNextLevel(player);
        if (expNeeded <= 0) return 1.0;
        return player.exp / expNeeded;
    }
}
