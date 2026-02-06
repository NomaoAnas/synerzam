import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/authStore";
import { AnimatedCounter } from "@/components/AnimatedCounter";

interface StatItem {
  icon: LucideIcon;
  label: string;
  value: number;
  color: string;
}

interface HeroSectionProps {
  stats?: StatItem[];
}

// Hero avec gradient violet et illustrations flottantes
export const HeroSection = ({ stats }: HeroSectionProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const { user, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
    }
  };

  return (
    <section 
      className="relative pt-16 pb-20 md:pt-20 md:pb-28 overflow-hidden bg-transparent"
    >
      {/* Illustrations flottantes */}
      <div className="absolute -top-10 left-10 w-24 h-24 rounded-full bg-purple-200/30 animate-float"></div>
      <div className="absolute top-1/4 right-10 w-36 h-36 rounded-full bg-purple-300/20 animate-float" style={{ animationDelay: "0.5s" }}></div>
      <div className="absolute bottom-10 left-1/4 w-28 h-28 rounded-full bg-purple-400/20 animate-float" style={{ animationDelay: "1s" }}></div>
      <div className="absolute top-1/2 left-2/3 w-20 h-20 rounded-full bg-purple-300/25 animate-float" style={{ animationDelay: "1.2s" }}></div>

      <div className="container px-4 mx-auto relative z-10 ">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold mb-6 leading-tight animate-fade-in">
            <span className="text-purple-600">Votre</span> espace numérique{" "}
            <span className="text-purple-800">d’apprentissage</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-700 mb-8 animate-fade-in" style={{ animationDelay: "0.2s" }}>
            Accédez à des contenus pédagogiques fiables, organisés et accessibles à tout moment.
          </p>


          {!isAuthenticated ? (
            <div className="flex flex-col md:flex-row justify-center gap-4 animate-fade-in" style={{ animationDelay: "0.4s" }}>
              <Button asChild size="lg" className="bg-purple-600 text-white hover:bg-purple-700 shadow-md">
                <Link to="/register">S’inscrire</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-purple-600 text-purple-600 hover:bg-purple-100">
                <Link to="/login">Se connecter</Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row justify-center gap-4 animate-fade-in" style={{ animationDelay: "0.4s" }}>
              <Button asChild size="lg" className="bg-purple-600 text-white hover:bg-purple-700 shadow-md">
                <Link to="/courses">Accéder aux cours</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-purple-600 text-purple-600 hover:bg-purple-100">
                <Link to="/tests">Faire des tests</Link>
              </Button>
            </div>
          )}

          {/* Barre de recherche améliorée */}
          <form onSubmit={handleSearch} className="w-full max-w-2xl mx-auto mt-8 animate-fade-in" style={{ animationDelay: "0.6s" }}>
            <div className="relative group">
              <div className="relative flex flex-col sm:flex-row gap-3 p-2 bg-white/80 backdrop-blur-md rounded-2xl border border-purple-200/50 transition-all duration-300 hover:border-purple-500 hover:shadow-lg">
                <div className="relative flex-grow">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-purple-400" size={20} />
                  <Input
                    type="text"
                    placeholder="Rechercher un cours, exercice ou test..."
                    className="w-full pl-12 pr-4 py-6 border-0 bg-transparent  rounded-xl text-base"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Button 
                  type="submit" 
                  className="bg-purple-600 text-white hover:bg-purple-700 px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 font-semibold whitespace-nowrap"
                >
                  <Search className="h-5 w-5 sm:mr-2" />
                  <span className="hidden sm:inline">Rechercher</span>
                </Button>
              </div>
            </div>
          </form>

          {/* Catégories améliorées */}
          <div className="mt-8 animate-fade-in" style={{ animationDelay: "0.8s" }}>
    
            <div className="flex justify-center gap-2 sm:gap-3 flex-wrap max-w-4xl mx-auto">
              <Link to="/search?category=mathematique">
                <Button 
                  variant="outline" 
                  className="rounded-full border-2 border-purple-200 text-purple-700 hover:bg-purple-600 hover:text-white hover:border-transparent transition-all duration-300 shadow-sm hover:shadow-md px-4 sm:px-6 py-2 text-sm sm:text-base font-medium"
                >
                  📐 Mathématiques
                </Button>
              </Link>
              <Link to="/search?category=physique">
                <Button 
                  variant="outline" 
                  className="rounded-full border-2 border-blue-200 text-blue-700 hover:bg-blue-600 hover:text-white hover:border-transparent transition-all duration-300 shadow-sm hover:shadow-md px-4 sm:px-6 py-2 text-sm sm:text-base font-medium"
                >
                  ⚛️ Physique
                </Button>
              </Link>
              <Link to="/search?category=chimie">
                <Button 
                  variant="outline" 
                  className="rounded-full border-2 border-green-200 text-green-700 hover:bg-green-600 hover:text-white hover:border-transparent transition-all duration-300 shadow-sm hover:shadow-md px-4 sm:px-6 py-2 text-sm sm:text-base font-medium"
                >
                  🧪 Chimie
                </Button>
              </Link>
              <Link to="/search?category=informatique">
                <Button 
                  variant="outline" 
                  className="rounded-full border-2 border-indigo-200 text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-transparent transition-all duration-300 shadow-sm hover:shadow-md px-4 sm:px-6 py-2 text-sm sm:text-base font-medium"
                >
                  💻 Informatique
                </Button>
              </Link>
              <Link to="/search?category=francais">
                <Button 
                  variant="outline" 
                  className="rounded-full border-2 border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white hover:border-transparent transition-all duration-300 shadow-sm hover:shadow-md px-4 sm:px-6 py-2 text-sm sm:text-base font-medium"
                >
                  📚 Français
                </Button>
              </Link>
              <Link to="/search?category=histoire">
                <Button 
                  variant="outline" 
                  className="rounded-full border-2 border-amber-200 text-amber-700 hover:bg-amber-600 hover:text-white hover:border-transparent transition-all duration-300 shadow-sm hover:shadow-md px-4 sm:px-6 py-2 text-sm sm:text-base font-medium"
                >
                  📜 Histoire
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Stats - integrated in hero background */}
        {stats && stats.length > 0 && (
          <div className="mt-16 grid grid-cols-2 gap-4 md:grid-cols-4 max-w-5xl mx-auto animate-fade-in" style={{ animationDelay: "1s" }}>
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/80 backdrop-blur-sm p-6 text-center shadow-lg hover:shadow-xl transition-shadow duration-300"
                >
                  <Icon className={`mx-auto h-8 w-8 ${stat.color}`} />
                  <p className="mt-3 text-2xl font-bold text-gray-900">
                    <AnimatedCounter value={stat.value} duration={2000} suffix={stat.value > 0 ? '+' : ''} />
                  </p>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
