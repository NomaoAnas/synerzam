import { ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, Eye, EyeOff, GraduationCap, Loader2, Presentation, School, type LucideIcon } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { AuthDivider, GoogleButton } from '@/components/auth/AuthControls';
import { BirthDateSelect } from '@/components/BirthDateSelect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { UserRole } from '@/types';
import { cn } from '@/lib/utils';

/**
 * Rôles enregistrés sous leurs valeurs techniques. Le formulaire précédent
 * enregistrait « enseignant », « etudiant »… que le reste du site ne
 * reconnaissait pas : un enseignant s'affichait « Élève » dans ses paramètres.
 */
const ROLES: { value: UserRole; label: string; icon: LucideIcon }[] = [
  { value: 'teacher', label: 'Enseignant·e', icon: Presentation },
  { value: 'student', label: 'Étudiant·e', icon: GraduationCap },
  { value: 'pupil', label: 'Élève', icon: School },
];

const LEVELS: Record<'student' | 'pupil', { value: string; label: string }[]> = {
  student: [
    { value: 'licence', label: 'Licence' },
    { value: 'master', label: 'Master' },
    { value: 'doctorat', label: 'Doctorat' },
  ],
  pupil: [
    { value: 'college', label: 'Collège' },
    { value: 'lycee', label: 'Lycée' },
  ],
};

const GENDERS = [
  { value: 'male', label: 'Homme' },
  { value: 'female', label: 'Femme' },
];

const STEPS = ['Identité', 'Études et accès'];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  role: UserRole | '';
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  studyLevel: string;
  password: string;
  confirmPassword: string;
}

type Errors = Partial<Record<keyof FormState, string>>;

const messageOf = (error: unknown, fallback: string) => (error instanceof Error && error.message) || fallback;
const codeOf = (error: unknown) => (error as { code?: string })?.code;

