import { EnemyConfigItem } from '../config/EnemyConfigs';

/**
 * 敌人数据模型
 * 运行时使用的敌人实例数据
 */
export class EnemyData {
    /** 敌人配置ID */
    configId: string = '';
    /** 敌人名称 */
    name: string = '';
    /** 等级 */
    level: number = 1;
    /** 当前HP */
    currentHp: number = 0;
    /** 最大HP */
    maxHp: number = 0;
    /** 物理攻击 */
    physicalAttack: number = 0;
    /** 魔法攻击 */
    magicAttack: number = 0;
    /** 物理抗性(0~1) */
    physicalResistance: number = 0;
    /** 魔法抗性(0~1) */
    magicResistance: number = 0;
    /** 击败获得经验 */
    expReward: number = 0;

    /**
     * 从配置创建敌人实例
     * @param config 敌人配置
     */
    static fromConfig(config: EnemyConfigItem): EnemyData {
        const enemy = new EnemyData();
        enemy.configId = config.id;
        enemy.name = config.name;
        enemy.level = config.level;
        enemy.maxHp = config.hp;
        enemy.currentHp = config.hp;
        enemy.physicalAttack = config.physicalAttack;
        enemy.magicAttack = config.magicAttack;
        enemy.physicalResistance = config.physicalResistance;
        enemy.magicResistance = config.magicResistance;
        enemy.expReward = config.expReward;
        return enemy;
    }

    /**
     * 敌人是否死亡
     */
    isDead(): boolean {
        return this.currentHp <= 0;
    }

    /**
     * 受到伤害
     * @param damage 伤害值
     */
    takeDamage(damage: number): void {
        this.currentHp = Math.max(0, this.currentHp - damage);
    }

    /**
     * 获取HP百分比
     */
    getHpPercent(): number {
        if (this.maxHp <= 0) return 0;
        return this.currentHp / this.maxHp;
    }
}
