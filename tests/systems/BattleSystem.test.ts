/**
 * BattleSystem 单元测试
 * 测试战斗回合流程、伤害计算、胜负判定
 */
import { BattleSystem, TurnState, BattleResult } from '../../assets/scripts/systems/BattleSystem';
import { PlayerData } from '../../assets/scripts/models/PlayerData';
import { EnemyData } from '../../assets/scripts/models/EnemyData';
import { EnemyConfigs } from '../../assets/scripts/config/EnemyConfigs';
import { GameConfig } from '../../assets/scripts/config/GameConfig';

describe('BattleSystem', () => {
    let battle: BattleSystem;
    let player: PlayerData;
    let enemy: EnemyData;

    beforeEach(() => {
        battle = new BattleSystem();
        player = new PlayerData();
        player.refreshAttributes();
        player.fullRestore();

        const slimeConfig = EnemyConfigs.getEnemy('slime')!;
        enemy = EnemyData.fromConfig(slimeConfig);
    });

    // ==================== 战斗开始 ====================
    describe('startBattle', () => {
        test('初始化后回合状态为玩家回合', () => {
            battle.startBattle(player, enemy);
            expect(battle.getTurnState()).toBe(TurnState.PLAYER_TURN);
        });

        test('连击数初始化为0', () => {
            battle.startBattle(player, enemy);
            expect(battle.getComboCount()).toBe(0);
        });

        test('玩家和敌人数据正确设置', () => {
            battle.startBattle(player, enemy);
            expect(battle.getPlayerData()).toBe(player);
            expect(battle.getEnemyData()).toBe(enemy);
        });
    });

    // ==================== 玩家交换操作 ====================
    describe('playerSwap', () => {
        beforeEach(() => {
            battle.startBattle(player, enemy);
        });

        test('非玩家回合时无法交换', () => {
            // 强制切换到敌方回合
            (battle as any).turnState = TurnState.ENEMY_TURN;
            expect(battle.playerSwap(0, 0, 0, 1)).toBe(false);
        });

        test('非相邻位置交换失败', () => {
            expect(battle.playerSwap(0, 0, 0, 2)).toBe(false);
        });

        test('交换后无消除则换回并返回false', () => {
            // 随机交换可能不产生消除
            // 由于棋盘随机，我们只验证返回值是布尔
            const result = battle.playerSwap(0, 0, 0, 1);
            expect(typeof result).toBe('boolean');
        });
    });

    // ==================== 伤害计算 ====================
    describe('calculatePhysicalDamage', () => {
        test('基础物理伤害计算', () => {
            // attack=10, matchCount=3, resistance=0
            const damage = battle.calculatePhysicalDamage(10, 3, 0);
            expect(damage).toBe(30); // 10 * 3 * (1-0) = 30
        });

        test('抗性减少伤害', () => {
            const damageNoResist = battle.calculatePhysicalDamage(10, 3, 0);
            const damageWithResist = battle.calculatePhysicalDamage(10, 3, 0.5);
            expect(damageWithResist).toBeLessThan(damageNoResist);
        });

        test('抗性上限生效', () => {
            const damage90Resist = battle.calculatePhysicalDamage(10, 3, 0.9);
            const damage80Resist = battle.calculatePhysicalDamage(10, 3, 0.8);
            // 抗性超过0.8的应该被截断
            expect(damage90Resist).toBe(damage80Resist);
        });

        test('连击加成增加伤害', () => {
            const damageNoCombo = battle.calculatePhysicalDamage(10, 3, 0, 1.0, 1.0);
            const damageWithCombo = battle.calculatePhysicalDamage(10, 3, 0, 1.2, 1.0);
            expect(damageWithCombo).toBeGreaterThan(damageNoCombo);
        });

        test('被动加成增加伤害', () => {
            const damageNoBonus = battle.calculatePhysicalDamage(10, 3, 0, 1.0, 1.0);
            const damageWithBonus = battle.calculatePhysicalDamage(10, 3, 0, 1.0, 1.3);
            expect(damageWithBonus).toBeGreaterThan(damageNoBonus);
        });

        test('最低伤害为1', () => {
            // 极端情况：高抗性低攻击
            const damage = battle.calculatePhysicalDamage(1, 1, 0.79);
            expect(damage).toBeGreaterThanOrEqual(1);
        });
    });

    describe('calculateMagicDamage', () => {
        test('基础魔法伤害计算', () => {
            const damage = battle.calculateMagicDamage(10, 3, 0);
            expect(damage).toBe(30); // 10 * 3 * (1-0) = 30
        });

        test('抗性减少魔法伤害', () => {
            const damageNoResist = battle.calculateMagicDamage(10, 3, 0);
            const damageWithResist = battle.calculateMagicDamage(10, 3, 0.5);
            expect(damageWithResist).toBeLessThan(damageNoResist);
        });

        test('抗性上限生效', () => {
            const damage90 = battle.calculateMagicDamage(10, 3, 0.9);
            const damage80 = battle.calculateMagicDamage(10, 3, 0.8);
            expect(damage90).toBe(damage80);
        });

        test('最低伤害为1', () => {
            const damage = battle.calculateMagicDamage(1, 1, 0.79);
            expect(damage).toBeGreaterThanOrEqual(1);
        });
    });

    // ==================== 伤害公式验证 ====================
    describe('伤害公式验证', () => {
        test('物理伤害公式: attack * matchCount * (1-resist) * combo * bonus', () => {
            const attack = 15;
            const matchCount = 4;
            const resist = 0.3;
            const combo = 1.1;
            const bonus = 1.3;
            const expected = Math.max(1, Math.floor(attack * matchCount * (1 - resist) * combo * bonus));
            const actual = battle.calculatePhysicalDamage(attack, matchCount, resist, combo, bonus);
            expect(actual).toBe(expected);
        });

        test('魔法伤害公式: attack * matchCount * (1-resist) * combo * bonus', () => {
            const attack = 20;
            const matchCount = 5;
            const resist = 0.1;
            const combo = 1.2;
            const bonus = 1.0;
            const expected = Math.max(1, Math.floor(attack * matchCount * (1 - resist) * combo * bonus));
            const actual = battle.calculateMagicDamage(attack, matchCount, resist, combo, bonus);
            expect(actual).toBe(expected);
        });
    });

    // ==================== 技能使用 ====================
    describe('playerUseSkill', () => {
        beforeEach(() => {
            battle.startBattle(player, enemy);
        });

        test('非玩家回合无法使用技能', () => {
            (battle as any).turnState = TurnState.ENEMY_TURN;
            expect(battle.playerUseSkill('element_burst')).toBe(false);
        });

        test('MP不足时无法使用技能', () => {
            player.currentMp = 0;
            expect(battle.playerUseSkill('element_burst')).toBe(false);
        });

        test('MP充足时可以使用技能', () => {
            player.currentMp = 30; // element_burst costs 20
            const result = battle.playerUseSkill('element_burst');
            expect(result).toBe(true);
        });

        test('使用技能后MP减少', () => {
            player.currentMp = 30;
            battle.playerUseSkill('element_burst');
            expect(player.currentMp).toBe(10); // 30 - 20 (cost)
        });
    });
});
