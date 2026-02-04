import { Link } from 'react-router-dom';
import { GraduationCap, Mail, Phone, MapPin } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="border-t border-purple-200 bg-white mt-auto relative overflow-hidden">
      {/* Illustrations flottantes */}
      <div className="absolute -top-10 -left-10 w-24 h-24 rounded-full bg-purple-200/20 animate-float"></div>
      <div className="absolute bottom-10 right-10 w-28 h-28 rounded-full bg-purple-300/20 animate-float"></div>

      <div className="container mx-auto px-4 py-12 relative z-10">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-0">
              <img 
                src="/logo.png" 
                alt="S Logo Studnet" 
                className="h-10 w-10 object-contain"
              />
              <span className="font-display text-xl font-bold text-purple-700">
                tudnet
              </span>
            </Link>

            <p className="text-sm text-gray-600">
             Partagez et accédez à des ressources pédagogiques de qualité.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="mb-4 font-semibold text-purple-700">Navigation</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/courses" className="text-gray-600 hover:text-purple-600 transition-colors">
                  Cours
                </Link>
              </li>
              <li>
                <Link to="/exercises" className="text-gray-600 hover:text-purple-600 transition-colors">
                  Exercices
                </Link>
              </li>
              <li>
                <Link to="/tests" className="text-gray-600 hover:text-purple-600 transition-colors">
                  Tests en ligne
                </Link>
              </li>
            </ul>
          </div>

          {/* Ressources */}
          <div>
            <h3 className="mb-4 font-semibold text-purple-700">Ressources</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/help" className="text-gray-600 hover:text-purple-600 transition-colors">
                  Centre d'aide
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-gray-600 hover:text-purple-600 transition-colors">
                  Confidentialité
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-gray-600 hover:text-purple-600 transition-colors">
                  Conditions d'utilisation
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 font-semibold text-purple-700">Contact</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-purple-500" />
                contact@eduplatform.fr
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-purple-500" />
                +33 1 23 45 67 89
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-purple-500" />
                Paris, France
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-purple-200 pt-8 text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} Studnet. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  );
};
