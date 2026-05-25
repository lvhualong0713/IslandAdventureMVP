import { _decorator, Component, Node, Label, Button, ProgressBar, Prefab, instantiate, Vec3, UITransform, Color, Sprite, SpriteFrame } from 'cc';
import { GameManager } from '../core/GameManager';
import { GameConfig } from '../config/GameConfig';
import { EventManager } from '../core/EventManager';
import { TurnState, BattleResult } from '../systems/BattleSystem';
import { DamageInfo } from '../systems/SkillSystem';
import { SkillConfigs } from '../config/SkillConfigs';

const { ccclass, property } = _decorator;

/**
 * 棋子节点数据
 */
interface GemNodeData {
    node: Node;
    row: number;
    col: number;
    type: number;
}

/**
 * 战斗页面UI逻辑
 * 包含棋盘渲染、交互处理、战斗状态显示
 */
@ccclass('BattleUI')
export class BattleUI extends Component {
    // ==================== UI节点引用 ====================

    /** 敌方名称 */
    @property(Label)
    enemyNameLabel: Label | null = null;

    /** 敌方HP条 */
    @property(ProgressBar)
    enemyHpBar: ProgressBar | null = null;

    /** 敌方HP文字 */
    @property(Label)
    enemyHpLabel: Label | null = null;

    /** 回合提示 */
    @property(Label)
    turnLabel: Label | null = null;

    /** 倒计时 */
    @property(Label)
    timerLabel: Label | null = null;

    /** 玩家HP条 */
    @property(ProgressBar)
    playerHpBar: ProgressBar | null = null;

    /** 玩家HP文字 */
    @property(Label)
    playerHpLabel: Label | null = null;

    /** 玩家MP条 */
    @property(ProgressBar)
    playerMpBar: ProgressBar | null = null;

    /** 玩家MP文字 */
    @property(Label)
    playerMpLabel: Label | null = null;

    /** 技能按钮 */
    @property(Button)
    skillBtn: Button | null = null;

    /** 技能名称 */
    @property(Label)
    skillNameLabel: Label | null = null;

    /** 棋盘容器节点 */
    @property(Node)
    boardContainer: Node | null = null;

    /** 棋子预制体 */
    @property(Prefab)
    gemPrefab: Prefab | null = null;

    /** 飘字容器 */
    @property(Node)
    floatTextContainer: Node | null = null;

    // ==================== 常量 ====================

    /** 棋子大小 */
    private readonly GEM_SIZE: number = 60;
    /** 棋子间距 */
    private readonly GEM_GAP: number = 4;

    // ==================== 运行时数据 ====================

    /** 棋子节点映射 [row][col] */
    private gemNodes: (Node | null)[][] = [];
    /** 是否正在拖拽 */
    private isDragging: boolean = false;
    /** 拖拽起始行 */
    private dragStartRow: number = -1;
    /** 拖拽起始列 */
    private dragStartCol: number = -1;
    /** 是否可交互 */
    private isInteractive: boolean = false;
    /** 游戏管理器 */
    private gameManager: GameManager = GameManager.instance;
    /** 棋盘左下角起始位置X */
    private boardStartX: number = 0;
    /** 棋盘左下角起始位置Y */
    private boardStartY: number = 0;

    onLoad(): void {
        // 初始化棋子节点数组
        this.initGemNodesArray();

        // 监听事件
        this.registerEvents();

        // 计算棋盘起始位置
        this.calculateBoardPosition();

        // 刷新UI
        this.refreshAllUI();
    }

    onDestroy(): void {
        this.unregisterEvents();
    }

    /**
     * 初始化棋子节点数组
     */
    private initGemNodesArray(): void {
        this.gemNodes = [];
        for (let r = 0; r < GameConfig.BOARD_ROWS; r++) {
            this.gemNodes[r] = [];
            for (let c = 0; c < GameConfig.BOARD_COLS; c++) {
                this.gemNodes[r][c] = null;
            }
        }
    }

