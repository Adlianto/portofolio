"use client";

import { useMemo, useState } from "react";

type PieceColor = "w" | "b";
type PieceType = "p" | "r" | "n" | "b" | "q" | "k";

interface Piece {
  color: PieceColor;
  type: PieceType;
}

interface Pos {
  row: number;
  col: number;
}

const PIECE_UNICODE: Record<PieceColor, Record<PieceType, string>> = {
  w: {
    k: "♔",
    q: "♕",
    r: "♖",
    b: "♗",
    n: "♘",
    p: "♙",
  },
  b: {
    k: "♚",
    q: "♛",
    r: "♜",
    b: "♝",
    n: "♞",
    p: "♟",
  },
};

const PIECE_VALUE: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function createInitialBoard(): (Piece | null)[][] {
  const backRank: PieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  const board: (Piece | null)[][] = Array.from({ length: 8 }, () =>
    Array<Piece | null>(8).fill(null)
  );

  for (let c = 0; c < 8; c++) {
    board[0][c] = { color: "b", type: backRank[c] };
    board[1][c] = { color: "b", type: "p" };
    board[6][c] = { color: "w", type: "p" };
    board[7][c] = { color: "w", type: backRank[c] };
  }

  return board;
}

function cloneBoard(board: (Piece | null)[][]): (Piece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function getPseudoLegalMoves(
  board: (Piece | null)[][],
  r: number,
  c: number
): Pos[] {
  const piece = board[r][c];
  if (!piece) return [];

  const moves: Pos[] = [];
  const { color, type } = piece;
  const enemy: PieceColor = color === "w" ? "b" : "w";

  const addSlide = (dirs: [number, number][]) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ row: nr, col: nc });
        } else {
          if (target.color === enemy) {
            moves.push({ row: nr, col: nc });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  if (type === "p") {
    const dir = color === "w" ? -1 : 1;
    const startRow = color === "w" ? 6 : 1;

    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({ row: r + dir, col: c });
      if (r === startRow && inBounds(r + dir * 2, c) && !board[r + dir * 2][c]) {
        moves.push({ row: r + dir * 2, col: c });
      }
    }

    for (const dc of [-1, 1]) {
      const nc = c + dc;
      const nr = r + dir;
      if (inBounds(nr, nc) && board[nr][nc]?.color === enemy) {
        moves.push({ row: nr, col: nc });
      }
    }
  } else if (type === "n") {
    const jumps: [number, number][] = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.color !== color) {
        moves.push({ row: nr, col: nc });
      }
    }
  } else if (type === "b") {
    addSlide([
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]);
  } else if (type === "r") {
    addSlide([
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]);
  } else if (type === "q") {
    addSlide([
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]);
  } else if (type === "k") {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc]?.color !== color) {
          moves.push({ row: nr, col: nc });
        }
      }
    }
  }

  return moves;
}

function findKing(board: (Piece | null)[][], color: PieceColor): Pos | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === "k") {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

function isSquareAttacked(
  board: (Piece | null)[][],
  targetRow: number,
  targetCol: number,
  byColor: PieceColor
): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== byColor) continue;
      const moves = getPseudoLegalMoves(board, r, c);
      if (moves.some((m) => m.row === targetRow && m.col === targetCol)) {
        return true;
      }
    }
  }
  return false;
}

function isKingInCheck(board: (Piece | null)[][], color: PieceColor): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const enemy: PieceColor = color === "w" ? "b" : "w";
  return isSquareAttacked(board, kingPos.row, kingPos.col, enemy);
}

function applyMove(
  board: (Piece | null)[][],
  from: Pos,
  to: Pos
): (Piece | null)[][] {
  const next = cloneBoard(board);
  const moving = next[from.row][from.col];
  if (!moving) return next;

  next[to.row][to.col] = { ...moving };
  next[from.row][from.col] = null;

  // Auto-promote pawn to queen on last rank
  if (moving.type === "p" && (to.row === 0 || to.row === 7)) {
    next[to.row][to.col] = { color: moving.color, type: "q" };
  }

  return next;
}

function getLegalMoves(
  board: (Piece | null)[][],
  r: number,
  c: number
): Pos[] {
  const piece = board[r][c];
  if (!piece) return [];

  return getPseudoLegalMoves(board, r, c).filter((to) => {
    const simulated = applyMove(board, { row: r, col: c }, to);
    return !isKingInCheck(simulated, piece.color);
  });
}

function hasAnyLegalMove(board: (Piece | null)[][], color: PieceColor): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === color && getLegalMoves(board, r, c).length > 0) {
        return true;
      }
    }
  }
  return false;
}

