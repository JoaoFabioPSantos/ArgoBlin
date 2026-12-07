import { useEffect, useRef, useState } from 'react'
import type { WalletBalance } from './types'

interface WalletSummaryBarProps {
  characterName: string
  wallet: WalletBalance[]
}

export function WalletSummaryBar({ characterName, wallet }: WalletSummaryBarProps) {
  const [openCurrencyId, setOpenCurrencyId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function handleOutsidePointer(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenCurrencyId(null)
      }
    }
    document.addEventListener('pointerdown', handleOutsidePointer)
    return () => document.removeEventListener('pointerdown', handleOutsidePointer)
  }, [])

  return (
    <div className="argo-wallet-bar" ref={containerRef}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="role-badge">Jogador</span>
        <strong style={{ fontSize: '0.98rem' }}>{characterName || 'Personagem'}</strong>
      </div>

      {wallet.length === 0 ? (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Sem moedas nesta expedição.
        </span>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {wallet.map((w) => {
            const isOpen = openCurrencyId === w.currency_id
            const tooltipId = `coin-tip-${w.currency_id}`

            return (
              <div
                key={w.currency_id}
                className={`coin-tooltip-anchor ${isOpen ? 'is-open' : ''}`}
                onMouseEnter={() => setOpenCurrencyId(w.currency_id)}
                onMouseLeave={() =>
                  setOpenCurrencyId((prev) => (prev === w.currency_id ? null : prev))
                }
              >
                <button
                  type="button"
                  className="argo-coin-pill"
                  aria-describedby={isOpen ? tooltipId : undefined}
                  onFocus={() => setOpenCurrencyId(w.currency_id)}
                  onBlur={() =>
                    setOpenCurrencyId((prev) => (prev === w.currency_id ? null : prev))
                  }
                  onClick={() =>
                    setOpenCurrencyId((prev) =>
                      prev === w.currency_id ? null : w.currency_id
                    )
                  }
                >
                  <span className="gold-value" aria-hidden="true">
                    {w.symbol}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                    {w.currency_code}
                  </span>
                  <strong>{w.balance}</strong>
                </button>

                {isOpen && (
                  <div id={tooltipId} role="tooltip" className="coin-tooltip-box">
                    <div className="coin-tooltip-header">
                      <span>{w.currency_name}</span>
                      <span>{w.symbol}</span>
                    </div>
                    <div className="coin-tooltip-body">
                      <span>Código: <strong>{w.currency_code}</strong></span>
                      <span>Saldo: <strong style={{ color: 'var(--accent)' }}>{w.balance}</strong></span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}