    /**
     * 注册事件监听
     */
    private registerEvents(): void {
        const evtMgr = EventManager.instance;

        evtMgr.on(EventManager.BATTLE_START, this.onBattleStart, this);
        evtMgr.on(EventManager.PLAYER_TURN_START, this.onPlayerTurnStart, this);
        evtMgr.on(EventManager.PLAYER_TURN_END, this.onPlayerTurnEnd, this);
        evtMgr.on(EventManager.ENEMY_TURN_START, this.onEnemyTurnStart, this);
        evtMgr.on(EventManager.ENEMY_TURN_END, this.onEnemyTurnEnd, this);
        evtMgr.on(EventManager.PLAYER_SWAP, this.onSwap, this);
        evtMgr.on(EventManager.ENEMY_SWAP, this.onSwap, this);
        evtMgr.on(EventManager.MATCH_DETECTED, this.onMatchDetected, this);
        evtMgr.on(EventManager.MATCH_COMPLETE, this.onMatchComplete, this);
        evtMgr.on(EventManager.FALL_COMPLETE, this.onFallComplete, this);
        evtMgr.on(EventManager.DAMAGE_TO_ENEMY, this.onDamageToEnemy, this);
        evtMgr.on(EventManager.DAMAGE_TO_PLAYER, this.onDamageToPlayer, this);
        evtMgr.on(EventManager.PLAYER_MP_GAIN, this.onPlayerMpGain, this);
        evtMgr.on(EventManager.SKILL_CAST, this.onSkillCast, this);
        evtMgr.on(EventManager.PASSIVE_SKILL_TRIGGER, this.onPassiveTrigger, this);
        evtMgr.on(EventManager.BATTLE_END, this.onBattleEnd, this);
        evtMgr.on(EventManager.TURN_TIMER_UPDATE, this.onTimerUpdate, this);
    }

    /**
     * 取消事件监听
     */
    private unregisterEvents(): void {
        const evtMgr = EventManager.instance;
        evtMgr.targetOff(this);
    }

    // ==================== 事件处理 ====================

    /**
     * 战斗开始
     */
    private onBattleStart(): void {
        this.renderBoard();
        this.refreshAllUI();
    }

    /**
     * 玩家回合开始
     */
    private onPlayerTurnStart(): void {
        this.isInteractive = true;
        this.setLabelText(this.turnLabel, '你的回合');
    }

    /**
     * 玩家回合结束
     */
    private onPlayerTurnEnd(): void {
        this.isInteractive = false;
    }

    /**
     * 敌方回合开始
     */
    private onEnemyTurnStart(): void {
        this.isInteractive = false;
        this.setLabelText(this.turnLabel, '敌方回合');
    }

    /**
     * 敌方回合结束
     */
    private onEnemyTurnEnd(): void {
        // 切回玩家回合
    }

    /**
     * 交换棋子
     */
    private onSwap(r1: number, c1: number, r2: number, c2: number): void {
        // 交换棋子节点的视觉位置
        this.swapGemNodes(r1, c1, r2, c2);
    }

    /**
     * 检测到消除
     */
    private onMatchDetected(matches: any[], combo: number): void {
        // 连击提示
        if (combo > 1) {
            this.showFloatText(`${combo}连击!`, new Vec3(0, 100, 0));
        }
    }

    /**
     * 消除完成
     */
    private onMatchComplete(matches: any[]): void {
        // 移除消除的棋子节点
        for (const match of matches) {
            for (const pos of match.positions) {
                this.removeGemNode(pos.row, pos.col);
            }
        }
    }

    /**
     * 下落补充完成
     */
    private onFallComplete(): void {
        // 重新渲染棋盘
        this.renderBoard();
        this.refreshAllUI();
    }

    /**
     * 对敌方造成伤害
     */
    private onDamageToEnemy(damageInfo: DamageInfo): void {
        this.showFloatText(`-${damageInfo.amount}`, new Vec3(0, 50, 0), damageInfo.damageType === 'physical' ? '#FFAA44' : '#CC44FF');
        this.refreshEnemyUI();
    }

