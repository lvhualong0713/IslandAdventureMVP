/**
 * 配置系统单元测试
 * 测试 GameConfig、LevelConfigs、EnemyConfigs、SkillConfigs
 */
import { GameConfig } from '../../assets/scripts/config/GameConfig';
import { LevelConfigs } from '../../assets/scripts/config/LevelConfigs';
import { EnemyConfigs } from '../../assets/scripts/config/EnemyConfigs';
import { SkillConfigs, SkillType } from '../../assets/scripts/config/SkillConfigs';

describe('GameConfig', () => {
    test('棋盘尺寸为7×7', () => {
        expect(GameConfig.BOARD_ROWS).toBe(7);
        expect(GameConfig.BOARD_COLS).toBe(7);
    });

    test('棋子种类为5', () => {
        expect(GameConfig.GEM_TYPE_COUNT).toBe(5);
    });

    test('最小消除数为3', () => {
        expect(GameConfig.MIN_MATCH_COUNT).toBe(3);
    });

    test('元素类型值0~4', () => {
        expect(GameConfig.GEM_FIRE).toBe(0);
        expect(GameConfig.GEM_WATER).toBe(1);
        expect(GameConfig.GEM_WIND).toBe(2);
        expect(GameConfig.GEM_SWORD).toBe(3);
        expect(GameConfig.GEM_STAR).toBe(4);
    });

    test('抗性上限0.8', () => {
        expect(GameConfig.RESISTANCE_CAP).toBe(0.80);
    });

    test('颜色配置覆盖所有5种类型', () => {
        for (let i = 0; i < 5; i++) {
            expect(GameConfig.GEM_COLORS[i]).toBeDefined();
        }
    });

    test('emoji配置覆盖所有5种类型', () => {
        for (let i = 0; i < 5; i++) {
            expect(GameConfig.GEM_EMOJIS[i]).toBeDefined();
        }
    });

    test('基础元素有MP值', () => {
        expect(GameConfig.ELEMENT_MP_VALUES[GameConfig.GEM_FIRE]).toBe(3);
        expect(GameConfig.ELEMENT_MP_VALUES[GameConfig.GEM_WATER]).toBe(3);
        expect(GameConfig.ELEMENT_MP_VALUES[GameConfig.GEM_WIND]).toBe(3);
    });

    test('攻击元素无MP值', () => {
        expect(GameConfig.ATTACK_MP_VALUES[GameConfig.GEM_SWORD]).toBe(0);
        expect(GameConfig.ATTACK_MP_VALUES[GameConfig.GEM_STAR]).toBe(0);
    });

    test('升级经验参数合理', () => {
        expect(GameConfig.EXP_BASE).toBe(100);
        expect(GameConfig.EXP_GROWTH).toBeGreaterThan(1);
    });
});

describe('LevelConfigs', () => {
    beforeEach(() => {
        LevelConfigs.clearCache();
    });

    test('Lv.1升级需要0总经验', () => {
        expect(LevelConfigs.calculateExpRequired(1)).toBe(0);
    });

    test('Lv.2升级需要100总经验', () => {
        expect(LevelConfigs.calculateExpRequired(2)).toBe(100);
    });

    test('经验需求递增', () => {
        const exp2 = LevelConfigs.calculateExpRequired(2);
        const exp3 = LevelConfigs.calculateExpRequired(3);
        const exp4 = LevelConfigs.calculateExpRequired(4);
        expect(exp3).toBeGreaterThan(exp2);
        expect(exp4).toBeGreaterThan(exp3);
    });

    test('getExpToNextLevel递增', () => {
        const exp1 = LevelConfigs.getExpToNextLevel(1);
        const exp2 = LevelConfigs.getExpToNextLevel(2);
        const exp3 = LevelConfigs.getExpToNextLevel(3);
        expect(exp2).toBeGreaterThan(exp1);
        expect(exp3).toBeGreaterThan(exp2);
    });

    test('满级升级需要0经验', () => {
        expect(LevelConfigs.getExpToNextLevel(GameConfig.MAX_LEVEL)).toBe(0);
    });

    test('Lv.1解锁element_burst和element_resonance', () => {
        const skills = LevelConfigs.getUnlockedSkills(1);
        expect(skills).toContain('element_burst');
        expect(skills).toContain('element_resonance');
    });

    test('Lv.5解锁combo_enhance', () => {
        const skills = LevelConfigs.getUnlockedSkills(5);
        expect(skills).toContain('combo_enhance');
    });

    test('Lv.10解锁destructive_strike', () => {
        const skills = LevelConfigs.getUnlockedSkills(10);
        expect(skills).toContain('destructive_strike');
    });

    test('无解锁技能的等级返回空数组', () => {
        const skills = LevelConfigs.getUnlockedSkills(2);
        expect(skills).toEqual([]);
    });

    test('缓存功能正常', () => {
        const config1 = LevelConfigs.getLevelConfig(5);
        const config2 = LevelConfigs.getLevelConfig(5);
        expect(config1).toBe(config2); // 同一引用
    });
});

