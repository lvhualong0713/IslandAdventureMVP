import { GameConfig } from '../config/GameConfig';
import { SkillConfigs, SkillType, SkillConfigItem } from '../config/SkillConfigs';
import { PlayerData } from '../models/PlayerData';
import { EnemyData } from '../models/EnemyData';
import { EventManager } from '../core/EventManager';

/**
 * 伤害信息（与BattleSystem中的DamageInfo保持一致）
 */
export interface DamageInfo {
    /** 伤害值 */
    amount: number;
    /** 伤害类型 */
    damageType: 'physical' | 'magic';
    /** 是否暴击 */
    isCritical: boolean;
    /** 来源技能ID */
    skillId: string;
}

/**
 * 主动技能释放结果
 */
export interface ActiveSkillResult {
    /** 是否成功释放 */
    success: boolean;
    /** 伤害信息 */
    damageInfo: DamageInfo;
    /** MP消耗 */
    mpCost: number;
    /** 失败原因 */
    failReason: string;
}

/**
 * 技能系统
 * 管理主动/被动技能的释放、触发、等级解锁、技能书学习
 */
export class SkillSystem {
    /** 玩家数据引用 */
    private playerData: PlayerData | null = null;
    /** 事件管理器 */
    private eventMgr: EventManager = EventManager.instance;

    /**
     * 初始化技能系统
     * @param player 玩家数据
     */
    init(player: PlayerData): void {
        this.playerData = player;
    }

    /**
     * 释放主动技能
     * @param skillId 技能ID
     * @param player 玩家数据
     * @param enemy 敌人数据
     */
    castActiveSkill(skillId: string, player: PlayerData, enemy: EnemyData): ActiveSkillResult {
        const skill = SkillConfigs.getSkill(skillId);

        // 校验技能是否存在
        if (!skill) {
            return {
                success: false,
                damageInfo: { amount: 0, damageType: 'magic', isCritical: false, skillId: '' },
                mpCost: 0,
                failReason: '技能不存在',
            };
        }

        // 校验是否为主动技能
        if (skill.type !== SkillType.ACTIVE) {
            return {
                success: false,
                damageInfo: { amount: 0, damageType: 'magic', isCritical: false, skillId: '' },
                mpCost: 0,
                failReason: '该技能不是主动技能',
            };
        }

        // 校验是否已学习
        if (!this.isSkillLearned(skillId)) {
            return {
                success: false,
                damageInfo: { amount: 0, damageType: 'magic', isCritical: false, skillId: '' },
                mpCost: 0,
                failReason: '未学习该技能',
            };
        }

        // 校验MP是否足够
        if (player.currentMp < skill.mpCost) {
            return {
                success: false,
                damageInfo: { amount: 0, damageType: 'magic', isCritical: false, skillId: '' },
                mpCost: 0,
                failReason: 'MP不足',
            };
        }

        // 消耗MP
        player.currentMp -= skill.mpCost;

        // 计算伤害
        const damage = Math.floor(player.magicAttack * skill.damageMultiplier);
        const effectiveResistance = Math.min(enemy.magicResistance, GameConfig.RESISTANCE_CAP);
        const finalDamage = Math.max(1, Math.floor(damage * (1 - effectiveResistance)));

        const damageInfo: DamageInfo = {
            amount: finalDamage,
            damageType: 'magic',
            isCritical: true,
            skillId: skillId,
        };

        return {
            success: true,
            damageInfo,
            mpCost: skill.mpCost,
            failReason: '',
        };
    }

    /**
     * 获取被动技能加成倍率
     * 4连触发被动1，5+连触发被动2
     * @param matchCount 消除数量
     */
    getPassiveBonus(matchCount: number): number {
        if (!this.playerData) return 0;

        let totalBonus = 0;

        // 4连触发被动1
        if (matchCount >= 4) {
            const passive4Id = this.playerData.passive4SkillId;
            if (passive4Id) {
                const skill = SkillConfigs.getSkill(passive4Id);
                if (skill && this.isSkillLearned(passive4Id)) {
                    totalBonus += skill.bonusMultiplier;
                    this.eventMgr.emit(EventManager.PASSIVE_SKILL_TRIGGER, {
                        skillId: passive4Id,
                        skillName: skill.name,
                        bonusMultiplier: skill.bonusMultiplier,
                    });
                }
            }
        }

        return totalBonus;
    }

