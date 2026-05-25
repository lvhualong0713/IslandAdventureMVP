/**
 * 敌人配置接口
 */
export interface EnemyConfigItem {
    /** 敌人唯一ID */
    id: string;
    /** 敌人名称 */
    name: string;
    /** 敌人等级 */
    level: number;
    /** HP */
    hp: number;
    /** MP（敌人暂不使用MP） */
    mp: number;
    /** 物理攻击 */
    physicalAttack: number;
    /** 魔法攻击 */
    magicAttack: number;
    /** 物理抗性(0~1) */
    physicalResistance: number;
    /** 魔法抗性(0~1) */
    magicResistance: number;
    /** 击败获得经验 */
    expReward: number;
}

/**
 * 敌人配置表
 */
export class EnemyConfigs {
    /** 所有敌人配置 */
    static readonly ENEMIES: Record<string, EnemyConfigItem> = {
        'slime': {
            id: 'slime',
            name: '史莱姆',
            level: 1,
            hp: 80,
            mp: 0,
            physicalAttack: 5,
            magicAttack: 3,
            physicalResistance: 0.02,
            magicResistance: 0.02,
            expReward: 30,
        },
        'goblin': {
            id: 'goblin',
            name: '哥布林',
            level: 3,
            hp: 120,
            mp: 0,
            physicalAttack: 8,
            magicAttack: 5,
            physicalResistance: 0.05,
            magicResistance: 0.03,
            expReward: 50,
        },
        'skeleton': {
            id: 'skeleton',
            name: '骷髅兵',
            level: 5,
            hp: 160,
            mp: 0,
            physicalAttack: 12,
            magicAttack: 8,
            physicalResistance: 0.08,
            magicResistance: 0.05,
            expReward: 80,
        },
        'dark_mage': {
            id: 'dark_mage',
            name: '暗黑法师',
            level: 8,
            hp: 200,
            mp: 0,
            physicalAttack: 10,
            magicAttack: 18,
            physicalResistance: 0.05,
            magicResistance: 0.15,
            expReward: 120,
        },
        'dragon': {
            id: 'dragon',
            name: '幼龙',
            level: 12,
            hp: 350,
            mp: 0,
            physicalAttack: 20,
            magicAttack: 25,
            physicalResistance: 0.15,
            magicResistance: 0.12,
            expReward: 200,
        },
    };

    /**
     * 获取敌人配置
     * @param enemyId 敌人ID
     */
    static getEnemy(enemyId: string): EnemyConfigItem | null {
        return EnemyConfigs.ENEMIES[enemyId] || null;
    }

    /**
     * 获取所有敌人ID列表
     */
    static getAllEnemyIds(): string[] {
        return Object.keys(EnemyConfigs.ENEMIES);
    }
}
