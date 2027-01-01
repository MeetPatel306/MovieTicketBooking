import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { api } from '../lib/api';
import { safeNext, useAuth } from '../lib/auth';

export default function AuthForm({ mode }) {
  const isSignup = mode === 'signup';
  const { user, save } = useAuth();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (user) return <Navigate to={safeNext(params.get('next'))} replace />;

  const submit = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      const { user: account, token } = await api(`/${mode}`, { method: 'POST', body: form });
      save({ user: account, token });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="page py-12 sm:py-16"><div className="panel mx-auto max-w-md p-6 sm:p-8">
      <title>{isSignup ? 'Create an account | QuickShow' : 'Log in | QuickShow'}</title>
      <h1 className="text-3xl sm:text-4xl">{isSignup ? 'Create an account' : 'Log in'}</h1>
      <p className="mt-3 text-haze">
        {isSignup ? 'Already have one? ' : 'New here? '}
        <Link className="link" to={{ pathname: isSignup ? '/login' : '/signup', search: params.toString() }}>
          {isSignup ? 'Log in' : 'Create an account'}
        </Link>
      </p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        {isSignup && (
          <label className="block">
            Your name
            <input name="name" autoComplete="name" required maxLength={60} className="field" />
          </label>
        )}
        <label className="block">
          Email
          <input name="email" type="email" autoComplete="email" required className="field" />
        </label>
        <div>
          <label htmlFor="password">Password{isSignup && ', at least 8 characters'}</label>
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            required
            minLength={isSignup ? 8 : undefined}
            className="field"
          />
          <label className="mt-2 inline-flex items-center gap-2">
            <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} className="size-5 accent-beam" />
            Show password
          </label>
        </div>
        {error && <p role="alert" className="font-semibold text-stop">{error}</p>}
        <button className="btn w-full" disabled={busy}>
          {busy ? 'One moment…' : isSignup ? 'Create account' : 'Log in'}
        </button>
      </form>
    </div></div>
  );
}
