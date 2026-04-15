"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabaseClient';

export default function HomePage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'error' | 'success' | ''>('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setStatus('');
    setIsLoading(true);

    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setIsLoading(false);

    if (loginError || !loginData.session) {
      setStatus('error');
      setMessage(loginError?.message ?? 'Login failed.');
      return;
    }

    const userId = loginData.user?.id;
    if (!userId) {
      setStatus('error');
      setMessage('Unable to resolve user account.');
      return;
    }

    router.push('/dashboard');
  };

  return (
    <main className="login-shell">
      <div className="login-card">
        <div className="brand-bar">
          <div>
            <h1>Student portal</h1>
            <p className="portal-subtitle">Fireflink University</p>
          </div>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <div>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter Student email"
              required
            />
          </div>

          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button className="login-button" type="submit" disabled={isLoading}>
            {isLoading ? 'Signing in…' : 'Log In'}
          </button>

          <div className="helper-row">
            <label className="remember-me">
              <input type="checkbox" /> Remember me
            </label>
          </div>

          {message ? (
            <div className={`message-box ${status === 'error' ? 'error-text' : 'success-text'}`}>
              {message}
            </div>
          ) : null}
        </form>
      </div>
    </main>
  );
}
