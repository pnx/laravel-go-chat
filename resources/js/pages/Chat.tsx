import { Head, router, useForm } from '@inertiajs/react';
import { useEcho, useConnectionStatus } from '@laravel/echo-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';

type User = { id: number; name: string };
type Message = { id: number; user_id: number; body: string; created_at: string; user?: User | null };

function initials(name: string) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}
function time(value: string) {
    return new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function Chat({ messages, user }: { messages: Message[]; user: User }) {
    const form = useForm({ body: '' });
    const bottom = useRef<HTMLDivElement>(null);
    const scroll = useRef<HTMLDivElement>(null);
    const nearBottom = useRef(true);
    const typingSession = useRef(`${Date.now()}-${Math.random()}`);
    const lastTypingSent = useRef(0);
    const typingTimers = useRef(new Map<string, number>());
    const [typing, setTyping] = useState<Record<string, string>>({});
    const connection = useConnectionStatus();
    const { channel } = useEcho('room', 'MessagePosted', () => router.reload({ only: ['messages'] }));
    useEffect(() => {
        channel()?.subscribed(() => router.reload({ only: ['messages'] }));
    }, [channel]);
    useEffect(() => {
        const room = channel();
        const timers = typingTimers.current;
        const remove = (id: string) => {
            window.clearTimeout(timers.get(id));
            timers.delete(id);
            setTyping((current) => {
                const next = { ...current };
                delete next[id];
                return next;
            });
        };
        const onTyping = (event: unknown) => {
            if (!event || typeof event !== 'object') return;
            const data = event as { id?: unknown; name?: unknown; active?: unknown };
            if (
                typeof data.id !== 'string' ||
                data.id.length > 100 ||
                typeof data.name !== 'string' ||
                data.name.length > 120 ||
                typeof data.active !== 'boolean'
            )
                return;
            if (!data.active) return remove(data.id);
            const id = data.id;
            window.clearTimeout(timers.get(id));
            setTyping((current) => ({ ...current, [id]: data.name as string }));
            timers.set(
                id,
                window.setTimeout(() => remove(id), 3500),
            );
        };
        room?.listenForWhisper('typing', onTyping);
        return () => {
            room?.stopListeningForWhisper('typing', onTyping);
            timers.forEach((timer) => window.clearTimeout(timer));
            timers.clear();
        };
    }, [channel]);
    useEffect(() => {
        if (connection !== 'connected') {
            typingTimers.current.forEach((timer) => window.clearTimeout(timer));
            typingTimers.current.clear();
            setTyping({});
        }
    }, [connection]);
    function announceTyping(active: boolean) {
        const now = Date.now();
        if (active && now - lastTypingSent.current < 1200) return;
        if (!active && lastTypingSent.current === 0) return;
        channel()?.whisper('typing', { id: typingSession.current, name: user.name, active });
        lastTypingSent.current = active ? now : 0;
    }
    const typingNames = [...new Set(Object.values(typing))];
    useEffect(() => {
        if (nearBottom.current) bottom.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);
    function submit(event?: FormEvent) {
        event?.preventDefault();
        if (!form.data.body.trim() || form.processing) return;
        announceTyping(false);
        form.post('/messages', {
            preserveScroll: true,
            onSuccess: () => {
                nearBottom.current = true;
                form.reset();
            },
        });
    }
    function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
        }
    }
    return (
        <main className="chat-shell">
            <Head title="The common room" />
            <aside className="sidebar">
                <div className="brand">
                    <span className="brand-mark">✳</span> common room<span className="brand-dot">.</span>
                </div>
                <div className="sidebar-main">
                    <div className="side-label">YOUR SPACE</div>
                    <div className="room-selected">
                        <span>#</span>
                        <div>
                            <strong>the common room</strong>
                            <small>Everyone is welcome</small>
                        </div>
                        <b>↗</b>
                    </div>
                    <div className="sidebar-note">
                        <span>✳</span>
                        <p>
                            Good conversations
                            <br />
                            start with a hello.
                        </p>
                    </div>
                </div>
                <div className="sidebar-user">
                    <div className="avatar avatar-dark">{initials(user.name)}</div>
                    <div className="user-name">
                        <strong>{user.name}</strong>
                        <small>Here with everyone</small>
                    </div>
                    <button title="Sign out" onClick={() => router.post('/logout')}>
                        ↗
                    </button>
                </div>
            </aside>
            <section className="room">
                <header className="room-header">
                    <div className="header-icon">#</div>
                    <div>
                        <div className="header-title">
                            the common room <span>✳</span>
                        </div>
                        <div className="header-subtitle">A shared space for good conversation</div>
                    </div>
                    <div className="live">
                        <span className="status-dot" /> {connection === 'connected' ? 'LIVE' : 'CONNECTING'}
                    </div>
                    <button className="mobile-logout" onClick={() => router.post('/logout')}>
                        Sign out ↗
                    </button>
                </header>
                <div
                    className="message-scroll"
                    ref={scroll}
                    onScroll={() => {
                        const el = scroll.current;
                        if (el) nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
                    }}
                >
                    <div className="conversation">
                        <div className="room-intro">
                            <div className="intro-icon">✳</div>
                            <div className="eyebrow">A PLACE TO CONNECT</div>
                            <h1>
                                Welcome to the
                                <br />
                                <em>common room.</em>
                            </h1>
                            <p>
                                One room, all of us. Say hello, share a thought, or just see where the conversation
                                goes.
                            </p>
                        </div>
                        <div className="divider">
                            <span>THE CONVERSATION</span>
                            <i />
                        </div>
                        {messages.length === 0 && (
                            <div className="empty">It's quiet in here. Start the conversation with a hello 👋</div>
                        )}
                        {messages.map((message) => (
                            <article className="message" key={message.id}>
                                <div
                                    className={
                                        'avatar ' + (message.user_id === user.id ? 'avatar-dark' : 'avatar-peach')
                                    }
                                >
                                    {initials(message.user?.name || '?')}
                                </div>
                                <div className="message-content">
                                    <div className="message-meta">
                                        <strong>{message.user?.name || 'Unknown'}</strong>
                                        {message.user_id === user.id && <span className="you">YOU</span>}
                                        <time dateTime={message.created_at}>{time(message.created_at)}</time>
                                    </div>
                                    <p>{message.body}</p>
                                </div>
                            </article>
                        ))}
                        <div ref={bottom} />
                    </div>
                </div>
                <div className="composer-wrap">
                    <div className="typing-indicator" role="status" aria-live="polite">
                        {typingNames.length > 0 && (
                            <>
                                <span className="typing-dots">•••</span>{' '}
                                {typingNames.length === 1
                                    ? `${typingNames[0]} is typing`
                                    : `${typingNames.slice(0, 2).join(' and ')}${typingNames.length > 2 ? ` and ${typingNames.length - 2} more` : ''} are typing`}
                                …
                            </>
                        )}
                    </div>
                    <form className="composer" onSubmit={submit}>
                        <textarea
                            aria-label="Message"
                            placeholder="Say something to the room..."
                            maxLength={2000}
                            value={form.data.body}
                            onChange={(e) => {
                                const value = e.target.value;
                                form.setData('body', value);
                                announceTyping(Boolean(value.trim()));
                            }}
                            onBlur={() => announceTyping(false)}
                            onKeyDown={keyDown}
                            rows={2}
                        />
                        <div className="composer-bottom">
                            <span>
                                Be kind. Be yourself.{' '}
                                <span className="shortcut"> · Enter to send, Shift + Enter for a new line</span>
                            </span>
                            <button disabled={form.processing || !form.data.body.trim()}>
                                Send message <span>↗</span>
                            </button>
                        </div>
                    </form>
                    {form.errors.body && <p className="error">{form.errors.body}</p>}
                    <div className="composer-foot">
                        <span>EVERYONE CAN SEE MESSAGES IN THIS ROOM</span>
                        <span>{form.data.body.length} / 2000</span>
                    </div>
                </div>
            </section>
        </main>
    );
}