    /**
     * 对玩家造成伤害
     */
    private onDamageToPlayer(damageInfo: DamageInfo): void {
        this.showFloatText(`-${damageInfo.amount}`, new Vec3(0, -150, 0), '#FF4444');
        this.refreshPlayerUI();
    }

    /**
     * 玩家获得MP
     */
    private onPlayerMpGain(mp: number): void {
        this.showFloatText(`+${mp}MP`, new Vec3(-100, -100, 0), '#4488FF');
        this.refreshPlayerUI();
    }

    /**
     * 技能释放
     */
    private onSkillCast(damageInfo: DamageInfo, mpCost: number): void {
        this.showFloatText(`技能! -${mpCost}MP`, new Vec3(0, 0, 0), '#CC44FF');
        this.refreshPlayerUI();
        this.refreshEnemyUI();
    }

    /**
     * 被动技能触发
     */
    private onPassiveTrigger(data: any): void {
        if (data && data.skillName) {
            this.showFloatText(`${data.skillName}触发!`, new Vec3(0, 80, 0), '#FFAA44');
        } else if (data && data.skillId) {
            const skill = SkillConfigs.getSkill(data.skillId);
            if (skill) {
                this.showFloatText(`${skill.name}触发!`, new Vec3(0, 80, 0), '#FFAA44');
            }
        }
    }

    /**
     * 战斗结束
     */
    private onBattleEnd(result: BattleResult): void {
        this.isInteractive = false;
        const text = result.isVictory ? '胜利!' : '失败!';
        this.showFloatText(text, new Vec3(0, 0, 0), result.isVictory ? '#44FF88' : '#FF4444');
    }

    /**
     * 计时器更新
     */
    private onTimerUpdate(timeLeft: number): void {
        this.setLabelText(this.timerLabel, `${timeLeft}s`);
        if (timeLeft <= 5) {
            // 低时间警告（红色）
            if (this.timerLabel) {
                this.timerLabel.color = new Color(255, 68, 68, 255);
            }
        } else {
            if (this.timerLabel) {
                this.timerLabel.color = new Color(255, 255, 255, 255);
            }
        }
    }

    // ==================== 棋盘渲染 ====================

    /**
     * 计算棋盘起始位置
     */
    private calculateBoardPosition(): void {
        const totalWidth = GameConfig.BOARD_COLS * (this.GEM_SIZE + this.GEM_GAP) - this.GEM_GAP;
        const totalHeight = GameConfig.BOARD_ROWS * (this.GEM_SIZE + this.GEM_GAP) - this.GEM_GAP;
        this.boardStartX = -totalWidth / 2 + this.GEM_SIZE / 2;
        this.boardStartY = -totalHeight / 2 + this.GEM_SIZE / 2;
    }

    /**
     * 渲染整个棋盘
     */
    renderBoard(): void {
        const battleSystem = this.gameManager.getBattleSystem();
        const boardData = battleSystem.getBoardSystem().getBoard();

        // 清除旧棋子节点
        this.clearAllGemNodes();

        for (let r = 0; r < GameConfig.BOARD_ROWS; r++) {
            for (let c = 0; c < GameConfig.BOARD_COLS; c++) {
                const gemType = boardData[r][c];
                if (gemType >= 0) {
                    this.createGemNode(r, c, gemType);
                }
            }
        }
    }

    /**
     * 创建棋子节点
     */
    private createGemNode(row: number, col: number, gemType: number): void {
        if (!this.boardContainer || !this.gemPrefab) return;

        const gemNode = instantiate(this.gemPrefab);
        gemNode.setParent(this.boardContainer);

        // 设置位置
        const x = this.boardStartX + col * (this.GEM_SIZE + this.GEM_GAP);
        const y = this.boardStartY + (GameConfig.BOARD_ROWS - 1 - row) * (this.GEM_SIZE + this.GEM_GAP);
        gemNode.setPosition(new Vec3(x, y, 0));

        // 设置棋子外观
        this.setupGemAppearance(gemNode, gemType);

        // 设置点击区域大小
        const uiTransform = gemNode.getComponent(UITransform);
        if (uiTransform) {
            uiTransform.setContentSize(this.GEM_SIZE, this.GEM_SIZE);
        }

        // 存储行列信息
        gemNode['gemRow'] = row;
        gemNode['gemCol'] = col;

        // 注册触摸事件
        gemNode.on(Node.EventType.TOUCH_START, this.onGemTouchStart, this);
        gemNode.on(Node.EventType.TOUCH_MOVE, this.onGemTouchMove, this);
        gemNode.on(Node.EventType.TOUCH_END, this.onGemTouchEnd, this);
        gemNode.on(Node.EventType.TOUCH_CANCEL, this.onGemTouchEnd, this);

        this.gemNodes[row][col] = gemNode;
    }

