import { GameConfig } from '../config/GameConfig';

/**
 * 消除匹配结果
 */
export interface MatchResult {
    /** 匹配的棋子坐标列表 */
    positions: { row: number; col: number }[];
    /** 匹配的棋子类型 */
    gemType: number;
    /** 匹配数量 */
    count: number;
}

/**
 * 交换操作结果
 */
export interface SwapResult {
    /** 是否成功交换 */
    swapped: boolean;
    /** 是否产生消除 */
    matched: boolean;
    /** 消除匹配结果列表 */
    matches: MatchResult[];
}

/**
 * 棋盘格子数据
 */
export interface GemCell {
    /** 行 */
    row: number;
    /** 列 */
    col: number;
    /** 棋子类型（-1表示空） */
    type: number;
}

/**
 * 棋盘系统
 * 负责7×7棋盘的生成、交换、消除检测、下落补充
 */
export class BoardSystem {
    /** 棋盘数据 [row][col] */
    private board: number[][] = [];
    /** 行数 */
    private rows: number = GameConfig.BOARD_ROWS;
    /** 列数 */
    private cols: number = GameConfig.BOARD_COLS;
    /** 棋子种类数 */
    private gemTypeCount: number = GameConfig.GEM_TYPE_COUNT;

    /**
     * 初始化棋盘（随机生成，保证初始无3连）
     */
    initBoard(): void {
        this.board = [];
        for (let r = 0; r < this.rows; r++) {
            this.board[r] = [];
            for (let c = 0; c < this.cols; c++) {
                let gemType: number;
                do {
                    gemType = this.randomGemType();
                } while (this.wouldCreateMatch(r, c, gemType));
                this.board[r][c] = gemType;
            }
        }
    }

    /**
     * 获取棋盘数据（只读副本）
     */
    getBoard(): number[][] {
        return this.board.map(row => [...row]);
    }

    /**
     * 获取指定位置的棋子类型
     * @param row 行
     * @param col 列
     */
    getGemAt(row: number, col: number): number {
        if (!this.isValidPosition(row, col)) return -1;
        return this.board[row][col];
    }

    /**
     * 设置指定位置的棋子类型
     * @param row 行
     * @param col 列
     * @param type 棋子类型
     */
    setGemAt(row: number, col: number, type: number): void {
        if (this.isValidPosition(row, col)) {
            this.board[row][col] = type;
        }
    }

    /**
     * 检查位置是否合法
     */
    isValidPosition(row: number, col: number): boolean {
        return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
    }

    /**
     * 交换两个位置的棋子
     * @param r1 第一个位置行
     * @param c1 第一个位置列
     * @param r2 第二个位置行
     * @param c2 第二个位置列
     * @returns 是否为相邻交换
     */
    swapGems(r1: number, c1: number, r2: number, c2: number): boolean {
        // 只允许相邻交换
        if (!this.isAdjacent(r1, c1, r2, c2)) {
            return false;
        }
        const temp = this.board[r1][c1];
        this.board[r1][c1] = this.board[r2][c2];
        this.board[r2][c2] = temp;
        return true;
    }

    /**
     * 检查两个位置是否相邻
     */
    isAdjacent(r1: number, c1: number, r2: number, c2: number): boolean {
        const rowDiff = Math.abs(r1 - r2);
        const colDiff = Math.abs(c1 - c2);
        return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
    }

