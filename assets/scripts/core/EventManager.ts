import { _decorator, Component, EventTarget } from 'cc';

/**
 * 全局事件管理器
 * 系统间松耦合通信的核心
 * 使用单例模式，所有系统通过事件名订阅/发布消息
 */
export class EventManager {
    /** 单例实例 */
    private static _instance: EventManager | null = null;
    /** Cocos Creator 内置事件系统 */
    private _eventTarget: EventTarget = new EventTarget();

    /**
     * 获取单例
     */
    static get instance(): EventManager {
        if (!EventManager._instance) {
            EventManager._instance = new EventManager();
        }
        return EventManager._instance;
    }

    /**
     * 私有构造函数（单例模式）
     */
    private constructor() {}

    // ==================== 事件名常量 ====================

    // ---- 战斗相关事件 ----
    /** 战斗开始 */
    static readonly BATTLE_START: string = 'battle_start';
    /** 玩家回合开始 */
    static readonly PLAYER_TURN_START: string = 'player_turn_start';
    /** 玩家回合结束 */
    static readonly PLAYER_TURN_END: string = 'player_turn_end';
    /** 敌方回合开始 */
    static readonly ENEMY_TURN_START: string = 'enemy_turn_start';
    /** 敌方回合结束 */
    static readonly ENEMY_TURN_END: string = 'enemy_turn_end';
    /** 玩家操作（交换棋子） */
    static readonly PLAYER_SWAP: string = 'player_swap';
    /** 敌方操作（交换棋子） */
    static readonly ENEMY_SWAP: string = 'enemy_swap';
    /** 消除检测完成 */
    static readonly MATCH_DETECTED: string = 'match_detected';
    /** 消除完成（动画播放完毕） */
    static readonly MATCH_COMPLETE: string = 'match_complete';
    /** 下落补充完成 */
    static readonly FALL_COMPLETE: string = 'fall_complete';
    /** 连锁开始 */
    static readonly CHAIN_START: string = 'chain_start';
    /** 连锁结束 */
    static readonly CHAIN_END: string = 'chain_end';
    /** 对玩家造成伤害 */
    static readonly DAMAGE_TO_PLAYER: string = 'damage_to_player';
    /** 对敌方造成伤害 */
    static readonly DAMAGE_TO_ENEMY: string = 'damage_to_enemy';
    /** 玩家获得MP */
    static readonly PLAYER_MP_GAIN: string = 'player_mp_gain';
    /** 技能释放 */
    static readonly SKILL_CAST: string = 'skill_cast';
    /** 被动技能触发 */
    static readonly PASSIVE_SKILL_TRIGGER: string = 'passive_skill_trigger';
    /** 战斗结束 */
    static readonly BATTLE_END: string = 'battle_end';
    /** 回合计时更新 */
    static readonly TURN_TIMER_UPDATE: string = 'turn_timer_update';

    // ---- 成长相关事件 ----
    /** 获得经验 */
    static readonly EXP_GAIN: string = 'exp_gain';
    /** 升级 */
    static readonly LEVEL_UP: string = 'level_up';
    /** 技能点分配 */
    static readonly STAT_POINT_ALLOCATED: string = 'stat_point_allocated';
    /** 技能学习 */
    static readonly SKILL_LEARNED: string = 'skill_learned';
    /** 技能装备 */
    static readonly SKILL_EQUIPPED: string = 'skill_equipped';

    // ---- UI相关事件 ----
    /** 刷新大厅UI */
    static readonly REFRESH_HOME_UI: string = 'refresh_home_ui';
    /** 刷新战斗UI */
    static readonly REFRESH_BATTLE_UI: string = 'refresh_battle_ui';
    /** 显示飘字 */
    static readonly SHOW_FLOAT_TEXT: string = 'show_float_text';

    /**
     * 监听事件
     * @param event 事件名
     * @param callback 回调函数
     * @param target 回调目标（用于this绑定）
     */
    on(event: string, callback: Function, target?: any): void {
        this._eventTarget.on(event, callback as any, target);
    }

    /**
     * 监听事件（仅触发一次）
     * @param event 事件名
     * @param callback 回调函数
     * @param target 回调目标
     */
    once(event: string, callback: Function, target?: any): void {
        this._eventTarget.once(event, callback as any, target);
    }

    /**
     * 取消监听
     * @param event 事件名
     * @param callback 回调函数
     * @param target 回调目标
     */
    off(event: string, callback: Function, target?: any): void {
        this._eventTarget.off(event, callback as any, target);
    }

    /**
     * 发射事件
     * @param event 事件名
     * @param args 参数
     */
    emit(event: string, ...args: any[]): void {
        this._eventTarget.emit(event, ...args);
    }

    /**
     * 移除指定目标的所有事件监听
     * @param target 目标
     */
    targetOff(target: any): void {
        this._eventTarget.targetOff(target);
    }
}
