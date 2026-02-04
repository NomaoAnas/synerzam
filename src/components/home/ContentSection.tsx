import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import { ReactNode } from 'react';

interface ContentSectionProps {
  title: string;
  description: string;
  linkTo: string;
  linkText: string;
  children: ReactNode;
  bgClass?: string;
}

export const ContentSection = ({
  title,
  description,
  linkTo,
  linkText,
  children,
  bgClass = 'bg-white', // fond blanc
}: ContentSectionProps) => {
  return (
   <section className="py-20 bg-white relative overflow-hidden">
    
    <div className="absolute -top-10 -left-10 w-24 h-24 rounded-full bg-purple-200/20 animate-float"></div>
    <div className="absolute bottom-10 right-10 w-28 h-28 rounded-full bg-purple-300/20 animate-float"></div>

    <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col md:flex-row items-center justify-between mb-12 gap-4">
        <div className="max-w-xl">
            <h2 className="text-3xl md:text-4xl font-bold text-purple-800">{title}</h2>
            <p className="mt-3 text-gray-700 text-lg">{description}</p>
        </div>
        <Button
            asChild
            variant="outline"
            className="border-purple-600 text-purple-600 hover:bg-purple-100 transition-all"
        >
            <Link to={linkTo} className="flex items-center gap-2">
            {linkText}
            <ArrowRight className="h-4 w-4" />
            </Link>
        </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{children}</div>
    </div>
    </section>

  );
};
