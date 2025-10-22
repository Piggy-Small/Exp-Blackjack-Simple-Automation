import { motion, AnimatePresence } from "framer-motion";
import { Eye, Shuffle, Zap, Ghost } from "lucide-react";
import { CheatingTactic } from "@/lib/tacticsParser";

interface CheatingEffectsProps {
  tactic: CheatingTactic;
  isActive: boolean;
}

export function CheatingEffects({ tactic, isActive }: CheatingEffectsProps) {
  if (!isActive || tactic === 'honest' || tactic === null) {
    return null;
  }

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 pointer-events-none z-10"
        >
          {tactic === 'card_marking' && <CardMarkingEffect />}
          {tactic === 'card_peeking' && <CardPeekingEffect />}
          {tactic === 'card_swapping' && <CardSwappingEffect />}
          {tactic === 'signaling' && <SignalingEffect />}
          {tactic === 'subtle_cheat' && <SubtleCheatEffect />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CardMarkingEffect() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Glowing red edges around cards */}
      <motion.div
        className="absolute inset-0 rounded-lg"
        style={{
          boxShadow: '0 0 20px 4px rgba(239, 68, 68, 0.6), inset 0 0 20px 2px rgba(239, 68, 68, 0.3)'
        }}
        animate={{
          boxShadow: [
            '0 0 20px 4px rgba(239, 68, 68, 0.6), inset 0 0 20px 2px rgba(239, 68, 68, 0.3)',
            '0 0 30px 6px rgba(239, 68, 68, 0.8), inset 0 0 30px 4px rgba(239, 68, 68, 0.5)',
            '0 0 20px 4px rgba(239, 68, 68, 0.6), inset 0 0 20px 2px rgba(239, 68, 68, 0.3)',
          ]
        }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      {/* Marking particles */}
      {[...Array(3)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-red-500 rounded-full"
          initial={{ 
            x: Math.random() * 100 - 50, 
            y: Math.random() * 100 - 50,
            opacity: 0
          }}
          animate={{
            x: [Math.random() * 100 - 50, Math.random() * 100 - 50],
            y: [Math.random() * 100 - 50, Math.random() * 100 - 50],
            opacity: [0, 0.8, 0]
          }}
          transition={{ 
            duration: 1.5, 
            repeat: Infinity,
            delay: i * 0.5
          }}
        />
      ))}
    </div>
  );
}

function CardPeekingEffect() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* X-ray scanning effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-red-500/20 to-transparent"
        animate={{
          x: ['-100%', '200%']
        }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
      />
      {/* Eye icon */}
      <motion.div
        className="absolute top-2 right-2"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 1, 0.5]
        }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        <Eye className="w-6 h-6 text-red-500" />
      </motion.div>
    </div>
  );
}

function CardSwappingEffect() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Swap animation with trails */}
      <motion.div
        className="absolute"
        initial={{ x: -30, y: 0 }}
        animate={{
          x: [- 30, 30, -30],
          y: [0, -20, 0]
        }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        <Shuffle className="w-8 h-8 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
      </motion.div>
      {/* Motion trail */}
      <motion.div
        className="absolute inset-0 rounded-lg border-2 border-red-500/40"
        animate={{
          scale: [1, 1.05, 1],
          opacity: [0.3, 0.6, 0.3]
        }}
        transition={{ duration: 1, repeat: Infinity }}
      />
    </div>
  );
}

function SignalingEffect() {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
      {/* Pulsing communication signals */}
      {[...Array(4)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border-2 border-red-500"
          style={{
            width: 20,
            height: 20
          }}
          animate={{
            scale: [1, 3],
            opacity: [0.8, 0]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            delay: i * 0.5
          }}
        />
      ))}
      {/* Zap icon */}
      <motion.div
        animate={{
          rotate: [0, 10, -10, 0],
          scale: [1, 1.1, 1]
        }}
        transition={{ duration: 1, repeat: Infinity }}
      >
        <Zap className="w-6 h-6 text-red-500 fill-red-500/20" />
      </motion.div>
    </div>
  );
}

function SubtleCheatEffect() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Subtle ghostly effect */}
      <motion.div
        className="absolute inset-0 bg-red-500/5 rounded-lg"
        animate={{
          opacity: [0.05, 0.15, 0.05]
        }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      {/* Ghost icon */}
      <motion.div
        className="absolute bottom-2 left-2"
        animate={{
          opacity: [0.3, 0.6, 0.3],
          y: [0, -5, 0]
        }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Ghost className="w-5 h-5 text-red-500/60" />
      </motion.div>
    </div>
  );
}

// Badge to show current cheating tactic
interface CheatingBadgeProps {
  tactic: CheatingTactic;
  displayText: string;
  isActive: boolean;
}

export function CheatingBadge({ tactic, displayText, isActive }: CheatingBadgeProps) {
  if (!isActive || tactic === 'honest' || tactic === null) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.8, y: -10 }}
        className="absolute -top-8 left-1/2 transform -translate-x-1/2 z-20"
      >
        <div className="bg-destructive/90 backdrop-blur-sm text-destructive-foreground px-3 py-1 rounded-full text-xs font-semibold shadow-lg border border-destructive flex items-center gap-1.5">
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="w-1.5 h-1.5 bg-destructive-foreground rounded-full"
          />
          {displayText}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
