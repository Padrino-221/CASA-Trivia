'use client';
import { useState } from 'react';

type Props = {
  busy: boolean;
  onAuthenticate: (mode: 'login' | 'register', username: string, password: string) => Promise<boolean>;
};

export default function AuthForm({ busy, onAuthenticate }: Props) {
  const [register, setRegister] = useState(false);

  return (
    <div className="welcome">
      <section>
        <div className="eyebrow">WELCOME TO CASA</div>
        <h1>
          Bible trivia,
          <br />
          <em>together.</em>
        </h1>
        <p className="intro">
          Answer live Bible questions, learn together, and follow the results. A simple space for your next quiz.
        </p>
      </section>
      <section className="card auth">
        <span className="tag">GET STARTED</span>
        <h2>{register ? 'Create an account' : 'Sign in'}</h2>
        <p>{register ? 'Create your player account to get started.' : 'Enter your details to join the quiz.'}</p>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            await onAuthenticate(
              register ? 'register' : 'login',
              String(form.get('username') ?? ''),
              String(form.get('password') ?? ''),
            );
          }}
        >
          <label>
            Username
            <input
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={3}
              maxLength={24}
              pattern="[A-Za-z0-9_]+"
              placeholder="Your username"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              required
              minLength={10}
              maxLength={128}
              placeholder="At least 10 characters"
            />
          </label>
          <button className="primary full" disabled={busy}>
            {busy ? 'One moment…' : register ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="switch">
          {register ? 'Already have an account?' : 'New to CASA?'}{' '}
          <button
            onClick={() => {
              setRegister(!register);
            }}
          >
            {register ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        <small>Usernames use 3–24 letters, numbers, or underscores.</small>
      </section>
    </div>
  );
}
