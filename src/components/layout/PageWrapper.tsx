import { ReactNode } from 'react';

interface PageWrapperProps {
  children: ReactNode;
  withWhiteContainer?: boolean;
}

export const PageWrapper = ({ children, withWhiteContainer = false }: PageWrapperProps) => {
  if (withWhiteContainer) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-50 via-purple-25 to-white">
        {/* Illustrations flottantes */}
        <div className="fixed -top-10 left-10 w-24 h-24 rounded-full bg-purple-200/30 animate-float pointer-events-none"></div>
        <div className="fixed top-1/4 right-10 w-36 h-36 rounded-full bg-purple-300/20 animate-float pointer-events-none" style={{ animationDelay: "0.5s" }}></div>
        <div className="fixed bottom-10 left-1/4 w-28 h-28 rounded-full bg-purple-400/20 animate-float pointer-events-none" style={{ animationDelay: "1s" }}></div>
        <div className="fixed top-1/2 left-2/3 w-20 h-20 rounded-full bg-purple-300/25 animate-float pointer-events-none" style={{ animationDelay: "1.2s" }}></div>
        <div className="fixed bottom-1/4 right-1/4 w-32 h-32 rounded-full bg-purple-200/25 animate-float pointer-events-none" style={{ animationDelay: "0.8s" }}></div>
        
        {/* Container blanc avec le contenu */}
        <div className="container mx-auto px-4 py-8 relative z-10">
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-md p-6 md:p-8">
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 via-purple-25 to-white">
      {children}
    </div>
  );
};