    /**
     * 设置棋子外观（颜色/文字）
     */
    private setupGemAppearance(gemNode: Node, gemType: number): void {
        const colorStr = GameConfig.GEM_COLORS[gemType] || '#FFFFFF';
        const emoji = GameConfig.GEM_EMOJIS[gemType] || '?';

        // 设置颜色
        const sprite = gemNode.getComponent(Sprite);
        if (sprite) {
            const color = this.hexToColor(colorStr);
            sprite.color = color;
        }

        // 设置标签
        const label = gemNode.getComponentInChildren(Label);
        if (label) {
            label.string = emoji;
        }
    }

    /**
     * 移除棋子节点
     */
    private removeGemNode(row: number, col: number): void {
        const gemNode = this.gemNodes[row][col];
        if (gemNode) {
            gemNode.removeFromParent();
            gemNode.destroy();
            this.gemNodes[row][col] = null;
        }
    }

    /**
     * 交换棋子节点
     */
    private swapGemNodes(r1: number, c1: number, r2: number, c2: number): void {
        const node1 = this.gemNodes[r1][c1];
        const node2 = this.gemNodes[r2][c2];

        if (node1) {
            const x2 = this.boardStartX + c2 * (this.GEM_SIZE + this.GEM_GAP);
            const y2 = this.boardStartY + (GameConfig.BOARD_ROWS - 1 - r2) * (this.GEM_SIZE + this.GEM_GAP);
            node1.setPosition(new Vec3(x2, y2, 0));
            node1['gemRow'] = r2;
            node1['gemCol'] = c2;
        }

        if (node2) {
            const x1 = this.boardStartX + c1 * (this.GEM_SIZE + this.GEM_GAP);
            const y1 = this.boardStartY + (GameConfig.BOARD_ROWS - 1 - r1) * (this.GEM_SIZE + this.GEM_GAP);
            node2.setPosition(new Vec3(x1, y1, 0));
            node2['gemRow'] = r1;
            node2['gemCol'] = c1;
        }

        // 交换引用
        this.gemNodes[r1][c1] = node2;
        this.gemNodes[r2][c2] = node1;
    }

    /**
     * 清除所有棋子节点
     */
    private clearAllGemNodes(): void {
        if (!this.boardContainer) return;

        for (let r = 0; r < GameConfig.BOARD_ROWS; r++) {
            for (let c = 0; c < GameConfig.BOARD_COLS; c++) {
                if (this.gemNodes[r][c]) {
                    this.gemNodes[r][c]!.removeFromParent();
                    this.gemNodes[r][c]!.destroy();
                    this.gemNodes[r][c] = null;
                }
            }
        }
    }

    // ==================== 触摸交互 ====================

    /**
     * 棋子触摸开始
     */
    private onGemTouchStart(event: any): void {
        if (!this.isInteractive) return;

        const target = event.getTarget() as Node;
        this.dragStartRow = target['gemRow'] as number;
        this.dragStartCol = target['gemCol'] as number;
        this.isDragging = true;
    }

