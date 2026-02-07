import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/services/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Discipline } from '@/types';
import { Globe, MapPin, Heart, Eye, EyeOff } from 'lucide-react';

const LANGUAGES = [
  { code: 'fr', name: 'Français' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'ar', name: 'العربية' },
  { code: 'de', name: 'Deutsch' },
];

const DISCIPLINES: { value: Discipline; label: string }[] = [
  { value: 'mathematique', label: 'Mathématiques' },
  { value: 'physique', label: 'Physique' },
  { value: 'chimie', label: 'Chimie' },
  { value: 'biologie', label: 'Biologie' },
  { value: 'informatique', label: 'Informatique' },
  { value: 'histoire', label: 'Histoire' },
  { value: 'geographie', label: 'Géographie' },
  { value: 'francais', label: 'Français' },
  { value: 'anglais', label: 'Anglais' },
  { value: 'philosophie', label: 'Philosophie' },
  { value: 'autre', label: 'Autre' },
];

export default function UserSettings() {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  
  const [settings, setSettings] = useState({
    language: user?.language || 'fr',
    country: user?.country || '',
    city: user?.city || '',
    interests: user?.interests || [] as string[],
    
    // Préférences de visibilité
    showEmail: user?.showEmail ?? false,
    showCountry: user?.showCountry ?? true,
    showCity: user?.showCity ?? true,
    showInterests: user?.showInterests ?? true,
    showDateOfBirth: user?.showDateOfBirth ?? false,
  });
  
  useEffect(() => {
    if (user) {
      setSettings({
        language: user.language || 'fr',
        country: user.country || '',
        city: user.city || '',
        interests: user.interests || [],
        showEmail: user.showEmail ?? false,
        showCountry: user.showCountry ?? true,
        showCity: user.showCity ?? true,
        showInterests: user.showInterests ?? true,
        showDateOfBirth: user.showDateOfBirth ?? false,
      });
    }
  }, [user]);
  
  const handleInterestToggle = (interest: string) => {
    setSettings(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest],
    }));
  };
  
  const handleSave = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const userRef = doc(db, 'users', user.id);
      await updateDoc(userRef, {
        language: settings.language,
        country: settings.country,
        city: settings.city,
        interests: settings.interests,
        showEmail: settings.showEmail,
        showCountry: settings.showCountry,
        showCity: settings.showCity,
        showInterests: settings.showInterests,
        showDateOfBirth: settings.showDateOfBirth,
      });
      
      toast.success('Paramètres enregistrés avec succès');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Erreur lors de l\'enregistrement des paramètres');
    } finally {
      setLoading(false);
    }
  };
  
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Veuillez vous connecter pour accéder aux paramètres</p>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-purple-100 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-purple-600 mb-6">
            Paramètres du Profil
          </h1>
          
          {/* Langue */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-lg font-semibold mb-3">
              <Globe className="w-5 h-5 text-purple-600" />
              Langue
            </label>
            <select
              className="w-full border-2 border-purple-200 rounded-lg px-4 py-3 focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
              value={settings.language}
              onChange={(e) => setSettings({ ...settings, language: e.target.value })}
            >
              {LANGUAGES.map(lang => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>
          
          {/* Localisation */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-lg font-semibold mb-3">
              <MapPin className="w-5 h-5 text-purple-600" />
              Localisation
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Input
                  placeholder="Pays"
                  value={settings.country}
                  onChange={(e) => setSettings({ ...settings, country: e.target.value })}
                  className="border-2 border-purple-200"
                />
              </div>
              <div>
                <Input
                  placeholder="Ville"
                  value={settings.city}
                  onChange={(e) => setSettings({ ...settings, city: e.target.value })}
                  className="border-2 border-purple-200"
                />
              </div>
            </div>
          </div>
          
          {/* Centres d'intérêt */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-lg font-semibold mb-3">
              <Heart className="w-5 h-5 text-purple-600" />
              Centres d'intérêt
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {DISCIPLINES.map(discipline => (
                <button
                  key={discipline.value}
                  type="button"
                  onClick={() => handleInterestToggle(discipline.value)}
                  className={`px-4 py-2 rounded-lg border-2 transition-all ${
                    settings.interests.includes(discipline.value)
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-purple-400'
                  }`}
                >
                  {discipline.label}
                </button>
              ))}
            </div>
          </div>
          
          {/* Préférences de visibilité */}
          <div className="mb-6 border-t pt-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Visibilité sur mon profil
            </h2>
            <p className="text-gray-600 mb-4">
              Choisissez les informations que vous souhaitez afficher sur votre profil public
            </p>
            
            <div className="space-y-3">
              <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                <span className="flex items-center gap-2">
                  {settings.showEmail ? <Eye className="w-4 h-4 text-purple-600" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
                  Afficher mon email
                </span>
                <input
                  type="checkbox"
                  checked={settings.showEmail}
                  onChange={(e) => setSettings({ ...settings, showEmail: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                />
              </label>
              
              <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                <span className="flex items-center gap-2">
                  {settings.showCountry ? <Eye className="w-4 h-4 text-purple-600" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
                  Afficher mon pays
                </span>
                <input
                  type="checkbox"
                  checked={settings.showCountry}
                  onChange={(e) => setSettings({ ...settings, showCountry: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                />
              </label>
              
              <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                <span className="flex items-center gap-2">
                  {settings.showCity ? <Eye className="w-4 h-4 text-purple-600" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
                  Afficher ma ville
                </span>
                <input
                  type="checkbox"
                  checked={settings.showCity}
                  onChange={(e) => setSettings({ ...settings, showCity: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                />
              </label>
              
              <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                <span className="flex items-center gap-2">
                  {settings.showInterests ? <Eye className="w-4 h-4 text-purple-600" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
                  Afficher mes centres d'intérêt
                </span>
                <input
                  type="checkbox"
                  checked={settings.showInterests}
                  onChange={(e) => setSettings({ ...settings, showInterests: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                />
              </label>
              
              <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                <span className="flex items-center gap-2">
                  {settings.showDateOfBirth ? <Eye className="w-4 h-4 text-purple-600" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
                  Afficher ma date de naissance
                </span>
                <input
                  type="checkbox"
                  checked={settings.showDateOfBirth}
                  onChange={(e) => setSettings({ ...settings, showDateOfBirth: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                />
              </label>
            </div>
          </div>
          
          {/* Bouton enregistrer */}
          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={loading}
              className="bg-gradient-to-r from-purple-600 to-purple-800 hover:opacity-90 text-white px-8 py-3"
            >
              {loading ? 'Enregistrement...' : 'Enregistrer les paramètres'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
