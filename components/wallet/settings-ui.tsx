"use client"

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

type SettingRowProps = {
  icon: React.ElementType
  label: string
  description?: string
  children: React.ReactNode
  className?: string
  disabled?: boolean
}

export function SettingRow({ icon: Icon, label, description, children, className, disabled = false }: SettingRowProps) {
  return (
    <div
      aria-disabled={disabled}
      className={cn(
        'flex items-center justify-between py-4 border-b border-border last:border-0 transition-colors',
        disabled && 'opacity-60',
        className,
      )}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className={cn(
          'w-9 h-9 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0',
          disabled && 'bg-muted text-muted-foreground',
        )}>
          <Icon className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="min-w-0">
          <p className={cn('text-sm font-medium text-foreground', disabled && 'text-muted-foreground')}>{label}</p>
          {description && (
            <p className="text-xs text-muted-foreground truncate">{description}</p>
          )}
        </div>
      </div>
      <div className="flex-shrink-0 ml-3">
        {children}
      </div>
    </div>
  )
}

type SectionHeaderProps = {
  title: string
  backPath?: string
}

export function SectionHeader({ title, backPath = '/wallet/settings' }: SectionHeaderProps) {
  const router = useRouter()
  return (
    <div className="flex items-center gap-3 mb-6">
      <button
        onClick={() => router.push(backPath)}
        className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <h2 className="text-xl md:text-2xl font-semibold text-foreground">{title}</h2>
    </div>
  )
}
