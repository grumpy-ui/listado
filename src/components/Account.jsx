import { useState, useEffect } from "react";
import {
  signInWithGoogle,
  signUpWithEmail,
  signInWithEmail,
  signOutUser,
  onAuthStateChange,
  sendVerificationEmail,
} from "../lib/auth";
import { IconClose, IconMail, SketchUnderline } from "./SketchIcons";
import { useEscapeKey } from "../lib/useEscapeKey";
import "./Account.css";

function AccountSheet({ title, closeLabel, onClose, children }) {
  return (
    <div className="sheet-overlay" onClick={onClose}>
      <section
        className="sheet account-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sheet__header">
          <h2 id="account-title" className="sheet__title">
            {title}
          </h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label={closeLabel}
          >
            <IconClose />
          </button>
        </header>
        <div className="sheet__body">{children}</div>
      </section>
    </div>
  );
}
function Account({ onClose, language }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);

  const translations = {
    en: {
      account: "Account",
      signIn: "Sign In",
      signUp: "Sign Up",
      signOut: "Sign Out",
      email: "Email",
      password: "Password",
      confirmPassword: "Confirm Password",
      orSignInWith: "Or sign in with",
      orSignUpWith: "Or sign up with",
      googleSignIn: "Sign in with Google",
      googleSignUp: "Sign up with Google",
      alreadyHaveAccount: "Already have an account? Sign in",
      dontHaveAccount: "Don't have an account? Sign up",
      welcome: "Welcome",
      signedInAs: "Signed in as",
      close: "Close",
      loading: "Loading...",
      passwordsDontMatch: "Passwords don't match",
      invalidEmail: "Invalid email address",
      weakPassword: "Password should be at least 6 characters",
      emailInUse: "Email already in use",
      userNotFound: "User not found",
      wrongPassword: "Wrong password",
      tooManyRequests: "Too many failed attempts. Try again later",
      emailVerificationRequired: "Email verification required",
      emailVerificationSent:
        "Verification email sent! Please check your inbox.",
      emailNotVerified: "Please verify your email before signing in.",
      resendVerification: "Resend verification email",
      emailVerified: "Email verified successfully!",
      backToSignIn: "Back to Sign In",
    },
    ro: {
      account: "Cont",
      signIn: "Conectare",
      signUp: "Înregistrare",
      signOut: "Deconectare",
      email: "Email",
      password: "Parolă",
      confirmPassword: "Confirmă parola",
      orSignInWith: "Sau conectează-te cu",
      orSignUpWith: "Sau înregistrează-te cu",
      googleSignIn: "Conectare cu Google",
      googleSignUp: "Înregistrare cu Google",
      alreadyHaveAccount: "Ai deja un cont? Conectează-te",
      dontHaveAccount: "Nu ai cont? Înregistrează-te",
      welcome: "Bun venit",
      signedInAs: "Conectat ca",
      close: "Închide",
      loading: "Se încarcă...",
      passwordsDontMatch: "Parolele nu se potrivesc",
      invalidEmail: "Adresă de email invalidă",
      weakPassword: "Parola trebuie să aibă cel puțin 6 caractere",
      emailInUse: "Email-ul este deja folosit",
      userNotFound: "Utilizatorul nu a fost găsit",
      wrongPassword: "Parolă greșită",
      tooManyRequests:
        "Prea multe încercări eșuate. Încearcă din nou mai târziu",
      emailVerificationRequired: "Verificarea email-ului este obligatorie",
      emailVerificationSent:
        "Email-ul de verificare a fost trimis! Verifică-ți inbox-ul.",
      emailNotVerified:
        "Te rugăm să îți verifici email-ul înainte de conectare.",
      resendVerification: "Retrimite email-ul de verificare",
      emailVerified: "Email-ul a fost verificat cu succes!",
      backToSignIn: "Înapoi la Conectare",
    },
    es: {
      account: "Cuenta",
      signIn: "Iniciar sesión",
      signUp: "Registrarse",
      signOut: "Cerrar sesión",
      email: "Email",
      password: "Contraseña",
      confirmPassword: "Confirmar contraseña",
      orSignInWith: "O inicia sesión con",
      orSignUpWith: "O registrarse con",
      googleSignIn: "Iniciar sesión con Google",
      googleSignUp: "Registrarse con Google",
      alreadyHaveAccount: "¿Ya tienes cuenta? Inicia sesión",
      dontHaveAccount: "¿No tienes cuenta? Regístrate",
      welcome: "Bienvenido",
      signedInAs: "Conectado como",
      close: "Cerrar",
      loading: "Cargando...",
      passwordsDontMatch: "Las contraseñas no coinciden",
      invalidEmail: "Dirección de email inválida",
      weakPassword: "La contraseña debe tener al menos 6 caracteres",
      emailInUse: "El email ya está en uso",
      userNotFound: "Usuario no encontrado",
      wrongPassword: "Contraseña incorrecta",
      tooManyRequests: "Demasiados intentos fallidos. Inténtalo más tarde",
      emailVerificationRequired: "Verificación de email requerida",
      emailVerificationSent:
        "¡Email de verificación enviado! Por favor revisa tu bandeja de entrada.",
      emailNotVerified: "Por favor verifica tu email antes de iniciar sesión.",
      resendVerification: "Reenviar email de verificación",
      emailVerified: "¡Email verificado exitosamente!",
      backToSignIn: "Volver a Iniciar Sesión",
    },
  };

  const t = translations[language];
  useEscapeKey(true, onClose);

  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      if (user) {
        // Only consider user logged in if email is verified
        if (user.emailVerified) {
          setUser(user);
          setVerificationSent(false);
        } else {
          // User exists but email not verified - don't log them in
          setUser(null);
          setVerificationSent(false);
          // Sign out the unverified user
          signOutUser();
        }
      } else {
        setUser(null);
        setVerificationSent(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleResendVerification = async () => {
    setLoading(true);
    setError("");

    const { error } = await sendVerificationEmail();

    if (error) {
      setError(getErrorMessage(error));
    } else {
      setVerificationSent(true);
    }

    setLoading(false);
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    setError("");

    console.log("Starting Google authentication...");
    const { user, error } = await signInWithGoogle();

    if (error) {
      console.error("Google auth error:", error);
      setError(getErrorMessage(error));
    } else {
      console.log("Google auth successful:", user);
      onClose();
    }

    setLoading(false);
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Validation
    if (!email || !password) {
      setError(t.invalidEmail);
      setLoading(false);
      return;
    }

    if (isSignUp && password !== confirmPassword) {
      setError(t.passwordsDontMatch);
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError(t.weakPassword);
      setLoading(false);
      return;
    }

    const { user, error } = isSignUp
      ? await signUpWithEmail(email, password)
      : await signInWithEmail(email, password);

    if (error) {
      setError(getErrorMessage(error));
    } else {
      if (isSignUp) {
        setVerificationSent(true);
        setVerificationPending(true);
        setError(t.emailVerificationSent);
        // Clear form after successful signup
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        // Don't close modal - user needs to verify email
      } else {
        // For sign in, user should already be verified due to useEffect logic
        console.log("Email auth successful:", user?.email);
        onClose();
      }
    }

    setLoading(false);
  };

  const handleSignOut = async () => {
    setLoading(true);
    const { error } = await signOutUser();
    if (error) {
      setError(error);
    }
    setLoading(false);
  };

  const getErrorMessage = (error) => {
    if (error.includes("email-already-in-use")) return t.emailInUse;
    if (error.includes("user-not-found")) return t.userNotFound;
    if (error.includes("wrong-password")) return t.wrongPassword;
    if (error.includes("too-many-requests")) return t.tooManyRequests;
    if (error.includes("weak-password")) return t.weakPassword;
    if (error.includes("invalid-email")) return t.invalidEmail;
    return error;
  };

  if (user) {
    return (
      <AccountSheet title={t.account} closeLabel={t.close} onClose={onClose}>
        <div className="account-user">
          {user.photoURL ? (
            <img className="account-avatar" src={user.photoURL} alt="Profile" />
          ) : (
            <div className="account-avatar" aria-hidden="true">
              {user.email ? user.email[0].toUpperCase() : "U"}
            </div>
          )}
          <div className="account-user__details">
            <p className="account-user__welcome">{t.welcome}!</p>
            <p className="pencil">{t.signedInAs}</p>
            <p className="account-user__email">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          className="ink-button account-full"
          onClick={handleSignOut}
          disabled={loading}
        >
          {loading ? t.loading : t.signOut}
        </button>
      </AccountSheet>
    );
  }
  // Show verification pending screen
  if (verificationPending) {
    return (
      <AccountSheet
        title={t.emailVerificationRequired}
        closeLabel={t.close}
        onClose={onClose}
      >
        <div className="account-pending">
          <IconMail size={40} />
          <p className="account-pending__title">{t.emailVerificationSent}</p>
          <p className="pencil">{t.emailNotVerified}</p>
          <button
            type="button"
            className="ink-button ink-button--primary account-full"
            onClick={handleResendVerification}
            disabled={loading || verificationSent}
          >
            {loading
              ? t.loading
              : verificationSent
              ? t.emailVerificationSent
              : t.resendVerification}
          </button>
          <button
            type="button"
            className="ink-link"
            onClick={() => {
              setVerificationPending(false);
              setVerificationSent(false);
              setError("");
            }}
          >
            {t.backToSignIn}
            <SketchUnderline />
          </button>
        </div>
      </AccountSheet>
    );
  }
  return (
    <AccountSheet
      title={isSignUp ? t.signUp : t.signIn}
      closeLabel={t.close}
      onClose={onClose}
    >
      <form className="account-form" onSubmit={handleEmailAuth}>
        <div className="account-field">
          <label htmlFor="email">{t.email}</label>
          <input
            className="ruled-input"
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        <div className="account-field">
          <label htmlFor="password">{t.password}</label>
          <input
            className="ruled-input"
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        {isSignUp && (
          <div className="account-field">
            <label htmlFor="confirmPassword">{t.confirmPassword}</label>
            <input
              className="ruled-input"
              type="password"
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>
        )}
        {error && (
          <div className="notice" role="alert">
            {error}
          </div>
        )}
        <button
          type="submit"
          className="ink-button ink-button--primary account-full"
          disabled={loading}
        >
          {loading ? t.loading : isSignUp ? t.signUp : t.signIn}
        </button>
      </form>
      <div className="account-divider">
        <span className="pencil">
          {isSignUp ? t.orSignUpWith : t.orSignInWith}
        </span>
      </div>
      <button
        type="button"
        className="ink-button account-full"
        onClick={handleGoogleAuth}
        disabled={loading}
      >
        <img
          className="account-google"
          src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
          alt="Google"
        />
        {isSignUp ? t.googleSignUp : t.googleSignIn}
      </button>
      <div className="account-toggle">
        <button
          type="button"
          className="ink-link"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setError("");
            setEmail("");
            setPassword("");
            setConfirmPassword("");
          }}
        >
          {isSignUp ? t.alreadyHaveAccount : t.dontHaveAccount}
          <SketchUnderline />
        </button>
      </div>
    </AccountSheet>
  );
}
export default Account;
