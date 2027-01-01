import {
  useEffect,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";
import octynLogo from "@/assets/octyn-logo.png";
import { BrainLogo } from "@/components/BrainLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { notify } from "@/lib/notify";

const HERO_WORDS = ["clarity.", "open source.", "all."] as const;

function RotatingWord() {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState<string>(HERO_WORDS[0]);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const current = HERO_WORDS[wordIndex];
    let delay = isDeleting ? 40 : 75;

    if (!isDeleting && text === current) {
      delay = 1800;
    } else if (isDeleting && text === "") {
      delay = 280;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && text === current) {
        setIsDeleting(true);
      } else if (isDeleting && text === "") {
        setIsDeleting(false);
        setWordIndex((i) => (i + 1) % HERO_WORDS.length);
      } else if (isDeleting) {
        setText(current.slice(0, text.length - 1));
      } else {
        setText(current.slice(0, text.length + 1));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [text, isDeleting, wordIndex]);

  return (
    <span className="inline-flex items-baseline whitespace-nowrap" aria-hidden="true">
      <span>{text}</span>
      <span className="animate-terminal-blink ml-0.5 inline-block h-[0.86em] w-[2px] translate-y-[0.08em] bg-orange-400" />
    </span>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const { user, loading, reload } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [fieldError, setFieldError] = useState<"email" | "password" | "auth" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  if (!loading && user && !succeeded) {
    return <Navigate to="/" replace />;
  }

  function updateCapsLock(e: KeyboardEvent<HTMLInputElement>) {
    setCapsLockOn(e.getModifierState("CapsLock"));
  }

  function clearErrors() {
    if (fieldError) setFieldError(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFieldError("email");
      notify.error("Enter a valid email address.");
      return;
    }

    if (!password) {
      setFieldError("password");
      notify.error("Enter your password.");
      return;
    }

    setFieldError(null);
    setSubmitting(true);

    try {
      await login(trimmedEmail, password);
      setSucceeded(true);
      await new Promise((resolve) => setTimeout(resolve, 300));
      await reload();
      notify.success("Signed in");
      navigate("/", { replace: true });
    } catch (err) {
      setSucceeded(false);
      setFieldError("auth");
      notify.error(
        err,
        "Authentication failed. Check your credentials and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const year = new Date().getFullYear();

  return (
    <div
      className={`relative grid min-h-svh w-full bg-black text-white lg:grid-cols-[1.1fr_1fr] ${
        succeeded ? "auth-exit pointer-events-none" : ""
      }`}
    >
      {/* Top viewport hairline spanning both panels */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-orange-500/35 via-white/[0.12] to-transparent"
        aria-hidden="true"
      />

      {/* Left panel — Classic architectural brand surface */}
      <aside className="relative hidden min-h-svh flex-col overflow-hidden border-r border-white/[0.08] bg-black px-12 py-10 lg:flex xl:px-20 xl:py-12 2xl:px-24">
        {/* Hairline architectural drafting grid */}
        <div
          className="login-arch-grid pointer-events-none absolute inset-0"
          aria-hidden="true"
        />

        {/* Restrained warm crimson/orange ambient depth */}
        <div
          className="login-ambient pointer-events-none absolute -top-40 -left-28 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.1)_0%,rgba(249,115,22,0.04)_40%,transparent_72%)] blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-28 -bottom-44 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.065)_0%,rgba(220,38,38,0.02)_42%,transparent_72%)] blur-3xl"
          aria-hidden="true"
        />

        {/* Vertical joinery highlight along the split seam */}
        <div
          className="pointer-events-none absolute top-0 right-0 h-32 w-px bg-gradient-to-b from-orange-500/45 via-white/15 to-transparent"
          aria-hidden="true"
        />

        {/* Top band — aligned datum */}
        <div
          className="login-enter relative z-10 flex h-10 items-center"
          style={{ animationDelay: "0ms" }}
        >
          <BrainLogo size="md" />
        </div>

        {/* Middle band — optically balanced editorial statement */}
        <div
          className="login-enter relative z-10 flex flex-1 items-center pb-6"
          style={{ animationDelay: "70ms" }}
        >
          <div className="max-w-[500px] space-y-7">
            <div className="flex items-center gap-3.5">
              <span
                className="h-px w-8 bg-gradient-to-r from-red-500 to-orange-400"
                aria-hidden="true"
              />
              <span className="font-mono text-[11px] leading-none tracking-[0.2em] text-neutral-400 uppercase">
                Control Plane
              </span>
            </div>

            <h2
              className="text-[clamp(2.2rem,3.3vw,3.1rem)] leading-[1.09] font-medium tracking-[-0.038em] text-white"
              aria-label="Built for bare-metal. Engineered for clarity, open source, and all."
            >
              Built for bare-metal.
              <span className="mt-1 block text-neutral-500">
                Engineered for
                <span className="block min-h-[1.09em]">
                  <RotatingWord />
                </span>
              </span>
            </h2>

            <p className="max-w-[430px] text-[15px] leading-[1.65] text-neutral-400">
              Unified access for bare-metal infrastructure, automated workflows,
              and interactive node operations.
            </p>
          </div>
        </div>

        {/* Bottom band — shared horizontal hairline datum */}
        <div
          className="login-enter relative z-10 flex flex-col gap-3.5 border-t border-white/[0.08] pt-5 lg:min-h-[76px]"
          style={{ animationDelay: "140ms" }}
        >
          <div className="flex items-center justify-between gap-6 text-[12px] leading-none text-neutral-500">
            <span className="truncate tracking-[0.01em]">
              Bare-metal Responsive Automated Interactive Node
            </span>
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-neutral-600">
              © {year}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
            <span className="mr-1 font-mono text-[10px] leading-none tracking-[0.16em] text-neutral-600 uppercase">
              Powered by
            </span>

            <a
              href="https://pages.github.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-7 items-center gap-2 rounded-md border border-white/[0.09] bg-white/[0.025] px-2.5 text-[12px] leading-none font-medium text-neutral-300 transition-all duration-150 hover:border-white/[0.22] hover:bg-white/[0.06] hover:text-white focus-visible:border-white/40 focus-visible:ring-2 focus-visible:ring-white/15 focus-visible:outline-none"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-3.5 shrink-0 text-neutral-400 transition-colors group-hover:text-white"
                aria-hidden="true"
              >
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
              <span>GitHub Pages</span>
              <ArrowUpRight className="size-3 shrink-0 text-neutral-600 transition-all duration-150 group-hover:translate-x-[1px] group-hover:-translate-y-[1px] group-hover:text-neutral-300" />
            </a>

            <a
              href="https://cloud.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-7 items-center gap-2 rounded-md border border-white/[0.09] bg-white/[0.025] px-2.5 text-[12px] leading-none font-medium text-neutral-300 transition-all duration-150 hover:border-sky-400/35 hover:bg-sky-500/[0.07] hover:text-white focus-visible:border-sky-400/50 focus-visible:ring-2 focus-visible:ring-sky-400/20 focus-visible:outline-none"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-3.5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M15.16 8.39h.75l2.14-2.14.11-.9A9.01 9.01 0 0 0 3.31 9.61c.33-.23.75-.17.99.13l4.26-.7a.64.64 0 0 1 .48-.12 5.38 5.38 0 0 1 6.12-.53Z"
                />
                <path
                  fill="#4285F4"
                  d="M20.69 9.61a9.03 9.03 0 0 0-2.72-4.26l-3.01 3.01a5.39 5.39 0 0 1 1.98 4.28v.54a2.69 2.69 0 0 1 0 5.38H11.5l-.54.54v3.23l.54.54h5.44a6.99 6.99 0 0 0 3.75-13.26Z"
                />
                <path
                  fill="#34A853"
                  d="M6.06 22.87H11.5v-4.31H6.06a2.67 2.67 0 0 1-1.11-.24l-.76.23-2.16 2.15-.19.73a6.95 6.95 0 0 0 4.22 1.44Z"
                />
                <path
                  fill="#FBBC05"
                  d="M6.06 8.88a7 7 0 0 0-4.22 12.55l3.12-3.11a2.69 2.69 0 1 1 3.56-3.56l3.11-3.12A6.97 6.97 0 0 0 6.06 8.88Z"
                />
              </svg>
              <span>Google Cloud</span>
              <ArrowUpRight className="size-3 shrink-0 text-neutral-600 transition-all duration-150 group-hover:translate-x-[1px] group-hover:-translate-y-[1px] group-hover:text-sky-300" />
            </a>

            <a
              href="https://github.com/octyn-tech"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-7 items-center gap-2 rounded-md border border-white/[0.09] bg-white/[0.025] px-2.5 text-[12px] leading-none font-medium text-neutral-300 transition-all duration-150 hover:border-violet-400/35 hover:bg-violet-500/[0.07] hover:text-white focus-visible:border-violet-400/50 focus-visible:ring-2 focus-visible:ring-violet-400/20 focus-visible:outline-none"
            >
              <img
                src={octynLogo}
                alt=""
                width={16}
                height={16}
                className="size-4 shrink-0 rounded-[3px] object-cover"
              />
              <span>Octyn Technologies</span>
              <ArrowUpRight className="size-3 shrink-0 text-neutral-600 transition-all duration-150 group-hover:translate-x-[1px] group-hover:-translate-y-[1px] group-hover:text-violet-300" />
            </a>
          </div>
        </div>
      </aside>

      {/* Right panel — Calm, centered authentication surface */}
      <main className="relative flex min-h-svh flex-col bg-black px-6 py-8 sm:px-10 sm:py-10 lg:px-12 xl:px-20 xl:py-12 2xl:px-24">
        {/* Top band — matches left top band height */}
        <div
          className="login-enter flex h-10 items-center justify-center lg:justify-end"
          style={{ animationDelay: "0ms" }}
        >
          <div className="lg:hidden">
            <BrainLogo size="md" />
          </div>
          <span className="hidden items-center gap-2 font-mono text-[11px] leading-none tracking-[0.16em] text-neutral-500 uppercase lg:inline-flex">
            <span
              className="size-1.5 rounded-full bg-orange-500/90 shadow-[0_0_8px_rgba(249,115,22,0.75)]"
              aria-hidden="true"
            />
            Authorized Access
          </span>
        </div>

        {/* Middle band — perfectly centered form with matched optical lift */}
        <div className="flex flex-1 items-center justify-center py-10 lg:pb-16">
          <div className="w-full max-w-[380px]">
            {/* Mobile-only subtitle */}
            <p
              className="login-enter mb-8 text-center font-mono text-[10px] leading-relaxed tracking-[0.14em] text-neutral-500 uppercase lg:hidden"
              style={{ animationDelay: "30ms" }}
            >
              Bare-metal Responsive Automated Interactive Node
            </p>

            {/* Heading */}
            <header
              className="login-enter space-y-2.5"
              style={{ animationDelay: "40ms" }}
            >
              <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.03em] text-white">
                Sign in
              </h1>
              <p className="text-[14px] leading-[1.55] text-neutral-400">
                Enter your credentials to continue to the console.
              </p>
            </header>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="login-enter mt-9 space-y-5"
              style={{ animationDelay: "100ms" }}
            >
              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-[13px] font-medium text-neutral-200"
                >
                  Email address
                </Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="name@company.com"
                  value={email}
                  aria-invalid={fieldError === "email" || fieldError === "auth"}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearErrors();
                  }}
                  autoFocus
                  disabled={submitting}
                  className="h-11 rounded-lg border-white/[0.12] bg-[#080808] px-3.5 text-base text-white transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-neutral-600 hover:border-white/[0.24] focus-visible:border-white/55 focus-visible:bg-[#0b0b0b] focus-visible:ring-[3px] focus-visible:ring-white/[0.08] aria-invalid:border-red-500/50 aria-invalid:focus-visible:border-red-400 aria-invalid:focus-visible:ring-red-500/15 sm:text-[14px] dark:bg-[#080808]"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor="password"
                    className="text-[13px] font-medium text-neutral-200"
                  >
                    Password
                  </Label>
                  {capsLockOn && (
                    <span className="font-mono text-[10px] leading-none tracking-[0.12em] text-orange-400 uppercase">
                      Caps Lock On
                    </span>
                  )}
                </div>

                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    aria-invalid={fieldError === "password" || fieldError === "auth"}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearErrors();
                    }}
                    onKeyUp={updateCapsLock}
                    onKeyDown={updateCapsLock}
                    onBlur={() => setCapsLockOn(false)}
                    disabled={submitting}
                    className="h-11 rounded-lg border-white/[0.12] bg-[#080808] px-3.5 pr-12 text-base text-white transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-neutral-600 hover:border-white/[0.24] focus-visible:border-white/55 focus-visible:bg-[#0b0b0b] focus-visible:ring-[3px] focus-visible:ring-white/[0.08] aria-invalid:border-red-500/50 aria-invalid:focus-visible:border-red-400 aria-invalid:focus-visible:ring-red-500/15 sm:text-[14px] dark:bg-[#080808]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    disabled={submitting}
                    className="absolute top-1 right-1 flex size-9 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:text-white focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:outline-none disabled:pointer-events-none"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={submitting || succeeded}
                  className="group h-11 w-full cursor-pointer rounded-lg bg-white text-[14px] font-medium text-black transition-all duration-150 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black active:scale-[0.99] disabled:opacity-60"
                >
                  {succeeded ? (
                    <>
                      <Check className="size-4" />
                      Signed in
                    </>
                  ) : submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Bottom band — aligned horizontal hairline datum matching left panel */}
        <footer
          className="login-enter flex items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-[12px] leading-none text-neutral-500 lg:min-h-[76px] lg:items-start lg:pt-5"
          style={{ animationDelay: "140ms" }}
        >
          <span className="inline-flex items-center gap-2">
            <Lock className="size-3.5 shrink-0 text-neutral-600" />
            <span>Protected with rotating bearer tokens</span>
          </span>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-neutral-600 lg:hidden">
            © {year}
          </span>
        </footer>
      </main>
    </div>
  );
}
