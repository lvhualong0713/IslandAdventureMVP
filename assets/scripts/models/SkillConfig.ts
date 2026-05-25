import { SkillType, SkillConfigItem } from '../config/SkillConfigs';

/**
 * 技能配置模型
 * 运行时使用的技能实例
 */
export class SkillConfig {
    /** 技能唯一ID */
    id: string = '';
    /** 技能名称 */
    name: string = '';
    /** 技能描述 */
    description: string = '';
    /** 技能类型 */
    type: SkillType = SkillType.ACTIVE;
    /** MP消耗（仅主动技能） */
    mpCost: number = 0;
    /** 伤害倍率 */
    damageMultiplier: number = 1.0;
    /** 加成倍率（被动技能用） */
    bonusMultiplier: number = 0;
    /** 解锁等级 */
    unlockLevel: number = 0;
    /** 是否为默认技能 */
    isDefault: boolean = false;
    /** 触发连击数 */
    triggerMatchCount: number = 0;

    /**
     * 从配置项创建技能实例
     * @param item 技能配置项
     */
    static fromConfigItem(item: SkillConfigItem): SkillConfig {
        const skill = new SkillConfig();
        skill.id = item.id;
        skill.name = item.name;
        skill.description = item.description;
        skill.type = item.type;
        skill.mpCost = item.mpCost;
        skill.damageMultiplier = item.damageMultiplier;
        skill.bonusMultiplier = item.bonusMultiplier;
        skill.unlockLevel = item.unlockLevel;
        skill.isDefault = item.isDefault;
        skill.triggerMatchCount = item.triggerMatchCount;
        return skill;
    }

    /**
     * 是否为主动技能
     */
    isActive(): boolean {
        return this.type === SkillType.ACTIVE;
    }

    /**
     * 是否为被动技能1（4连触发）
     */
    isPassive4(): boolean {
        return this.type === SkillType.PASSIVE_4;
    }

    /**
     * 是否为被动技能2（5+连触发）
     */
    isPassive5Plus(): boolean {
        return this.type === SkillType.PASSIVE_5_PLUS;
    }
}
