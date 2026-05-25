import { _decorator, Component, Node, Label, Button, ProgressBar, Color, tween, Vec3 } from 'cc';
import { GameManager } from '../core/GameManager';
import { BattleResult } from '../systems/BattleSystem';
import { EventManager } from '../core/EventManager';

const { ccclass, property } = _decorator;

/**
 * 结算页面UI逻辑
 * 显示战斗结果、获得经验、等级提升
 */
@ccclass('ResultUI')
export class ResultUI extends Component {
    // ==================== UI节点引用 ====================

    /** 结果标题（胜利/失败） */
    @property(Label)
    resultTitleLabel: Label | null = null;

    /** 获得经验标签 */
    @property(Label)
    expGainedLabel: Label | null = null;

    /** 等级提升提示 */
    @property(Label)
    levelUpLabel: Label | null = null;

    /** 当前等级 */
    @property(Label)
    currentLevelLabel: Label | null = null;

    /** 返回大厅按钮 */
    @property(Button)
    returnHomeBtn: Button | null = null;

    /** 游戏管理器 */
    private gameManager: GameManager = GameManager.instance;

    onLoad(): void {
        // 绑定按钮事件
        if (this.returnHomeBtn) {
            this.returnHomeBtn.node.on(Button.EventType.CLICK, this.onReturnHomeClick, this);
        }

        // 显示结算数据
        this.showResult();
    }

    /**
     * 显示结算数据
     */
    private showResult(): void {
        const result = this.gameManager.getLastBattleResult();
        const player = this.gameManager.getPlayerData();

        if (result) {
            if (result.isVictory) {
                this.setLabelText(this.resultTitleLabel, '胜 利 !');
                if (this.resultTitleLabel) {
                    this.resultTitleLabel.color = new Color(68, 255, 136, 255);
                }
                this.setLabelText(this.expGainedLabel, `获得经验: +${result.expGained}`);
            } else {
                this.setLabelText(this.resultTitleLabel, '失 败 ...');
                if (this.resultTitleLabel) {
                    this.resultTitleLabel.color = new Color(255, 68, 68, 255);
                }
                this.setLabelText(this.expGainedLabel, '获得经验: 0');
            }
        } else {
            this.setLabelText(this.resultTitleLabel, '战斗结束');
            this.setLabelText(this.expGainedLabel, '');
        }

        if (player) {
            this.setLabelText(this.currentLevelLabel, `当前等级: Lv.${player.level}`);
            // 检查是否升级了
            if (result && result.isVictory) {
                this.setLabelText(this.levelUpLabel, `等级: Lv.${player.level}`);
            } else {
                this.setLabelText(this.levelUpLabel, '');
            }
        }

        // 简单动画效果
        this.playResultAnimation(result);
    }

    /**
     * 播放结果动画
     */
    private playResultAnimation(result: BattleResult | null): void {
        if (!this.resultTitleLabel) return;

        const node = this.resultTitleLabel.node;
        node.setScale(new Vec3(0, 0, 0));

        // 缩放动画
        tween(node)
            .to(0.5, { scale: new Vec3(1.2, 1.2, 1.2) })
            .to(0.2, { scale: new Vec3(1.0, 1.0, 1.0) })
            .start();
    }

    /**
     * 点击返回大厅
     */
    private onReturnHomeClick(): void {
        this.gameManager.returnHome();
    }

    /**
     * 安全设置Label文本
     */
    private setLabelText(label: Label | null, text: string): void {
        if (label) {
            label.string = text;
        }
    }
}