    /**
     * 触发5+连被动技能2
     * @param player 玩家数据
     * @param enemy 敌人数据
     */
    triggerPassive5Plus(player: PlayerData, enemy: EnemyData): DamageInfo | null {
        const passive5Id = player.passive5PlusSkillId;
        if (!passive5Id) return null;

        const skill = SkillConfigs.getSkill(passive5Id);
        if (!skill || !this.isSkillLearned(passive5Id)) return null;

        // 被动2造成额外伤害
        let damage = 0;
        if (skill.damageMultiplier > 0) {
            // 使用物理攻击计算
            damage = Math.floor(player.physicalAttack * skill.damageMultiplier);
            const effectiveResistance = Math.min(enemy.physicalResistance, GameConfig.RESISTANCE_CAP);
            damage = Math.max(1, Math.floor(damage * (1 - effectiveResistance)));
        }

        return {
            amount: damage,
            damageType: 'physical',
            isCritical: true,
            skillId: passive5Id,
        };
    }

    /**
     * 检查技能是否已学习
     * @param skillId 技能ID
     */
    isSkillLearned(skillId: string): boolean {
        if (!this.playerData) return false;
        return this.playerData.learnedSkillIds.includes(skillId);
    }

    /**
     * 学习技能（等级解锁）
     * @param skillId 技能ID
     */
    learnSkill(skillId: string): boolean {
        if (!this.playerData) return false;

        const skill = SkillConfigs.getSkill(skillId);
        if (!skill) return false;

        // 已学习则跳过
        if (this.isSkillLearned(skillId)) return false;

        this.playerData.learnedSkillIds.push(skillId);
        this.eventMgr.emit(EventManager.SKILL_LEARNED, skillId);

        // 装备该技能
        this.equipSkill(skillId);
        return true;
    }

    /**
     * 使用技能书学习技能
     * @param skillBookId 技能书ID（与技能ID相同）
     * @returns 是否学习成功
     */
    learnSkillFromBook(skillBookId: string): boolean {
        if (!this.playerData) return false;

        const skill = SkillConfigs.getSkill(skillBookId);
        if (!skill) return false;

        // 检查背包中是否有该技能书
        const bookCount = this.playerData.skillBooks[skillBookId] || 0;
        if (bookCount <= 0) return false;

        // 已学习则跳过
        if (this.isSkillLearned(skillBookId)) return false;

        // 消耗技能书
        this.playerData.skillBooks[skillBookId] = bookCount - 1;
        if (this.playerData.skillBooks[skillBookId] <= 0) {
            delete this.playerData.skillBooks[skillBookId];
        }

        // 学习技能
        this.playerData.learnedSkillIds.push(skillBookId);
        this.eventMgr.emit(EventManager.SKILL_LEARNED, skillBookId);

        // 装备该技能
        this.equipSkill(skillBookId);
        return true;
    }

    /**
     * 装备技能
     * @param skillId 技能ID
     */
    equipSkill(skillId: string): boolean {
        if (!this.playerData) return false;

        const skill = SkillConfigs.getSkill(skillId);
        if (!skill) return false;

        if (!this.isSkillLearned(skillId)) return false;

        // 根据技能类型装备到对应槽位
        switch (skill.type) {
            case SkillType.ACTIVE:
                this.playerData.activeSkillId = skillId;
                break;
            case SkillType.PASSIVE_4:
                this.playerData.passive4SkillId = skillId;
                break;
            case SkillType.PASSIVE_5_PLUS:
                this.playerData.passive5PlusSkillId = skillId;
                break;
            default:
                return false;
        }

        this.eventMgr.emit(EventManager.SKILL_EQUIPPED, skillId, skill.type);
        return true;
    }

    /**
     * 检查等级解锁并学习新技能
     * @param newLevel 新等级
     */
    checkLevelUnlockSkills(newLevel: number): string[] {
        const unlockedSkillIds = SkillConfigs.getSkillsUnlockedAtLevel(newLevel);
        const learnedSkills: string[] = [];

        for (const skillId of unlockedSkillIds) {
            if (this.learnSkill(skillId)) {
                learnedSkills.push(skillId);
            }
        }

        return learnedSkills;
    }

    /**
     * 获取玩家当前装备的所有技能信息
     */
    getEquippedSkills(): { active: SkillConfigItem | null; passive4: SkillConfigItem | null; passive5Plus: SkillConfigItem | null } {
        if (!this.playerData) {
            return { active: null, passive4: null, passive5Plus: null };
        }

        return {
            active: SkillConfigs.getSkill(this.playerData.activeSkillId),
            passive4: this.playerData.passive4SkillId ? SkillConfigs.getSkill(this.playerData.passive4SkillId) : null,
            passive5Plus: this.playerData.passive5PlusSkillId ? SkillConfigs.getSkill(this.playerData.passive5PlusSkillId) : null,
        };
    }

    /**
     * 获取可学习的技能书列表
     */
    getAvailableSkillBooks(): string[] {
        if (!this.playerData) return [];
        const available: string[] = [];
        for (const bookId in this.playerData.skillBooks) {
            if (this.playerData.skillBooks[bookId] > 0 && !this.isSkillLearned(bookId)) {
                available.push(bookId);
            }
        }
        return available;
    }
}
