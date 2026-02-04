import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/authStore";

interface StatItem {
  icon: LucideIcon;
  label: string;
  value: string;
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

          {/* Barre de recherche */}
          <form onSubmit={handleSearch} className="flex w-full max-w-lg mx-auto gap-2 mt-8 animate-fade-in" style={{ animationDelay: "0.6s" }}>
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <Input
                type="text"
                placeholder="Rechercher un cours, exercice ou test..."
                className="w-full pl-10 py-6 border-purple-200 focus:border-purple-500 focus:ring-purple-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button type="submit" className="bg-gradient-to-r from-purple-600 to-purple-800 text-white hover:opacity-90">
              Rechercher
            </Button>
          </form>

          {/* Catégories */}
          <div className="flex justify-center gap-4 mt-8 flex-wrap animate-fade-in" style={{ animationDelay: "0.8s" }}>
            <Link to="/search?category=mathematique"><Button variant="outline" className="rounded-full border-purple-600 text-purple-600 hover:bg-purple-100">Mathématiques</Button></Link>
            <Link to="/search?category=physique"><Button variant="outline" className="rounded-full border-purple-600 text-purple-600 hover:bg-purple-100">Physique</Button></Link>
            <Link to="/search?category=chimie"><Button variant="outline" className="rounded-full border-purple-600 text-purple-600 hover:bg-purple-100">Chimie</Button></Link>
            <Link to="/search?category=informatique"><Button variant="outline" className="rounded-full border-purple-600 text-purple-600 hover:bg-purple-100">Informatique</Button></Link>
            <Link to="/search?category=francais"><Button variant="outline" className="rounded-full border-purple-600 text-purple-600 hover:bg-purple-100">Français</Button></Link>
            <Link to="/search?category=histoire"><Button variant="outline" className="rounded-full border-purple-600 text-purple-600 hover:bg-purple-100">Histoire</Button></Link>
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
                  <p className="mt-3 text-2xl font-bold text-gray-900">{stat.value}</p>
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
