import { useState, useEffect, useRef, type FormEvent } from "react";
import { api, type User } from "./data";
import { AuthPage, Backdrop } from "./panels";

const tab = "hush-tab-owner";
const signal = "hush-auth-change";
function announce(uid: string) {
  localStorage.setItem(signal, JSON.stringify({ uid, at: Date.now() }));
}
export function Gate({
  children,
}: {
  children: (user: User, signOut: () => void) => React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(!!sessionStorage.getItem(tab));
  const [signup, choose] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const generation = useRef(0);
  function lock(message: string) {
    generation.current++;
    sessionStorage.removeItem(tab);
    setUser(null);
    setChecking(false);
    choose(false);
    wait(false);
    fail(message);
  }
  async function verify(owner: string, publish = false) {
    const ver = ++generation.current;
    try {
      const account = await api("session", undefined, owner);
      if (ver !== generation.current) return;
      if (account?.id !== owner || !account.email || !account.name)
        throw Error();
      sessionStorage.setItem(tab, account.id);
      if (publish) announce(account.id);
      setUser(account);
      fail("");
      setChecking(false);
    } catch {
      if (ver === generation.current)
        lock(
          "We couldn’t verify your session. Check your connection and sign in again.",
        );
    }
  }
  useEffect(() => {
    localStorage.removeItem("hush-user");
    const uid = sessionStorage.getItem(tab);
    if (uid) void verify(uid);
    const expire = () => lock("Your session ended. Please sign in again.");
    const changed = (e: StorageEvent) => {
      if (e.key === signal && e.newValue && sessionStorage.getItem(tab)) {
        if (JSON.parse(e.newValue).uid !== sessionStorage.getItem(tab))
          expire();
      }
    };
    const resume = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("hush-expired", expire);
    window.addEventListener("storage", changed);
    window.addEventListener("pageshow", resume);
    return () => {
      window.removeEventListener("hush-expired", expire);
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
          <p>Checking your session…</p>
        </div>
      </main>
    );
  if (user)
    return children(user, () => {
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
