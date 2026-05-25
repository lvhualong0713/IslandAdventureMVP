/**
 * GrowthSystem 单元测试
 * 测试经验获取、升级、技能点分配逻辑
 */
import { GrowthSystem, StatType } from '../../assets/scripts/systems/GrowthSystem';
import { PlayerData } from '../../assets/scripts/models/PlayerData';
import { GameConfig } from '../../assets/scripts/config/GameConfig';
import { LevelConfigs } from '../../assets/scripts/config/LevelConfigs';

describe('GrowthSystem', () => {
    let growth: GrowthSystem;
    let player: PlayerData;

    beforeEach(() => {
        growth = new GrowthSystem();
        player = new PlayerData();
        player.refreshAttributes();
        player.fullRestore();
        LevelConfigs.clearCache();
    });

    // ==================== 经验获取 ====================
    describe('addExp', () => {
        test('增加经验后经验值正确', () => {
            growth.addExp(player, 50);
            expect(player.exp).toBe(50);
        });

        test('经验不足升级时不升级', () => {
            const levelBefore = player.level;
            growth.addExp(player, 10);
            expect(player.level).toBe(levelBefore);
        });

        test('经验足够时升级', () => {
            const expNeeded = LevelConfigs.getExpToNextLevel(1); // 100
            const leveledUp = growth.addExp(player, expNeeded);
            expect(leveledUp).toBe(true);
            expect(player.level).toBe(2);
        });

        test('连续升级', () => {
            // 给大量经验
            const leveledUp = growth.addExp(player, 500);
            expect(leveledUp).toBe(true);
            expect(player.level).toBeGreaterThan(2);
        });

        test('最高等级不继续升级', () => {
            player.level = GameConfig.MAX_LEVEL;
            player.exp = 0;
            const leveledUp = growth.addExp(player, 999999);
            expect(player.level).toBe(GameConfig.MAX_LEVEL);
        });
    });

    // ==================== 升级检查 ====================
    describe('canLevelUp', () => {
        test('经验不足不能升级', () => {
            player.exp = 0;
            expect(growth.canLevelUp(player)).toBe(false);
        });

        test('经验充足可以升级', () => {
            player.exp = 100;
            expect(growth.canLevelUp(player)).toBe(true);
        });

        test('满级不能升级', () => {
            player.level = GameConfig.MAX_LEVEL;
            player.exp = 999999;
            expect(growth.canLevelUp(player)).toBe(false);
        });
    });

    // ==================== 升级效果 ====================
    describe('levelUp', () => {
        test('升级后等级+1', () => {
            const oldLevel = player.level;
            player.exp = 100;
            growth.levelUp(player);
            expect(player.level).toBe(oldLevel + 1);
        });

        test('升级后获得技能点', () => {
            const oldPoints = player.skillPoints;
            player.exp = 100;
            growth.levelUp(player);
            expect(player.skillPoints).toBe(oldPoints + GameConfig.SKILL_POINTS_PER_LEVEL);
        });

        test('升级后经验扣除', () => {
            player.exp = 150;
            growth.levelUp(player);
            // 升1级需要100经验
            expect(player.exp).toBe(150 - 100);
        });

        test('升级后属性增长', () => {
            const oldHp = player.maxHp;
            const oldMp = player.maxMp;
            const oldPhysAtk = player.physicalAttack;
            const oldMagAtk = player.magicAttack;
            player.exp = 100;
            growth.levelUp(player);
            player.refreshAttributes();
            expect(player.maxHp).toBe(oldHp + GameConfig.LEVEL_UP_HP);
            expect(player.maxMp).toBe(oldMp + GameConfig.LEVEL_UP_MP);
            expect(player.physicalAttack).toBe(oldPhysAtk + GameConfig.LEVEL_UP_PHYSICAL_ATTACK);
            expect(player.magicAttack).toBe(oldMagAtk + GameConfig.LEVEL_UP_MAGIC_ATTACK);
        });

        test('升级后HP/MP等比例补充', () => {
            const oldMaxHp = player.maxHp;
            const oldCurrentHp = player.currentHp;
            player.exp = 100;
            growth.levelUp(player);
            // refreshAttributes在levelUp中调用，会增加currentHp
            expect(player.currentHp).toBeGreaterThanOrEqual(oldCurrentHp);
        });
    });

    // ==================== 技能点分配 ====================
    describe('allocateStatPoint', () => {
        beforeEach(() => {
            player.skillPoints = 10;
        });

        test('分配HP技能点', () => {
            const oldAllocated = player.allocatedHp;
            const result = growth.allocateStatPoint(player, StatType.HP, 1);
            expect(result).toBe(true);
            expect(player.allocatedHp).toBe(oldAllocated + 1);
            expect(player.skillPoints).toBe(9);
        });

        test('分配MP技能点', () => {
            const result = growth.allocateStatPoint(player, StatType.MP, 1);
            expect(result).toBe(true);
            expect(player.allocatedMp).toBe(1);
        });

        test('分配物攻技能点', () => {
            const result = growth.allocateStatPoint(player, StatType.PHYSICAL_ATTACK, 1);
            expect(result).toBe(true);
            expect(player.allocatedPhysicalAttack).toBe(1);
        });

        test('分配魔攻技能点', () => {
            const result = growth.allocateStatPoint(player, StatType.MAGIC_ATTACK, 1);
            expect(result).toBe(true);
            expect(player.allocatedMagicAttack).toBe(1);
        });

        test('分配物抗技能点', () => {
            const result = growth.allocateStatPoint(player, StatType.PHYSICAL_RESISTANCE, 1);
            expect(result).toBe(true);
            expect(player.allocatedPhysicalResistance).toBe(1);
        });

        test('分配魔抗技能点', () => {
            const result = growth.allocateStatPoint(player, StatType.MAGIC_RESISTANCE, 1);
            expect(result).toBe(true);
            expect(player.allocatedMagicResistance).toBe(1);
        });

        test('技能点不足时分配失败', () => {
            player.skillPoints = 0;
            const result = growth.allocateStatPoint(player, StatType.HP, 1);
            expect(result).toBe(false);
        });

        test('分配多个点数', () => {
            const result = growth.allocateStatPoint(player, StatType.HP, 3);
            expect(result).toBe(true);
            expect(player.allocatedHp).toBe(3);
            expect(player.skillPoints).toBe(7);
        });

        test('分配后属性刷新', () => {
            const oldHp = player.maxHp;
            growth.allocateStatPoint(player, StatType.HP, 1);
            expect(player.maxHp).toBe(oldHp + GameConfig.STAT_POINT_HP);
        });
    });

    // ==================== 经验进度 ====================
    describe('getExpProgress', () => {
        test('初始经验进度为0', () => {
            player.exp = 0;
            const progress = growth.getExpProgress(player);
            expect(progress).toBe(0);
        });

        test('经验满时进度为1', () => {
            const expNeeded = LevelConfigs.getExpToNextLevel(player.level);
            player.exp = expNeeded;
            const progress = growth.getExpProgress(player);
            expect(progress).toBeGreaterThanOrEqual(1.0);
        });

        test('中间进度正确', () => {
            const expNeeded = LevelConfigs.getExpToNextLevel(player.level);
            player.exp = Math.floor(expNeeded / 2);
            const progress = growth.getExpProgress(player);
            expect(progress).toBeCloseTo(0.5, 1);
        });
    });

    describe('getExpToNextLevel', () => {
        test('Lv.1升级所需经验', () => {
            const exp = growth.getExpToNextLevel(player);
            expect(exp).toBe(100); // EXP_BASE=100, GROWTH=1.5, floor(100 * 1.5^0) = 100
        });

        test('满级升级所需经验为0', () => {
            player.level = GameConfig.MAX_LEVEL;
            const exp = growth.getExpToNextLevel(player);
            expect(exp).toBe(0);
        });
    });
});
