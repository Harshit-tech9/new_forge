import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Loader2 } from 'lucide-react'

export function SearchBar({ onSearch, isLoading }) {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (query.trim() && !isLoading) {
      onSearch(query.trim())
    }
  }

  useEffect(() => {
    if (!isLoading) {
      inputRef.current?.focus()
    }
  }, [isLoading])

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="relative"
    >
      <div className="relative group">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={isLoading}
          placeholder="Ask anything. I'll pull the web..."
          className="w-full bg-ocean-surface border border-ocean-border rounded-xl px-5 py-4 pl-12 text-ocean-text-primary placeholder-ocean-text-muted focus:outline-none focus:border-ocean-primary focus:glow-primary transition-all duration-300 disabled:opacity-50"
        />
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ocean-text-muted" />

        {isLoading && (
          <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ocean-primary animate-spin" />
        )}

        {!isLoading && query.trim() && (
          <button
            type="submit"
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-ocean-primary text-ocean-bg px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-ocean-primary/90 transition-colors"
          >
            Research
          </button>
        )}
      </div>

      {/* Animated border glow */}
      <div className="absolute inset-0 rounded-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none">
        <div className="absolute inset-0 rounded-xl border-2 border-ocean-primary/30 animate-pulse" />
      </div>
    </motion.form>
  )
}