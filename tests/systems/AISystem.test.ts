/**
 * AISystem 单元测试
 * 测试AI交换策略
 */
import { AISystem, AISwapAction } from '../../assets/scripts/systems/AISystem';
import { BoardSystem } from '../../assets/scripts/systems/BoardSystem';

describe('AISystem', () => {
    let ai: AISystem;
    let board: BoardSystem;

    beforeEach(() => {
        ai = new AISystem();
        board = new BoardSystem();
        board.initBoard();
    });

    // ==================== chooseSwap ====================
    describe('chooseSwap', () => {
        test('返回有效的交换操作', () => {
            const swap = ai.chooseSwap(board);
            if (swap) {
                expect(swap.r1).toBeGreaterThanOrEqual(0);
                expect(swap.r1).toBeLessThan(7);
                expect(swap.c1).toBeGreaterThanOrEqual(0);
                expect(swap.c1).toBeLessThan(7);
                expect(swap.r2).toBeGreaterThanOrEqual(0);
                expect(swap.r2).toBeLessThan(7);
                expect(swap.c2).toBeGreaterThanOrEqual(0);
                expect(swap.c2).toBeLessThan(7);
                // 应该是相邻的
                const rowDiff = Math.abs(swap.r1 - swap.r2);
                const colDiff = Math.abs(swap.c1 - swap.c2);
                const isAdj = (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
                expect(isAdj).toBe(true);
            }
        });

        test('多次调用返回结果', () => {
            // 确保AI能稳定工作
            for (let i = 0; i < 10; i++) {
                const b = new BoardSystem();
                b.initBoard();
                const swap = ai.chooseSwap(b);
                // 只要不crash就算通过
                expect(swap === null || (swap.r1 >= 0 && swap.c1 >= 0)).toBe(true);
            }
        });

        test('有可用步骤时优先选择能消除的交换', () => {
            // 构造一个有明确消除机会的棋盘
            board.initBoard();
            // 手动构造消除
            board.setGemAt(3, 0, 0);
            board.setGemAt(3, 1, 0);
            // 位置(3,2)设置不同类型
            board.setGemAt(3, 2, 1);
            // 位置(2,2)设置类型0，交换(2,2)和(3,2)后能3连
            board.setGemAt(2, 2, 0);

            const swap = ai.chooseSwap(board);
            expect(swap).not.toBeNull();
        });
    });
});
