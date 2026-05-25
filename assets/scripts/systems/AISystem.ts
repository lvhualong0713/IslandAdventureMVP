import { BoardSystem } from './BoardSystem';
import { GameConfig } from '../config/GameConfig';

/**
 * AI交换操作
 */
export interface AISwapAction {
    /** 第一个位置行 */
    r1: number;
    /** 第一个位置列 */
    c1: number;
    /** 第二个位置行 */
    r2: number;
    /** 第二个位置列 */
    c2: number;
}

/**
 * AI系统
 * 简单策略：随机选一个能产生消除的交换
 * 如果没有可消除的交换，返回null由调用方负责洗牌
 */
export class AISystem {
    /**
     * AI选择交换操作
     * 只返回能产生消除的交换，不返回无效交换
     * @param boardSystem 棋盘系统
     * @returns 选择的交换操作，null表示当前棋盘无可消除交换（需洗牌）
     */
    chooseSwap(boardSystem: BoardSystem): AISwapAction | null {
        const rows = GameConfig.BOARD_ROWS;
        const cols = GameConfig.BOARD_COLS;

        // 只收集能产生消除的有效交换
        const validSwaps: AISwapAction[] = [];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                // 向右交换
                if (c + 1 < cols) {
                    // 检查是否产生消除
                    boardSystem.swapGems(r, c, r, c + 1);
                    if (boardSystem.hasAnyMatch()) {
                        validSwaps.push({ r1: r, c1: c, r2: r, c2: c + 1 });
                    }
                    boardSystem.swapGems(r, c, r, c + 1); // 换回
                }

                // 向下交换
                if (r + 1 < rows) {
                    // 检查是否产生消除
                    boardSystem.swapGems(r, c, r + 1, c);
                    if (boardSystem.hasAnyMatch()) {
                        validSwaps.push({ r1: r, c1: c, r2: r + 1, c2: c });
                    }
                    boardSystem.swapGems(r, c, r + 1, c); // 换回
                }
            }
        }

        // 从能产生消除的交换中随机选一个
        if (validSwaps.length > 0) {
            return validSwaps[Math.floor(Math.random() * validSwaps.length)];
        }

        // 无有效交换，返回null，调用方应洗牌后重试
        return null;
    }
}
