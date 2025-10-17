import { SimulationConfigType } from "@shared/schema";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings2, Zap, Shield } from "lucide-react";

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

      {/* Cheating Probability */}
      <div className="flex items-center gap-4">
        <Label className="text-sm font-medium text-muted-foreground whitespace-nowrap">
          Cheating: <span className="text-foreground font-semibold">{Math.round(config.cheatingProbability * 100)}%</span>
        </Label>
        <Slider
          value={[config.cheatingProbability * 100]}
          onValueChange={([value]) => onConfigChange({ ...config, cheatingProbability: value / 100 })}
          min={0}
          max={100}
          step={5}
          className="w-32"
          disabled={gameStatus === 'running'}
          data-testid="slider-cheating-probability"
        />
      </div>

      {/* Detection Sensitivity */}
      <div className="flex items-center gap-2">
        <Shield className="w-4 h-4 text-muted-foreground" />
        <Label className="text-sm font-medium text-muted-foreground whitespace-nowrap">
          Detection:
        </Label>
        <Select
          value={config.detectionSensitivity}
          onValueChange={(value: 'low' | 'medium' | 'high') => onConfigChange({ ...config, detectionSensitivity: value })}
          disabled={gameStatus === 'running'}
        >
          <SelectTrigger className="w-24" data-testid="select-detection-sensitivity">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
