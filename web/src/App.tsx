import { useEffect, useState } from 'react'

interface HealthResponse {
  status: string
  db: boolean
}

export function App() {
  const [health, setHealth] = useState<string>('conectando...')

  useEffect(() => {
    const host = window.location.hostname || 'localhost'
    fetch(`http://${host}:8080/api/health`)
      .then((res) => res.json() as Promise<HealthResponse>)
      .then((data) => {
        setHealth(data.status === 'ok' && data.db ? 'conectado (API + SQLite)' : 'erro')
      })
      .catch(() => setHealth('desconectado'))
  }, [])

  return (
    <main style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h1>ArGoblin — Esqueleto</h1>
      <p>Status da comunicação: <strong>{health}</strong></p>
    </main>
  )
}

export default App