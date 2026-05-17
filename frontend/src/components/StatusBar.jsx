import { motion } from 'framer-motion'

const statusConfig = {
  idle: { label: 'Ready', color: 'bg-ocean-text-muted', pulse: false },
  connecting: { label: 'Connecting', color: 'bg-ocean-primary', pulse: true },
  searching: { label: 'Searching', color: 'bg-ocean-secondary', pulse: true },
  synthesizing: { label: 'Synthesizing', color: 'bg-ocean-primary', pulse: true },
  complete: { label: 'Complete', color: 'bg-ocean-accent', pulse: false },
  error: { label: 'Error', color: 'bg-red-500', pulse: false }
}

export function StatusBar({ status, sourceCount }) {
  const config = statusConfig[status] || statusConfig.idle

  return (
    <footer className="border-t border-ocean-border px-6 py-3">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <motion.div
              animate={config.pulse ? { scale: [1, 1.2, 1] } : {}}
              transition={{ duration: 1.5, repeat: Infinity }}
              className={`w-2.5 h-2.5 rounded-full ${config.color}`}
            />
            {config.pulse && (
              <div className={`absolute inset-0 rounded-full ${config.color} opacity-50 animate-ping`} />
            )}
          </div>
          <span className="text-xs text-ocean-text-secondary">{config.label}</span>
        </div>

        <div className="flex items-center gap-4 text-xs text-ocean-text-muted">
          <span>{sourceCount} sources found</span>
          <span className="mono text-ocean-text-muted/60">Insight Forge v1.0</span>
        </div>
      </div>
    </footer>
  )
}