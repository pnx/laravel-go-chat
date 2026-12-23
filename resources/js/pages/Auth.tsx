import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
    const registering = mode === 'register';
    const form = useForm({ name: '', email: '', password: '' });
    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(registering ? '/register' : '/login', { onFinish: () => form.reset('password') });
    }
    return (
        <main className="auth-page">
            <Head title={registering ? 'Join the room' : 'Welcome back'} />
            <div className="auth-wrap">
                <Link href="/login" className="brand">
                    <span className="brand-mark">✳</span> common room<span className="brand-dot">.</span>
                </Link>
                <div className="auth-card">
                    <div className="eyebrow">
                        <span className="status-dot" /> A LITTLE SPACE FOR EVERYONE
                    </div>
                    <h1>{registering ? 'Come on in.' : 'Good to see you.'}</h1>
                    <p className="intro">
                        {registering
                            ? 'Make yourself at home. The conversation is waiting.'
                            : 'Sign in and pick up the conversation.'}
                    </p>
                    <form onSubmit={submit} className="auth-form">
                        {registering && (
                            <label>
                                Your name
                                <input
                                    autoComplete="name"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    placeholder="How should we call you?"
                                />
                                {form.errors.name && <span className="error">{form.errors.name}</span>}
                            </label>
                        )}
                        <label>
                            Email address
                            <input
                                type="email"
                                autoComplete="email"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                placeholder="you@example.com"
                            />
                            {form.errors.email && <span className="error">{form.errors.email}</span>}
                        </label>
                        <label>
                            Password
                            <input
                                type="password"
                                autoComplete={registering ? 'new-password' : 'current-password'}
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                placeholder={registering ? 'At least 8 characters' : 'Your password'}
                            />
                            {form.errors.password && <span className="error">{form.errors.password}</span>}
                        </label>
                        <button className="primary-button" disabled={form.processing}>
                            {registering ? 'Create account' : 'Sign in'} <span>↗</span>
                        </button>
                    </form>
                    <p className="auth-switch">
                        {registering ? 'Already part of the room?' : 'New around here?'}{' '}
                        <Link href={registering ? '/login' : '/register'}>
                            {registering ? 'Sign in' : 'Create an account'} →
                        </Link>
                    </p>
                </div>
                <p className="auth-footer">
                    ONE ROOM. MANY VOICES. <span>✳</span> MAKE YOURSELF HEARD.
                </p>
            </div>
        </main>
    );
}