describe('EnemyConfigs', () => {
    test('所有敌人配置完整', () => {
        const ids = EnemyConfigs.getAllEnemyIds();
        expect(ids.length).toBe(5);
        for (const id of ids) {
            const enemy = EnemyConfigs.getEnemy(id)!;
            expect(enemy.id).toBe(id);
            expect(enemy.name).toBeTruthy();
            expect(enemy.hp).toBeGreaterThan(0);
            expect(enemy.physicalAttack).toBeGreaterThan(0);
            expect(enemy.physicalResistance).toBeGreaterThanOrEqual(0);
            expect(enemy.physicalResistance).toBeLessThanOrEqual(1);
            expect(enemy.magicResistance).toBeGreaterThanOrEqual(0);
            expect(enemy.magicResistance).toBeLessThanOrEqual(1);
            expect(enemy.expReward).toBeGreaterThan(0);
        }
    });

    test('敌人数值递增（等级越高越强）', () => {
        const slime = EnemyConfigs.getEnemy('slime')!;
        const goblin = EnemyConfigs.getEnemy('goblin')!;
        const skeleton = EnemyConfigs.getEnemy('skeleton')!;
        const darkMage = EnemyConfigs.getEnemy('dark_mage')!;
        const dragon = EnemyConfigs.getEnemy('dragon')!;

        expect(slime.level).toBeLessThan(goblin.level);
        expect(goblin.level).toBeLessThan(skeleton.level);
        expect(skeleton.level).toBeLessThan(darkMage.level);
        expect(darkMage.level).toBeLessThan(dragon.level);

        expect(slime.hp).toBeLessThan(goblin.hp);
        expect(goblin.hp).toBeLessThan(skeleton.hp);
        expect(skeleton.hp).toBeLessThan(darkMage.hp);
        expect(darkMage.hp).toBeLessThan(dragon.hp);
    });

    test('不存在的敌人返回null', () => {
        expect(EnemyConfigs.getEnemy('nonexistent')).toBeNull();
    });

    test('5个敌人ID正确', () => {
        const ids = EnemyConfigs.getAllEnemyIds();
        expect(ids).toContain('slime');
        expect(ids).toContain('goblin');
        expect(ids).toContain('skeleton');
        expect(ids).toContain('dark_mage');
        expect(ids).toContain('dragon');
    });
});

describe('SkillConfigs', () => {
    test('默认主动技能为element_burst', () => {
        expect(SkillConfigs.getDefaultActiveSkillId()).toBe('element_burst');
    });

    test('默认被动1为element_resonance', () => {
        expect(SkillConfigs.getDefaultPassive4SkillId()).toBe('element_resonance');
    });

    test('所有技能配置完整', () => {
        const skillIds = ['element_burst', 'flame_strike', 'ice_storm',
            'element_resonance', 'combo_enhance', 'critical_fury',
            'destructive_strike', 'heavenly_judgment'];

        for (const id of skillIds) {
            const skill = SkillConfigs.getSkill(id)!;
            expect(skill).toBeDefined();
            expect(skill.id).toBe(id);
            expect(skill.name).toBeTruthy();
        }
    });

    test('主动技能有MP消耗', () => {
        const activeSkills = ['element_burst', 'flame_strike', 'ice_storm'];
        for (const id of activeSkills) {
            const skill = SkillConfigs.getSkill(id)!;
            expect(skill.type).toBe(SkillType.ACTIVE);
            expect(skill.mpCost).toBeGreaterThan(0);
        }
    });

    test('被动技能无MP消耗', () => {
        const passiveSkills = ['element_resonance', 'combo_enhance', 'critical_fury',
            'destructive_strike', 'heavenly_judgment'];
        for (const id of passiveSkills) {
            const skill = SkillConfigs.getSkill(id)!;
            expect(skill.mpCost).toBe(0);
        }
    });

    test('4连被动技能triggerMatchCount为4', () => {
        const p4Skills = ['element_resonance', 'combo_enhance', 'critical_fury'];
        for (const id of p4Skills) {
            const skill = SkillConfigs.getSkill(id)!;
            expect(skill.type).toBe(SkillType.PASSIVE_4);
            expect(skill.triggerMatchCount).toBe(4);
        }
    });

    test('5+连被动技能triggerMatchCount为5', () => {
        const p5Skills = ['destructive_strike', 'heavenly_judgment'];
        for (const id of p5Skills) {
            const skill = SkillConfigs.getSkill(id)!;
            expect(skill.type).toBe(SkillType.PASSIVE_5_PLUS);
            expect(skill.triggerMatchCount).toBe(5);
        }
    });

    test('不存在的技能返回null', () => {
        expect(SkillConfigs.getSkill('nonexistent')).toBeNull();
    });

    test('getSkillsUnlockedAtLevel', () => {
        const lv1Skills = SkillConfigs.getSkillsUnlockedAtLevel(1);
        expect(lv1Skills).toContain('element_burst');
        expect(lv1Skills).toContain('element_resonance');

        const lv5Skills = SkillConfigs.getSkillsUnlockedAtLevel(5);
        expect(lv5Skills).toContain('combo_enhance');

        const lv10Skills = SkillConfigs.getSkillsUnlockedAtLevel(10);
        expect(lv10Skills).toContain('destructive_strike');
    });

    test('技能书技能unlockLevel为0', () => {
        const bookSkills = ['flame_strike', 'ice_storm', 'critical_fury', 'heavenly_judgment'];
        for (const id of bookSkills) {
            const skill = SkillConfigs.getSkill(id)!;
            expect(skill.unlockLevel).toBe(0);
            expect(skill.isDefault).toBe(false);
        }
    });
});
