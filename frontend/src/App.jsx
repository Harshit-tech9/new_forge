import { useState, useEffect, useReducer, useRef } from 'react'
import { SearchBar } from './components/SearchBar'
import { SourcePanel } from './components/SourcePanel'
import { SynthesisStream } from './components/SynthesisStream'
import { StatusBar } from './components/StatusBar'

const initialState = {
  status: 'idle', // idle | connecting | searching | synthesizing | complete | error
  sources: [],
  tokens: [],
  insightId: null,
  error: null
}

function reducer(state, action) {
  switch (action.type) {
    case 'CONNECTING':
      return { ...state, status: 'connecting', error: null }
    case 'STATUS':
      return { ...state, status: action.status }
    case 'SOURCE':
      return { ...state, sources: [...state.sources, action.source] }
    case 'TOKEN':
      return { ...state, tokens: [...state.tokens, action.text] }
    case 'COMPLETE':
      return { ...state, status: 'complete', insightId: action.insight_id }
    case 'ERROR':
      return { ...state, status: 'error', error: action.message }
    case 'RESET':
      return initialState
    default:
      return state
  }
}

function getWebSocketUrl() {
  const configured = import.meta.env.VITE_WS_URL
  if (configured) return configured
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${window.location.host}/ws`
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const wsRef = useRef(null)
  const sessionDoneRef = useRef(false)

  const connect = (query) => {
    if (wsRef.current) wsRef.current.close()

    sessionDoneRef.current = false
    dispatch({ type: 'CONNECTING' })

    const ws = new WebSocket(getWebSocketUrl())
    wsRef.current = ws

    ws.onopen = () => {
      ws.send(query)
    }

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      switch (msg.type) {
        case 'status':
          dispatch({ type: 'STATUS', status: msg.status })
          break
        case 'source':
          dispatch({ type: 'SOURCE', source: msg })
          break
        case 'token':
          dispatch({ type: 'TOKEN', text: msg.text })
          break
        case 'complete':
          sessionDoneRef.current = true
          dispatch({ type: 'COMPLETE', insight_id: msg.insight_id })
          break
        case 'error':
          sessionDoneRef.current = true
          dispatch({ type: 'ERROR', message: msg.message })
          break
      }
    }

    ws.onerror = () => {
      sessionDoneRef.current = true
      dispatch({
        type: 'ERROR',
        message: 'Cannot reach Insight Forge backend. Start it on port 8001 (see start-dev.bat).'
      })
    }
    ws.onclose = () => {
      if (!sessionDoneRef.current) {
        dispatch({
          type: 'ERROR',
          message: 'Connection closed before research finished. Is the backend running on port 8001?'
        })
      }
    }
  }

  const reset = () => {
    if (wsRef.current) wsRef.current.close()
    dispatch({ type: 'RESET' })
  }

  useEffect(() => () => { if (wsRef.current) wsRef.current.close() }, [])

  return (
    <div className="min-h-screen bg-ocean-bg flex flex-col">
      {/* Header */}
      <header className="p-6 border-b border-ocean-border">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-ocean-primary text-glow">Insight Forge</h1>
            <p className="text-sm text-ocean-text-muted">Real-time research, synthesized instantly</p>
          </div>
          {state.status !== 'idle' && (
            <button
              onClick={reset}
              className="text-sm text-ocean-text-secondary hover:text-ocean-text-primary transition-colors"
            >
              New research
            </button>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-6xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Search + Synthesis */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <SearchBar onSearch={connect} isLoading={state.status !== 'idle' && state.status !== 'complete' && state.status !== 'error'} />
          <SynthesisStream tokens={state.tokens} status={state.status} />
        </div>

        {/* Right: Sources */}
        <div>
          <SourcePanel sources={state.sources} isLoading={state.status === 'searching'} />
        </div>
      </main>

      <StatusBar status={state.status} sourceCount={state.sources.length} />
    </div>
  )
}