    /**
     * 棋子触摸移动
     */
    private onGemTouchMove(event: any): void {
        if (!this.isDragging || !this.isInteractive) return;

        const delta = event.getDelta() as Vec3;
        // 判断滑动方向
        if (Math.abs(delta.x) > 20 || Math.abs(delta.y) > 20) {
            let targetRow = this.dragStartRow;
            let targetCol = this.dragStartCol;

            if (Math.abs(delta.x) > Math.abs(delta.y)) {
                // 水平滑动
                targetCol += delta.x > 0 ? 1 : -1;
            } else {
                // 垂直滑动
                targetRow += delta.y > 0 ? -1 : 1; // UI坐标Y轴向上为正，行号向下递增
            }

            this.isDragging = false;

            // 执行交换
            this.gameManager.getBattleSystem().playerSwap(
                this.dragStartRow, this.dragStartCol,
                targetRow, targetCol
            );
        }
    }

    /**
     * 棋子触摸结束
     */
    private onGemTouchEnd(event: any): void {
        this.isDragging = false;
    }

    // ==================== 技能按钮 ====================

    /**
     * 点击技能按钮
     */
    onSkillBtnClick(): void {
        if (!this.isInteractive) return;

        const player = this.gameManager.getPlayerData();
        const skillId = player.activeSkillId;
        this.gameManager.getBattleSystem().playerUseSkill(skillId);
    }

    // ==================== UI刷新 ====================

    /**
     * 刷新所有UI
     */
    refreshAllUI(): void {
        this.refreshPlayerUI();
        this.refreshEnemyUI();
        this.refreshSkillUI();
    }

    /**
     * 刷新玩家UI
     */
    refreshPlayerUI(): void {
        const player = this.gameManager.getPlayerData();
        if (!player) return;

        if (this.playerHpBar) {
            this.playerHpBar.progress = player.currentHp / player.maxHp;
        }
        this.setLabelText(this.playerHpLabel, `${player.currentHp}/${player.maxHp}`);

        if (this.playerMpBar) {
            this.playerMpBar.progress = player.maxMp > 0 ? player.currentMp / player.maxMp : 0;
        }
        this.setLabelText(this.playerMpLabel, `${player.currentMp}/${player.maxMp}`);
    }

    /**
     * 刷新敌方UI
     */
    refreshEnemyUI(): void {
        const battleSystem = this.gameManager.getBattleSystem();
        const enemy = battleSystem.getEnemyData();
        if (!enemy) return;

        this.setLabelText(this.enemyNameLabel, `${enemy.name} Lv.${enemy.level}`);

        if (this.enemyHpBar) {
            this.enemyHpBar.progress = enemy.getHpPercent();
        }
        this.setLabelText(this.enemyHpLabel, `${enemy.currentHp}/${enemy.maxHp}`);
    }

    /**
     * 刷新技能UI
     */
    refreshSkillUI(): void {
        const player = this.gameManager.getPlayerData();
        if (!player) return;

        const skill = SkillConfigs.getSkill(player.activeSkillId);
        this.setLabelText(this.skillNameLabel, skill ? `${skill.name}(${skill.mpCost}MP)` : '无技能');

        if (this.skillBtn) {
            this.skillBtn.interactable = player.currentMp >= (skill ? skill.mpCost : 999);
        }
    }

    // ==================== 工具方法 ====================

    /**
     * 显示飘字
     */
    private showFloatText(text: string, position: Vec3, color: string = '#FFFFFF'): void {
        if (!this.floatTextContainer) return;

        const textNode = new Node('FloatText');
        textNode.setParent(this.floatTextContainer);
        textNode.setPosition(position);

        const label = textNode.addComponent(Label);
        label.string = text;
        label.fontSize = 24;
        label.color = this.hexToColor(color);

        // 简单动画：上飘后消失
        // 实际项目中应使用tween动画
        setTimeout(() => {
            if (textNode.isValid) {
                textNode.removeFromParent();
                textNode.destroy();
            }
        }, GameConfig.FLOAT_TEXT_DURATION * 1000);
    }

    /**
     * 设置Label文本
     */
    private setLabelText(label: Label | null, text: string): void {
        if (label) {
            label.string = text;
        }
    }

    /**
     * Hex颜色转Color
     */
    private hexToColor(hex: string): Color {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return new Color(r, g, b, 255);
    }
}
