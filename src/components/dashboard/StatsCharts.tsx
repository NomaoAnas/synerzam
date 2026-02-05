import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

const COLORS = ['#9333ea', '#a855f7', '#c084fc', '#d8b4fe', '#e9d5ff', '#f3e8ff'];

interface ViewStatsProps {
  stats: {
    total: number;
    byCountry: { [country: string]: number };
    byDevice: { [deviceType: string]: number };
    byBrowser: { [browser: string]: number };
    timeline: { date: string; count: number }[];
  };
}

export const ViewStatsCharts = ({ stats }: ViewStatsProps) => {
  // Convertir les données pour les graphiques
  const countryData = Object.entries(stats.byCountry)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
  
  const deviceData = Object.entries(stats.byDevice)
    .map(([name, value]) => ({ name, value }));
  
  const browserData = Object.entries(stats.byBrowser)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Total de vues */}
      <Card>
        <CardHeader>
          <CardTitle>Total des vues</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold text-violet-600">{stats.total}</div>
        </CardContent>
      </Card>

      {/* Timeline des vues */}
      {stats.timeline.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Évolution des vues</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.timeline}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="count" stroke="#9333ea" name="Vues" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Vues par pays */}
      {countryData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Vues par pays (Top 10)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={countryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#9333ea" name="Vues" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Vues par type de device */}
      {deviceData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Répartition par appareil</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={deviceData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {deviceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Vues par navigateur */}
      {browserData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Navigateurs utilisés (Top 5)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={browserData} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#a855f7" name="Utilisateurs" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

interface TestStatsProps {
  stats: {
    totalParticipants: number;
    totalAttempts: number;
    averageAttempts: number;
    byCountry: { [country: string]: number };
    byDevice: { [deviceType: string]: number };
    topPerformers: { userId: string; userName: string; attempts: number }[];
  };
}

export const TestStatsCharts = ({ stats }: TestStatsProps) => {
  const countryData = Object.entries(stats.byCountry)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
  
  const deviceData = Object.entries(stats.byDevice)
    .map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      {/* Statistiques globales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Participants</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-violet-600">{stats.totalParticipants}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Total de tentatives</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-violet-600">{stats.totalAttempts}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Moyenne de tentatives</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-violet-600">{stats.averageAttempts.toFixed(1)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Participants par pays */}
      {countryData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Participants par pays (Top 10)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={countryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#9333ea" name="Participants" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Participants par appareil */}
      {deviceData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Appareils utilisés</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={deviceData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {deviceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Top performers */}
      {stats.topPerformers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Participants les plus actifs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats.topPerformers.map((performer, index) => (
                <div key={performer.userId} className="flex items-center justify-between p-3 bg-violet-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="text-lg font-bold text-violet-600">#{index + 1}</div>
                    <div>{performer.userName}</div>
                  </div>
                  <div className="text-sm text-muted-foreground">{performer.attempts} tentative(s)</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