export default function Register() {
  const { register, loginWithGoogle, completeGoogleProfile } = useAuthStore();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isGoogleAuth, setIsGoogleAuth] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [form, setForm] = useState<FormState>({
    role: '',
    firstName: '',
    lastName: '',
    email: '',
    gender: '',
    dateOfBirth: '',
    studyLevel: '',
    password: '',
    confirmPassword: '',
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    // Changer de rôle change la liste des niveaux : l'ancien choix ne vaut plus.
    setForm((current) => ({ ...current, [key]: value, ...(key === 'role' ? { studyLevel: '' } : {}) }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const levels = form.role === 'student' || form.role === 'pupil' ? LEVELS[form.role] : null;

  const validateIdentity = () => {
    const next: Errors = {};
    if (!form.role) next.role = 'Choisissez votre profil';
    if (!form.firstName.trim()) next.firstName = 'Indiquez votre prénom';
    if (!form.lastName.trim()) next.lastName = 'Indiquez votre nom';
    if (!form.gender) next.gender = 'Sélectionnez une option';
    if (!form.email.trim()) next.email = 'Indiquez votre adresse email';
    else if (!EMAIL.test(form.email)) next.email = 'Cette adresse email ne semble pas valide';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateAccess = () => {
    const next: Errors = {};
    if (!form.dateOfBirth) next.dateOfBirth = 'Indiquez votre date de naissance';
    if (levels && !form.studyLevel) next.studyLevel = 'Sélectionnez votre niveau';
    if (!isGoogleAuth) {
      if (form.password.length < 6) next.password = 'Au moins 6 caractères';
      if (form.password !== form.confirmPassword) next.confirmPassword = 'Les deux mots de passe ne correspondent pas';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateAccess()) return;

    setLoading(true);
    const profile = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender,
      dateOfBirth: form.dateOfBirth,
      studyLevel: form.studyLevel,
      role: form.role as UserRole,
    };
    try {
      if (isGoogleAuth) {
        await completeGoogleProfile(profile);
        toast.success('Profil complété. Bienvenue !');
      } else {
        await register(form.email, form.password, profile);
        toast.success('Compte créé. Bienvenue !');
      }
      navigate('/');
    } catch (error) {
      toast.error(messageOf(error, 'La création du compte a échoué'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const result = await loginWithGoogle();
      if (result.isNewUser) {
        // Compte Google relié : on garde ce que Google connaît et on complète le reste
        setIsGoogleAuth(true);
        const [first = '', ...rest] = (result.user.displayName ?? '').split(' ');
        setForm((current) => ({
          ...current,
          firstName: first || current.firstName,
          lastName: rest.join(' ') || current.lastName,
          email: result.user.email ?? current.email,
        }));
        toast.success('Compte Google relié. Complétez votre profil.');
        setStep(1);
      } else {
        toast.success('Connexion réussie');
        navigate('/');
      }
    } catch (error) {
      const code = codeOf(error);
      if (code === 'auth/popup-closed-by-user') toast.error('Inscription annulée');
      else if (code === 'auth/popup-blocked') toast.error('Fenêtre bloquée : autorisez les pop-ups pour ce site');
      else toast.error(messageOf(error, 'Inscription avec Google impossible'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={isGoogleAuth ? 'Finalisez votre profil' : 'Créer un compte'}
      description={
        isGoogleAuth
          ? 'Encore quelques informations et vous pourrez publier.'
          : 'Gratuit. Publiez vos documents et retrouvez ceux des autres.'
      }
      footer={
        <>
          Déjà un compte ?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <Stepper step={step} />

      {step === 1 && (
        <div className="space-y-5">
          {!isGoogleAuth && (
            <>
              <GoogleButton onClick={handleGoogle} disabled={loading} label="S'inscrire avec Google" />
              <AuthDivider label="ou avec votre email" />
            </>
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Vous êtes</legend>
            <div role="radiogroup" aria-label="Votre profil" className="grid grid-cols-3 gap-2">
              {ROLES.map(({ value, label, icon: Icon }) => {
                const active = form.role === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => set('role', value)}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-xl border px-2 py-3.5 text-sm font-medium transition-[border-color,background-color,box-shadow]',
                      active
                        ? 'border-primary bg-accent text-accent-foreground shadow-warm'
                        : errors.role
                          ? 'border-destructive'
                          : 'border-input hover:border-foreground/25 hover:bg-muted',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                    {label}
                  </button>
                );
              })}
            </div>
            <FieldError message={errors.role} />
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="firstName" label="Prénom" error={errors.firstName}>
              <Input
                id="firstName"
                autoComplete="given-name"
                value={form.firstName}
                onChange={(event) => set('firstName', event.target.value)}
                aria-invalid={Boolean(errors.firstName)}
                className={cn('h-11', errors.firstName && 'border-destructive')}
              />
            </Field>
            <Field id="lastName" label="Nom" error={errors.lastName}>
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

          <Field id="email" label="Adresse email" error={errors.email}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              disabled={isGoogleAuth}
              value={form.email}
              onChange={(event) => set('email', event.target.value)}
              placeholder="vous@exemple.com"
              aria-invalid={Boolean(errors.email)}
              className={cn('h-11', errors.email && 'border-destructive')}
            />
          </Field>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Genre</legend>
            <Segmented
              label="Genre"
              options={GENDERS}
              value={form.gender}
              onChange={(value) => set('gender', value)}
              invalid={Boolean(errors.gender)}
            />
            <FieldError message={errors.gender} />
          </fieldset>

          <Button type="button" onClick={() => validateIdentity() && setStep(2)} className="h-11 w-full rounded-full text-base">
            Continuer
          </Button>
        </div>
      )}

      {step === 2 && (
        <form onSubmit={handleRegister} className="space-y-5" noValidate>
          <Field id="birth-day" label="Date de naissance" error={errors.dateOfBirth}>
            <BirthDateSelect
              id="birth-day"
              value={form.dateOfBirth}
              onChange={(date) => set('dateOfBirth', date)}
              invalid={Boolean(errors.dateOfBirth)}
            />
          </Field>

          {levels && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium">
                {form.role === 'student' ? "Niveau d'études" : 'Niveau scolaire'}
              </legend>
              <Segmented
                label="Niveau"
                options={levels}
                value={form.studyLevel}
                onChange={(value) => set('studyLevel', value)}
                invalid={Boolean(errors.studyLevel)}
              />
              <FieldError message={errors.studyLevel} />
            </fieldset>
          )}

          {!isGoogleAuth && (
            <>
              <Field id="password" label="Mot de passe" hint="6 caractères minimum" error={errors.password}>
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
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                  </button>
                </div>
              </Field>

              <Field id="confirmPassword" label="Confirmer le mot de passe" error={errors.confirmPassword}>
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

          <Button type="submit" disabled={loading} className="h-11 w-full rounded-full text-base">
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {isGoogleAuth ? 'Terminer' : 'Créer mon compte'}
          </Button>

          <button
            type="button"
            onClick={() => setStep(1)}
            className="w-full text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Retour
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

/** Progression en deux étapes : pastille numérotée, cochée une fois franchie. */
const Stepper = ({ step }: { step: number }) => (
  <ol className="mb-7 grid grid-cols-2 gap-3" aria-label="Progression de l'inscription">
    {STEPS.map((label, index) => {
      const number = index + 1;
      const done = step > number;
      const current = step === number;
      return (
        <li key={label} className="flex items-center gap-2.5" aria-current={current ? 'step' : undefined}>
          <span
            className={cn(
              'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors',
              current && 'bg-primary text-primary-foreground',
              done && 'bg-success text-success-foreground',
              !current && !done && 'bg-muted text-muted-foreground',
            )}
          >
            {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> : number}
          </span>
          <span className={cn('text-sm', current ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
            {label}
          </span>
        </li>
      );
    })}
  </ol>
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
            'h-9 rounded-md text-sm font-medium transition-colors',
            active ? 'bg-background text-foreground shadow-warm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);
