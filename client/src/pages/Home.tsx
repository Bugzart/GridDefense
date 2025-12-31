import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Skull, Zap, Crosshair, AlertTriangle } from "lucide-react";

const GRID_SIZE = 8;
const BASE_MOVE_INTERVAL = 800;
const BASE_SPAWN_INTERVAL = 2000;
const REPLICATION_INTERVAL = 4000; // Replicators clone every 4s (faster now)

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
  type: 'normal' | 'replicator' | 'splitter'; // Added splitter variant logic
  hp: number;
  lastReplication?: number;
}

export default function Home() {
  const [playerPos, setPlayerPos] = useState<Position>({ x: 3, y: 3 });
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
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
    setLevel(1);
  }, []);

  // Calculate difficulty params based on score
  // Ramp is steeper now
  const currentSpawnInterval = Math.max(300, BASE_SPAWN_INTERVAL - (score * 15));
  const currentMoveInterval = Math.max(250, BASE_MOVE_INTERVAL - (score * 3));
  const replicatorChance = Math.min(0.5, score * 0.005); // Max 50% chance

  // Update level based on score thresholds
  useEffect(() => {
    const newLevel = 1 + Math.floor(score / 150);
    if (newLevel !== level) setLevel(newLevel);
  }, [score, level]);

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

        // Don't spawn on player or existing enemy
        if (x === playerPos.x && y === playerPos.y) return prev;
        if (prev.some(e => e.pos.x === x && e.pos.y === y)) return prev;

        const isReplicator = Math.random() < replicatorChance;
        
        return [
          ...prev,
          {
            id: Math.random().toString(36).substr(2, 9),
            pos: { x, y },
            symbol: isReplicator ? "☣" : ENEMY_SYMBOLS[Math.floor(Math.random() * ENEMY_SYMBOLS.length)],
            color: isReplicator ? "var(--color-neon-pink)" : COLORS[Math.floor(Math.random() * COLORS.length)],
            type: isReplicator ? 'replicator' : 'normal',
            hp: isReplicator ? 2 : 1, // Replicators take 2 hits
            lastReplication: Date.now(),
          },
        ];
      });
    }, currentSpawnInterval);

    return () => clearInterval(spawnTimer);
  }, [gameOver, playerPos, currentSpawnInterval, replicatorChance]);

  // Move Enemies & Replicate
  useEffect(() => {
    if (gameOver) return;

    const moveTimer = setInterval(() => {
      setEnemies((prevEnemies) => {
        let isGameOver = false;
        const now = Date.now();
        const newEnemies = [...prevEnemies];
        const spawnedReplicants: Enemy[] = [];

        // 1. Movement Phase
        newEnemies.forEach((enemy, index) => {
          if (isGameOver) return;

          // Replicator Logic: Try to replicate if interval passed
          if (enemy.type === 'replicator' && now - (enemy.lastReplication || 0) > REPLICATION_INTERVAL) {
             // Try to find empty adjacent spot
             const dirs = [[0,1], [0,-1], [1,0], [-1,0]];
             const emptyDirs = dirs.filter(([dx, dy]) => {
               const nx = enemy.pos.x + dx;
               const ny = enemy.pos.y + dy;
               return nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE &&
                      !(nx === playerPos.x && ny === playerPos.y) &&
                      !prevEnemies.some(e => e.pos.x === nx && e.pos.y === ny);
             });

             if (emptyDirs.length > 0) {
               const [dx, dy] = emptyDirs[Math.floor(Math.random() * emptyDirs.length)];
               spawnedReplicants.push({
                 id: Math.random().toString(36).substr(2, 9),
                 pos: { x: enemy.pos.x + dx, y: enemy.pos.y + dy },
                 symbol: "☣",
                 color: "var(--color-neon-pink)",
                 type: 'replicator',
                 hp: 1, // Clones are weaker
                 lastReplication: now,
               });
               newEnemies[index].lastReplication = now; // Reset timer
             }
          }

          // Movement Logic
          let dx = 0;
          let dy = 0;

          if (Math.abs(enemy.pos.x - playerPos.x) > Math.abs(enemy.pos.y - playerPos.y)) {
             if (enemy.pos.x < playerPos.x) dx = 1;
             else if (enemy.pos.x > playerPos.x) dx = -1;
          } else {
             if (enemy.pos.y < playerPos.y) dy = 1;
             else if (enemy.pos.y > playerPos.y) dy = -1;
          }

          const newX = enemy.pos.x + dx;
          const newY = enemy.pos.y + dy;

          // Check for collision with OTHER enemies to prevent stacking
          const isBlocked = prevEnemies.some((other, otherIdx) => 
            index !== otherIdx && other.pos.x === newX && other.pos.y === newY
          );

          if (!isBlocked) {
            if (newX === playerPos.x && newY === playerPos.y) {
              isGameOver = true;
            }
            newEnemies[index] = { ...enemy, pos: { x: newX, y: newY } };
          }
        });

        if (isGameOver) {
          setGameOver(true);
        }

        return [...newEnemies, ...spawnedReplicants];
      });
    }, currentMoveInterval);

    return () => clearInterval(moveTimer);
  }, [gameOver, playerPos, currentMoveInterval]);

  const removeEnemy = (id: string) => {
    if (gameOver) return;
    
    setEnemies(prev => {
      const targetIndex = prev.findIndex(e => e.id === id);
      if (targetIndex === -1) return prev;
      
      const target = prev[targetIndex];
      let newEnemies = [...prev];

      if (target.type === 'replicator' && target.hp > 1) {
        // SPLIT MECHANIC: Spawn a clone nearby when hit
        const dirs = [[0,1], [0,-1], [1,0], [-1,0]];
        const emptyDirs = dirs.filter(([dx, dy]) => {
          const nx = target.pos.x + dx;
          const ny = target.pos.y + dy;
          return nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE &&
                 !(nx === playerPos.x && ny === playerPos.y) &&
                 !prev.some(e => e.pos.x === nx && e.pos.y === ny);
        });

        if (emptyDirs.length > 0) {
          const [dx, dy] = emptyDirs[Math.floor(Math.random() * emptyDirs.length)];
          newEnemies.push({
            id: Math.random().toString(36).substr(2, 9),
            pos: { x: target.pos.x + dx, y: target.pos.y + dy },
            symbol: "☣",
            color: "var(--color-neon-yellow)", // Changed color to indicate weakened state
            type: 'replicator',
            hp: 1,
            lastReplication: Date.now(),
          });
        }
        
        // Damage the original
        newEnemies[targetIndex] = { ...target, hp: target.hp - 1, color: "var(--color-neon-yellow)" };
        return newEnemies;
      } else {
        // Destroy
        setScore(s => s + (target.type === 'replicator' ? 25 : 10));
        return prev.filter(e => e.id !== id);
      }
    });
  };

  return (
    <div 
      className="min-h-screen w-full flex flex-col items-center justify-center p-4 relative outline-none select-none"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      ref={gridRef}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,rgba(0,0,0,0)_70%)] pointer-events-none" />
      
      <div className="z-10 mb-8 flex flex-col items-center gap-2">
        <div className="opacity-50 text-xs tracking-[0.2em] uppercase">
          Defense Protocol Active
        </div>
        <div className="flex gap-8 items-end">
          <div className="text-center">
            <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1">Level</div>
            <div className="text-xl font-bold font-mono text-white/80">{level}</div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-white/40 uppercase tracking-wider mb-1">Score</div>
            <div className="text-4xl font-bold font-mono text-white glow-text">
              {score.toString().padStart(6, '0')}
            </div>
          </div>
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
              className={`relative w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 bg-zinc-900/80 rounded-sm border border-white/5 flex items-center justify-center overflow-hidden transition-colors ${enemy ? 'cursor-pointer hover:bg-white/10' : ''}`}
              onClick={() => enemy && removeEnemy(enemy.id)}
              data-testid={`cell-${x}-${y}`}
            >
              {/* Player */}
              <AnimatePresence>
                {isPlayer && (
                  <motion.div
                    layoutId="player"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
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
                    key={enemy.id}
                    layoutId={enemy.id}
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ 
                      opacity: 1, 
                      scale: enemy.type === 'replicator' ? [1, 1.1, 1] : 1, // Pulse effect for replicators
                      filter: enemy.hp < 2 && enemy.type === 'replicator' ? 'brightness(2)' : 'none'
                    }}
                    exit={{ opacity: 0, scale: 0 }}
                    transition={{ 
                      scale: { repeat: Infinity, duration: 1 },
                      layout: { type: "spring", stiffness: 300, damping: 25 }
                    }}
                    className="absolute inset-0 flex items-center justify-center z-10"
                    style={{ color: enemy.color }}
                  >
                    <span className="text-xl sm:text-2xl font-bold glow-text select-none">
                      {enemy.symbol}
                    </span>
                    <div className="absolute inset-0 bg-current opacity-20 blur-lg" />
                    
                    {/* Health Indicator for tough enemies */}
                    {enemy.hp > 1 && (
                       <div className="absolute -bottom-1 w-full h-1 bg-white/20">
                         <div className="h-full bg-current w-full" />
                       </div>
                    )}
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
              className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center rounded-xl border border-red-500/30"
            >
              <motion.div 
                initial={{ scale: 0.8, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="text-center p-6 w-full max-w-sm"
              >
                <div className="text-red-500 text-4xl mb-2 font-bold tracking-widest uppercase glow-text flex items-center justify-center gap-3">
                  <Skull className="w-8 h-8" /> Terminated
                </div>
                
                <div className="grid grid-cols-2 gap-4 my-8 text-left bg-white/5 p-4 rounded border border-white/10">
                  <div>
                    <div className="text-[10px] text-white/40 uppercase tracking-wider">Level Reached</div>
                    <div className="text-xl font-mono text-white">{level}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-white/40 uppercase tracking-wider">Final Score</div>
                    <div className="text-xl font-mono text-white">{score}</div>
                  </div>
                </div>

                <button
                  onClick={resetGame}
                  className="w-full px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded font-mono uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)]"
                >
                  System Reboot
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      <div className="absolute bottom-8 flex flex-col items-center gap-2">
        <div className="text-[10px] text-white/30 font-mono flex gap-4">
          <span>[WASD] MOVE</span>
          <span>[CLICK] PURGE</span>
        </div>
        <div className="text-[10px] text-red-400/50 font-mono uppercase">
          WARNING: Bio-replicators (☣) will SPLIT when purged
        </div>
      </div>
    </div>
  );
}