    /**
     * 检测棋盘上所有匹配（3连及以上）
     * @returns 所有匹配结果
     */
    detectMatches(): MatchResult[] {
        const matches: MatchResult[] = [];
        const visited: boolean[][] = this.createVisitedArray();

        // 横向检测
        for (let r = 0; r < this.rows; r++) {
            let matchStart = 0;
            for (let c = 1; c <= this.cols; c++) {
                // 当前位置与起始位置类型相同且未越界
                if (c < this.cols && this.board[r][c] === this.board[r][matchStart] && !visited[r][c]) {
                    continue;
                }
                // 检查是否达到最小匹配数
                const matchLen = c - matchStart;
                if (matchLen >= GameConfig.MIN_MATCH_COUNT) {
                    const positions: { row: number; col: number }[] = [];
                    for (let k = matchStart; k < c; k++) {
                        positions.push({ row: r, col: k });
                        visited[r][k] = true;
                    }
                    matches.push({
                        positions,
                        gemType: this.board[r][matchStart],
                        count: matchLen,
                    });
                }
                matchStart = c;
            }
        }

        // 重置visited用于纵向检测
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                visited[r][c] = false;
            }
        }

        // 纵向检测
        for (let c = 0; c < this.cols; c++) {
            let matchStart = 0;
            for (let r = 1; r <= this.rows; r++) {
                if (r < this.rows && this.board[r][c] === this.board[matchStart][c] && !visited[r][c]) {
                    continue;
                }
                const matchLen = r - matchStart;
                if (matchLen >= GameConfig.MIN_MATCH_COUNT) {
                    const positions: { row: number; col: number }[] = [];
                    for (let k = matchStart; k < r; k++) {
                        positions.push({ row: k, col: c });
                        visited[k][c] = true;
                    }
                    matches.push({
                        positions,
                        gemType: this.board[matchStart][c],
                        count: matchLen,
                    });
                }
                matchStart = r;
            }
        }

        return matches;
    }

    /**
     * 合并重叠的匹配结果（同一次消除中，属于同组的合并）
     * @param matches 匹配列表
     */
    mergeMatches(matches: MatchResult[]): MatchResult[] {
        if (matches.length <= 1) return matches;

        const merged: MatchResult[] = [];
        const used = new Array(matches.length).fill(false);

        for (let i = 0; i < matches.length; i++) {
            if (used[i]) continue;
            let current = { ...matches[i], positions: [...matches[i].positions] };

            for (let j = i + 1; j < matches.length; j++) {
                if (used[j]) continue;
                // 检查是否有重叠位置
                if (this.hasOverlap(current.positions, matches[j].positions)) {
                    // 合并
                    current.positions = this.mergePositions(current.positions, matches[j].positions);
                    current.count = current.positions.length;
                    used[j] = true;
                }
            }
            merged.push(current);
            used[i] = true;
        }

        return merged;
    }

    /**
     * 消除匹配的棋子（将位置设为-1）
     * @param matches 匹配列表
     * @returns 被消除的位置列表
     */
    removeMatches(matches: MatchResult[]): { row: number; col: number; type: number }[] {
        const removed: { row: number; col: number; type: number }[] = [];
        for (const match of matches) {
            for (const pos of match.positions) {
                if (this.board[pos.row][pos.col] !== -1) {
                    removed.push({
                        row: pos.row,
                        col: pos.col,
                        type: this.board[pos.row][pos.col],
                    });
                    this.board[pos.row][pos.col] = -1;
                }
            }
        }
        return removed;
    }

    /**
     * 棋子下落：空位上方的棋子下落填充
     * @returns 下落信息列表 {col, fromRow, toRow}
     */
    applyGravity(): { col: number; fromRow: number; toRow: number }[] {
        const falls: { col: number; fromRow: number; toRow: number }[] = [];

        for (let c = 0; c < this.cols; c++) {
            // 从底部向上扫描，收集非空棋子
            let writeRow = this.rows - 1;
            for (let r = this.rows - 1; r >= 0; r--) {
                if (this.board[r][c] !== -1) {
                    if (r !== writeRow) {
                        this.board[writeRow][c] = this.board[r][c];
                        this.board[r][c] = -1;
                        falls.push({ col: c, fromRow: r, toRow: writeRow });
                    }
                    writeRow--;
                }
            }
        }

        return falls;
    }

    /**
     * 补充空位：顶部空位用随机棋子填充
     * @returns 新生成棋子的位置和类型
     */
    fillEmpty(): { row: number; col: number; type: number }[] {
        const filled: { row: number; col: number; type: number }[] = [];

        for (let c = 0; c < this.cols; c++) {
            for (let r = 0; r < this.rows; r++) {
                if (this.board[r][c] === -1) {
                    const newType = this.randomGemType();
                    this.board[r][c] = newType;
                    filled.push({ row: r, col: c, type: newType });
                }
            }
        }

        return filled;
    }

    /**
     * 检查棋盘上是否存在可消除的匹配
     */
    hasAnyMatch(): boolean {
        return this.detectMatches().length > 0;
    }

    /**
     * 检查是否存在可行的交换操作
     * 用于判断棋盘是否"死局"
     */
    hasValidMove(): boolean {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                // 尝试向右交换
                if (c + 1 < this.cols) {
                    this.swapGems(r, c, r, c + 1);
                    const hasMatch = this.hasAnyMatch();
                    this.swapGems(r, c, r, c + 1); // 换回
                    if (hasMatch) return true;
                }
                // 尝试向下交换
                if (r + 1 < this.rows) {
                    this.swapGems(r, c, r + 1, c);
                    const hasMatch = this.hasAnyMatch();
                    this.swapGems(r, c, r + 1, c); // 换回
                    if (hasMatch) return true;
                }
            }
        }
        return false;
    }

    /**
     * 洗牌（死局时重新排列棋盘）
     */
    shuffle(): void {
        const allGems: number[] = [];
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                allGems.push(this.board[r][c]);
            }
        }

        // Fisher-Yates 洗牌
        for (let i = allGems.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [allGems[i], allGems[j]] = [allGems[j], allGems[i]];
        }

        let idx = 0;
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                this.board[r][c] = allGems[idx++];
            }
        }

        // 如果洗牌后仍有消除或仍无可用步骤，递归洗牌
        if (this.hasAnyMatch() || !this.hasValidMove()) {
            this.initBoard();
        }
    }

    /**
     * 获取所有空位坐标
     */
    getEmptyPositions(): { row: number; col: number }[] {
        const empty: { row: number; col: number }[] = [];
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.board[r][c] === -1) {
                    empty.push({ row: r, col: c });
                }
            }
        }
        return empty;
    }

    // ==================== 私有方法 ====================

    /**
     * 生成随机棋子类型
     */
    private randomGemType(): number {
        return Math.floor(Math.random() * this.gemTypeCount);
    }

    /**
     * 检查放置指定类型的棋子是否会形成3连
     * 用于初始化棋盘时避免初始匹配
     */
    private wouldCreateMatch(row: number, col: number, gemType: number): boolean {
        // 横向检查：左侧是否有2个相同类型
        if (col >= 2
            && this.board[row][col - 1] === gemType
            && this.board[row][col - 2] === gemType) {
            return true;
        }
        // 纵向检查：上方是否有2个相同类型
        if (row >= 2
            && this.board[row - 1] !== undefined
            && this.board[row - 1][col] === gemType
            && this.board[row - 2] !== undefined
            && this.board[row - 2][col] === gemType) {
            return true;
        }
        return false;
    }

    /**
     * 创建visited数组
     */
    private createVisitedArray(): boolean[][] {
        const arr: boolean[][] = [];
        for (let r = 0; r < this.rows; r++) {
            arr[r] = [];
            for (let c = 0; c < this.cols; c++) {
                arr[r][c] = false;
            }
        }
        return arr;
    }

    /**
     * 检查两组位置是否有重叠
     */
    private hasOverlap(
        positions1: { row: number; col: number }[],
        positions2: { row: number; col: number }[]
    ): boolean {
        const set1 = new Set(positions1.map(p => `${p.row},${p.col}`));
        for (const p of positions2) {
            if (set1.has(`${p.row},${p.col}`)) return true;
        }
        return false;
    }

    /**
     * 合并两组位置（去重）
     */
    private mergePositions(
        positions1: { row: number; col: number }[],
        positions2: { row: number; col: number }[]
    ): { row: number; col: number }[] {
        const map = new Map<string, { row: number; col: number }>();
        for (const p of positions1) {
            map.set(`${p.row},${p.col}`, p);
        }
        for (const p of positions2) {
            map.set(`${p.row},${p.col}`, p);
        }
        return Array.from(map.values());
    }
}
