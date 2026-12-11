"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, MessageSquare, X } from "lucide-react";
import styles from "./GuestbookWidget.module.css";

interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  created_at: string;
}

interface TurnstileWindow extends Window {
  turnstile?: {
    render: (
      el: HTMLElement,
      opts: {
        sitekey: string;
        theme?: "light" | "dark" | "auto";
        callback?: (token: string) => void;
        "expired-callback"?: () => void;
        "error-callback"?: () => void;
      }
    ) => string;
    reset: (widgetId?: string) => void;
    remove: (widgetId?: string) => void;
  };
}

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function GuestbookWidget() {
  const pathname = usePathname();
  const isArchive = pathname === "/archive";

  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot field
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "ok";
    text: string;
  } | null>(null);

  const openedAtRef = useRef<number>(0);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const turnstileTokenRef = useRef<string>("");

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/guestbook", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { entries?: GuestbookEntry[] };
      if (Array.isArray(data.entries)) {
        setEntries(data.entries);
      }
      setLoadedOnce(true);
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, []);

  // Load entries lazily when drawer is opened
  useEffect(() => {
    if (!open) return;
    openedAtRef.current = Date.now();
    if (!loadedOnce) {
      fetchEntries();
    }
  }, [open, loadedOnce, fetchEntries]);

  // Close drawer on Escape key & lock background scroll gently while open
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Lazy-load Cloudflare Turnstile ONLY if NEXT_PUBLIC_TURNSTILE_SITE_KEY is configured
  useEffect(() => {
    if (!open || !TURNSTILE_SITE_KEY) return;
    const container = turnstileContainerRef.current;
    if (!container) return;

    let cancelled = false;
    const win = window as TurnstileWindow;

    const mountWidget = () => {
      if (cancelled || !win.turnstile || !turnstileContainerRef.current) return;
      if (turnstileWidgetIdRef.current) return;
      turnstileWidgetIdRef.current = win.turnstile.render(
        turnstileContainerRef.current,
        {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "auto",
          callback: (token: string) => {
            turnstileTokenRef.current = token;
          },
          "expired-callback": () => {
            turnstileTokenRef.current = "";
          },
          "error-callback": () => {
            turnstileTokenRef.current = "";
          },
        }
      );
    };

    if (win.turnstile) {
      mountWidget();
    } else {
      const scriptId = "cf-turnstile-script";
      let script = document.getElementById(scriptId) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = scriptId;
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", mountWidget, { once: true });
    }

    return () => {
      cancelled = true;
      if (turnstileWidgetIdRef.current && win.turnstile) {
        try {
          win.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore cleanup errors
        }
        turnstileWidgetIdRef.current = null;
      }
      turnstileTokenRef.current = "";
    };
  }, [open]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setFeedback(null);

    const trimmedName = name.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setFeedback({ type: "error", text: "Nama minimal 2 karakter." });
      return;
    }
    if (trimmedMessage.length < 2) {
      setFeedback({ type: "error", text: "Pesan minimal 2 karakter." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          message: trimmedMessage,
          website,
          elapsedMs: Math.max(0, Date.now() - openedAtRef.current),
          turnstileToken: turnstileTokenRef.current,
        }),
      });

      const data = (await res.json()) as {
        entry?: GuestbookEntry;
        error?: string;
      };

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Pesan tidak dapat dikirim.",
        });
        return;
      }

      if (data.entry) {
        setEntries((prev) => [data.entry!, ...prev]);
      }
      setMessage("");
      setFeedback({ type: "ok", text: "Pesan berhasil ditambahkan." });

      const win = window as TurnstileWindow;
      if (turnstileWidgetIdRef.current && win.turnstile) {
        win.turnstile.reset(turnstileWidgetIdRef.current);
        turnstileTokenRef.current = "";
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Koneksi terputus. Coba kirim ulang.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (isArchive) return null;

  return (
    <div className={styles.widgetRoot}>
      {/* Floating Bottom-Right Trigger */}
      <button
        type="button"
        onClick={() => {
          openedAtRef.current = Date.now();
          if (!hasOpened) {
            setHasOpened(true);
            requestAnimationFrame(() => setOpen(true));
          } else {
            setOpen(true);
          }
        }}
        aria-label="Open guestbook"
        aria-expanded={open}
        className={styles.triggerBtn}
      >
        <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className={`font-mono ${styles.triggerLabel}`}>Guestbook</span>
        {entries.length > 0 && (
          <span className={`font-mono ${styles.triggerCount}`}>
            {String(entries.length).padStart(2, "0")}
          </span>
        )}
      </button>

      {/* Lazy-mount Backdrop + Drawer only after first click (zero idle DOM) */}
      {hasOpened && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className={`${styles.backdrop} ${open ? styles.backdropOpen : ""}`}
          />

          {/* Slide-Over Swiss Guestbook Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Guestbook"
        aria-hidden={!open}
        className={`${styles.drawer} ${open ? styles.drawerOpen : ""}`}
      >
        <header className={styles.drawerHeader}>
          <div className={styles.drawerTitleWrap}>
            <h2 className={styles.drawerTitle}>Guestbook.</h2>
            <span className={`font-mono ${styles.drawerSub}`}>
              Public Notes · Moderated
            </span>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close guestbook"
            className={styles.closeBtn}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Public Message Ledger */}
        <div className={styles.feed}>
          {loading && !loadedOnce ? (
            <p className={`font-mono ${styles.emptyState}`}>Loading notes...</p>
          ) : entries.length === 0 ? (
            <p className={styles.emptyState}>
              Belum ada pesan. Jadilah yang pertama menulis catatan.
            </p>
          ) : (
            entries.map((entry) => (
              <article key={entry.id} className={styles.entryItem}>
                <div className={styles.entryHead}>
                  <span className={styles.entryName}>{entry.name}</span>
                  <time
                    dateTime={entry.created_at}
                    className={`font-mono ${styles.entryTime}`}
                  >
                    {formatRelativeTime(entry.created_at)}
                  </time>
                </div>
                <p className={styles.entryMessage}>{entry.message}</p>
              </article>
            ))
          )}
        </div>

        {/* Minimal Swiss Composer */}
        <form onSubmit={handleSubmit} className={styles.composer} noValidate>
          {/* Offscreen Honeypot Trap (never visible to humans) */}
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className={styles.honeypot}
          />

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            maxLength={32}
            required
            aria-label="Your name"
            className={styles.input}
          />

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Leave a note, feedback, or say hello..."
            maxLength={280}
            required
            aria-label="Your message"
            className={styles.textarea}
          />

          {TURNSTILE_SITE_KEY && (
            <div ref={turnstileContainerRef} className={styles.turnstileSlot} />
          )}

          {feedback && (
            <p
              role="status"
              className={`${styles.feedback} ${
                feedback.type === "error"
                  ? styles.feedbackError
                  : styles.feedbackOk
              }`}
            >
              {feedback.text}
            </p>
          )}

          <div className={styles.composerFoot}>
            <span className={`font-mono ${styles.charCount}`}>
              {message.length} / 280
            </span>

            <button
              type="submit"
              disabled={submitting}
              className={styles.submitBtn}
            >
              <span>{submitting ? "Posting..." : "Post Note"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </aside>
        </>
      )}
    </div>
  );
}
