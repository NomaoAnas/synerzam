import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Mail, User, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { BirthDateSelect } from "@/components/BirthDateSelect";

export default function Register() {
  const { register, loginWithGoogle, completeGoogleProfile } = useAuthStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isGoogleAuth, setIsGoogleAuth] = useState(false);
  const [googleUserData, setGoogleUserData] = useState<any>(null);

  const [formData, setFormData] = useState({
    status: "",
    firstName: "",
    lastName: "",
    email: "",
    gender: "",
    dateOfBirth: "",
    studyLevel: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const validateStep1 = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.status) {
      newErrors.status = "Veuillez sélectionner votre statut";
    }
    if (!formData.firstName.trim()) {
      newErrors.firstName = "Le prénom est requis";
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = "Le nom est requis";
    }
    if (!formData.gender) {
      newErrors.gender = "Veuillez sélectionner votre sexe";
    }
    if (!formData.email.trim()) {
      newErrors.email = "L'email est requis";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Format d'email invalide";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.dateOfBirth) {
      newErrors.dateOfBirth = "La date de naissance est requise";
    }
    if ((formData.status === 'etudiant' || formData.status === 'eleve') && !formData.studyLevel) {
      newErrors.studyLevel = "Le niveau d'étude est requis";
    }
    
    // Valider le mot de passe uniquement si ce n'est pas une authentification Google
    if (!isGoogleAuth) {
      if (!formData.password) {
        newErrors.password = "Le mot de passe est requis";
      } else if (formData.password.length < 6) {
        newErrors.password = "Le mot de passe doit contenir au moins 6 caractères";
      }
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Les mots de passe ne correspondent pas";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep1()) {
      setStep(2);
    } else {
      toast.error("Veuillez corriger les erreurs");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep2()) {
      toast.error("Veuillez corriger les erreurs");
      return;
    }

    setLoading(true);
    try {
      if (isGoogleAuth) {
        // Compléter le profil Google avec les informations du formulaire
        await completeGoogleProfile({
          firstName: formData.firstName,
          lastName: formData.lastName,
          gender: formData.gender,
          dateOfBirth: formData.dateOfBirth,
          studyLevel: formData.studyLevel,
          status: formData.status as 'enseignant' | 'eleve' | 'etudiant',
        });
        toast.success("Profil complété avec succès");
      } else {
        // Inscription classique avec email/password
        await register(formData.email, formData.password, {
          firstName: formData.firstName,
          lastName: formData.lastName,
          gender: formData.gender,
          dateOfBirth: formData.dateOfBirth,
          studyLevel: formData.studyLevel,
          status: formData.status as 'enseignant' | 'eleve' | 'etudiant',
        });
        toast.success("Compte créé avec succès");
      }
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de la création du compte");
    } finally {
      setLoading(false);
    }
  };



  const handleGoogleSignup = async () => {
    setLoading(true);
    try {
      const result = await loginWithGoogle();
      
      if (result.isNewUser) {
        // Nouvel utilisateur - afficher le formulaire de complétion
        setIsGoogleAuth(true);
        setGoogleUserData(result.user);
        
        // Pré-remplir les données disponibles de Google
        if (result.user.displayName) {
          const nameParts = result.user.displayName.split(' ');
          setFormData(prev => ({
            ...prev,
            firstName: nameParts[0] || '',
            lastName: nameParts.slice(1).join(' ') || '',
            email: result.user.email || prev.email
          }));
        }
        
        toast.success("Connecté avec Google. Veuillez compléter votre profil.");
        setStep(1);
      } else {
        // Utilisateur existant - rediriger vers l'accueil
        toast.success("Connexion réussie avec Google");
        navigate("/");
      }
    } catch (error: any) {
      console.error("Erreur d'inscription Google:", error);
      if (error.code === 'auth/popup-closed-by-user') {
        toast.error("Inscription annulée");
      } else if (error.code === 'auth/popup-blocked') {
        toast.error("Popup bloquée. Autorisez les popups pour ce site.");
      } else {
        toast.error(error.message || "Erreur d'inscription avec Google");
      }
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="min-h-[calc(100vh-6rem)] flex items-center justify-center relative overflow-hidden">
      {/* Background avec gradient violet comme Hero */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-50 via-white to-purple-100"></div>
      
      {/* Illustrations flottantes */}
      <div className="absolute -top-10 left-10 w-24 h-24 rounded-full bg-purple-200/30 animate-float"></div>
      <div className="absolute top-1/4 right-10 w-36 h-36 rounded-full bg-purple-300/20 animate-float" style={{ animationDelay: "0.5s" }}></div>
      <div className="absolute bottom-10 left-1/4 w-28 h-28 rounded-full bg-purple-400/20 animate-float" style={{ animationDelay: "1s" }}></div>
      <div className="absolute top-1/2 left-2/3 w-20 h-20 rounded-full bg-purple-300/25 animate-float" style={{ animationDelay: "1.2s" }}></div>

      {/* Card principale */}
      <div className="w-full max-w-md bg-white/90 backdrop-blur-sm rounded-2xl shadow-md p-8 relative z-10 border border-purple-100">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-purple-600 mb-2">Créer un compte</h1>
          <p className="text-gray-600">Rejoignez Studnet aujourd'hui</p>
        </div>

        {/* Indicateur d'étape */}
        <div className="flex justify-center gap-2 mb-6">
          <div className={`h-2 w-16 rounded-full ${step === 1 ? 'bg-purple-600' : 'bg-purple-200'}`}></div>
          <div className={`h-2 w-16 rounded-full ${step === 2 ? 'bg-purple-600' : 'bg-purple-200'}`}></div>
        </div>

        {/* Bouton de connexion Google - Afficher uniquement à l'étape 1 et si pas déjà connecté avec Google */}
        {step === 1 && !isGoogleAuth && (
          <>
            <div className="mb-4">
              <Button
                type="button"
                variant="outline"
                className="w-full border-2 border-gray-200 hover:border-purple-300 hover:bg-purple-50 py-6 font-medium"
                onClick={handleGoogleSignup}
                disabled={loading}
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continuer avec Google
              </Button>
            </div>

            {/* Séparateur */}
            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-purple-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500 font-medium">Ou avec email</span>
              </div>
            </div>
          </>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-4">
                {/* Prénom et Nom sur la même ligne */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Prénom avec label flottant */}
                  <div className="relative">
                    <Input
                      id="firstName"
                      type="text"
                      className={`peer px-4 py-3 w-full border-2 ${errors.firstName ? 'border-red-500' : 'border'} rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all bg-white`}
                      placeholder=" "
                      value={formData.firstName}
                      onChange={(e) => {
                        setFormData({ ...formData, firstName: e.target.value });
                        setErrors({ ...errors, firstName: "" });
                      }}
                      required
                    />
                    <label
                      htmlFor="firstName"
                      className={`absolute left-4 -translate-y-1/2 text-gray-500 transition-all duration-200 pointer-events-none bg-white px-1 ${
                        formData.firstName || errors.firstName
                          ? 'top-0 text-xs text-purple-600'
                          : 'top-1/2'
                      } peer-focus:top-0 peer-focus:text-xs peer-focus:text-purple-600`}
                    >
                      <User className="inline mr-1 h-3 w-3" />
                      Prénom
                    </label>
                    {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>}
                  </div>

                  {/* Nom avec label flottant */}
                  <div className="relative">
                    <Input
                      id="lastName"
                      type="text"
                      className={`peer px-4 py-3 w-full border-2 ${errors.lastName ? 'border-red-500' : 'border'} rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all bg-white`}
                      placeholder=" "
                      value={formData.lastName}
                      onChange={(e) => {
                        setFormData({ ...formData, lastName: e.target.value });
                        setErrors({ ...errors, lastName: "" });
                      }}
                      required
                    />
                    <label
                      htmlFor="lastName"
                      className={`absolute left-4 -translate-y-1/2 text-gray-500 transition-all duration-200 pointer-events-none bg-white px-1 ${
                        formData.lastName || errors.lastName
                          ? 'top-0 text-xs text-purple-600'
                          : 'top-1/2'
                      } peer-focus:top-0 peer-focus:text-xs peer-focus:text-purple-600`}
                    >
                      <User className="inline mr-1 h-3 w-3" />
                      Nom
                    </label>
                    {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>}
                  </div>
                </div>

            {/* Email avec label flottant */}
            <div className="relative">
              <Input
                id="email"
                type="email"
                className={`peer px-4 py-3 w-full border-2 ${errors.email ? 'border-red-500' : 'border'} rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all bg-white`}
                placeholder=" "
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  setErrors({ ...errors, email: "" });
                }}
                required
              />
              <label
                htmlFor="email"
                className={`absolute left-4 -translate-y-1/2 text-gray-500 transition-all duration-200 pointer-events-none bg-white px-1 ${
                  formData.email || errors.email
                    ? 'top-0 text-xs text-purple-600'
                    : 'top-1/2'
                } peer-focus:top-0 peer-focus:text-xs peer-focus:text-purple-600`}
              >
                <Mail className="inline mr-1 h-3 w-3" />
                Adresse email
              </label>
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            </div>

            {/* Sélecteur de statut */}
            <div className="relative">
              <select
                className={`w-full border-2 ${errors.status ? 'border-red-500' : 'border'} rounded-lg px-4 py-3 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all appearance-none cursor-pointer bg-white text-gray-700 font-medium`}
                value={formData.status}
                onChange={(e) => {
                  setFormData({ ...formData, status: e.target.value, studyLevel: "" });
                  setErrors({ ...errors, status: "" });
                }}
              >
                <option value="">Je suis...</option>
                <option value="enseignant">Enseignant(e)</option>
                <option value="etudiant">Étudiant(e)</option>
                <option value="eleve">Élève</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-purple-600">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
              {errors.status && <p className="text-red-500 text-xs mt-1">{errors.status}</p>}
            </div>

            {/* Sexe - Radio buttons */}
            <div className="flex items-center gap-6">
                <span className="font-medium text-gray-700">Sexe :</span>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value="male"
                    checked={formData.gender === 'male'}
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value })
                    }
                    className="w-4 h-4 text-purple-600 accent-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-gray-700">Homme</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value="female"
                    checked={formData.gender === 'female'}
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value })
                    }
                    className="w-4 h-4 text-purple-600 accent-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-gray-700">Femme</span>
                </label>
            </div>

            {errors.gender && (
              <p className="text-red-500 text-xs mt-1">{errors.gender}</p>
            )}

            <Button 
              onClick={nextStep}
              className="w-full bg-gradient-to-r from-purple-600 to-purple-800 hover:opacity-90 text-white font-semibold py-6 rounded-lg shadow-lg transition-all"
            >
              Continuer
            </Button>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <form onSubmit={handleRegister} className="space-y-6">
            {/* Date de naissance avec selects */}
            <div>
              <BirthDateSelect 
                value={formData.dateOfBirth}
                onChange={(date) => {
                  setFormData({ ...formData, dateOfBirth: date });
                  setErrors({ ...errors, dateOfBirth: "" });
                }}
              />
              {errors.dateOfBirth && <p className="text-red-500 text-xs mt-1">{errors.dateOfBirth}</p>}
            </div>

            {/* Niveau d'étude - pour étudiants et élèves */}
            {formData.status === 'etudiant' && (
              <div className="relative">
                <select
                  className={`w-full border-2 ${errors.studyLevel ? 'border-red-500' : 'border-purple-200'} rounded-lg px-4 py-3 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all appearance-none cursor-pointer bg-white text-gray-700 font-medium`}
                  value={formData.studyLevel}
                  onChange={(e) => {
                    setFormData({ ...formData, studyLevel: e.target.value });
                    setErrors({ ...errors, studyLevel: "" });
                  }}
                >
                  <option value="">Niveau d'étude</option>
                  <option value="licence">Licence</option>
                  <option value="master">Master</option>
                  <option value="doctorat">Doctorat</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-purple-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                {errors.studyLevel && <p className="text-red-500 text-xs mt-1">{errors.studyLevel}</p>}
              </div>
            )}

            {/* Niveau scolaire - pour élèves */}
            {formData.status === 'eleve' && (
              <div className="relative">
                <select
                  className={`w-full border-2 ${errors.studyLevel ? 'border-red-500' : 'border-purple-200'} rounded-lg px-4 py-3 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all appearance-none cursor-pointer bg-white text-gray-700 font-medium`}
                  value={formData.studyLevel}
                  onChange={(e) => {
                    setFormData({ ...formData, studyLevel: e.target.value });
                    setErrors({ ...errors, studyLevel: "" });
                  }}
                >
                  <option value="">Niveau scolaire</option>
                  <option value="college">Collège</option>
                  <option value="lycee">Lycée</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-purple-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                {errors.studyLevel && <p className="text-red-500 text-xs mt-1">{errors.studyLevel}</p>}
              </div>
            )}

            {/* Mot de passe - Afficher uniquement si ce n'est pas une authentification Google */}
            {!isGoogleAuth && (
              <>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className={`peer px-4 py-3 pr-10 w-full border-2 ${errors.password ? 'border-red-500' : 'border-purple-200'} rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all bg-white`}
                    placeholder=" "
                    value={formData.password}
                    onChange={(e) => {
                      setFormData({ ...formData, password: e.target.value });
                      setErrors({ ...errors, password: "" });
                    }}
                    required
                  />
                  <label
                    htmlFor="password"
                    className={`absolute left-4 -translate-y-1/2 text-gray-500 transition-all duration-200 pointer-events-none bg-white px-1 ${
                      formData.password || errors.password
                        ? 'top-0 text-xs text-purple-600'
                        : 'top-1/2'
                    } peer-focus:top-0 peer-focus:text-xs peer-focus:text-purple-600`}
                  >
                    Mot de passe (min. 6 caractères)
                  </label>
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-purple-600"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                  {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                </div>

                {/* Confirmer mot de passe */}
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type="password"
                    className={`peer px-4 py-3 w-full border-2 ${errors.confirmPassword ? 'border-red-500' : 'border-purple-200'} rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all bg-white`}
                    placeholder=" "
                    value={formData.confirmPassword}
                onChange={(e) => {
                  setFormData({ ...formData, confirmPassword: e.target.value });
                  setErrors({ ...errors, confirmPassword: "" });
                }}
                required
              />
              <label
                htmlFor="confirmPassword"
                className={`absolute left-4 -translate-y-1/2 text-gray-500 transition-all duration-200 pointer-events-none bg-white px-1 ${
                  formData.confirmPassword || errors.confirmPassword
                    ? 'top-0 text-xs text-purple-600'
                    : 'top-1/2'
                } peer-focus:top-0 peer-focus:text-xs peer-focus:text-purple-600`}
              >
                Confirmer le mot de passe
              </label>
              {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
            </div>
              </>
            )}

            <Button 
              type="submit"
              className="w-full bg-gradient-to-r from-purple-600 to-purple-800 hover:opacity-90 text-white font-semibold py-6 rounded-lg shadow-lg transition-all"
              disabled={loading}
            >
              {loading ? (isGoogleAuth ? "Finalisation..." : "Création...") : (isGoogleAuth ? "Finaliser mon profil" : "Créer le compte")}
            </Button>

            <button
              type="button"
              className="text-sm text-purple-600 hover:text-purple-800 w-full font-medium"
              onClick={() => setStep(1)}
            >
              ← Retour
            </button>
          </form>
        )}

        <p className="text-center text-sm mt-6 text-gray-600">
          Déjà un compte ?{" "}
          <Link to="/login" className="text-purple-600 hover:text-purple-800 font-semibold">
            Se connecter
          </Link>
        </p>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
