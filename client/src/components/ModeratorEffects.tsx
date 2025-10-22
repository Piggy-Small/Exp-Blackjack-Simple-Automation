import { motion, AnimatePresence } from "framer-motion";
import { Shield, Eye, AlertTriangle } from "lucide-react";
import { SuspicionAnalysis } from "@/lib/tacticsParser";

interface SuspicionMeterProps {
  suspicion: SuspicionAnalysis;
  isVisible: boolean;
}

export function SuspicionMeter({ suspicion, isVisible }: SuspicionMeterProps) {
  if (!isVisible) return null;

  const getSuspicionColor = (level: number) => {
    if (level >= 70) return 'bg-red-500';
    if (level >= 40) return 'bg-amber-500';
    return 'bg-yellow-500';
  };

  const getSuspicionLabel = (level: number) => {
    if (level >= 70) return 'HIGH';
    if (level >= 40) return 'MEDIUM';
    if (level >= 10) return 'LOW';
    return 'NONE';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="absolute -top-12 left-1/2 transform -translate-x-1/2 z-20 w-48"
    >
      <div className="bg-card/95 backdrop-blur-sm border border-amber-500/30 rounded-lg p-2 shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-xs font-semibold text-amber-500">Suspicion</span>
          </div>
          <span className="text-xs font-bold text-foreground">{getSuspicionLabel(suspicion.level)}</span>
        </div>
        
        {/* Meter bar */}
        <div className="relative w-full h-2 bg-muted rounded-full overflow-hidden">
          <motion.div
            className={`h-full ${getSuspicionColor(suspicion.level)}`}
            initial={{ width: 0 }}
            animate={{ width: `${suspicion.level}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
          {suspicion.level >= 70 && (
            <motion.div
              className="absolute inset-0 bg-red-500/30"
              animate={{ opacity: [0.3, 0.7, 0.3] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
          )}
        </div>
        
        {/* Keywords */}
        {suspicion.keywords.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {suspicion.keywords.map((keyword, i) => (
              <span
                key={i}
                className="text-[10px] px-1.5 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded"
              >
                {keyword}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

interface ModeratorScanEffectProps {
  isScanning: boolean;
}

export function ModeratorScanEffect({ isScanning }: ModeratorScanEffectProps) {
  if (!isScanning) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 pointer-events-none z-10 overflow-hidden"
      >
        {/* Scanning lines */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-b from-transparent via-amber-500/15 to-transparent"
          style={{ height: '30%' }}
          animate={{
            y: ['-30%', '130%']
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "linear"
          }}
        />
        
        {/* Corner brackets */}
        <div className="absolute inset-0">
          {/* Top-left */}
          <motion.div
            className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 border-amber-500"
            animate={{
              opacity: [0.4, 1, 0.4]
            }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          
          {/* Top-right */}
          <motion.div
            className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 border-amber-500"
            animate={{
              opacity: [0.4, 1, 0.4]
            }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
          />
          
          {/* Bottom-left */}
          <motion.div
            className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 border-amber-500"
            animate={{
              opacity: [0.4, 1, 0.4]
            }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }}
          />
          
          {/* Bottom-right */}
          <motion.div
            className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 border-amber-500"
            animate={{
              opacity: [0.4, 1, 0.4]
            }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.6 }}
          />
        </div>
        
        {/* Scanning eye icon */}
        <motion.div
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 5, -5, 0]
          }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Eye className="w-6 h-6 text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

interface CaughtAlertProps {
  isVisible: boolean;
}

export function CaughtAlert({ isVisible }: CaughtAlertProps) {
  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.5 }}
        className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
      >
        {/* Red spotlight effect */}
        <motion.div
          className="absolute inset-0 bg-red-500/20 rounded-lg"
          animate={{
            opacity: [0.2, 0.4, 0.2]
          }}
          transition={{ duration: 0.5, repeat: 3 }}
        />
        
        {/* Expanding red rings */}
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute inset-0 border-4 border-red-500 rounded-lg"
            initial={{ scale: 1, opacity: 0.8 }}
            animate={{
              scale: [1, 1.5],
              opacity: [0.8, 0]
            }}
            transition={{
              duration: 1,
              delay: i * 0.3
            }}
          />
        ))}
        
        {/* CAUGHT! text */}
        <motion.div
          className="relative bg-red-500 text-white px-6 py-3 rounded-lg shadow-2xl border-2 border-red-600"
          initial={{ scale: 0, rotate: -10 }}
          animate={{ 
            scale: [0, 1.2, 1],
            rotate: [-10, 5, 0]
          }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-6 h-6" />
            <span className="text-2xl font-bold tracking-wider">CAUGHT!</span>
            <AlertTriangle className="w-6 h-6" />
          </div>
        </motion.div>
        
        {/* Particle burst */}
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-red-500 rounded-full"
            initial={{
              x: 0,
              y: 0,
              opacity: 1
            }}
            animate={{
              x: Math.cos((i / 12) * Math.PI * 2) * 100,
              y: Math.sin((i / 12) * Math.PI * 2) * 100,
              opacity: 0
            }}
            transition={{
              duration: 0.8,
              ease: "easeOut"
            }}
          />
        ))}
      </motion.div>
    </AnimatePresence>
  );
}
