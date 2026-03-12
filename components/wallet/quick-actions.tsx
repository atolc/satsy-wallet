"use client"

import { ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

type QuickActionsProps = {
  onNavigate: (view: string) => void
}

export function QuickActions({ onNavigate }: QuickActionsProps) {
  const actions = [
    {
      id: 'send',
      label: 'Send',
      icon: ArrowUpRight,
      description: 'Send crypto',
    },
    {
      id: 'receive',
      label: 'Receive',
      icon: ArrowDownLeft,
      description: 'Receive funds',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-2 md:gap-3">
      {actions.map((action) => (
        <Button
          key={action.id}
          onClick={() => onNavigate(action.id)}
          className="flex flex-col items-center justify-center h-20 md:h-24 bg-card border border-border hover:bg-secondary hover:border-primary/50 rounded-xl transition-all group"
          variant="ghost"
        >
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-primary/10 flex items-center justify-center mb-1.5 md:mb-2 group-hover:bg-primary/20 transition-colors">
            <action.icon className="w-5 h-5 md:w-6 md:h-6 text-primary" />
          </div>
          <span className="text-xs md:text-sm font-medium text-foreground">{action.label}</span>
        </Button>
      ))}
    </div>
  )
}
