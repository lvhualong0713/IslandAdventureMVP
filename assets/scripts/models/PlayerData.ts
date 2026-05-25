import { GameConfig } from '../config/GameConfig';
import { SkillType } from '../config/SkillConfigs';

/**
 * 玩家数据模型
 * 包含玩家所有属性、技能、背包等信息
 */
export class PlayerData {
    // ==================== 基础信息 ====================
    /** 玩家昵称 */
    nickname: string = '冒险者';
    /** 性别 */
    gender: string = GameConfig.GENDER_MALE;
    /** 等级 */
    level: number = 1;
    /** 当前经验值 */
    exp: number = 0;

    // ==================== 六维属性 ====================
    /** 当前HP */
    currentHp: number = GameConfig.INIT_HP;
    /** 最大HP */
    maxHp: number = GameConfig.INIT_HP;
    /** 当前MP */
    currentMp: number = GameConfig.INIT_MP;
    /** 最大MP */
    maxMp: number = GameConfig.INIT_MP;
    /** 物理攻击 */
    physicalAttack: number = GameConfig.INIT_PHYSICAL_ATTACK;
    /** 魔法攻击 */
    magicAttack: number = GameConfig.INIT_MAGIC_ATTACK;
    /** 物理抗性(0~1) */
    physicalResistance: number = GameConfig.INIT_PHYSICAL_RESISTANCE;
    /** 魔法抗性(0~1) */
    magicResistance: number = GameConfig.INIT_MAGIC_RESISTANCE;

    // ==================== 技能点 ====================
    /** 未分配技能点 */
    skillPoints: number = 0;
    /** 已分配到HP的技能点 */
    allocatedHp: number = 0;
    /** 已分配到MP的技能点 */
    allocatedMp: number = 0;
    /** 已分配到物攻的技能点 */
    allocatedPhysicalAttack: number = 0;
    /** 已分配到魔攻的技能点 */
    allocatedMagicAttack: number = 0;
    /** 已分配到物抗的技能点 */
    allocatedPhysicalResistance: number = 0;
    /** 已分配到魔抗的技能点 */
    allocatedMagicResistance: number = 0;

    // ==================== 技能 ====================
    /** 当前装备的主动技能ID */
    activeSkillId: string = 'element_burst';
    /** 当前装备的被动1技能ID（4连触发） */
    passive4SkillId: string = 'element_resonance';
    /** 当前装备的被动2技能ID（5+连触发），空字符串表示未装备 */
    passive5PlusSkillId: string = '';
    /** 已学习的技能ID列表 */
    learnedSkillIds: string[] = ['element_burst', 'element_resonance'];

    // ==================== 背包 ====================
    /** 技能书道具 {技能书ID: 数量} */
    skillBooks: Record<string, number> = {};

    /**
     * 计算实际HP（基础+升级+技能点）
     */
    getActualMaxHp(): number {
        return GameConfig.INIT_HP
            + (this.level - 1) * GameConfig.LEVEL_UP_HP
            + this.allocatedHp * GameConfig.STAT_POINT_HP;
    }

    /**
     * 计算实际MP
     */
    getActualMaxMp(): number {
        return GameConfig.INIT_MP
            + (this.level - 1) * GameConfig.LEVEL_UP_MP
            + this.allocatedMp * GameConfig.STAT_POINT_MP;
    }

    /**
     * 计算实际物攻
     */
    getActualPhysicalAttack(): number {
        return GameConfig.INIT_PHYSICAL_ATTACK
            + (this.level - 1) * GameConfig.LEVEL_UP_PHYSICAL_ATTACK
            + this.allocatedPhysicalAttack * GameConfig.STAT_POINT_PHYSICAL_ATTACK;
    }

    /**
     * 计算实际魔攻
     */
    getActualMagicAttack(): number {
        return GameConfig.INIT_MAGIC_ATTACK
            + (this.level - 1) * GameConfig.LEVEL_UP_MAGIC_ATTACK
            + this.allocatedMagicAttack * GameConfig.STAT_POINT_MAGIC_ATTACK;
    }

    /**
     * 计算实际物抗
     */
    getActualPhysicalResistance(): number {
        const resist = GameConfig.INIT_PHYSICAL_RESISTANCE
            + (this.level - 1) * GameConfig.LEVEL_UP_PHYSICAL_RESISTANCE
            + this.allocatedPhysicalResistance * GameConfig.STAT_POINT_PHYSICAL_RESISTANCE;
        return Math.min(resist, GameConfig.RESISTANCE_CAP);
    }

