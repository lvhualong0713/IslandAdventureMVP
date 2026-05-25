import { GameConfig } from './GameConfig';

/**
 * 等级成长配置接口
 */
export interface LevelConfigItem {
    /** 等级 */
    level: number;
    /** 升到该等级所需经验 */
    expRequired: number;
    /** 该等级解锁的技能ID列表 */
    unlockedSkills: string[];
}

/**
 * 等级成长配置表
 */
export class LevelConfigs {
    /** 等级配置缓存 */
    private static levelCache: Map<number, LevelConfigItem> = new Map();

    /**
     * 获取指定等级的配置
     * 使用公式动态计算，不硬编码每一级
     * @param level 等级
     */
    static getLevelConfig(level: number): LevelConfigItem {
        // 先查缓存
        if (LevelConfigs.levelCache.has(level)) {
            return LevelConfigs.levelCache.get(level)!;
        }

        // 计算升到该等级所需经验
        const expRequired = LevelConfigs.calculateExpRequired(level);

        // 查找该等级解锁的技能
        const unlockedSkills = LevelConfigs.getUnlockedSkills(level);

        const config: LevelConfigItem = {
            level,
            expRequired,
            unlockedSkills,
        };

        // 写入缓存
        LevelConfigs.levelCache.set(level, config);
        return config;
    }

    /**
     * 计算升到指定等级所需的总经验
     * 公式：EXP_BASE * EXP_GROWTH^(level-1) 的累加
     * @param level 目标等级
     */
    static calculateExpRequired(level: number): number {
        if (level <= 1) return 0;
        let totalExp = 0;
        for (let i = 1; i < level; i++) {
            totalExp += Math.floor(GameConfig.EXP_BASE * Math.pow(GameConfig.EXP_GROWTH, i - 1));
        }
        return totalExp;
    }

    /**
     * 计算从当前等级升到下一级所需经验
     * @param currentLevel 当前等级
     */
    static getExpToNextLevel(currentLevel: number): number {
        if (currentLevel >= GameConfig.MAX_LEVEL) return 0;
        return Math.floor(GameConfig.EXP_BASE * Math.pow(GameConfig.EXP_GROWTH, currentLevel - 1));
    }

    /**
     * 获取指定等级解锁的技能
     * @param level 等级
     */
    static getUnlockedSkills(level: number): string[] {
        const skills: string[] = [];
        // Lv.1: 主动技能「元素爆发」
        if (level === 1) {
            skills.push('element_burst');
        }
        // Lv.1: 被动1默认「元素共鸣」
        if (level === 1) {
            skills.push('element_resonance');
        }
        // Lv.5: 被动1「连击强化」
        if (level === 5) {
            skills.push('combo_enhance');
        }
        // Lv.10: 被动2「毁灭打击」
        if (level === 10) {
            skills.push('destructive_strike');
        }
        return skills;
    }

    /**
     * 清除缓存（用于测试）
     */
    static clearCache(): void {
        LevelConfigs.levelCache.clear();
    }
}
