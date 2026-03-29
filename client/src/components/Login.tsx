import { useState, FormEvent } from 'react'
import './Login.css'

interface Props {
  onLogin: (name: string) => void
}

export default function Login({ onLogin }: Props) {
  const [name, setName] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length >= 2) onLogin(trimmed)
  }

  return (
    <div className="login-bg">
      <div className="login-card">
        <div className="login-logo">🏢</div>
        <h1 className="login-title">The Virtual Office</h1>
        <p className="login-subtitle">
          Loop binnen, pak een bureau en praat met je collega's
        </p>
        <form onSubmit={handleSubmit} className="login-form">
          <input
            className="login-input"
            type="text"
            placeholder="Jouw naam..."
            value={name}
            onChange={e => setName(e.target.value)}
            autoFocus
            maxLength={30}
          />
          <button
            className="login-btn"
            type="submit"
            disabled={name.trim().length < 2}
          >
            Kantoor binnenlopen →
          </button>
        </form>
        <p className="login-hint">
          Je webcam en microfoon worden gevraagd na het inloggen
        </p>
      </div>
    </div>
  )
}