    /**
     * 计算实际魔抗
     */
    getActualMagicResistance(): number {
        const resist = GameConfig.INIT_MAGIC_RESISTANCE
            + (this.level - 1) * GameConfig.LEVEL_UP_MAGIC_RESISTANCE
            + this.allocatedMagicResistance * GameConfig.STAT_POINT_MAGIC_RESISTANCE;
        return Math.min(resist, GameConfig.RESISTANCE_CAP);
    }

    /**
     * 刷新属性（升级或分配技能点后调用）
     */
    refreshAttributes(): void {
        const oldMaxHp = this.maxHp;
        const oldMaxMp = this.maxMp;

        this.maxHp = this.getActualMaxHp();
        this.maxMp = this.getActualMaxMp();
        this.physicalAttack = this.getActualPhysicalAttack();
        this.magicAttack = this.getActualMagicAttack();
        this.physicalResistance = this.getActualPhysicalResistance();
        this.magicResistance = this.getActualMagicResistance();

        // 升级后HP/MP增加的部分等比例补充当前值
        if (this.maxHp > oldMaxHp) {
            this.currentHp = Math.min(this.currentHp + (this.maxHp - oldMaxHp), this.maxHp);
        }
        if (this.maxMp > oldMaxMp) {
            this.currentMp = Math.min(this.currentMp + (this.maxMp - oldMaxMp), this.maxMp);
        }
    }

    /**
     * 恢复满HP/MP（战斗结束后）
     */
    fullRestore(): void {
        this.refreshAttributes();
        this.currentHp = this.maxHp;
        this.currentMp = this.maxMp;
    }

    /**
     * 序列化为JSON对象
     */
    toJSON(): Record<string, any> {
        return {
            nickname: this.nickname,
            gender: this.gender,
            level: this.level,
            exp: this.exp,
            currentHp: this.currentHp,
            maxHp: this.maxHp,
            currentMp: this.currentMp,
            maxMp: this.maxMp,
            physicalAttack: this.physicalAttack,
            magicAttack: this.magicAttack,
            physicalResistance: this.physicalResistance,
            magicResistance: this.magicResistance,
            skillPoints: this.skillPoints,
            allocatedHp: this.allocatedHp,
            allocatedMp: this.allocatedMp,
            allocatedPhysicalAttack: this.allocatedPhysicalAttack,
            allocatedMagicAttack: this.allocatedMagicAttack,
            allocatedPhysicalResistance: this.allocatedPhysicalResistance,
            allocatedMagicResistance: this.allocatedMagicResistance,
            activeSkillId: this.activeSkillId,
            passive4SkillId: this.passive4SkillId,
            passive5PlusSkillId: this.passive5PlusSkillId,
            learnedSkillIds: [...this.learnedSkillIds],
            skillBooks: { ...this.skillBooks },
        };
    }

    /**
     * 从JSON对象反序列化
     * @param data JSON数据
     */
    static fromJSON(data: Record<string, any>): PlayerData {
        const player = new PlayerData();
        player.nickname = data.nickname ?? '冒险者';
        player.gender = data.gender ?? GameConfig.GENDER_MALE;
        player.level = data.level ?? 1;
        player.exp = data.exp ?? 0;
        player.currentHp = data.currentHp ?? GameConfig.INIT_HP;
        player.maxHp = data.maxHp ?? GameConfig.INIT_HP;
        player.currentMp = data.currentMp ?? GameConfig.INIT_MP;
        player.maxMp = data.maxMp ?? GameConfig.INIT_MP;
        player.physicalAttack = data.physicalAttack ?? GameConfig.INIT_PHYSICAL_ATTACK;
        player.magicAttack = data.magicAttack ?? GameConfig.INIT_MAGIC_ATTACK;
        player.physicalResistance = data.physicalResistance ?? GameConfig.INIT_PHYSICAL_RESISTANCE;
        player.magicResistance = data.magicResistance ?? GameConfig.INIT_MAGIC_RESISTANCE;
        player.skillPoints = data.skillPoints ?? 0;
        player.allocatedHp = data.allocatedHp ?? 0;
        player.allocatedMp = data.allocatedMp ?? 0;
        player.allocatedPhysicalAttack = data.allocatedPhysicalAttack ?? 0;
        player.allocatedMagicAttack = data.allocatedMagicAttack ?? 0;
        player.allocatedPhysicalResistance = data.allocatedPhysicalResistance ?? 0;
        player.allocatedMagicResistance = data.allocatedMagicResistance ?? 0;
        player.activeSkillId = data.activeSkillId ?? 'element_burst';
        player.passive4SkillId = data.passive4SkillId ?? 'element_resonance';
        player.passive5PlusSkillId = data.passive5PlusSkillId ?? '';
        player.learnedSkillIds = data.learnedSkillIds ?? ['element_burst', 'element_resonance'];
        player.skillBooks = data.skillBooks ?? {};
        return player;
    }
}
