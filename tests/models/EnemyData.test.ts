/**
 * EnemyData 单元测试
 * 测试敌人数据模型
 */
import { EnemyData } from '../../assets/scripts/models/EnemyData';
import { EnemyConfigs } from '../../assets/scripts/config/EnemyConfigs';

describe('EnemyData', () => {
    // ==================== fromConfig ====================
    describe('fromConfig', () => {
        test('从配置创建敌人实例', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            expect(enemy.configId).toBe('slime');
            expect(enemy.name).toBe('史莱姆');
            expect(enemy.level).toBe(1);
            expect(enemy.maxHp).toBe(80);
            expect(enemy.currentHp).toBe(80);
            expect(enemy.physicalAttack).toBe(5);
            expect(enemy.magicAttack).toBe(3);
            expect(enemy.physicalResistance).toBe(0.02);
            expect(enemy.magicResistance).toBe(0.02);
            expect(enemy.expReward).toBe(30);
        });

        test('所有敌人配置都能正确创建', () => {
            const ids = EnemyConfigs.getAllEnemyIds();
            for (const id of ids) {
                const config = EnemyConfigs.getEnemy(id)!;
                const enemy = EnemyData.fromConfig(config);
                expect(enemy.configId).toBe(id);
                expect(enemy.maxHp).toBeGreaterThan(0);
                expect(enemy.currentHp).toBe(enemy.maxHp);
            }
        });
    });

    // ==================== isDead ====================
    describe('isDead', () => {
        test('满血不死', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            expect(enemy.isDead()).toBe(false);
        });

        test('HP为0死亡', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            enemy.currentHp = 0;
            expect(enemy.isDead()).toBe(true);
        });

        test('HP为负数死亡', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            enemy.currentHp = -5;
            expect(enemy.isDead()).toBe(true);
        });
    });

    // ==================== takeDamage ====================
    describe('takeDamage', () => {
        test('正常受伤', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            enemy.takeDamage(30);
            expect(enemy.currentHp).toBe(50);
        });

        test('伤害不低于0', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            enemy.takeDamage(999);
            expect(enemy.currentHp).toBe(0);
        });

        test('0伤害', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            enemy.takeDamage(0);
            expect(enemy.currentHp).toBe(80);
        });
    });

    // ==================== getHpPercent ====================
    describe('getHpPercent', () => {
        test('满血百分比1', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            expect(enemy.getHpPercent()).toBe(1);
        });

        test('半血百分比0.5', () => {
            const config = EnemyConfigs.getEnemy('slime')!;
            const enemy = EnemyData.fromConfig(config);
            enemy.currentHp = 40;
            expect(enemy.getHpPercent()).toBe(0.5);
        });

        test('0 maxHp返回0', () => {
            const enemy = new EnemyData();
            enemy.maxHp = 0;
            expect(enemy.getHpPercent()).toBe(0);
        });
    });
});
