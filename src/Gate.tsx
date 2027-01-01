import { useState, useEffect, useRef, type FormEvent } from "react";
import { api, type User } from "./data";
import { AuthPage, Backdrop } from "./panels";

const tab = "hush-tab-owner";
const remembered = "hush-remembered-owner";
const signal = "hush-auth-change";
const savedOwner = () => sessionStorage.getItem(tab) || localStorage.getItem(remembered);
function announce(uid: string) {
  localStorage.setItem(signal, JSON.stringify({ uid, at: Date.now() }));
}

export function Gate({
  children,
}: {
  children: (user: User, signOut: () => void) => React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() => !!savedOwner());
  const [retry, setRetry] = useState(false);
  const [signup, choose] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const generation = useRef(0);

  function lock(message: string) {
    generation.current++;
    sessionStorage.removeItem(tab);
    setUser(null);
    setChecking(false);
    setRetry(false);
    choose(false);
    wait(false);
    fail(message);
  }
  function expire(owner: string | null) {
    if (owner && localStorage.getItem(remembered) === owner)
      localStorage.removeItem(remembered);
    lock("Your session ended. Please sign in again.");
  }
  async function verify(owner: string, fresh = false) {
    const ver = ++generation.current;
    setChecking(true);
    setRetry(false);
    try {
      // A saved ID only identifies the expected account. The server must
      // validate the HttpOnly cookie before the journal can mount.
      const account = await api("session", undefined, owner);
      if (ver !== generation.current) return;
      if (account?.id !== owner || !account.email || !account.name)
        return expire(owner);
      sessionStorage.setItem(tab, owner);
      setUser(account);
      fail("");
      setChecking(false);
    } catch (err) {
      if (ver !== generation.current) return;
      if ((err as { status?: number }).status === 401) {
        if (fresh) {
          if (localStorage.getItem(remembered) === owner)
            localStorage.removeItem(remembered);
          lock("Hush couldn’t start your session. Allow cookies and try again.");
        } else expire(owner);
      } else {
        // Keep the owner hint through offline starts and server wake-ups.
        setRetry(true);
      }
    }
  }
  useEffect(() => {
    localStorage.removeItem("hush-user");
    const uid = savedOwner();
    if (uid) void verify(uid);
    const ended = () => expire(sessionStorage.getItem(tab));
    const changed = (e: StorageEvent) => {
      if (e.key !== signal || !e.newValue) return;
      const next = JSON.parse(e.newValue).uid;
      const current = sessionStorage.getItem(tab);
      if (!next || (current && next !== current))
        lock(next ? "A different account signed in. Reload to continue." : "");
    };
    const resume = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("hush-expired", ended);
    window.addEventListener("storage", changed);
    window.addEventListener("pageshow", resume);
    return () => {
      generation.current++;
      window.removeEventListener("hush-expired", ended);
      window.removeEventListener("storage", changed);
      window.removeEventListener("pageshow", resume);
    };
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    fail("");
    try {
      const account = await api(signup ? "signup" : "login", data);
      if (!account?.id) throw Error("The account service is unavailable.");
      sessionStorage.setItem(tab, account.id);
      if (data.remember === "yes") localStorage.setItem(remembered, account.id);
      else localStorage.removeItem(remembered);
      announce(account.id);
      await verify(account.id, true);
    } catch (err) {
      fail(
        err instanceof TypeError || err instanceof DOMException
          ? "Unable to reach Hush. Please try again."
          : (err as Error).message,
      );
    } finally {
      wait(false);
    }
  }
  if (checking)
    return (
      <main className="authpage lockscreen">
        <Backdrop />
        <div role="status">
          <h1>hush.</h1>
          {retry ? (
            <>
              <p>We couldn’t reach your journal. Check your connection.</p>
              <button className="solid" onClick={() => location.reload()}>Try again</button>
              <button onClick={() => lock("")}>Use another account</button>
            </>
          ) : <p>Checking your session…</p>}
        </div>
      </main>
    );
  if (user)
    return children(user, () => {
      localStorage.removeItem(remembered);
      announce("");
      lock("");
    });
  return (
    <AuthPage
      key={String(signup)}
      signup={signup}
      change={() => {
        choose(!signup);
        fail("");
      }}
      submit={submit}
      busy={busy}
      error={error}
    />
  );
}
