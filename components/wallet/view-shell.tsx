import { ReactNode } from 'react'

type ViewShellProps = {
  children: ReactNode
}

export function ViewShell({ children }: ViewShellProps) {
  return <div className="animate-in fade-in duration-300">{children}</div>
}
