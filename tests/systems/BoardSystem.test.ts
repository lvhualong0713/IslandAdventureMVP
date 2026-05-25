/**
 * BoardSystem 单元测试
 * 测试7×7三消棋盘核心逻辑
 */
import { BoardSystem, MatchResult } from '../../assets/scripts/systems/BoardSystem';
import { GameConfig } from '../../assets/scripts/config/GameConfig';

describe('BoardSystem', () => {
    let board: BoardSystem;

    beforeEach(() => {
        board = new BoardSystem();
    });

    // ==================== 棋盘初始化 ====================
    describe('initBoard', () => {
        test('应该生成7×7棋盘', () => {
            board.initBoard();
            const data = board.getBoard();
            expect(data.length).toBe(7);
            for (let r = 0; r < 7; r++) {
                expect(data[r].length).toBe(7);
            }
        });

        test('初始棋盘不应该有3连', () => {
            board.initBoard();
            // 反复验证（随机性）
            for (let i = 0; i < 10; i++) {
                const b = new BoardSystem();
                b.initBoard();
                expect(b.hasAnyMatch()).toBe(false);
            }
        });

        test('所有格子类型应在0~4范围内', () => {
            board.initBoard();
            const data = board.getBoard();
            for (let r = 0; r < 7; r++) {
                for (let c = 0; c < 7; c++) {
                    expect(data[r][c]).toBeGreaterThanOrEqual(0);
                    expect(data[r][c]).toBeLessThan(GameConfig.GEM_TYPE_COUNT);
                }
            }
        });
    });

    // ==================== 位置校验 ====================
    describe('isValidPosition', () => {
        test('合法位置返回true', () => {
            expect(board.isValidPosition(0, 0)).toBe(true);
            expect(board.isValidPosition(6, 6)).toBe(true);
            expect(board.isValidPosition(3, 3)).toBe(true);
        });

        test('越界位置返回false', () => {
            expect(board.isValidPosition(-1, 0)).toBe(false);
            expect(board.isValidPosition(0, -1)).toBe(false);
            expect(board.isValidPosition(7, 0)).toBe(false);
            expect(board.isValidPosition(0, 7)).toBe(false);
            expect(board.isValidPosition(100, 100)).toBe(false);
        });
    });

    // ==================== 相邻检测 ====================
    describe('isAdjacent', () => {
        test('水平相邻返回true', () => {
            expect(board.isAdjacent(3, 3, 3, 4)).toBe(true);
            expect(board.isAdjacent(3, 4, 3, 3)).toBe(true);
        });

        test('垂直相邻返回true', () => {
            expect(board.isAdjacent(3, 3, 4, 3)).toBe(true);
            expect(board.isAdjacent(4, 3, 3, 3)).toBe(true);
        });

        test('对角线不相邻', () => {
            expect(board.isAdjacent(3, 3, 4, 4)).toBe(false);
            expect(board.isAdjacent(3, 3, 2, 2)).toBe(false);
        });

        test('距离超过1不相邻', () => {
            expect(board.isAdjacent(3, 3, 3, 5)).toBe(false);
            expect(board.isAdjacent(3, 3, 5, 3)).toBe(false);
        });

        test('同一位置不相邻', () => {
            expect(board.isAdjacent(3, 3, 3, 3)).toBe(false);
        });
    });

    // ==================== 交换棋子 ====================
    describe('swapGems', () => {
        beforeEach(() => {
            board.initBoard();
        });

        test('相邻位置交换成功', () => {
            const data1 = board.getBoard();
            const origA = data1[3][3];
            const origB = data1[3][4];
            const result = board.swapGems(3, 3, 3, 4);
            expect(result).toBe(true);
            const data2 = board.getBoard();
            expect(data2[3][3]).toBe(origB);
            expect(data2[3][4]).toBe(origA);
        });

        test('非相邻位置交换失败', () => {
            const data1 = board.getBoard();
            const result = board.swapGems(3, 3, 3, 5);
            expect(result).toBe(false);
            const data2 = board.getBoard();
            // 棋盘未变化
            expect(data2[3][3]).toBe(data1[3][3]);
            expect(data2[3][5]).toBe(data1[3][5]);
        });

        test('同一位置交换失败', () => {
            const result = board.swapGems(3, 3, 3, 3);
            expect(result).toBe(false);
        });
    });

    // ==================== 消除检测 ====================
    describe('detectMatches', () => {
        test('空棋盘无匹配', () => {
            // initBoard保证无3连
            board.initBoard();
            expect(board.detectMatches().length).toBe(0);
        });

        test('横向3连能检测到', () => {
            board.initBoard();
            // 手动构造3连
            board.setGemAt(3, 0, 0);
            board.setGemAt(3, 1, 0);
            board.setGemAt(3, 2, 0);
            const matches = board.detectMatches();
            const horizontalMatch = matches.find(
                m => m.gemType === 0 && m.count >= 3 &&
                     m.positions.some(p => p.row === 3 && p.col === 0)
            );
            expect(horizontalMatch).toBeDefined();
            expect(horizontalMatch!.count).toBeGreaterThanOrEqual(3);
        });

        test('纵向3连能检测到', () => {
            board.initBoard();
            board.setGemAt(0, 3, 1);
            board.setGemAt(1, 3, 1);
            board.setGemAt(2, 3, 1);
            const matches = board.detectMatches();
            const verticalMatch = matches.find(
                m => m.gemType === 1 && m.count >= 3 &&
                     m.positions.some(p => p.row === 0 && p.col === 3)
            );
            expect(verticalMatch).toBeDefined();
        });

        test('4连能检测到', () => {
            board.initBoard();
            board.setGemAt(3, 0, 2);
            board.setGemAt(3, 1, 2);
            board.setGemAt(3, 2, 2);
            board.setGemAt(3, 3, 2);
            const matches = board.detectMatches();
            const match4 = matches.find(m => m.gemType === 2 && m.count >= 4);
            expect(match4).toBeDefined();
            expect(match4!.count).toBeGreaterThanOrEqual(4);
        });

        test('5连能检测到', () => {
            board.initBoard();
            board.setGemAt(3, 0, 3);
            board.setGemAt(3, 1, 3);
            board.setGemAt(3, 2, 3);
            board.setGemAt(3, 3, 3);
            board.setGemAt(3, 4, 3);
            const matches = board.detectMatches();
            const match5 = matches.find(m => m.gemType === 3 && m.count >= 5);
            expect(match5).toBeDefined();
            expect(match5!.count).toBeGreaterThanOrEqual(5);
        });

        test('不足3连不匹配', () => {
            // 先初始化棋盘确保board数组存在
            board.initBoard();
            // 构造一个完全可控的棋盘：棋盘上不出现3连
            // 使用交替模式确保每行每列没有3连
            // 模式: 行r列c = (r*3 + c) % 5，保证相邻不超过2个相同
            for (let r = 0; r < 7; r++) {
                for (let c = 0; c < 7; c++) {
                    board.setGemAt(r, c, (r * 3 + c) % 5);
                }
            }
            // 验证没有3连
            const matches = board.detectMatches();
            expect(matches.length).toBe(0);
        });
    });

    // ==================== 消除棋子 ====================
    describe('removeMatches', () => {
        test('消除后位置设为-1', () => {
            board.initBoard();
            board.setGemAt(3, 0, 0);
            board.setGemAt(3, 1, 0);
            board.setGemAt(3, 2, 0);
            const matches = board.detectMatches();
            const removed = board.removeMatches(matches);
            expect(removed.length).toBeGreaterThanOrEqual(3);
            // 消除位置变为-1
            expect(board.getGemAt(3, 0)).toBe(-1);
            expect(board.getGemAt(3, 1)).toBe(-1);
            expect(board.getGemAt(3, 2)).toBe(-1);
        });
    });

    // ==================== 下落机制 ====================
    describe('applyGravity', () => {
        test('消除后棋子下落填充空位', () => {
            board.initBoard();
            // 构造特定场景：底部消除后上方棋子下落
            board.setGemAt(6, 0, 0);
            board.setGemAt(6, 1, 0);
            board.setGemAt(6, 2, 0);
            // 上面设置不同的棋子
            board.setGemAt(5, 0, 1);
            board.setGemAt(5, 1, 1);
            board.setGemAt(5, 2, 1);

            const matches = board.detectMatches();
            board.removeMatches(matches);
            const falls = board.applyGravity();
            // 底部空位应该被上方的棋子填充
            expect(board.getGemAt(6, 0)).not.toBe(-1);
            expect(board.getGemAt(6, 1)).not.toBe(-1);
            expect(board.getGemAt(6, 2)).not.toBe(-1);
        });
    });

    // ==================== 补充空位 ====================
    describe('fillEmpty', () => {
        test('所有空位被填充', () => {
            board.initBoard();
            board.setGemAt(3, 0, 0);
            board.setGemAt(3, 1, 0);
            board.setGemAt(3, 2, 0);
            const matches = board.detectMatches();
            board.removeMatches(matches);
            board.applyGravity();
            const emptyBefore = board.getEmptyPositions();
            if (emptyBefore.length > 0) {
                board.fillEmpty();
                const emptyAfter = board.getEmptyPositions();
                expect(emptyAfter.length).toBe(0);
            }
        });

        test('填充后棋盘上没有-1的格子', () => {
            board.initBoard();
            board.setGemAt(3, 0, 0);
            board.setGemAt(3, 1, 0);
            board.setGemAt(3, 2, 0);
            const matches = board.detectMatches();
            board.removeMatches(matches);
            board.applyGravity();
            board.fillEmpty();
            const data = board.getBoard();
            for (let r = 0; r < 7; r++) {
                for (let c = 0; c < 7; c++) {
                    expect(data[r][c]).toBeGreaterThanOrEqual(0);
                    expect(data[r][c]).toBeLessThan(GameConfig.GEM_TYPE_COUNT);
                }
            }
        });
    });

    // ==================== 有效移动检测 ====================
    describe('hasValidMove', () => {
        test('初始化棋盘应该有可用步骤', () => {
            board.initBoard();
            // 初始化保证无3连但应该有可交换的步骤
            expect(board.hasValidMove()).toBe(true);
        });
    });

    // ==================== getGemAt/setGemAt ====================
    describe('getGemAt/setGemAt', () => {
        test('设置和获取棋子类型', () => {
            board.initBoard();
            board.setGemAt(3, 3, 4);
            expect(board.getGemAt(3, 3)).toBe(4);
        });

        test('越界位置返回-1', () => {
            expect(board.getGemAt(-1, 0)).toBe(-1);
            expect(board.getGemAt(0, 7)).toBe(-1);
        });
    });

    // ==================== getBoard ====================
    describe('getBoard', () => {
        test('返回的是副本而非引用', () => {
            board.initBoard();
            const data1 = board.getBoard();
            const data2 = board.getBoard();
            // 修改副本不影响原数据
            data1[0][0] = 99;
            expect(data2[0][0]).not.toBe(99);
        });
    });
});
