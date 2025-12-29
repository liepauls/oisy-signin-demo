import { useState } from 'react'
import { connectToOisy, disconnectFromOisy, getOisyAgent } from './oisy'
import { transferICP } from './ledger'

type Status = {
  type: 'success' | 'error' | 'loading'
  message: string
} | null

function App() {
  const [principal, setPrincipal] = useState<string | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState<Status>(null)

  const handleConnect = async () => {
    setIsConnecting(true)
    setStatus({ type: 'loading', message: 'Connecting to Oisy...' })

    try {
      const result = await connectToOisy()
      if (result.success && result.principal) {
        setPrincipal(result.principal)
        setStatus({ type: 'success', message: 'Connected successfully!' })
      } else {
        setStatus({ type: 'error', message: 'Failed to connect' })
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: error instanceof Error ? error.message : 'Connection failed',
      })
    } finally {
      setIsConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    await disconnectFromOisy()
    setPrincipal(null)
    setRecipient('')
    setAmount('')
    setStatus(null)
  }

  const handleSend = async () => {
    if (!recipient || !amount) {
      setStatus({ type: 'error', message: 'Please fill in all fields' })
      return
    }

    const agent = getOisyAgent()
    if (!agent) {
      setStatus({ type: 'error', message: 'Not connected' })
      return
    }

    setStatus({ type: 'loading', message: 'Sending ICP...' })

    try {
      // Convert ICP to e8s (1 ICP = 100_000_000 e8s)
      const amountFloat = parseFloat(amount)
      if (isNaN(amountFloat) || amountFloat <= 0) {
        setStatus({ type: 'error', message: 'Invalid amount' })
        return
      }
      const amountE8s = BigInt(Math.floor(amountFloat * 100_000_000))

      const result = await transferICP(agent, recipient, amountE8s)

      if (result.success) {
        setStatus({
          type: 'success',
          message: `Sent! Block index: ${result.blockIndex}`,
        })
        setRecipient('')
        setAmount('')
      } else {
        setStatus({ type: 'error', message: result.error || 'Transfer failed' })
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: error instanceof Error ? error.message : 'Transfer failed',
      })
    }
  }

  return (
    <div className="container">
      <h1>Oisy Wallet Demo</h1>
      <div className="version-wrapper">
        <span className="version-badge">
          signer-agent: 4.1.0 | @icp-sdk/core: 5.0.0
        </span>
      </div>

      {!principal ? (
        <div className="card">
          <button
            className="connect-btn"
            onClick={handleConnect}
            disabled={isConnecting}
          >
            {isConnecting ? 'Connecting...' : 'Connect with Oisy'}
          </button>
        </div>
      ) : (
        <>
          <div className="card">
            <label>Connected Principal</label>
            <div className="principal-display">{principal}</div>
            <button className="disconnect-btn" onClick={handleDisconnect}>
              Disconnect
            </button>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '16px' }}>Send ICP</h3>
            <div className="form-group">
              <label>Recipient Principal</label>
              <input
                type="text"
                placeholder="Enter principal ID"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Amount (ICP)</label>
              <input
                type="number"
                placeholder="0.0"
                step="0.0001"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <button
              className="send-btn"
              onClick={handleSend}
              disabled={status?.type === 'loading'}
            >
              {status?.type === 'loading' ? 'Sending...' : 'Send ICP'}
            </button>
          </div>
        </>
      )}

      {status && (
        <div className={`status ${status.type}`}>{status.message}</div>
      )}
    </div>
  )
}

export default App