function chooseBotMove(
  board: (Piece | null)[][]
): { from: Pos; to: Pos; score: number } | null {
  const candidates: { from: Pos; to: Pos; score: number }[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color !== "b") continue;
      const legal = getLegalMoves(board, r, c);
      for (const to of legal) {
        const target = board[to.row][to.col];
        let score = (target ? PIECE_VALUE[target.type] : 0) + Math.random() * 18;

        // Slight center preference for early game variety
        const centerDist = Math.abs(3.5 - to.row) + Math.abs(3.5 - to.col);
        score += (7 - centerDist) * 4;

        const after = applyMove(board, { row: r, col: c }, to);
        if (isKingInCheck(after, "w")) {
          score += 25;
        }
        if (isSquareAttacked(after, to.row, to.col, "w")) {
          const moving = board[r][c]!;
          score -= PIECE_VALUE[moving.type] * 0.65;
        }

        candidates.push({ from: { row: r, col: c }, to, score });
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

export default function ChessEasterEgg() {
  const [board, setBoard] = useState<(Piece | null)[][]>(() =>
    createInitialBoard()
  );
  const [selected, setSelected] = useState<Pos | null>(null);
  const [lastMove, setLastMove] = useState<{ from: Pos; to: Pos } | null>(null);
  const [status, setStatus] = useState<string>("Your turn · White");
  const [gameOver, setGameOver] = useState(false);

  const legalTargets = useMemo(() => {
    if (!selected || gameOver) return [];
    return getLegalMoves(board, selected.row, selected.col);
  }, [board, selected, gameOver]);

  const handleReset = () => {
    setBoard(createInitialBoard());
    setSelected(null);
    setLastMove(null);
    setStatus("Your turn · White");
    setGameOver(false);
  };

  const handleSquareClick = (r: number, c: number) => {
    if (gameOver) return;

    const clickedPiece = board[r][c];
    const isLegalTarget = legalTargets.some((m) => m.row === r && m.col === c);

    // Execute player move
    if (selected && isLegalTarget) {
      const nextBoard = applyMove(board, selected, { row: r, col: c });
      const moveFrom = selected;
      const moveTo = { row: r, col: c };

      setSelected(null);
      setLastMove({ from: moveFrom, to: moveTo });

      const blackHasMoves = hasAnyLegalMove(nextBoard, "b");
      const blackChecked = isKingInCheck(nextBoard, "b");

      if (!blackHasMoves) {
        setBoard(nextBoard);
        setGameOver(true);
        setStatus(
          blackChecked ? "Checkmate · You win" : "Stalemate · Draw"
        );
        return;
      }

      // Bot responds immediately
      const botMove = chooseBotMove(nextBoard);
      if (!botMove) {
        setBoard(nextBoard);
        setGameOver(true);
        setStatus("No moves left · Draw");
        return;
      }

      const afterBotBoard = applyMove(nextBoard, botMove.from, botMove.to);
      setBoard(afterBotBoard);
      setLastMove({ from: botMove.from, to: botMove.to });

      const whiteHasMoves = hasAnyLegalMove(afterBotBoard, "w");
      const whiteChecked = isKingInCheck(afterBotBoard, "w");

      if (!whiteHasMoves) {
        setGameOver(true);
        setStatus(
          whiteChecked ? "Checkmate · Engine wins" : "Stalemate · Draw"
        );
        return;
      }

      setStatus(
        whiteChecked ? "Your turn · Check" : "Your turn · White"
      );
      return;
    }

    // Select or deselect own piece
    if (clickedPiece?.color === "w") {
      if (selected && selected.row === r && selected.col === c) {
        setSelected(null);
      } else {
        setSelected({ row: r, col: c });
      }
    } else {
      setSelected(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[304px] border border-black/[0.12] bg-[#F7F6F2] p-3.5 text-[#111111] dark:border-white/[0.12] dark:bg-[#0F0F12] dark:text-white">
      <div className="mb-3 flex items-center justify-between gap-2 font-mono text-[11px]">
        <span className="truncate text-neutral-600 dark:text-white/60">
          {status}
        </span>
        <button
          type="button"
          onClick={handleReset}
          className="cursor-pointer border border-black/15 px-2 py-0.5 text-[10.5px] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white dark:border-white/15 dark:text-white dark:hover:bg-white dark:hover:text-[#111111]"
        >
          Reset
        </button>
      </div>

      <div
        role="grid"
        aria-label="Minimalist chess easter egg"
        className="grid aspect-square w-full grid-cols-8 border border-black/[0.14] dark:border-white/[0.14]"
      >
        {board.map((rowArr, r) =>
          rowArr.map((piece, c) => {
            const isDarkSquare = (r + c) % 2 === 1;
            const isSelected = selected?.row === r && selected?.col === c;
            const isTarget = legalTargets.some((m) => m.row === r && m.col === c);
            const isLast =
              (lastMove?.from.row === r && lastMove?.from.col === c) ||
              (lastMove?.to.row === r && lastMove?.to.col === c);

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                role="gridcell"
                aria-label={`Row ${8 - r}, Column ${String.fromCharCode(97 + c)}`}
                onClick={() => handleSquareClick(r, c)}
                className={`relative flex aspect-square cursor-pointer items-center justify-center text-[18px] leading-none select-none transition-colors ${
                  isSelected
                    ? "bg-[#111111] text-white dark:bg-[#F3F2EE] dark:text-[#111111]"
                    : isDarkSquare
                      ? "bg-[#E5E3DC] text-[#111111] dark:bg-[#16161A] dark:text-white"
                      : "bg-[#F3F2EE] text-[#111111] dark:bg-[#0B0B0B] dark:text-white"
                } ${isLast && !isSelected ? "ring-1 ring-inset ring-black/25 dark:ring-white/25" : ""}`}
              >
                {isTarget && !piece && (
                  <span className="h-1.5 w-1.5 rounded-full bg-black/40 dark:bg-white/45" />
                )}
                {isTarget && piece && (
                  <span className="pointer-events-none absolute inset-0.5 border border-black/50 dark:border-white/55" />
                )}
                {piece && (
                  <span
                    className={
                      piece.color === "w"
                        ? "text-[#111111] dark:text-white"
                        : "text-neutral-600 dark:text-white/55"
                    }
                  >
                    {PIECE_UNICODE[piece.color][piece.type]}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}