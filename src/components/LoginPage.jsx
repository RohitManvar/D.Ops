import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthProvider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { startDemo } from '@/lib/demo/mode'

const ROLES = [
  { value: 'executor', label: 'I do the work', hint: 'Notes, board, sprints' },
  { value: 'reviewer', label: 'I review it', hint: 'Updates and approvals' },
]

export default function LoginPage() {
  const { user, signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [isSignUp, setIsSignUp] = useState(params.get('mode') === 'signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('executor')
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) return
    const from = location.state?.from
    navigate(from ? `${from.pathname}${from.search || ''}` : '/', { replace: true })
  }, [user, navigate, location])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: failed } = isSignUp ? await signUp(email, password, role) : await signIn(email, password)
    setLoading(false)
    if (failed) return setError(failed.message)
    if (isSignUp) { setSentTo(email); setPassword(''); setIsSignUp(false) }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="px-5 py-5 md:px-8">
        <Link to="/" className="inline-flex items-center gap-2.5 font-heading text-xl font-semibold tracking-tight"><img src="/icon-192.png" alt="" className="h-8 w-8" /> D.Ops</Link>
      </header>

      <main className="mx-auto w-full max-w-sm flex-1 px-5 pb-16 pt-8 md:pt-20">
        <h1 className="text-3xl font-semibold tracking-tight">{isSignUp ? 'Create your account' : 'Sign in'}</h1>

        {sentTo && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200">We sent a link to <strong>{sentTo}</strong>. Open it to confirm your account, then sign in here.</p>}

        <form onSubmit={submit} className="mt-7 space-y-5">
          <label className="block text-sm font-medium">Email
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 h-11 bg-card text-base font-normal md:text-sm" />
          </label>
          <label className="block text-sm font-medium">Password
            <Input type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 h-11 bg-card text-base font-normal md:text-sm" />
            {isSignUp && <span className="mt-1.5 block font-normal text-muted-foreground">At least 6 characters</span>}
          </label>

          {isSignUp && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">How will you use D.Ops?</legend>
              <div className="grid grid-cols-2 gap-2">
                {ROLES.map((r) => (
                  <label key={r.value} className="cursor-pointer rounded-xl border border-input bg-card p-3 text-sm has-checked:border-blue-600 has-checked:ring-1 has-checked:ring-blue-600 has-focus-visible:ring-2">
                    <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} className="sr-only" />
                    <span className="block font-medium">{r.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{r.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {error && <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}

          <Button type="submit" size="xl" variant="brand" className="w-full" disabled={loading}>
            {isSignUp ? (loading ? 'Creating account…' : 'Create account') : (loading ? 'Signing in…' : 'Sign in')}
          </Button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          {isSignUp ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" onClick={() => { setIsSignUp(!isSignUp); setError('') }} className="font-medium text-foreground underline underline-offset-4 hover:no-underline">{isSignUp ? 'Sign in' : 'Create an account'}</button>
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Just looking? <button type="button" onClick={startDemo} className="font-medium text-foreground underline underline-offset-4 hover:no-underline">Try the live demo</button>
        </p>
      </main>
    </div>
  )
}
