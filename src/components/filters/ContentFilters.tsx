import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, X } from 'lucide-react';

const disciplines = [
  'mathematique',
  'chimie',
  'physique',
  'biologie',
  'histoire',
  'geographie',
  'francais',
  'anglais',
  'philosophie',
  'informatique',
  'autre',
];

interface ContentFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  visibilityFilter: string;
  onVisibilityChange: (value: string) => void;
  categoryFilter: string;
  onCategoryChange: (value: string) => void;
}

export const ContentFilters = ({
  searchQuery,
  onSearchChange,
  visibilityFilter,
  onVisibilityChange,
  categoryFilter,
  onCategoryChange,
}: ContentFiltersProps) => {
  const [localSearch, setLocalSearch] = useState(searchQuery);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchChange(localSearch);
  };

  const clearFilters = () => {
    setLocalSearch('');
    onSearchChange('');
    onVisibilityChange('all');
    onCategoryChange('all');
  };

  const hasFilters = searchQuery || visibilityFilter !== 'all' || categoryFilter !== 'all';

  return (
    <div className="space-y-3">
      {/* Search Form */}
      <form onSubmit={handleSearchSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Rechercher par nom ou enseignant..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button type="submit" className="bg-violet-600 hover:bg-violet-700">
          <Search className="h-4 w-4" />
        </Button>
      </form>

      {/* Filters Row */}
      <div className="flex flex-col sm:flex-row gap-2">
        <Select value={categoryFilter} onValueChange={onCategoryChange}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Discipline" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes disciplines</SelectItem>
            {disciplines.map((discipline) => (
              <SelectItem key={discipline} value={discipline}>
                {discipline.charAt(0).toUpperCase() + discipline.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={visibilityFilter} onValueChange={onVisibilityChange}>
          <SelectTrigger className="w-full sm:w-[140px]">
            <SelectValue placeholder="Visibilité" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes</SelectItem>
            <SelectItem value="public">Publique</SelectItem>
            <SelectItem value="private">Privée</SelectItem>
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground w-full sm:w-auto">
            <X className="h-4 w-4 mr-1" />
            Effacer
          </Button>
        )}
      </div>
    </div>
  );
};
