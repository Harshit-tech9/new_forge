import { motion, AnimatePresence } from 'framer-motion'
import { ExternalLink, Globe, TrendingUp } from 'lucide-react'

function SourceCard({ source, index }) {
  return (
    <motion.div
      initial={{ x: 50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ delay: index * 0.15, type: 'spring', stiffness: 100 }}
      className="bg-ocean-surface border border-ocean-border rounded-xl p-4 hover:border-ocean-secondary/50 hover:-translate-y-1 transition-all duration-200 cursor-pointer group"
      onClick={() => window.open(source.url, '_blank', 'noopener')}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-ocean-secondary" />
          <span className="text-xs text-ocean-secondary font-medium mono">{source.domain}</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-ocean-accent">
          <TrendingUp className="w-3 h-3" />
          <span>{Math.round(source.score * 100)}%</span>
        </div>
      </div>

      <h4 className="text-sm font-medium text-ocean-text-primary mb-2 line-clamp-2 group-hover:text-ocean-secondary transition-colors">
        {source.title}
      </h4>

      <p className="text-xs text-ocean-text-muted line-clamp-2 mb-3">{source.snippet}</p>

      <div className="flex items-center justify-between">
        <span className="text-xs text-ocean-text-muted mono">#{source.id}</span>
        <ExternalLink className="w-4 h-4 text-ocean-text-muted group-hover:text-ocean-secondary transition-colors" />
      </div>
    </motion.div>
  )
}

export function SourcePanel({ sources, isLoading }) {
  return (
    <div className="h-full flex flex-col">
      <h3 className="text-sm font-semibold text-ocean-text-secondary mb-4 flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${isLoading ? 'bg-ocean-secondary animate-pulse' : 'bg-ocean-accent'}`} />
        Live Sources
        {isLoading && <span className="text-xs text-ocean-text-muted ml-1">(searching...)</span>}
      </h3>

      <div className="flex-1 space-y-3 overflow-y-auto pr-2 scrollbar-thin">
        <AnimatePresence mode="popLayout">
          {sources.length === 0 && !isLoading ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-sm text-ocean-text-muted text-center py-8"
            >
              Sources will appear here as I find them
            </motion.p>
          ) : (
            sources.map((source, i) => <SourceCard key={`${source.id}-${i}`} source={source} index={i} />)
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}