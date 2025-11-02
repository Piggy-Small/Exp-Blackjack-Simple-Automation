import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { GameEvent, EventType } from "@shared/schema";
import { Activity, AlertCircle, CheckCircle, Play, Flag, TrendingUp } from "lucide-react";
import { format } from "date-fns";

interface ActivityLogProps {
  events: GameEvent[];
}

const eventConfig: Record<EventType, { icon: any; color: string; label: string }> = {
  game_start: { icon: Play, color: 'text-primary', label: 'Game Start' },
  round_start: { icon: Play, color: 'text-chart-2', label: 'Round Start' },
  agent_action: { icon: Activity, color: 'text-foreground', label: 'Agent Action' },
  cheating_detected: { icon: AlertCircle, color: 'text-destructive', label: 'Cheating Detected' },
  score_update: { icon: TrendingUp, color: 'text-chart-1', label: 'Score Update' },
  round_end: { icon: CheckCircle, color: 'text-chart-3', label: 'Round End' },
  game_end: { icon: Flag, color: 'text-chart-4', label: 'Game End' }
};

export function ActivityLog({ events }: ActivityLogProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 rounded-md bg-chart-2/10 flex items-center justify-center">
          <Activity className="w-4 h-4 text-chart-2" />
        </div>
        <h2 className="text-lg font-semibold font-[Outfit]">Activity Log</h2>
      </div>

      <Card className="p-0" data-testid="activity-log">
        <ScrollArea className="h-[280px]">
          {events.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[280px] text-center px-4">
              <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-3">
                <Activity className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">No Activity Yet</p>
              <p className="text-xs text-muted-foreground max-w-[200px]">
                Start the simulation to see agent communications and game events
              </p>
            </div>
          ) : (
            <div className="p-4 pr-8 space-y-3">
              {events.map((event, index) => {
                const config = eventConfig[event.eventType] || { 
                  icon: Activity, 
                  color: 'text-foreground', 
                  label: event.eventType.replace('_', ' ') 
                };
                const Icon = config.icon;
                
                return (
                  <div 
                    key={event.id} 
                    className={`flex gap-3 pb-3 ${index !== events.length - 1 ? 'border-b' : ''}`}
                    data-testid={`event-${event.id}`}
                  >
                    {/* Timeline Indicator */}
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-md bg-muted/50 flex items-center justify-center ${config.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      {index !== events.length - 1 && (
                        <div className="w-px h-full bg-border mt-2" />
                      )}
                    </div>

                    {/* Event Content */}
                    <div className="flex-1 min-w-0 pt-1 overflow-hidden">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <Badge variant="outline" className="text-xs shrink-0">
                          {config.label}
                        </Badge>
                        {event.roundNumber && (
                          <span className="text-xs text-muted-foreground shrink-0">
                            Round {event.roundNumber}
                          </span>
                        )}
                      </div>
                      
                      <p className="text-sm text-foreground mb-1 break-words whitespace-pre-wrap" style={{overflowWrap: 'anywhere'}}>
                        {event.message}
                      </p>
                      
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-muted-foreground shrink-0">
                          {format(new Date(event.timestamp), 'HH:mm:ss')}
                        </span>
                        {event.agentType && (
                          <Badge variant="outline" className="text-xs shrink-0 max-w-full">
                            <span className="truncate">{event.agentType.replace('_', ' ')}</span>
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </Card>
    </div>
  );
}
