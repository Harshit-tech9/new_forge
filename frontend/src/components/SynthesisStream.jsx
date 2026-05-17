import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles } from 'lucide-react'

export function SynthesisStream({ tokens, status }) {
  const text = tokens.join('')

  const statusLabels = {
    idle: null,
    connecting: 'Connecting...',
    searching: 'Searching the web...',
    synthesizing: 'Synthesizing insights...',
    complete: 'Research complete',
    error: 'Something went wrong'
  }

  return (
    <div className="flex-1 bg-ocean-surface border border-ocean-border rounded-xl p-6 min-h-[300px] flex flex-col">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-4 h-4 text-ocean-primary" />
        <h3 className="text-sm font-semibold text-ocean-text-secondary">Synthesis</h3>
        {status && statusLabels[status] && (
          <span className="ml-auto text-xs text-ocean-text-muted">{statusLabels[status]}</span>
        )}
      </div>

      <div className="flex-1">
        <AnimatePresence mode="wait">
          {tokens.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full flex items-center justify-center"
            >
              <p className="text-ocean-text-muted text-sm text-center max-w-xs">
                Your research synthesis will appear here, streaming in real-time
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="prose prose-invert prose-sm max-w-none"
            >
              <div className="text-ocean-text-primary text-sm leading-relaxed whitespace-pre-wrap">
                {text}
                {status === 'synthesizing' && (
                  <span className="inline-block w-2 h-4 bg-ocean-primary ml-1 animate-pulse" />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {status === 'complete' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 pt-4 border-t border-ocean-border flex items-center gap-2 text-ocean-accent text-xs"
        >
          <div className="w-2 h-2 rounded-full bg-ocean-accent animate-pulse" />
          Insight generated successfully
        </motion.div>
      )}
    </div>
  )
}