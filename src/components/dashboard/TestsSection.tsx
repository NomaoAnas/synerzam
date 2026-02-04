import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TestCard } from '@/components/cards/TestCard';
import { ClipboardList, Plus } from 'lucide-react';
import { Test } from '@/types';

interface TestsSectionProps {
  tests: Test[];
  loading: boolean;
  onPublishTest: () => void;
}

export function TestsSection({ tests, loading, onPublishTest }: TestsSectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Mes Tests</h2>
          <p className="text-muted-foreground">{tests.length} tests publiés</p>
        </div>
        <Button onClick={onPublishTest} className="bg-violet-600 hover:bg-violet-700">
          <Plus className="w-4 h-4 mr-2" />
          Nouveau test
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full mx-auto" />
        </div>
      ) : tests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ClipboardList className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">Vous n'avez pas encore publié de test</p>
            <Button onClick={onPublishTest} className="bg-violet-600 hover:bg-violet-700">
              Publier votre premier test
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => (
            <TestCard key={test.id} test={test} />
          ))}
        </div>
      )}
    </div>
  );
}
