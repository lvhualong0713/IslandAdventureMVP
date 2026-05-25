import { PlayerData } from '../models/PlayerData';
import { GameConfig } from '../config/GameConfig';
import { EventManager } from './EventManager';

/**
 * 场景名称常量
 */
export class SceneNames {
    static readonly HOME: string = 'HomeScene';
    static readonly BATTLE: string = 'BattleScene';
    static readonly RESULT: string = 'ResultScene';
}

/**
 * 场景管理器
 * 管理场景切换逻辑
 */
export class SceneManager {
    /** 单例 */
    private static _instance: SceneManager | null = null;
    /** 当前场景名 */
    private currentScene: string = SceneNames.HOME;
    /** 事件管理器 */
    private eventMgr: EventManager = EventManager.instance;

    static get instance(): SceneManager {
        if (!SceneManager._instance) {
            SceneManager._instance = new SceneManager();
        }
        return SceneManager._instance;
    }

    private constructor() {}

    /**
     * 获取当前场景名
     */
    getCurrentScene(): string {
        return this.currentScene;
    }

    /**
     * 切换到大厅场景
     */
    goHome(): void {
        this.currentScene = SceneNames.HOME;
        this.eventMgr.emit('scene_change', SceneNames.HOME);
    }

    /**
     * 切换到战斗场景
     */
    goBattle(): void {
        this.currentScene = SceneNames.BATTLE;
        this.eventMgr.emit('scene_change', SceneNames.BATTLE);
    }

    /**
     * 切换到结算场景
     */
    goResult(): void {
        this.currentScene = SceneNames.RESULT;
        this.eventMgr.emit('scene_change', SceneNames.RESULT);
    }
}
