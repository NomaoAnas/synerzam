import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, Eye, EyeOff, Mail } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/services/firebase";

export default function Login() {
  const { loginWithEmail, loginWithGoogle } = useAuthStore();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await loginWithEmail(formData.email, formData.password);
      toast.success("Connexion réussie");
      navigate("/");
    } catch (error: any) {
      console.error("Erreur de connexion:", error);
      
      // Traduire les codes d'erreur Firebase en messages clairs
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        toast.error("Email ou mot de passe incorrect");
      } else if (error.code === 'auth/user-not-found') {
        toast.error("Aucun compte trouvé avec cet email");
      } else if (error.code === 'auth/invalid-email') {
        toast.error("Adresse email invalide");
      } else if (error.code === 'auth/user-disabled') {
        toast.error("Ce compte a été désactivé");
      } else if (error.code === 'auth/too-many-requests') {
        toast.error("Trop de tentatives. Veuillez réessayer plus tard");
      } else {
        toast.error("Erreur de connexion. Veuillez réessayer");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const result = await loginWithGoogle();
      
      if (result.isNewUser) {
        // Nouvel utilisateur - rediriger vers la page d'inscription pour compléter le profil
        toast.info("Veuillez compléter votre profil");
        navigate("/register");
      } else {
        // Utilisateur existant
        toast.success("Connexion réussie avec Google");
        navigate("/");
      }
    } catch (error: any) {
      console.error("Erreur de connexion Google:", error);
      if (error.code === 'auth/popup-closed-by-user') {
        toast.error("Connexion annulée");
      } else if (error.code === 'auth/popup-blocked') {
        toast.error("Popup bloquée. Autorisez les popups pour ce site.");
      } else {
        toast.error(error.message || "Erreur de connexion avec Google");
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!resetEmail.trim()) {
      toast.error("Veuillez saisir votre adresse email");
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      toast.success("Email de réinitialisation envoyé ! Vérifiez votre boîte mail");
      setShowResetDialog(false);
      setResetEmail("");
    } catch (error: any) {
      console.error("Erreur de réinitialisation:", error);
      
      if (error.code === 'auth/user-not-found') {
        toast.error("Aucun compte trouvé avec cet email");
      } else if (error.code === 'auth/invalid-email') {
        toast.error("Adresse email invalide");
      } else if (error.code === 'auth/too-many-requests') {
        toast.error("Trop de tentatives. Veuillez réessayer plus tard");
      } else {
        toast.error("Erreur lors de l'envoi de l'email");
      }
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center relative overflow-hidden px-4">
      {/* Background avec gradient violet comme Hero */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-50 via-white to-purple-100"></div>
      
      {/* Illustrations flottantes */}
      <div className="absolute -top-10 left-10 w-24 h-24 rounded-full bg-purple-200/30 animate-float"></div>
      <div className="absolute top-1/4 right-10 w-36 h-36 rounded-full bg-purple-300/20 animate-float" style={{ animationDelay: "0.5s" }}></div>
      <div className="absolute bottom-10 left-1/4 w-28 h-28 rounded-full bg-purple-400/20 animate-float" style={{ animationDelay: "1s" }}></div>
      <div className="absolute top-1/2 left-2/3 w-20 h-20 rounded-full bg-purple-300/25 animate-float" style={{ animationDelay: "1.2s" }}></div>

      {/* Card principale */}
      <div className="w-full max-w-md bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-8 relative z-10 border border-purple-100">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-purple-600 mb-2">Connexion</h1>
          <p className="text-gray-600">Bienvenue sur Studnet</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Email avec label flottant */}
          <div className="relative">
            <Input
              id="email"
              type="email"
              className="peer px-4 py-3 w-full border-2 border-purple-200 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all bg-white"
              placeholder=" "
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <label
              htmlFor="email"
              className={`absolute left-4 -translate-y-1/2 text-gray-500 transition-all duration-200 pointer-events-none bg-white px-1 ${
                formData.email
                  ? 'top-0 text-xs text-purple-600'
                  : 'top-1/2'
              } peer-focus:top-0 peer-focus:text-xs peer-focus:text-purple-600`}
            >
              <Mail className="inline mr-1 h-3 w-3" />
              Adresse email
            </label>
          </div>

          {/* Password avec label flottant */}
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              className="peer px-4 py-3 pr-10 w-full border-2 border-purple-200 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all bg-white"
              placeholder=" "
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
            <label
              htmlFor="password"
              className={`absolute left-4 -translate-y-1/2 text-gray-500 transition-all duration-200 pointer-events-none bg-white px-1 ${
                formData.password
                  ? 'top-0 text-xs text-purple-600'
                  : 'top-1/2'
              } peer-focus:top-0 peer-focus:text-xs peer-focus:text-purple-600`}
            >
              <Lock className="inline mr-1 h-3 w-3" />
              Mot de passe
            </label>
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-purple-600"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <Button 
            type="submit" 
            className="w-full bg-gradient-to-r from-purple-600 to-purple-800 hover:opacity-90 text-white font-semibold py-6 rounded-lg shadow-lg transition-all"
            disabled={loading}
          >
            {loading ? "Connexion..." : "Se connecter"}
          </Button>
        </form>

        {/* Mot de passe oublié */}
        <div className="text-center mt-4">
          <button
            type="button"
            onClick={() => setShowResetDialog(true)}
            className="text-sm text-purple-600 hover:text-purple-800 font-medium hover:underline"
          >
            Mot de passe oublié ?
          </button>
        </div>

        {/* Séparateur */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-purple-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500 font-medium">Ou continuer avec</span>
          </div>
        </div>

        {/* Bouton de connexion Google */}
        <div>
          <Button
            type="button"
            variant="outline"
            className="w-full border-2 border-gray-200 hover:border-purple-300 hover:bg-purple-50 py-6 font-medium"
            onClick={handleGoogleLogin}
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

        <p className="text-center text-sm mt-6 text-gray-600">
          Pas de compte ?{" "}
          <Link to="/register" className="text-purple-600 hover:text-purple-800 font-semibold">
            Créer un compte
          </Link>
        </p>
      </div>

      {/* Dialog Réinitialisation mot de passe */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Réinitialiser votre mot de passe</DialogTitle>
            <DialogDescription>
              Saisissez votre adresse email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <div className="relative">
              <Input
                type="email"
                placeholder="Votre adresse email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="pl-10"
                required
              />
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowResetDialog(false);
                  setResetEmail("");
                }}
                className="flex-1"
                disabled={resetLoading}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-purple-600 hover:bg-purple-700"
                disabled={resetLoading}
              >
                {resetLoading ? "Envoi..." : "Envoyer"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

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
