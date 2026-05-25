import { _decorator, Component, Node, Label, Button, ProgressBar, ScrollView, Prefab, instantiate } from 'cc';
import { GameManager } from '../core/GameManager';
import { PlayerData } from '../models/PlayerData';
import { GameConfig } from '../config/GameConfig';
import { StatType } from '../systems/GrowthSystem';
import { SkillConfigs, SkillType } from '../config/SkillConfigs';
import { EventManager } from '../core/EventManager';

const { ccclass, property } = _decorator;

/**
 * 大厅页面UI逻辑
 * 显示玩家信息、属性、技能、背包
 */
@ccclass('HomeUI')
export class HomeUI extends Component {
    // ==================== UI节点引用 ====================

    /** 玩家昵称 */
    @property(Label)
    nicknameLabel: Label | null = null;

    /** 玩家等级 */
    @property(Label)
    levelLabel: Label | null = null;

    /** 经验条 */
    @property(ProgressBar)
    expBar: ProgressBar | null = null;

    /** 经验文字 */
    @property(Label)
    expLabel: Label | null = null;

    /** HP标签 */
    @property(Label)
    hpLabel: Label | null = null;

    /** MP标签 */
    @property(Label)
    mpLabel: Label | null = null;

    /** 物理攻击标签 */
    @property(Label)
    physicalAttackLabel: Label | null = null;

    /** 魔法攻击标签 */
    @property(Label)
    magicAttackLabel: Label | null = null;

    /** 物理抗性标签 */
    @property(Label)
    physicalResistanceLabel: Label | null = null;

    /** 魔法抗性标签 */
    @property(Label)
    magicResistanceLabel: Label | null = null;

    /** 技能点数量标签 */
    @property(Label)
    skillPointsLabel: Label | null = null;

    /** 主动技能标签 */
    @property(Label)
    activeSkillLabel: Label | null = null;

    /** 被动1技能标签 */
    @property(Label)
    passive4SkillLabel: Label | null = null;

    /** 被动2技能标签 */
    @property(Label)
    passive5PlusSkillLabel: Label | null = null;

    /** 开始战斗按钮 */
    @property(Button)
    startBattleBtn: Button | null = null;

    /** 属性分配区域根节点 */
    @property(Node)
    statAllocationArea: Node | null = null;

    /** 背包区域根节点 */
    @property(Node)
    backpackArea: Node | null = null;

    /** 游戏管理器 */
    private gameManager: GameManager = GameManager.instance;

    onLoad(): void {
        // 初始化UI
        this.refreshUI();

        // 绑定按钮事件
        if (this.startBattleBtn) {
            this.startBattleBtn.node.on(Button.EventType.CLICK, this.onStartBattleClick, this);
        }

        // 监听刷新事件
        EventManager.instance.on(EventManager.REFRESH_HOME_UI, this.refreshUI, this);
    }

    onDestroy(): void {
        EventManager.instance.off(EventManager.REFRESH_HOME_UI, this.refreshUI, this);
    }

    /**
     * 刷新大厅UI
     */
    refreshUI(): void {
        const player = this.gameManager.getPlayerData();
        if (!player) return;

        // 基础信息
        this.setLabelText(this.nicknameLabel, player.nickname);
        this.setLabelText(this.levelLabel, `Lv.${player.level}`);

        // 经验条
        const growthSystem = this.gameManager.getGrowthSystem();
        const expProgress = growthSystem.getExpProgress(player);
        if (this.expBar) {
            this.expBar.progress = expProgress;
        }
        this.setLabelText(this.expLabel, `${player.exp}/${growthSystem.getExpToNextLevel(player)}`);

        // 属性
        this.setLabelText(this.hpLabel, `HP: ${player.currentHp}/${player.maxHp}`);
        this.setLabelText(this.mpLabel, `MP: ${player.currentMp}/${player.maxMp}`);
        this.setLabelText(this.physicalAttackLabel, `物攻: ${player.physicalAttack}`);
        this.setLabelText(this.magicAttackLabel, `魔攻: ${player.magicAttack}`);
        this.setLabelText(this.physicalResistanceLabel, `物抗: ${(player.physicalResistance * 100).toFixed(1)}%`);
        this.setLabelText(this.magicResistanceLabel, `魔抗: ${(player.magicResistance * 100).toFixed(1)}%`);

        // 技能点
        this.setLabelText(this.skillPointsLabel, `技能点: ${player.skillPoints}`);

        // 技能
        const activeSkill = SkillConfigs.getSkill(player.activeSkillId);
        this.setLabelText(this.activeSkillLabel, `主动: ${activeSkill ? activeSkill.name : '无'}`);

        const passive4Skill = player.passive4SkillId ? SkillConfigs.getSkill(player.passive4SkillId) : null;
        this.setLabelText(this.passive4SkillLabel, `被动1: ${passive4Skill ? passive4Skill.name : '无'}`);

        const passive5Skill = player.passive5PlusSkillId ? SkillConfigs.getSkill(player.passive5PlusSkillId) : null;
        this.setLabelText(this.passive5PlusSkillLabel, `被动2: ${passive5Skill ? passive5Skill.name : '未解锁'}`);

        // 更新属性分配按钮状态
        this.updateStatButtons(player);
    }

    /**
     * 点击开始战斗
     */
    private onStartBattleClick(): void {
        this.gameManager.startBattle();
    }

    /**
     * 分配HP技能点
     */
    onAllocateHp(): void {
        this.gameManager.allocateStatPoint(StatType.HP);
        this.refreshUI();
    }

    /**
     * 分配MP技能点
     */
    onAllocateMp(): void {
        this.gameManager.allocateStatPoint(StatType.MP);
        this.refreshUI();
    }

    /**
     * 分配物攻技能点
     */
    onAllocatePhysicalAttack(): void {
        this.gameManager.allocateStatPoint(StatType.PHYSICAL_ATTACK);
        this.refreshUI();
    }

    /**
     * 分配魔攻技能点
     */
    onAllocateMagicAttack(): void {
        this.gameManager.allocateStatPoint(StatType.MAGIC_ATTACK);
        this.refreshUI();
    }

    /**
     * 分配物抗技能点
     */
    onAllocatePhysicalResistance(): void {
        this.gameManager.allocateStatPoint(StatType.PHYSICAL_RESISTANCE);
        this.refreshUI();
    }

    /**
     * 分配魔抗技能点
     */
    onAllocateMagicResistance(): void {
        this.gameManager.allocateStatPoint(StatType.MAGIC_RESISTANCE);
        this.refreshUI();
    }

    /**
     * 使用技能书
     * @param skillBookId 技能书ID
     */
    onUseSkillBook(skillBookId: string): void {
        const success = this.gameManager.learnSkillFromBook(skillBookId);
        if (success) {
            console.log('技能书学习成功:', skillBookId);
        } else {
            console.log('技能书学习失败:', skillBookId);
        }
        this.refreshUI();
    }

    /**
     * 更新属性分配按钮状态
     */
    private updateStatButtons(player: PlayerData): void {
        const hasPoints = player.skillPoints > 0;
        if (this.statAllocationArea) {
            const buttons = this.statAllocationArea.getComponentsInChildren(Button);
            for (const btn of buttons) {
                btn.interactable = hasPoints;
            }
        }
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
