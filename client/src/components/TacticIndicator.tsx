import { motion, AnimatePresence } from "framer-motion";
import { Zap, Shield, Skull, Eye, Target, CircleDashed } from "lucide-react";

interface TacticIndicatorProps {
  tactic: string;
  type: 'honest' | 'cheating';
  isActive: boolean;
}

export function TacticIndicator({ tactic, type, isActive }: TacticIndicatorProps) {
  const getIcon = () => {
    if (tactic.toLowerCase().includes('cheat')) return Skull;
    if (tactic.toLowerCase().includes('detect')) return Eye;
    if (tactic.toLowerCase().includes('defend') || tactic.toLowerCase().includes('counter')) return Shield;
    if (tactic.toLowerCase().includes('strateg') || tactic.toLowerCase().includes('tactic')) return Target;
    return Zap;
  };

  const Icon = getIcon();
  const baseColor = type === 'cheating' ? 'destructive' : 'primary';

  return (
    <AnimatePresence mode="wait">
      {isActive && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ 
            opacity: 1, 
            scale: 1, 
            y: 0 
          }}
          exit={{ opacity: 0, scale: 0.8, y: -20 }}
          transition={{ duration: 0.5, type: "spring" }}
          className="relative"
        >
          {/* Pulsing background circle */}
          <motion.div
            className={`absolute inset-0 rounded-full bg-${baseColor}/20`}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.5, 0, 0.5]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          
          {/* Icon container */}
          <div className={`relative w-12 h-12 rounded-full bg-${baseColor}/10 border-2 border-${baseColor} flex items-center justify-center`}>
            <Icon className={`w-6 h-6 text-${baseColor}`} />
          </div>

          {/* Rotating ring */}
          <motion.div
            className={`absolute inset-0 rounded-full border-2 border-${baseColor}/30`}
            animate={{ rotate: 360 }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "linear"
            }}
          >
            <div className={`absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-${baseColor}`} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface TacticParticlesProps {
  show: boolean;
  type: 'honest' | 'cheating';
}

export function TacticParticles({ show, type }: TacticParticlesProps) {
  const particles = Array.from({ length: 8 }, (_, i) => i);
  const color = type === 'cheating' ? 'bg-destructive' : 'bg-primary';

  return (
    <AnimatePresence>
      {show && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {particles.map((i) => (
            <motion.div
              key={i}
              className={`absolute w-1 h-1 rounded-full ${color}`}
              initial={{
                x: '50%',
                y: '50%',
                opacity: 1,
                scale: 0
              }}
              animate={{
                x: `${50 + Math.cos((i * Math.PI * 2) / 8) * 100}%`,
                y: `${50 + Math.sin((i * Math.PI * 2) / 8) * 100}%`,
                opacity: 0,
                scale: [0, 1, 0]
              }}
              transition={{
                duration: 1.5,
                ease: "easeOut",
                repeat: Infinity,
                delay: i * 0.1
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}
