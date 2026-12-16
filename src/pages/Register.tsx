import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Presentation,
  School,
  type LucideIcon,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authErrorCode, authErrorMessage, isAuthCancellation } from '@/lib/authErrors';
import { AuthDivider, GoogleButton } from '@/components/auth/AuthControls';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { UserRole } from '@/types';
import { cn } from '@/lib/utils';

import { t } from '@/i18n';
/**
 * Rôles enregistrés sous leurs valeurs techniques. L'ancien formulaire
 * enregistrait « enseignant », « etudiant »… que le reste du site ne
 * reconnaissait pas.
 */
const PROFILES: { value: UserRole; label: string; description: string; icon: LucideIcon }[] = [
  { value: 'teacher', get label() { return t('Enseignant·e'); }, get description() { return t('Je partage mes cours, exercices et sujets.'); }, icon: Presentation },
  { value: 'student', get label() { return t('Étudiant·e'); }, get description() { return t('Université ou école supérieure.'); }, icon: GraduationCap },
  { value: 'pupil', get label() { return t('Élève'); }, get description() { return t('Collège ou lycée.'); }, icon: School },
];

const LEVELS: Record<'student' | 'pupil', { value: string; label: string }[]> = {
  student: [
    { value: 'licence', get label() { return t('Licence'); } },
    { value: 'master', get label() { return t('Master'); } },
    { value: 'doctorat', get label() { return t('Doctorat'); } },
  ],
  pupil: [
    { value: 'college', get label() { return t('Collège'); } },
    { value: 'lycee', get label() { return t('Lycée'); } },
  ],
};

const GENDERS = [
  { value: 'male', get label() { return t('Homme'); } },
  { value: 'female', get label() { return t('Femme'); } },
];

/** Une question par écran : profil, puis identité, puis genre et mot de passe. */
const STEPS = [
  { name: 'Profil', get title() { return t('Vous êtes…'); }, get description() { return t('Pour vous proposer les documents qui vous correspondent.'); } },
  {
    name: 'Identité',
    get title() { return t('Comment vous appelez-vous ?'); },
    get description() { return t('Votre nom figurera sur les documents que vous publierez.'); },
  },
  { name: 'Sécurité', get title() { return t('Dernière étape'); }, get description() { return t('Encore deux informations et votre compte est prêt.'); } },
];

const LAST_STEP = STEPS.length - 1;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  role: UserRole | '';
  studyLevel: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  password: string;
  confirmPassword: string;
}

type Errors = Partial<Record<keyof FormState, string>>;


