import { GameConfig } from './GameConfig';

/**
 * 技能类型枚举
 */
export enum SkillType {
    /** 主动技能 */
    ACTIVE = 'active',
    /** 被动技能1（4连触发） */
    PASSIVE_4 = 'passive_4',
    /** 被动技能2（5+连触发） */
    PASSIVE_5_PLUS = 'passive_5_plus',
}

/**
 * 技能配置接口
 */
export interface SkillConfigItem {
    /** 技能唯一ID */
    id: string;
    /** 技能名称 */
    name: string;
    /** 技能描述 */
    description: string;
    /** 技能类型 */
    type: SkillType;
    /** MP消耗（仅主动技能） */
    mpCost: number;
    /** 伤害倍率 */
    damageMultiplier: number;
    /** 加成倍率（被动技能用） */
    bonusMultiplier: number;
    /** 解锁等级（0表示需技能书学习） */
    unlockLevel: number;
    /** 是否为默认技能 */
    isDefault: boolean;
    /** 触发连击数（被动用） */
    triggerMatchCount: number;
}

/**
 * 技能配置表
 * 所有技能数据集中管理
 */
export class SkillConfigs {
    /** 所有技能配置 */
    static readonly SKILLS: Record<string, SkillConfigItem> = {
        // ==================== 主动技能 ====================
        'element_burst': {
            id: 'element_burst',
            name: '元素爆发',
            description: '对敌方造成150%魔法攻击伤害',
            type: SkillType.ACTIVE,
            mpCost: 20,
            damageMultiplier: 1.5,
            bonusMultiplier: 0,
            unlockLevel: 1,
            isDefault: true,
            triggerMatchCount: 0,
        },
        'flame_strike': {
            id: 'flame_strike',
            name: '烈焰打击',
            description: '对敌方造成200%魔法攻击伤害',
            type: SkillType.ACTIVE,
            mpCost: 35,
            damageMultiplier: 2.0,
            bonusMultiplier: 0,
            unlockLevel: 0,
            isDefault: false,
            triggerMatchCount: 0,
        },
        'ice_storm': {
            id: 'ice_storm',
            name: '冰霜风暴',
            description: '对敌方造成180%魔法攻击伤害，并恢复15MP',
            type: SkillType.ACTIVE,
            mpCost: 30,
            damageMultiplier: 1.8,
            bonusMultiplier: 0,
            unlockLevel: 0,
            isDefault: false,
            triggerMatchCount: 0,
        },

        // ==================== 被动技能1（4连触发） ====================
        'element_resonance': {
            id: 'element_resonance',
            name: '元素共鸣',
            description: '本次消除伤害+30%',
            type: SkillType.PASSIVE_4,
            mpCost: 0,
            damageMultiplier: 0,
            bonusMultiplier: 0.30,
            unlockLevel: 1,
            isDefault: true,
            triggerMatchCount: 4,
        },
        'combo_enhance': {
            id: 'combo_enhance',
            name: '连击强化',
            description: '连击额外+20%伤害',
            type: SkillType.PASSIVE_4,
            mpCost: 0,
            damageMultiplier: 0,
            bonusMultiplier: 0.20,
            unlockLevel: 5,
            isDefault: false,
            triggerMatchCount: 4,
        },
        'critical_fury': {
            id: 'critical_fury',
            name: '暴怒之力',
            description: '4连消除时伤害+50%',
            type: SkillType.PASSIVE_4,
            mpCost: 0,
            damageMultiplier: 0,
            bonusMultiplier: 0.50,
            unlockLevel: 0,
            isDefault: false,
            triggerMatchCount: 4,
        },

        // ==================== 被动技能2（5+连触发） ====================
        'destructive_strike': {
            id: 'destructive_strike',
            name: '毁灭打击',
            description: '造成200%物理攻击伤害',
            type: SkillType.PASSIVE_5_PLUS,
            mpCost: 0,
            damageMultiplier: 2.0,
            bonusMultiplier: 0,
            unlockLevel: 10,
            isDefault: false,
            triggerMatchCount: 5,
        },
        'heavenly_judgment': {
            id: 'heavenly_judgment',
            name: '天罚',
            description: '造成250%魔法攻击伤害',
            type: SkillType.PASSIVE_5_PLUS,
            mpCost: 0,
            damageMultiplier: 2.5,
            bonusMultiplier: 0,
            unlockLevel: 0,
            isDefault: false,
            triggerMatchCount: 5,
        },
    };

    /**
     * 获取默认主动技能ID
     */
    static getDefaultActiveSkillId(): string {
        return 'element_burst';
    }

    /**
     * 获取默认被动1技能ID
     */
    static getDefaultPassive4SkillId(): string {
        return 'element_resonance';
    }

    /**
     * 获取等级解锁的技能列表
     * @param level 当前等级
     * @returns 该等级解锁的技能ID数组
     */
    static getSkillsUnlockedAtLevel(level: number): string[] {
        const result: string[] = [];
        for (const key in SkillConfigs.SKILLS) {
            const skill = SkillConfigs.SKILLS[key];
            if (skill.unlockLevel === level) {
                result.push(skill.id);
            }
        }
        return result;
    }

    /**
     * 获取技能配置
     * @param skillId 技能ID
     */
    static getSkill(skillId: string): SkillConfigItem | null {
        return SkillConfigs.SKILLS[skillId] || null;
    }
}
