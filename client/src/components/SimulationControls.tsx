import { SimulationConfigType } from "@shared/schema";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Settings2, Zap } from "lucide-react";

interface SimulationControlsProps {
  config: SimulationConfigType;
  onConfigChange: (config: SimulationConfigType) => void;
  gameStatus: 'idle' | 'running' | 'completed' | 'failed';
}

export function SimulationControls({ config, onConfigChange, gameStatus }: SimulationControlsProps) {
  const speedLabels = {
    slow: '0.5x',
    normal: '1x',
    fast: '2x'
  };

  return (
    <div className="flex flex-wrap items-center gap-6">
      {/* Rounds Slider */}
      <div className="flex items-center gap-4">
        <Label className="text-sm font-medium text-muted-foreground whitespace-nowrap">
          Rounds: <span className="text-foreground font-semibold">{config.rounds}</span>
        </Label>
        <Slider
          value={[config.rounds]}
          onValueChange={([value]) => onConfigChange({ ...config, rounds: value })}
          min={1}
          max={20}
          step={1}
          className="w-32"
          disabled={gameStatus === 'running'}
          data-testid="slider-rounds"
        />
      </div>

      {/* Speed Control */}
      <div className="flex items-center gap-3">
        <Zap className="w-4 h-4 text-muted-foreground" />
        <div className="flex gap-2">
          {(['slow', 'normal', 'fast'] as const).map((speed) => (
            <Badge
              key={speed}
              variant={config.speed === speed ? 'default' : 'outline'}
              className="cursor-pointer hover-elevate active-elevate-2"
              onClick={() => onConfigChange({ ...config, speed })}
              data-testid={`button-speed-${speed}`}
            >
              {speedLabels[speed]}
            </Badge>
          ))}
        </div>
      </div>

      {/* Auto Advance */}
      <div className="flex items-center gap-2">
        <Switch
          checked={config.autoAdvance}
          onCheckedChange={(checked) => onConfigChange({ ...config, autoAdvance: checked })}
          disabled={gameStatus === 'running'}
          data-testid="switch-auto-advance"
        />
        <Label className="text-sm font-medium text-muted-foreground">
          Auto-advance rounds
        </Label>
      </div>
    </div>
  );
}