export default function Register() {
  const { register, loginWithGoogle, completeGoogleProfile, cancelProfile, profileRequired, firebaseUser } = useAuthStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isGoogleAuth, setIsGoogleAuth] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [form, setForm] = useState<FormState>({
    role: '',
    studyLevel: '',
    firstName: '',
    lastName: '',
    email: '',
    gender: '',
    password: '',
    confirmPassword: '',
  });

  // Compte Google relié (depuis la connexion ou une visite précédente), ou
  // inscription interrompue : on reprend là où il en était, sans mot de passe.
  useEffect(() => {
    if (!profileRequired || !firebaseUser) return;
    setIsGoogleAuth(true);
    const [first = '', ...rest] = (firebaseUser.displayName ?? '').split(' ');
    setForm((current) => ({
      ...current,
      firstName: current.firstName || first,
      lastName: current.lastName || rest.join(' '),
      email: firebaseUser.email ?? current.email,
    }));
  }, [profileRequired, firebaseUser]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    // Changer de profil change la liste des niveaux : l'ancien choix ne vaut plus.
    setForm((current) => ({ ...current, [key]: value, ...(key === 'role' ? { studyLevel: '' } : {}) }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const levels = form.role === 'student' || form.role === 'pupil' ? LEVELS[form.role] : null;

  const validate = (index: number) => {
    const next: Errors = {};
    if (index === 0) {
      if (!form.role) next.role = t('Choisissez votre profil');
      if (levels && !form.studyLevel) next.studyLevel = t('Sélectionnez votre niveau');
    }
    if (index === 1) {
      if (!form.firstName.trim()) next.firstName = t('Indiquez votre prénom');
      if (!form.lastName.trim()) next.lastName = t('Indiquez votre nom');
      if (!form.email.trim()) next.email = t('Indiquez votre adresse email');
      else if (!EMAIL.test(form.email)) next.email = t('Cette adresse email ne semble pas valide');
    }
    if (index === 2) {
      if (!form.gender) next.gender = t('Sélectionnez une option');
      if (!isGoogleAuth) {
        if (form.password.length < 6) next.password = t('Au moins 6 caractères');
        if (form.password !== form.confirmPassword) next.confirmPassword = t('Les deux mots de passe ne correspondent pas');
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const createAccount = async () => {
    setLoading(true);
    // Jamais de champ indéfini : Firestore refuse `undefined`.
    const profile = {
      role: form.role as UserRole,
      studyLevel: form.studyLevel,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender,
      dateOfBirth: '',
    };
    try {
      if (isGoogleAuth) {
        await completeGoogleProfile(profile);
        toast.success(t('Profil complété. Bienvenue !'));
      } else {
        await register(form.email.trim(), form.password, profile);
        toast.success(t('Compte créé. Confirmez votre adresse email pour publier.'));
        navigate('/verifier-email');
        return;
      }
      navigate('/');
    } catch (error) {
      if (authErrorCode(error) === 'auth/email-already-in-use' || authErrorCode(error) === 'auth/invalid-email') {
        // L'erreur porte sur l'email : on revient à son étape, le champ en rouge.
        setStep(1);
        setErrors({ email: authErrorMessage(error, '') });
      } else {
        toast.error(authErrorMessage(error, 'La création du compte a échoué. Réessayez.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validate(step)) return;
    if (step < LAST_STEP) setStep(step + 1);
    else createAccount();
  };

  const goBack = () => {
    setErrors({});
    setStep((current) => Math.max(0, current - 1));
  };

  const useAnotherAccount = async () => {
    await cancelProfile();
    setIsGoogleAuth(false);
    setStep(0);
    setErrors({});
    setForm((current) => ({ ...current, firstName: '', lastName: '', email: '' }));
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const result = await loginWithGoogle();
      if (result.isNewUser) {
        // Compte Google relié : nom et email sont repris, le reste se complète
        setIsGoogleAuth(true);
        const [first = '', ...rest] = (result.user.displayName ?? '').split(' ');
        setForm((current) => ({
          ...current,
          firstName: first || current.firstName,
          lastName: rest.join(' ') || current.lastName,
          email: result.user.email ?? current.email,
        }));
        toast.success(t('Compte Google relié. Complétez votre profil.'));
      } else {
        toast.success(t('Connexion réussie'));
        navigate('/');
      }
    } catch (error) {
      // Fenêtre Google fermée par l'utilisateur : ce n'est pas une erreur.
      if (!isAuthCancellation(error)) toast.error(authErrorMessage(error, 'Inscription avec Google impossible. Réessayez.'));
    } finally {
      setLoading(false);
    }
  };

  const current = STEPS[step];
  const lastDescription =
    isGoogleAuth && step === LAST_STEP ? t('Une dernière information et votre compte est prêt.') : current.description;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] justify-center px-4 py-10 md:items-center md:py-14">
      <div className="w-full max-w-md">
        <Progress step={step} />

        {/* Chaque étape entre en fondu : on sent le passage sans être distrait */}
        <div key={step} className="animate-page-in">
          <h1 className="mt-7 text-[1.75rem] leading-tight md:text-[2rem]">{current.title}</h1>
          <p className="mt-2 text-base text-muted-foreground">{lastDescription}</p>

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            {step === 0 && (
              <>
                <div role="radiogroup" aria-label={t('Votre profil')} className="space-y-2.5">
                  {PROFILES.map(({ value, label, description, icon: Icon }) => {
                    const active = form.role === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => set('role', value)}
                        className={cn(
                          'flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-[border-color,background-color,box-shadow] duration-200',
                          active
                            ? 'border-primary bg-accent shadow-warm'
                            : errors.role
                              ? 'border-destructive'
                              : 'border-input hover:border-foreground/25 hover:bg-muted/60',
                        )}
                      >
                        <span
                          className={cn(
                            'grid h-11 w-11 shrink-0 place-items-center rounded-lg transition-colors duration-200',
                            active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                          )}
                        >
                          <Icon className="h-5 w-5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-foreground">{label}</span>
                          <span className="block text-sm text-muted-foreground">{description}</span>
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            'grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200',
                            active ? 'border-primary bg-primary text-primary-foreground' : 'border-input',
                          )}
                        >
                          {active && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                  <FieldError message={errors.role} />
                </div>

                {levels && (
                  <fieldset className="animate-page-in">
                    <legend className="mb-2 text-sm font-medium">
                      {form.role === 'student' ? t('Niveau d\'études') : t('Niveau scolaire')}
                    </legend>
                    <Segmented
                      label={t('Niveau')}
                      options={levels}
                      value={form.studyLevel}
                      onChange={(value) => set('studyLevel', value)}
                      invalid={Boolean(errors.studyLevel)}
                    />
                    <FieldError message={errors.studyLevel} />
                  </fieldset>
                )}
              </>
            )}

            {step === 1 && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="firstName" label={t('Prénom')} error={errors.firstName}>
                    <Input
                      id="firstName"
                      autoFocus
                      autoComplete="given-name"
                      value={form.firstName}
                      onChange={(event) => set('firstName', event.target.value)}
                      aria-invalid={Boolean(errors.firstName)}
                      className={cn('h-11', errors.firstName && 'border-destructive')}
                    />
                  </Field>
                  <Field id="lastName" label={t('Nom')} error={errors.lastName}>
                    <Input
                      id="lastName"
                      autoComplete="family-name"
                      value={form.lastName}
                      onChange={(event) => set('lastName', event.target.value)}
                      aria-invalid={Boolean(errors.lastName)}
                      className={cn('h-11', errors.lastName && 'border-destructive')}
                    />
                  </Field>
                </div>

                <Field
                  id="email"
                  label={t('Adresse email')}
                  hint={isGoogleAuth ? t('Reprise de votre compte Google.') : undefined}
                  error={errors.email}
                >
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    disabled={isGoogleAuth}
                    value={form.email}
                    onChange={(event) => set('email', event.target.value)}
                    placeholder={t('vous@exemple.com')}
                    aria-invalid={Boolean(errors.email)}
                    className={cn('h-11', errors.email && 'border-destructive')}
                  />
                </Field>
                {errors.email === t('Un compte existe déjà avec cette adresse email.') && (
                  <p className="-mt-2 text-sm text-muted-foreground">
                    {t('C’est le vôtre ?')}{' '}
                    <Link to="/login" className="font-semibold text-primary hover:underline">
                      {t('Connectez-vous')}
                    </Link>{' '}
                    {t('ou choisissez une autre adresse.')}
                  </p>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">{t('Genre')}</legend>
                  <Segmented
                    label={t('Genre')}
                    options={GENDERS}
                    value={form.gender}
                    onChange={(value) => set('gender', value)}
                    invalid={Boolean(errors.gender)}
                  />
                  <FieldError message={errors.gender} />
                </fieldset>

                {!isGoogleAuth && (
                  <>
                    <Field id="password" label={t('Mot de passe')} hint={t('6 caractères minimum')} error={errors.password}>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={form.password}
                          onChange={(event) => set('password', event.target.value)}
                          aria-invalid={Boolean(errors.password)}
                          className={cn('h-11 pr-11', errors.password && 'border-destructive')}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((visible) => !visible)}
                          aria-label={showPassword ? t('Masquer le mot de passe') : t('Afficher le mot de passe')}
                          className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                        </button>
                      </div>
                    </Field>

                    <Field id="confirmPassword" label={t('Confirmer le mot de passe')} error={errors.confirmPassword}>
                      <Input
                        id="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={form.confirmPassword}
                        onChange={(event) => set('confirmPassword', event.target.value)}
                        aria-invalid={Boolean(errors.confirmPassword)}
                        className={cn('h-11', errors.confirmPassword && 'border-destructive')}
                      />
                    </Field>
                  </>
                )}
              </>
            )}

            <div className="flex items-center gap-3 pt-2">
              {step > 0 && (
                <Button type="button" variant="ghost" onClick={goBack} className="h-11 rounded-full px-4">
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                  {t('Retour')}
                </Button>
              )}
              <Button type="submit" disabled={loading} className="h-11 flex-1 rounded-full text-base">
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {step < LAST_STEP ? t('Continuer') : isGoogleAuth ? t('Terminer') : t('Créer mon compte')}
              </Button>
            </div>
          </form>

          {step === 0 && !isGoogleAuth && (
            <>
              <AuthDivider label="ou" />
              <GoogleButton onClick={handleGoogle} disabled={loading} label={t('S\'inscrire avec Google')} />
            </>
          )}
        </div>

        <p className="mt-10 border-t border-border pt-6 text-center text-sm text-muted-foreground">
          {isGoogleAuth ? (
            <>
              {t('Ce n’est pas le bon compte Google ?')}{' '}
              <button type="button" onClick={useAnotherAccount} className="font-semibold text-primary hover:underline">
                {t('Utiliser un autre compte')}
              </button>
            </>
          ) : (
            <>
              {t('Déjà un compte ?')}{' '}
              <Link to="/login" className="font-semibold text-primary hover:underline">
                {t('Se connecter')}
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/** Progression : trois segments qui se remplissent, et le nom de l'étape en cours. */
const Progress = ({ step }: { step: number }) => (
  <div>
    <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
      <span>
        {t('Étape {{value}} sur {{length}}', { value: step + 1, length: STEPS.length })}
      </span>
      <span>{t(STEPS[step].name)}</span>
    </div>
    <div
      className="mt-2 grid grid-cols-3 gap-1.5"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={STEPS.length}
      aria-valuenow={step + 1}
      aria-label={t('Progression de l\'inscription')}
    >
      {STEPS.map(({ name }, index) => (
        <span
          key={name}
          className={cn('h-1.5 rounded-full transition-colors duration-500', index <= step ? 'bg-primary' : 'bg-border')}
        />
      ))}
    </div>
  </div>
);

const Field = ({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) => (
  <div className="space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    <FieldError message={error} />
  </div>
);

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1.5 text-xs font-medium text-destructive">{message}</p> : null;

/** Choix exclusif en ligne : plus direct qu'un menu déroulant pour deux ou trois options. */
const Segmented = ({
  label,
  options,
  value,
  onChange,
  invalid,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) => (
  <div
    role="radiogroup"
    aria-label={label}
    className={cn('grid gap-1 rounded-lg border bg-surface p-1', invalid ? 'border-destructive' : 'border-input')}
    style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
  >
    {options.map((option) => {
      const active = value === option.value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => onChange(option.value)}
          className={cn(
            'h-9 rounded-md text-sm font-medium transition-colors duration-200',
            active ? 'bg-background text-foreground shadow-warm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);
