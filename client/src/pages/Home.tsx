import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Skull, Zap, Crosshair, AlertTriangle } from "lucide-react";

const GRID_SIZE = 8;
const MOVE_INTERVAL = 800; // Enemies move every 800ms
const SPAWN_INTERVAL = 2000; // Enemies spawn every 2000ms

// Cyber/Tech symbols for enemies
const ENEMY_SYMBOLS = ["⌘", "⌥", "⎋", "⚡", "★", "●", "◉", "◈", "◆", "❖", "▲", "▼", "✚", "✖", "⚑"];
const COLORS = [
  "var(--color-neon-blue)",
  "var(--color-neon-purple)",
  "var(--color-neon-pink)",
  "var(--color-neon-green)",
  "var(--color-neon-yellow)",
];

interface Position {
  x: number;
  y: number;
}

interface Enemy {
  id: string;
  pos: Position;
  symbol: string;
  color: string;
}

export default function Home() {
  const [playerPos, setPlayerPos] = useState<Position>({ x: 3, y: 3 });
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);

  // Focus grid for keyboard events
  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.focus();
    }
  }, []);

  const resetGame = useCallback(() => {
    setPlayerPos({ x: 3, y: 3 });
    setEnemies([]);
    setGameOver(false);
    setScore(0);
  }, []);

  // Player Movement
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (gameOver) {
      if (e.key === "Enter" || e.key === " ") resetGame();
      return;
    }

    setPlayerPos((prev) => {
      let newX = prev.x;
      let newY = prev.y;

      if (e.key === "ArrowUp" || e.key === "w") newY = Math.max(0, prev.y - 1);
      if (e.key === "ArrowDown" || e.key === "s") newY = Math.min(GRID_SIZE - 1, prev.y + 1);
      if (e.key === "ArrowLeft" || e.key === "a") newX = Math.max(0, prev.x - 1);
      if (e.key === "ArrowRight" || e.key === "d") newX = Math.min(GRID_SIZE - 1, prev.x + 1);

      // Check collision with enemies immediately on move
      const collision = enemies.some(enemy => enemy.pos.x === newX && enemy.pos.y === newY);
      if (collision) {
        setGameOver(true);
        return prev;
      }

      return { x: newX, y: newY };
    });
  }, [gameOver, enemies, resetGame]);

  // Spawn Enemies
  useEffect(() => {
    if (gameOver) return;

    const spawnTimer = setInterval(() => {
      setEnemies((prev) => {
        // Pick a random edge
        const edge = Math.floor(Math.random() * 4); // 0: top, 1: right, 2: bottom, 3: left
        let x = 0, y = 0;

        switch (edge) {
          case 0: x = Math.floor(Math.random() * GRID_SIZE); y = 0; break;
          case 1: x = GRID_SIZE - 1; y = Math.floor(Math.random() * GRID_SIZE); break;
          case 2: x = Math.floor(Math.random() * GRID_SIZE); y = GRID_SIZE - 1; break;
          case 3: x = 0; y = Math.floor(Math.random() * GRID_SIZE); break;
        }

        // Don't spawn on player (unlikely but possible if player is at edge)
        if (x === playerPos.x && y === playerPos.y) return prev;

        return [
          ...prev,
          {
            id: Math.random().toString(36).substr(2, 9),
            pos: { x, y },
            symbol: ENEMY_SYMBOLS[Math.floor(Math.random() * ENEMY_SYMBOLS.length)],
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
          },
        ];
      });
    }, SPAWN_INTERVAL);

    return () => clearInterval(spawnTimer);
  }, [gameOver, playerPos]);

  // Move Enemies
  useEffect(() => {
    if (gameOver) return;

    const moveTimer = setInterval(() => {
      setEnemies((prevEnemies) => {
        let isGameOver = false;

        const newEnemies = prevEnemies.map((enemy) => {
          // Simple pathfinding towards player
          let dx = 0;
          let dy = 0;

          if (enemy.pos.x < playerPos.x) dx = 1;
          else if (enemy.pos.x > playerPos.x) dx = -1;

          if (enemy.pos.y < playerPos.y) dy = 1;
          else if (enemy.pos.y > playerPos.y) dy = -1;

          // Move along the axis with the greater distance, or random if equal?
          // Let's just move diagonally or straight. Diagonal movement is faster.
          // Manhattan movement (one axis at a time) might be cleaner for grid.
          // Let's prioritize the larger distance axis to avoid zig-zags looking weird.
          
          if (Math.abs(enemy.pos.x - playerPos.x) > Math.abs(enemy.pos.y - playerPos.y)) {
             dy = 0; // Move horizontal only
          } else {
             dx = 0; // Move vertical only
          }
          
          // If perfectly diagonal, move randomly one axis? or both?
          // If we allow diagonal movement, just keep both dx/dy.
          // Grid usually implies N/S/E/W movement. Let's stick to Manhattan.

          const newX = enemy.pos.x + dx;
          const newY = enemy.pos.y + dy;

          if (newX === playerPos.x && newY === playerPos.y) {
            isGameOver = true;
          }

          return { ...enemy, pos: { x: newX, y: newY } };
        });

        if (isGameOver) {
          setGameOver(true);
        }

        return newEnemies;
      });
    }, MOVE_INTERVAL);

    return () => clearInterval(moveTimer);
  }, [gameOver, playerPos]);

  const removeEnemy = (id: string) => {
    if (gameOver) return;
    setEnemies(prev => prev.filter(e => e.id !== id));
    setScore(s => s + 10);
  };

  return (
    <div 
      className="min-h-screen w-full flex flex-col items-center justify-center p-4 relative outline-none"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      ref={gridRef}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,rgba(0,0,0,0)_70%)] pointer-events-none" />
      
      <div className="z-10 mb-8 flex flex-col items-center gap-2">
        <div className="opacity-50 text-xs tracking-[0.2em] uppercase">
          Defense Protocol Active
        </div>
        <div className="text-xl font-bold font-mono text-white/80">
          SCORE: {score.toString().padStart(6, '0')}
        </div>
      </div>

      <div 
        className="grid gap-1 p-4 bg-zinc-900/50 rounded-xl border border-white/5 backdrop-blur-sm shadow-2xl relative"
        style={{
          gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
          const x = i % GRID_SIZE;
          const y = Math.floor(i / GRID_SIZE);
          const isPlayer = playerPos.x === x && playerPos.y === y;
          const enemy = enemies.find(e => e.pos.x === x && e.pos.y === y);

          return (
            <div 
              key={`cell-${i}`} 
              className="relative w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 bg-zinc-900/80 rounded-sm border border-white/5 flex items-center justify-center overflow-hidden cursor-pointer hover:bg-white/5 transition-colors"
              onClick={() => enemy && removeEnemy(enemy.id)}
              data-testid={`cell-${x}-${y}`}
            >
              {/* Player */}
              <AnimatePresence>
                {isPlayer && (
                  <motion.div
                    layoutId="player"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="text-white z-20"
                  >
                    <Shield className="w-6 h-6 sm:w-8 sm:h-8 fill-current text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Enemy */}
              <AnimatePresence>
                {enemy && !isPlayer && (
                  <motion.div
                    layoutId={enemy.id}
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="absolute inset-0 flex items-center justify-center z-10"
                    style={{ color: enemy.color }}
                  >
                    <span className="text-xl sm:text-2xl font-bold glow-text select-none">
                      {enemy.symbol}
                    </span>
                    <div className="absolute inset-0 bg-current opacity-20 blur-lg" />
                  </motion.div>
                )}
              </AnimatePresence>
              
              {!isPlayer && !enemy && (
                <div className="absolute inset-0 opacity-[0.02] bg-white pointer-events-none" />
              )}
            </div>
          );
        })}
        
        {/* Game Over Overlay */}
        <AnimatePresence>
          {gameOver && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl border border-red-500/30"
            >
              <motion.div 
                initial={{ scale: 0.8, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="text-center p-6"
              >
                <div className="text-red-500 text-4xl mb-2 font-bold tracking-widest uppercase glow-text flex items-center justify-center gap-3">
                  <Skull className="w-8 h-8" /> System Failure
                </div>
                <div className="text-white/60 font-mono mb-6">
                  Unauthorized Access Detected at Core
                </div>
                <div className="text-2xl font-mono text-white mb-8">
                  FINAL SCORE: {score}
                </div>
                <button
                  onClick={resetGame}
                  className="px-6 py-2 bg-red-500/20 hover:bg-red-500/40 border border-red-500 text-red-100 rounded font-mono uppercase tracking-widest transition-all hover:glow-box"
                >
                  Reboot System
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      <div className="absolute bottom-8 text-[10px] text-white/30 font-mono flex gap-4">
        <span>[WASD] MOVE</span>
        <span>[CLICK] PURGE</span>
      </div>
    </div>
  );
}
