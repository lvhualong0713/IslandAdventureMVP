/**
 * SkillSystem 单元测试
 * 测试主动/被动技能释放、学习、装备逻辑
 */
import { SkillSystem, ActiveSkillResult, DamageInfo } from '../../assets/scripts/systems/SkillSystem';
import { PlayerData } from '../../assets/scripts/models/PlayerData';
import { EnemyData } from '../../assets/scripts/models/EnemyData';
import { EnemyConfigs } from '../../assets/scripts/config/EnemyConfigs';
import { SkillConfigs, SkillType } from '../../assets/scripts/config/SkillConfigs';
import { GameConfig } from '../../assets/scripts/config/GameConfig';

describe('SkillSystem', () => {
    let skillSystem: SkillSystem;
    let player: PlayerData;
    let enemy: EnemyData;

    beforeEach(() => {
        skillSystem = new SkillSystem();
        player = new PlayerData();
        player.refreshAttributes();
        player.fullRestore();
        skillSystem.init(player);

        const slimeConfig = EnemyConfigs.getEnemy('slime')!;
        enemy = EnemyData.fromConfig(slimeConfig);
    });

    // ==================== 主动技能释放 ====================
    describe('castActiveSkill', () => {
        test('释放不存在的技能返回失败', () => {
            const result = skillSystem.castActiveSkill('nonexistent', player, enemy);
            expect(result.success).toBe(false);
            expect(result.failReason).toBe('技能不存在');
        });

        test('释放被动技能返回失败', () => {
            const result = skillSystem.castActiveSkill('element_resonance', player, enemy);
            expect(result.success).toBe(false);
            expect(result.failReason).toBe('该技能不是主动技能');
        });

        test('未学习的技能返回失败', () => {
            const result = skillSystem.castActiveSkill('flame_strike', player, enemy);
            expect(result.success).toBe(false);
            expect(result.failReason).toBe('未学习该技能');
        });

        test('MP不足返回失败', () => {
            player.currentMp = 5; // element_burst costs 20
            const result = skillSystem.castActiveSkill('element_burst', player, enemy);
            expect(result.success).toBe(false);
            expect(result.failReason).toBe('MP不足');
        });

        test('成功释放主动技能', () => {
            player.currentMp = 30;
            const result = skillSystem.castActiveSkill('element_burst', player, enemy);
            expect(result.success).toBe(true);
            expect(result.mpCost).toBe(20);
            expect(result.damageInfo.amount).toBeGreaterThan(0);
            expect(result.damageInfo.damageType).toBe('magic');
            expect(result.damageInfo.skillId).toBe('element_burst');
        });

        test('释放后MP正确扣除', () => {
            player.currentMp = 30;
            skillSystem.castActiveSkill('element_burst', player, enemy);
            expect(player.currentMp).toBe(10);
        });

        test('伤害计算考虑敌方魔抗', () => {
            player.magicAttack = 10;
            player.currentMp = 30;
            const result = skillSystem.castActiveSkill('element_burst', player, enemy);
            // element_burst: damageMultiplier=1.5
            // damage = floor(10 * 1.5) = 15
            // effectiveResistance = min(enemy.magicResistance, 0.8)
            // finalDamage = max(1, floor(15 * (1 - effectiveResistance)))
            expect(result.damageInfo.amount).toBeGreaterThan(0);
        });
    });

    // ==================== 被动技能加成 ====================
    describe('getPassiveBonus', () => {
        test('4连触发被动1', () => {
            // 默认装备了element_resonance，bonusMultiplier=0.30
            const bonus = skillSystem.getPassiveBonus(4);
            expect(bonus).toBe(0.30);
        });

        test('3连不触发被动1', () => {
            const bonus = skillSystem.getPassiveBonus(3);
            expect(bonus).toBe(0);
        });

        test('5连也触发被动1', () => {
            const bonus = skillSystem.getPassiveBonus(5);
            expect(bonus).toBe(0.30);
        });

        test('未初始化返回0', () => {
            const sys = new SkillSystem();
            const bonus = sys.getPassiveBonus(4);
            expect(bonus).toBe(0);
        });
    });

    // ==================== 5+连被动 ====================
    describe('triggerPassive5Plus', () => {
        test('未装备被动2返回null', () => {
            player.passive5PlusSkillId = '';
            const result = skillSystem.triggerPassive5Plus(player, enemy);
            expect(result).toBeNull();
        });

        test('装备但未学习返回null', () => {
            player.passive5PlusSkillId = 'destructive_strike';
            // destructive_strike 未在 learnedSkillIds 中
            const result = skillSystem.triggerPassive5Plus(player, enemy);
            expect(result).toBeNull();
        });

        test('装备且学习后触发', () => {
            player.passive5PlusSkillId = 'destructive_strike';
            player.learnedSkillIds.push('destructive_strike');
            const result = skillSystem.triggerPassive5Plus(player, enemy);
            expect(result).not.toBeNull();
            expect(result!.amount).toBeGreaterThan(0);
            expect(result!.damageType).toBe('physical');
            expect(result!.skillId).toBe('destructive_strike');
        });
    });

    // ==================== 技能学习 ====================
    describe('learnSkill', () => {
        test('学习新技能成功', () => {
            player.learnedSkillIds = ['element_burst', 'element_resonance'];
            const result = skillSystem.learnSkill('combo_enhance');
            expect(result).toBe(true);
            expect(player.learnedSkillIds).toContain('combo_enhance');
        });

        test('已学习的技能不能重复学习', () => {
            const result = skillSystem.learnSkill('element_burst');
            expect(result).toBe(false);
        });

        test('学习后自动装备', () => {
            player.learnedSkillIds = ['element_burst', 'element_resonance'];
            skillSystem.learnSkill('combo_enhance');
            // combo_enhance 是 PASSIVE_4 类型
            expect(player.passive4SkillId).toBe('combo_enhance');
        });

        test('不存在的技能学习失败', () => {
            const result = skillSystem.learnSkill('nonexistent');
            expect(result).toBe(false);
        });
    });

    // ==================== 技能书学习 ====================
    describe('learnSkillFromBook', () => {
        test('没有技能书时学习失败', () => {
            const result = skillSystem.learnSkillFromBook('flame_strike');
            expect(result).toBe(false);
        });

        test('有技能书时学习成功', () => {
            player.skillBooks['flame_strike'] = 1;
            const result = skillSystem.learnSkillFromBook('flame_strike');
            expect(result).toBe(true);
            expect(player.learnedSkillIds).toContain('flame_strike');
            expect(player.skillBooks['flame_strike']).toBeUndefined();
        });

        test('已学习技能的书不能再次使用', () => {
            player.skillBooks['element_burst'] = 1;
            // element_burst 已经默认学习了
            const result = skillSystem.learnSkillFromBook('element_burst');
            expect(result).toBe(false);
        });

        test('使用技能书后数量减少', () => {
            player.skillBooks['flame_strike'] = 2;
            skillSystem.learnSkillFromBook('flame_strike');
            expect(player.skillBooks['flame_strike']).toBe(1);
        });

        test('技能书数量为0时从背包移除', () => {
            player.skillBooks['flame_strike'] = 1;
            skillSystem.learnSkillFromBook('flame_strike');
            expect(player.skillBooks['flame_strike']).toBeUndefined();
        });
    });

    // ==================== 技能装备 ====================
    describe('equipSkill', () => {
        test('装备主动技能', () => {
            player.learnedSkillIds.push('flame_strike');
            const result = skillSystem.equipSkill('flame_strike');
            expect(result).toBe(true);
            expect(player.activeSkillId).toBe('flame_strike');
        });

        test('装备被动1技能', () => {
            player.learnedSkillIds.push('combo_enhance');
            const result = skillSystem.equipSkill('combo_enhance');
            expect(result).toBe(true);
            expect(player.passive4SkillId).toBe('combo_enhance');
        });

        test('装备被动2技能', () => {
            player.learnedSkillIds.push('destructive_strike');
            const result = skillSystem.equipSkill('destructive_strike');
            expect(result).toBe(true);
            expect(player.passive5PlusSkillId).toBe('destructive_strike');
        });

        test('未学习的技能不能装备', () => {
            const result = skillSystem.equipSkill('flame_strike');
            expect(result).toBe(false);
        });

        test('不存在的技能不能装备', () => {
            const result = skillSystem.equipSkill('nonexistent');
            expect(result).toBe(false);
        });
    });

    // ==================== 等级解锁 ====================
    describe('checkLevelUnlockSkills', () => {
        test('Lv.1解锁element_burst和element_resonance', () => {
            // 默认已有，所以不会再学
            const skills = skillSystem.checkLevelUnlockSkills(1);
            expect(skills.length).toBe(0); // 已学习
        });

        test('Lv.5解锁combo_enhance', () => {
            player.learnedSkillIds = ['element_burst', 'element_resonance'];
            const skills = skillSystem.checkLevelUnlockSkills(5);
            expect(skills).toContain('combo_enhance');
        });

        test('Lv.10解锁destructive_strike', () => {
            player.learnedSkillIds = ['element_burst', 'element_resonance'];
            const skills = skillSystem.checkLevelUnlockSkills(10);
            expect(skills).toContain('destructive_strike');
        });
    });

    // ==================== 辅助方法 ====================
    describe('getEquippedSkills', () => {
        test('默认装备正确', () => {
            const equipped = skillSystem.getEquippedSkills();
            expect(equipped.active).not.toBeNull();
            expect(equipped.active!.id).toBe('element_burst');
            expect(equipped.passive4).not.toBeNull();
            expect(equipped.passive4!.id).toBe('element_resonance');
            expect(equipped.passive5Plus).toBeNull(); // 默认未装备
        });
    });

    describe('getAvailableSkillBooks', () => {
        test('无技能书时返回空', () => {
            const books = skillSystem.getAvailableSkillBooks();
            expect(books).toEqual([]);
        });

        test('有未学习的技能书返回列表', () => {
            player.skillBooks['flame_strike'] = 1;
            const books = skillSystem.getAvailableSkillBooks();
            expect(books).toContain('flame_strike');
        });

        test('已学习的技能书不在可用列表', () => {
            player.skillBooks['element_burst'] = 1; // 已默认学习
            const books = skillSystem.getAvailableSkillBooks();
            expect(books).not.toContain('element_burst');
        });
    });
});
