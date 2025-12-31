import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const GRID_SIZE = 8;
const INTERVAL_MS = 10000; // 10 seconds

// Cyber/Tech symbols
const SYMBOLS = ["⌘", "⌥", "⎋", "⚡", "★", "●", "◉", "◈", "◆", "❖", "▲", "▼", "✚", "✖", "⚑"];
const COLORS = [
  "var(--color-neon-blue)",
  "var(--color-neon-purple)",
  "var(--color-neon-pink)",
  "var(--color-neon-green)",
  "var(--color-neon-yellow)",
];

interface CellData {
  id: string;
  symbol: string | null;
  color: string | null;
  active: boolean;
  timestamp: number;
}

export default function Home() {
  // Initialize grid
  const [grid, setGrid] = useState<CellData[]>(() => 
    Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => ({
      id: `cell-${i}`,
      symbol: null,
      color: null,
      active: false,
      timestamp: 0,
    }))
  );

  const activateRandomCell = useCallback(() => {
    setGrid((prevGrid) => {
      const newGrid = [...prevGrid];
      const randomIndex = Math.floor(Math.random() * newGrid.length);
      
      // Reset logic: we could keep previous ones or clear them. 
      // Request implies "a random cell is activated". 
      // Let's keep it cumulative or singular? "A random cell is activated" implies singular event, 
      // but "continue generating" might imply accumulation. 
      // Let's make it so old cells fade out slowly or stay for a bit.
      // For visual interest, let's keep the last few active, or just toggle one.
      // Let's toggle one on top of the existing state, replacing whatever was there.
      
      const randomSymbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
      const randomColor = COLORS[Math.floor(Math.random() * COLORS.length)];

      newGrid[randomIndex] = {
        ...newGrid[randomIndex],
        symbol: randomSymbol,
        color: randomColor,
        active: true,
        timestamp: Date.now(),
      };
      
      return newGrid;
    });
  }, []);

  useEffect(() => {
    // Initial activation
    activateRandomCell();

    const intervalId = setInterval(activateRandomCell, INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [activateRandomCell]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,rgba(0,0,0,0)_70%)] pointer-events-none" />
      
      <div className="z-10 mb-8 text-center opacity-50 text-xs tracking-[0.2em] uppercase">
        System Status: Generating
      </div>

      <div 
        className="grid gap-1 p-4 bg-zinc-900/50 rounded-xl border border-white/5 backdrop-blur-sm shadow-2xl"
        style={{
          gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
        }}
      >
        {grid.map((cell, index) => (
          <Cell key={cell.id} data={cell} index={index} />
        ))}
      </div>
      
      <div className="absolute bottom-8 text-[10px] text-white/20 font-mono">
        R: {GRID_SIZE} x C: {GRID_SIZE} // INT: {INTERVAL_MS}ms
      </div>
    </div>
  );
}

function Cell({ data, index }: { data: CellData; index: number }) {
  return (
    <div 
      className="relative w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 bg-zinc-900/80 rounded-sm border border-white/5 flex items-center justify-center overflow-hidden"
      data-testid={`cell-${index}`}
    >
      <AnimatePresence mode="wait">
        {data.active && (
          <motion.div
            key={`${data.id}-${data.timestamp}`}
            initial={{ opacity: 0, scale: 0.5, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 1.5, filter: "blur(20px)" }}
            transition={{ 
              type: "spring", 
              stiffness: 300, 
              damping: 20,
              duration: 0.5 
            }}
            className="w-full h-full flex items-center justify-center"
            style={{ color: data.color || 'white' }}
          >
            <span className="text-2xl sm:text-3xl font-bold glow-text">
              {data.symbol}
            </span>
            
            {/* Ambient Glow Effect */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              className="absolute inset-0 bg-current blur-xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Grid structure lines (subtle) */}
      {!data.active && (
        <div className="absolute inset-0 opacity-[0.02] bg-white pointer-events-none" />
      )}
    </div>
  );
}
