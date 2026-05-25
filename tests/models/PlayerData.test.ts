/**
 * PlayerData 单元测试
 * 测试玩家数据模型、属性计算、序列化
 */
import { PlayerData } from '../../assets/scripts/models/PlayerData';
import { GameConfig } from '../../assets/scripts/config/GameConfig';

describe('PlayerData', () => {
    let player: PlayerData;

    beforeEach(() => {
        player = new PlayerData();
    });

    // ==================== 初始属性 ====================
    describe('初始属性', () => {
        test('初始HP正确', () => {
            expect(player.maxHp).toBe(GameConfig.INIT_HP);
            expect(player.currentHp).toBe(GameConfig.INIT_HP);
        });

        test('初始MP正确', () => {
            expect(player.maxMp).toBe(GameConfig.INIT_MP);
            expect(player.currentMp).toBe(GameConfig.INIT_MP);
        });

        test('初始攻击正确', () => {
            expect(player.physicalAttack).toBe(GameConfig.INIT_PHYSICAL_ATTACK);
            expect(player.magicAttack).toBe(GameConfig.INIT_MAGIC_ATTACK);
        });

        test('初始抗性正确', () => {
            expect(player.physicalResistance).toBe(GameConfig.INIT_PHYSICAL_RESISTANCE);
            expect(player.magicResistance).toBe(GameConfig.INIT_MAGIC_RESISTANCE);
        });

        test('初始等级为1', () => {
            expect(player.level).toBe(1);
            expect(player.exp).toBe(0);
        });

        test('初始技能点为0', () => {
            expect(player.skillPoints).toBe(0);
        });

        test('初始技能配置正确', () => {
            expect(player.activeSkillId).toBe('element_burst');
            expect(player.passive4SkillId).toBe('element_resonance');
            expect(player.passive5PlusSkillId).toBe('');
            expect(player.learnedSkillIds).toEqual(['element_burst', 'element_resonance']);
        });
    });

    // ==================== 属性计算 ====================
    describe('getActualMaxHp', () => {
        test('Lv.1无技能点分配', () => {
            expect(player.getActualMaxHp()).toBe(GameConfig.INIT_HP);
        });

        test('升级增加HP', () => {
            player.level = 5;
            const expected = GameConfig.INIT_HP + (5 - 1) * GameConfig.LEVEL_UP_HP;
            expect(player.getActualMaxHp()).toBe(expected);
        });

        test('技能点增加HP', () => {
            player.allocatedHp = 3;
            const expected = GameConfig.INIT_HP + 3 * GameConfig.STAT_POINT_HP;
            expect(player.getActualMaxHp()).toBe(expected);
        });

        test('升级+技能点', () => {
            player.level = 3;
            player.allocatedHp = 2;
            const expected = GameConfig.INIT_HP + (3 - 1) * GameConfig.LEVEL_UP_HP + 2 * GameConfig.STAT_POINT_HP;
            expect(player.getActualMaxHp()).toBe(expected);
        });
    });

    describe('getActualMaxMp', () => {
        test('Lv.1无技能点', () => {
            expect(player.getActualMaxMp()).toBe(GameConfig.INIT_MP);
        });

        test('升级+技能点', () => {
            player.level = 4;
            player.allocatedMp = 2;
            const expected = GameConfig.INIT_MP + (4 - 1) * GameConfig.LEVEL_UP_MP + 2 * GameConfig.STAT_POINT_MP;
            expect(player.getActualMaxMp()).toBe(expected);
        });
    });

    describe('getActualPhysicalAttack', () => {
        test('基础值正确', () => {
            expect(player.getActualPhysicalAttack()).toBe(GameConfig.INIT_PHYSICAL_ATTACK);
        });

        test('升级+技能点', () => {
            player.level = 5;
            player.allocatedPhysicalAttack = 4;
            const expected = GameConfig.INIT_PHYSICAL_ATTACK + (5 - 1) * GameConfig.LEVEL_UP_PHYSICAL_ATTACK + 4 * GameConfig.STAT_POINT_PHYSICAL_ATTACK;
            expect(player.getActualPhysicalAttack()).toBe(expected);
        });
    });

    describe('getActualMagicAttack', () => {
        test('基础值正确', () => {
            expect(player.getActualMagicAttack()).toBe(GameConfig.INIT_MAGIC_ATTACK);
        });
    });

    describe('getActualPhysicalResistance', () => {
        test('基础值正确', () => {
            expect(player.getActualPhysicalResistance()).toBe(GameConfig.INIT_PHYSICAL_RESISTANCE);
        });

        test('抗性不超过上限0.8', () => {
            player.level = 99;
            player.allocatedPhysicalResistance = 100;
            const resist = player.getActualPhysicalResistance();
            expect(resist).toBeLessThanOrEqual(GameConfig.RESISTANCE_CAP);
        });
    });

    describe('getActualMagicResistance', () => {
        test('抗性不超过上限0.8', () => {
            player.level = 99;
            player.allocatedMagicResistance = 100;
            const resist = player.getActualMagicResistance();
            expect(resist).toBeLessThanOrEqual(GameConfig.RESISTANCE_CAP);
        });
    });

    // ==================== 刷新属性 ====================
    describe('refreshAttributes', () => {
        test('刷新后属性与计算值一致', () => {
            player.level = 5;
            player.allocatedHp = 2;
            player.allocatedMp = 1;
            player.allocatedPhysicalAttack = 3;
            player.refreshAttributes();
            expect(player.maxHp).toBe(player.getActualMaxHp());
            expect(player.maxMp).toBe(player.getActualMaxMp());
            expect(player.physicalAttack).toBe(player.getActualPhysicalAttack());
            expect(player.magicAttack).toBe(player.getActualMagicAttack());
            expect(player.physicalResistance).toBe(player.getActualPhysicalResistance());
            expect(player.magicResistance).toBe(player.getActualMagicResistance());
        });

        test('升级后HP等比例补充', () => {
            const oldMaxHp = player.maxHp;
            player.currentHp = player.maxHp; // 满血
            player.level = 2;
            player.refreshAttributes();
            // HP增加的部分应该等比例补充到currentHp
            expect(player.currentHp).toBe(player.maxHp);
        });
    });

    // ==================== 满血恢复 ====================
    describe('fullRestore', () => {
        test('恢复满HP和MP', () => {
            player.currentHp = 10;
            player.currentMp = 5;
            player.fullRestore();
            expect(player.currentHp).toBe(player.maxHp);
            expect(player.currentMp).toBe(player.maxMp);
        });
    });

    // ==================== 序列化/反序列化 ====================
    describe('toJSON/fromJSON', () => {
        test('序列化后反序列化数据一致', () => {
            player.level = 5;
            player.exp = 200;
            player.currentHp = 80;
            player.currentMp = 40;
            player.skillPoints = 6;
            player.allocatedHp = 2;
            player.activeSkillId = 'flame_strike';
            player.learnedSkillIds.push('combo_enhance');
            player.skillBooks['flame_strike'] = 1;

            const json = player.toJSON();
            const restored = PlayerData.fromJSON(json);

            expect(restored.level).toBe(5);
            expect(restored.exp).toBe(200);
            expect(restored.currentHp).toBe(80);
            expect(restored.currentMp).toBe(40);
            expect(restored.skillPoints).toBe(6);
            expect(restored.allocatedHp).toBe(2);
            expect(restored.activeSkillId).toBe('flame_strike');
            expect(restored.learnedSkillIds).toContain('combo_enhance');
            expect(restored.skillBooks['flame_strike']).toBe(1);
        });

        test('learnedSkillIds是深拷贝', () => {
            const json = player.toJSON();
            const restored = PlayerData.fromJSON(json);
            restored.learnedSkillIds.push('test');
            expect(player.learnedSkillIds).not.toContain('test');
        });

        test('空数据使用默认值', () => {
            const restored = PlayerData.fromJSON({});
            expect(restored.level).toBe(1);
            expect(restored.nickname).toBe('冒险者');
            expect(restored.activeSkillId).toBe('element_burst');
        });
    });
});
