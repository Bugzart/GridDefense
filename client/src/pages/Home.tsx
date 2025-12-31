import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Skull, Zap, Crosshair, AlertTriangle } from "lucide-react";

const GRID_SIZE = 8;
const BASE_MOVE_INTERVAL = 800;
const BASE_SPAWN_INTERVAL = 2000;
const REPLICATION_INTERVAL = 4000; // Replicators clone every 4s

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
  type: 'normal' | 'replicator' | 'splitter';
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
  const playerPosRef = useRef<Position>({ x: 3, y: 3 });
  
  // Joystick State
  const [joystickActive, setJoystickActive] = useState(false);
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
  const joystickRef = useRef<HTMLDivElement>(null);
  
  // Keep playerPos ref in sync with state
  useEffect(() => {
    playerPosRef.current = playerPos;
  }, [playerPos]);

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
    setJoystickActive(false);
    setJoystickPos({ x: 0, y: 0 });
  }, []);

  // Calculate difficulty params based on score - gradual wave progression
  const currentSpawnInterval = Math.max(600, BASE_SPAWN_INTERVAL - (score * 2));
  const currentMoveInterval = Math.max(450, BASE_MOVE_INTERVAL - (score * 0.5));
  const replicatorChance = Math.min(0.35, score * 0.0008); // Much slower ramping

  // Update level based on score thresholds
  useEffect(() => {
    const newLevel = 1 + Math.floor(score / 150);
    if (newLevel !== level) setLevel(newLevel);
  }, [score, level]);

  // Core Movement Logic
  const movePlayer = useCallback((dx: number, dy: number) => {
    if (gameOver) return;

    setPlayerPos((prev) => {
      const newX = Math.max(0, Math.min(GRID_SIZE - 1, prev.x + dx));
      const newY = Math.max(0, Math.min(GRID_SIZE - 1, prev.y + dy));

      // Don't waste updates if no movement
      if (newX === prev.x && newY === prev.y) return prev;

      // Check collision with enemies immediately on move
      const collision = enemies.some(enemy => enemy.pos.x === newX && enemy.pos.y === newY);
      if (collision) {
        setGameOver(true);
        return prev;
      }

      return { x: newX, y: newY };
    });
  }, [gameOver, enemies]);

  // Player Movement (Keyboard)
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (gameOver) {
      if (e.key === "Enter" || e.key === " ") resetGame();
      return;
    }

    if (e.key === "ArrowUp" || e.key === "w") movePlayer(0, -1);
    if (e.key === "ArrowDown" || e.key === "s") movePlayer(0, 1);
    if (e.key === "ArrowLeft" || e.key === "a") movePlayer(-1, 0);
    if (e.key === "ArrowRight" || e.key === "d") movePlayer(1, 0);
  }, [gameOver, resetGame, movePlayer]);

  // Joystick Input Loop
  useEffect(() => {
    if (!joystickActive || gameOver) return;

    const interval = setInterval(() => {
      // Determine direction from joystick position
      // Threshold to prevent jitter
      const threshold = 20;
      let dx = 0;
      let dy = 0;

      if (joystickPos.y < -threshold) dy = -1;
      else if (joystickPos.y > threshold) dy = 1;
      
      if (joystickPos.x < -threshold) dx = -1;
      else if (joystickPos.x > threshold) dx = 1;

      // Prioritize primary axis if diagonal to prevent diagonal jumping (grid movement)
      if (dx !== 0 && dy !== 0) {
        if (Math.abs(joystickPos.x) > Math.abs(joystickPos.y)) dy = 0;
        else dx = 0;
      }

      if (dx !== 0 || dy !== 0) {
        movePlayer(dx, dy);
      }
    }, 200); // Move every 200ms while holding

    return () => clearInterval(interval);
  }, [joystickActive, joystickPos, gameOver, movePlayer]);


  // Spawn Enemies
  useEffect(() => {
    if (gameOver) return;

    const spawnTimer = setInterval(() => {
      setEnemies((prev) => {
        const edge = Math.floor(Math.random() * 4);
        let x = 0, y = 0;

        switch (edge) {
          case 0: x = Math.floor(Math.random() * GRID_SIZE); y = 0; break;
          case 1: x = GRID_SIZE - 1; y = Math.floor(Math.random() * GRID_SIZE); break;
          case 2: x = Math.floor(Math.random() * GRID_SIZE); y = GRID_SIZE - 1; break;
          case 3: x = 0; y = Math.floor(Math.random() * GRID_SIZE); break;
        }

        const currentPlayer = playerPosRef.current;
        if (x === currentPlayer.x && y === currentPlayer.y) return prev;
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
            hp: isReplicator ? 2 : 1,
            lastReplication: Date.now(),
          },
        ];
      });
    }, currentSpawnInterval);

    return () => clearInterval(spawnTimer);
  }, [gameOver, currentSpawnInterval, replicatorChance]);

  // Move Enemies & Replicate
  useEffect(() => {
    if (gameOver) return;

    const moveTimer = setInterval(() => {
      setEnemies((prevEnemies) => {
        let isGameOver = false;
        const now = Date.now();
        const newEnemies = [...prevEnemies];
        const spawnedReplicants: Enemy[] = [];

        newEnemies.forEach((enemy, index) => {
          if (isGameOver) return;

          if (enemy.type === 'replicator' && now - (enemy.lastReplication || 0) > REPLICATION_INTERVAL) {
             const dirs = [[0,1], [0,-1], [1,0], [-1,0]];
             const emptyDirs = dirs.filter(([dx, dy]) => {
               const nx = enemy.pos.x + dx;
               const ny = enemy.pos.y + dy;
               const currentPlayer = playerPosRef.current;
               return nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE &&
                      !(nx === currentPlayer.x && ny === currentPlayer.y) &&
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
                 hp: 1,
                 lastReplication: now,
               });
               newEnemies[index].lastReplication = now;
             }
          }

          let dx = 0;
          let dy = 0;
          const currentPlayer = playerPosRef.current;

          if (Math.abs(enemy.pos.x - currentPlayer.x) > Math.abs(enemy.pos.y - currentPlayer.y)) {
             if (enemy.pos.x < currentPlayer.x) dx = 1;
             else if (enemy.pos.x > currentPlayer.x) dx = -1;
          } else {
             if (enemy.pos.y < currentPlayer.y) dy = 1;
             else if (enemy.pos.y > currentPlayer.y) dy = -1;
          }

          const newX = enemy.pos.x + dx;
          const newY = enemy.pos.y + dy;

          const isBlocked = prevEnemies.some((other, otherIdx) => 
            index !== otherIdx && other.pos.x === newX && other.pos.y === newY
          );

          if (!isBlocked) {
            const currentPlayer = playerPosRef.current;
            if (newX === currentPlayer.x && newY === currentPlayer.y) {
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
  }, [gameOver, currentMoveInterval]);

  const removeEnemy = (id: string) => {
    if (gameOver) return;
    
    setEnemies(prev => {
      const targetIndex = prev.findIndex(e => e.id === id);
      if (targetIndex === -1) return prev;
      
      const target = prev[targetIndex];
      let newEnemies = [...prev];

      if (target.type === 'replicator' && target.hp > 1) {
        const dirs = [[0,1], [0,-1], [1,0], [-1,0]];
        const emptyDirs = dirs.filter(([dx, dy]) => {
          const nx = target.pos.x + dx;
          const ny = target.pos.y + dy;
          const currentPlayer = playerPosRef.current;
          return nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE &&
                 !(nx === currentPlayer.x && ny === currentPlayer.y) &&
                 !prev.some(e => e.pos.x === nx && e.pos.y === ny);
        });

        if (emptyDirs.length > 0) {
          const [dx, dy] = emptyDirs[Math.floor(Math.random() * emptyDirs.length)];
          newEnemies.push({
            id: Math.random().toString(36).substr(2, 9),
            pos: { x: target.pos.x + dx, y: target.pos.y + dy },
            symbol: "☣",
            color: "var(--color-neon-yellow)",
            type: 'replicator',
            hp: 1,
            lastReplication: Date.now(),
          });
        }
        
        newEnemies[targetIndex] = { ...target, hp: target.hp - 1, color: "var(--color-neon-yellow)" };
        return newEnemies;
      } else {
        setScore(s => s + (target.type === 'replicator' ? 25 : 10));
        return prev.filter(e => e.id !== id);
      }
    });
  };

  // Joystick Event Handlers
  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    setJoystickActive(true);
    // Initial position is 0,0 relative to center
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!joystickActive || !joystickRef.current) return;

    // Get touch coordinates (or mouse)
    let clientX, clientY;
    if ('touches' in e) {
       clientX = e.touches[0].clientX;
       clientY = e.touches[0].clientY;
    } else {
       clientX = (e as React.MouseEvent).clientX;
       clientY = (e as React.MouseEvent).clientY;
    }

    const rect = joystickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const maxRadius = rect.width / 2 - 20; // 20px padding/thumb radius
    
    let deltaX = clientX - centerX;
    let deltaY = clientY - centerY;

    // Constrain to radius
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (distance > maxRadius) {
      const angle = Math.atan2(deltaY, deltaX);
      deltaX = Math.cos(angle) * maxRadius;
      deltaY = Math.sin(angle) * maxRadius;
    }

    setJoystickPos({ x: deltaX, y: deltaY });
  };

  const handleTouchEnd = () => {
    setJoystickActive(false);
    setJoystickPos({ x: 0, y: 0 });
  };

  return (
    <div 
      className="min-h-screen w-full flex flex-col items-center justify-center p-4 relative outline-none select-none overflow-hidden touch-none"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      ref={gridRef}
      // Global touch handlers if joystick drag goes outside
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseMove={joystickActive ? handleTouchMove : undefined}
      onMouseUp={handleTouchEnd}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,rgba(0,0,0,0)_70%)] pointer-events-none" />
      
      <div className="z-10 mb-4 sm:mb-8 flex flex-col items-center gap-2">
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
        className="grid gap-1 p-2 sm:p-4 bg-zinc-900/50 rounded-xl border border-white/5 backdrop-blur-sm shadow-2xl relative"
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
              className={`relative w-8 h-8 sm:w-12 sm:h-12 md:w-16 md:h-16 bg-zinc-900/80 rounded-sm border border-white/5 flex items-center justify-center overflow-hidden transition-colors ${enemy ? 'cursor-pointer hover:bg-white/10' : ''}`}
              onPointerDown={(e) => {
                 // Allow clicking enemies to work, but don't steal focus from joystick if active
                 if (enemy) removeEnemy(enemy.id);
              }}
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
                    <Shield className="w-5 h-5 sm:w-8 sm:h-8 fill-current text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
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
                    <span className="text-lg sm:text-2xl font-bold glow-text select-none">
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
                <div className="text-red-500 text-3xl sm:text-4xl mb-2 font-bold tracking-widest uppercase glow-text flex items-center justify-center gap-3">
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
      
      {/* Footer Info */}
      <div className="absolute bottom-4 sm:bottom-8 flex flex-col items-center gap-2 pointer-events-none">
        <div className="text-[10px] text-white/30 font-mono flex gap-4">
          <span className="hidden sm:inline">[WASD] MOVE</span>
          <span>[TOUCH] MOVE/PURGE</span>
        </div>
      </div>

      {/* Joystick Control (Visible on all devices for now, anchored bottom right) */}
      <div 
        className="fixed bottom-8 right-8 w-32 h-32 bg-white/5 rounded-full border border-white/10 backdrop-blur-sm shadow-xl z-50 touch-none flex items-center justify-center"
        ref={joystickRef}
        onTouchStart={handleTouchStart}
        onMouseDown={handleTouchStart}
      >
         <motion.div 
           className="w-12 h-12 bg-white/20 rounded-full border border-white/30 shadow-[0_0_15px_rgba(255,255,255,0.2)]"
           animate={{ x: joystickPos.x, y: joystickPos.y }}
           transition={{ type: "spring", stiffness: 500, damping: 30 }}
         />
      </div>
    </div>
  );
}
