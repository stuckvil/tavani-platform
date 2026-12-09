import { useState } from 'react'
import { joinEarlyAccess } from './earlyAccess'

export default function EarlyAccessForm() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setLoading(true)
    setMessage('')
    setMessageType('')

    try {
      const result = await joinEarlyAccess({
        full_name: fullName.trim(),
        email: email.trim(),
        marketing_consent: marketingConsent,
      })

      setMessage(result.message)
      setMessageType('success')
      setFullName('')
      setEmail('')
      setMarketingConsent(false)
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      )
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="early-access-form" onSubmit={handleSubmit}>
      <label htmlFor="early-access-name">Full name</label>
      <input
        id="early-access-name"
        type="text"
        value={fullName}
        onChange={(event) => setFullName(event.target.value)}
        placeholder="Enter your full name"
        minLength={2}
        maxLength={100}
        autoComplete="name"
        required
      />

      <label htmlFor="early-access-email">Email address</label>
      <input
        id="early-access-email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Enter your email address"
        autoComplete="email"
        required
      />

      <label className="early-access-consent">
        <input
          type="checkbox"
          checked={marketingConsent}
          onChange={(event) => setMarketingConsent(event.target.checked)}
        />
        <span>
          I agree to receive occasional TAVANI product news and promotional
          emails.
        </span>
      </label>

      <button
        type="submit"
        className="primary-button"
        disabled={loading}
      >
        {loading ? 'Joining...' : 'Join the Early-Access List'}
      </button>

      {message && (
        <p
          className={`early-access-message ${messageType}`}
          role={messageType === 'error' ? 'alert' : 'status'}
        >
          {message}
        </p>
      )}
    </form>
  )
}
