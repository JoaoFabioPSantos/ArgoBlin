import type { WalletBalance } from './types'

interface WalletSummaryBarProps {
  characterName: string
  wallet: WalletBalance[]
}

export function WalletSummaryBar({ characterName, wallet }: WalletSummaryBarProps) {
  return (
    <div
      style={{
        border: '1px solid #d4d4d4',
        borderRadius: 8,
        padding: '10px 14px',
        background: '#fafafa',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <div style={{ fontSize: 13 }}>
        <strong>Monetário de {characterName || 'Personagem'}:</strong>
      </div>

      {wallet.length === 0 ? (
        <span style={{ fontSize: 13, color: '#666' }}>Nenhuma moeda cadastrada nesta expedição.</span>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {wallet.map((w) => (
            <div
              key={w.currency_id}
              title={`${w.currency_name} (${w.currency_code})`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 999,
                border: '1px solid #ccc',
                background: '#fff',
                fontSize: 13,
              }}
            >
              <span aria-hidden="true" style={{ fontSize: 15, fontWeight: 'bold' }}>
                {w.symbol}
              </span>
              <span>{w.currency_code}:</span>
              <strong>{w.balance}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}