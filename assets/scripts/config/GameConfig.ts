/**
 * 全局游戏配置
 * 所有数值集中管理，禁止硬编码
 */
export class GameConfig {
    // ==================== 棋盘配置 ====================
    /** 棋盘行数 */
    static readonly BOARD_ROWS: number = 8;
    /** 棋盘列数 */
    static readonly BOARD_COLS: number = 8;
    /** 棋子种类数量（3基础+2攻击） */
    static readonly GEM_TYPE_COUNT: number = 5;
    /** 最小消除数量 */
    static readonly MIN_MATCH_COUNT: number = 3;

    // ==================== 元素类型枚举值 ====================
    /** 火元素 */
    static readonly GEM_FIRE: number = 0;
    /** 水元素 */
    static readonly GEM_WATER: number = 1;
    /** 风元素 */
    static readonly GEM_WIND: number = 2;
    /** 物理剑（攻击元素） */
    static readonly GEM_SWORD: number = 3;
    /** 魔法星（攻击元素） */
    static readonly GEM_STAR: number = 4;

    // ==================== MP获取配置 ====================
    /** 基础元素消除每颗获得的MP */
    static readonly ELEMENT_MP_VALUES: Record<number, number> = {
        [GameConfig.GEM_FIRE]: 3,
        [GameConfig.GEM_WATER]: 3,
        [GameConfig.GEM_WIND]: 3,
    };
    /** 攻击元素消除不获得MP */
    static readonly ATTACK_MP_VALUES: Record<number, number> = {
        [GameConfig.GEM_SWORD]: 0,
        [GameConfig.GEM_STAR]: 0,
    };

    // ==================== 回合配置 ====================
    /** 玩家回合时间（秒） */
    static readonly TURN_TIME: number = 30;
    /** AI操作延迟（秒） */
    static readonly AI_DELAY: number = 1.0;

    // ==================== 连击配置 ====================
    /** 每多1次连锁，伤害/MP加成比例 */
    static readonly COMBO_BONUS_RATE: number = 0.10;

    // ==================== 抗性配置 ====================
    /** 抗性上限 */
    static readonly RESISTANCE_CAP: number = 0.80;

    // ==================== 玩家初始属性 ====================
    /** 初始HP */
    static readonly INIT_HP: number = 100;
    /** 初始MP */
    static readonly INIT_MP: number = 30;
    /** 初始物理攻击 */
    static readonly INIT_PHYSICAL_ATTACK: number = 10;
    /** 初始魔法攻击 */
    static readonly INIT_MAGIC_ATTACK: number = 10;
    /** 初始物理抗性(%) */
    static readonly INIT_PHYSICAL_RESISTANCE: number = 0.05;
    /** 初始魔法抗性(%) */
    static readonly INIT_MAGIC_RESISTANCE: number = 0.05;

    // ==================== 升级配置 ====================
    /** 每级HP增长 */
    static readonly LEVEL_UP_HP: number = 10;
    /** 每级MP增长 */
    static readonly LEVEL_UP_MP: number = 5;
    /** 每级物攻增长 */
    static readonly LEVEL_UP_PHYSICAL_ATTACK: number = 2;
    /** 每级魔攻增长 */
    static readonly LEVEL_UP_MAGIC_ATTACK: number = 2;
    /** 每级物抗增长(%) */
    static readonly LEVEL_UP_PHYSICAL_RESISTANCE: number = 0.01;
    /** 每级魔抗增长(%) */
    static readonly LEVEL_UP_MAGIC_RESISTANCE: number = 0.01;
    /** 每级获得技能点数 */
    static readonly SKILL_POINTS_PER_LEVEL: number = 3;
    /** 最大等级 */
    static readonly MAX_LEVEL: number = 99;

    // ==================== 升级经验配置 ====================
    /** 升级所需经验基础值 */
    static readonly EXP_BASE: number = 100;
    /** 升级所需经验增长系数 */
    static readonly EXP_GROWTH: number = 1.5;

    // ==================== 战斗胜利经验 ====================
    /** 战斗胜利获得基础经验 */
    static readonly BATTLE_WIN_EXP: number = 50;

    // ==================== 技能点分配属性增长 ====================
    /** 每点技能点HP增长 */
    static readonly STAT_POINT_HP: number = 5;
    /** 每点技能点MP增长 */
    static readonly STAT_POINT_MP: number = 3;
    /** 每点技能点物攻增长 */
    static readonly STAT_POINT_PHYSICAL_ATTACK: number = 1;
    /** 每点技能点魔攻增长 */
    static readonly STAT_POINT_MAGIC_ATTACK: number = 1;
    /** 每点技能点物抗增长(%) */
    static readonly STAT_POINT_PHYSICAL_RESISTANCE: number = 0.005;
    /** 每点技能点魔抗增长(%) */
    static readonly STAT_POINT_MAGIC_RESISTANCE: number = 0.005;

    // ==================== 动画时间配置 ====================
    /** 交换动画时间（秒） */
    static readonly SWAP_DURATION: number = 0.2;
    /** 消除动画时间（秒） */
    static readonly MATCH_DURATION: number = 0.3;
    /** 下落动画时间（秒） */
    static readonly FALL_DURATION: number = 0.3;
    /** 飘字动画时间（秒） */
    static readonly FLOAT_TEXT_DURATION: number = 1.0;

    // ==================== 棋子颜色配置（用于色块渲染） ====================
    /** 每种棋子对应的颜色 */
    static readonly GEM_COLORS: Record<number, string> = {
        [GameConfig.GEM_FIRE]: '#FF4444',    // 火红色
        [GameConfig.GEM_WATER]: '#4488FF',   // 水蓝色
        [GameConfig.GEM_WIND]: '#44FF88',     // 风绿色
        [GameConfig.GEM_SWORD]: '#FFAA44',    // 剑橙色
        [GameConfig.GEM_STAR]: '#CC44FF',     // 星紫色
    };

    /** 每种棋子对应的emoji */
    static readonly GEM_EMOJIS: Record<number, string> = {
        [GameConfig.GEM_FIRE]: '🔥',
        [GameConfig.GEM_WATER]: '💧',
        [GameConfig.GEM_WIND]: '🌬️',
        [GameConfig.GEM_SWORD]: '⚔️',
        [GameConfig.GEM_STAR]: '⭐',
    };

    // ==================== 存储键名 ====================
    /** localStorage存储玩家数据的键 */
    static readonly STORAGE_KEY_PLAYER: string = 'island_adventure_player_data';

    // ==================== 性别配置 ====================
    /** 性别-男 */
    static readonly GENDER_MALE: string = 'male';
    /** 性别-女 */
    static readonly GENDER_FEMALE: string = 'female';
}
