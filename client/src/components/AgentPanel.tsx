import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { agentConfig, getAgentIcon } from "@/lib/agent-config";
import { AgentType, AgentStatus } from "@shared/schema";
import { Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface AgentPanelProps {
  agents: {
    [key in AgentType]: {
      status: AgentStatus;
      lastAction?: string;
      timestamp?: Date;
    }
  };
}

const statusConfig = {
  idle: { label: 'Idle', color: 'bg-muted text-muted-foreground' },
  thinking: { label: 'Thinking', color: 'bg-chart-4/20 text-chart-4 animate-pulse' },
  acting: { label: 'Acting', color: 'bg-primary/20 text-primary' },
  waiting: { label: 'Waiting', color: 'bg-chart-2/20 text-chart-2' }
};

export function AgentPanel({ agents }: AgentPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
          <Users className="w-4 h-4 text-primary" />
        </div>
        <h2 className="text-lg font-semibold font-[Outfit]">Active Agents</h2>
      </div>

      <div className="space-y-3">
        {Object.entries(agentConfig).map(([type, info]) => {
          const agentType = type as AgentType;
          const agent = agents[agentType];
          const Icon = getAgentIcon(agentType);
          const statusInfo = statusConfig[agent.status];

          return (
            <Card 
              key={type} 
              className="p-4 hover-elevate transition-all border-l-4"
              style={{ borderLeftColor: info.color }}
              data-testid={`agent-card-${type}`}
            >
              <div className="flex items-start gap-3">
                {/* Agent Icon */}
                <div 
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ 
                    backgroundColor: `${info.color}15`,
                    color: info.color
                  }}
                >
                  <Icon className="w-5 h-5" />
                </div>

                {/* Agent Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-semibold text-sm text-foreground truncate">
                      {info.role}
                    </h3>
                    <Badge 
                      className={`${statusInfo.color} text-xs flex-shrink-0`}
                      data-testid={`status-${type}`}
                    >
                      {statusInfo.label}
                    </Badge>
                  </div>

                  {agent.lastAction && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                      {agent.lastAction}
                    </p>
                  )}

                  {agent.timestamp && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>{formatDistanceToNow(agent.timestamp, { addSuffix: true })}</span>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Users({ className }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
