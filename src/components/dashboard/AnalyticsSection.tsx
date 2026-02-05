import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,

} from 'recharts';
import {
  Globe,
  MapPin,
  Monitor,
  Smartphone,
  TrendingUp,
  Users,
  Eye,
  Activity,
  Chrome,
  BarChart3,
} from 'lucide-react';
import {
  getAnalyticsOverview,
  getGeographicData,
  getCityData,
  getBrowserData,
  getDeviceData,
  getTimelineData,
  getContentPerformance,
  getLikesTimelineData,
  getDownloadsTimelineData,
  getLikesGeographicData,
  getDownloadsGeographicData,
  type AnalyticsOverview,
  type GeographicData,
  type CityData,
  type BrowserData,
  type DeviceData,
  type TimelineData,
  type ContentPerformance,
} from '@/services/analyticsService';

interface AnalyticsSectionProps {
  userId: string;
}

// Palette de couleurs variées
const CHART_COLORS = {
  primary: ['#8b5cf6', '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95'],
  secondary: ['#ec4899', '#db2777', '#be185d', '#9f1239', '#831843'],
  success: ['#10b981', '#059669', '#047857', '#065f46', '#064e3b'],
  warning: ['#f59e0b', '#d97706', '#b45309', '#92400e', '#78350f'],
  info: ['#3b82f6', '#2563eb', '#1d4ed8', '#1e40af', '#1e3a8a'],
  purple: ['#a855f7', '#9333ea', '#7e22ce', '#6b21a8', '#581c87'],
  pink: ['#ec4899', '#db2777', '#be185d', '#9f1239', '#881337'],
  cyan: ['#06b6d4', '#0891b2', '#0e7490', '#155e75', '#164e63'],
  emerald: ['#10b981', '#059669', '#047857', '#065f46', '#064e3b'],
  orange: ['#f97316', '#ea580c', '#c2410c', '#9a3412', '#7c2d12'],
};

const MULTI_COLOR_PALETTE = [
  '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#3b82f6',
  '#a855f7', '#06b6d4', '#f97316', '#14b8a6', '#f43f5e',
  '#8b5cf6', '#84cc16', '#6366f1', '#f59e0b', '#ef4444',
];

export function AnalyticsSection({ userId }: AnalyticsSectionProps) {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [geographic, setGeographic] = useState<GeographicData[]>([]);
  const [cities, setCities] = useState<CityData[]>([]);
  const [browsers, setBrowsers] = useState<BrowserData[]>([]);
  const [devices, setDevices] = useState<DeviceData[]>([]);
  const [timeline, setTimeline] = useState<TimelineData[]>([]);
  const [performance, setPerformance] = useState<ContentPerformance[]>([]);
  const [likesTimeline, setLikesTimeline] = useState<{ date: string; likes: number }[]>([]);
  const [downloadsTimeline, setDownloadsTimeline] = useState<{ date: string; downloads: number }[]>([]);
  const [likesGeo, setLikesGeo] = useState<GeographicData[]>([]);
  const [downloadsGeo, setDownloadsGeo] = useState<GeographicData[]>([]);

  useEffect(() => {
    const loadAnalytics = async () => {
      setLoading(true);
      try {
        const [
          overviewData,
          geoData,
          cityData,
          browserData,
          deviceData,
          timelineData,
          perfData,
          likesTimelineData,
          downloadsTimelineData,
          likesGeoData,
          downloadsGeoData,
        ] = await Promise.all([
          getAnalyticsOverview(userId),
          getGeographicData(),
          getCityData(),
          getBrowserData(),
          getDeviceData(),
          getTimelineData(30),
          getContentPerformance(),
          getLikesTimelineData(30),
          getDownloadsTimelineData(30),
          getLikesGeographicData(),
          getDownloadsGeographicData(),
        ]);

        setOverview(overviewData);
        setGeographic(geoData);
        setCities(cityData);
        setBrowsers(browserData);
        setDevices(deviceData);
        setTimeline(timelineData);
        setPerformance(perfData);
        setLikesTimeline(likesTimelineData);
        setDownloadsTimeline(downloadsTimelineData);
        setLikesGeo(likesGeoData);
        setDownloadsGeo(downloadsGeoData);
      } catch (error) {
        console.error('Erreur chargement analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, [userId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Analytics 📊</h1>
        <p className="text-muted-foreground">
          Analyse détaillée de vos performances et de votre audience
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-violet-500  transition-shadow bg-gradient-to-br from-violet-50 to-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Vues totales</p>
                <p className="text-3xl font-bold text-violet-600">{overview?.totalViews || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center">
                <Eye className="w-6 h-6 text-violet-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-pink-500  transition-shadow bg-gradient-to-br from-pink-50 to-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">J'aimes totaux</p>
                <p className="text-3xl font-bold text-pink-600">{overview?.totalLikes || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
                <Activity className="w-6 h-6 text-pink-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500 transition-shadow bg-gradient-to-br from-emerald-50 to-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Téléchargements</p>
                <p className="text-3xl font-bold text-emerald-600">{overview?.totalDownloads || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Activity className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500  transition-shadow bg-gradient-to-br from-orange-50 to-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Participants</p>
                <p className="text-3xl font-bold text-orange-600">{overview?.totalParticipants || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500  transition-shadow bg-gradient-to-br from-blue-50 to-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Visiteurs uniques</p>
                <p className="text-3xl font-bold text-blue-600">{overview?.uniqueVisitors || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500  transition-shadow bg-gradient-to-br from-purple-50 to-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Contenu publié</p>
                <p className="text-3xl font-bold text-purple-600">
                  {(overview?.totalCourses || 0) + (overview?.totalExercises || 0) + (overview?.totalTests || 0)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timeline Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-violet-600" />
            Évolution des vues et participants
          </CardTitle>
          <CardDescription>Activité des 30 derniers jours</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="views"
                stroke="#8b5cf6"
                strokeWidth={3}
                name="Vues"
                dot={{ fill: '#8b5cf6', r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="participants"
                stroke="#10b981"
                strokeWidth={3}
                name="Participants"
                dot={{ fill: '#10b981', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Individual Metric Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Likes Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-pink-600" />
              Évolution des J'aimes
            </CardTitle>
            <CardDescription>30 derniers jours</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={likesTimeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={11} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="likes"
                  stroke="#ec4899"
                  strokeWidth={3}
                  name="J'aimes"
                  dot={{ fill: '#ec4899', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Downloads Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-600" />
              Évolution des Téléchargements
            </CardTitle>
            <CardDescription>30 derniers jours</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={downloadsTimeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={11} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="downloads"
                  stroke="#10b981"
                  strokeWidth={3}
                  name="Téléchargements"
                  dot={{ fill: '#10b981', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Geographic Data for Likes & Downloads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Likes Geographic */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-pink-600" />
              J'aimes par pays
            </CardTitle>
            <CardDescription>Top 10 des pays</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={likesGeo} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" stroke="#6b7280" fontSize={12} />
                <YAxis dataKey="country" type="category" width={80} stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="views" name="J'aimes" radius={[0, 8, 8, 0]}>
                  {likesGeo.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS.secondary[index % 5]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Downloads Geographic */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-emerald-600" />
              Téléchargements par pays
            </CardTitle>
            <CardDescription>Top 10 des pays</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={downloadsGeo} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" stroke="#6b7280" fontSize={12} />
                <YAxis dataKey="country" type="category" width={80} stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="views" name="Téléchargements" radius={[0, 8, 8, 0]}>
                  {downloadsGeo.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS.success[index % 5]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Geographic & Browser Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Geographic Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-blue-600" />
              Distribution géographique
            </CardTitle>
            <CardDescription>Top 10 des pays</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={geographic} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" stroke="#6b7280" fontSize={12} />
                <YAxis dataKey="country" type="category" width={80} stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number, name: string) => {
                    if (name === 'views') return [`${value} vues`, 'Vues'];
                    return [value, name];
                  }}
                />
                <Bar dataKey="views" radius={[0, 8, 8, 0]}>
                  {geographic.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS.info[index % 5]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Browser Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Chrome className="h-5 w-5 text-pink-600" />
              Navigateurs utilisés
            </CardTitle>
            <CardDescription>Répartition par navigateur</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={browsers}
                  dataKey="views"
                  nameKey="browser"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ browser, percentage }) => `${browser} (${percentage.toFixed(1)}%)`}
                  labelLine={{ stroke: '#6b7280' }}
                >
                  {browsers.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={MULTI_COLOR_PALETTE[index % MULTI_COLOR_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Cities & Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Cities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-emerald-600" />
              Villes principales
            </CardTitle>
            <CardDescription>Top 10 des villes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {cities.slice(0, 10).map((city, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-emerald-50 to-transparent hover:from-emerald-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                      style={{ backgroundColor: CHART_COLORS.emerald[index % 5] }}
                    >
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{city.city}</p>
                      <p className="text-xs text-muted-foreground">{city.country}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-600">{city.views}</p>
                    <p className="text-xs text-muted-foreground">vues</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Device Types */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Monitor className="h-5 w-5 text-orange-600" />
              Types d'appareils
            </CardTitle>
            <CardDescription>Répartition par type de device</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={devices}
                  dataKey="views"
                  nameKey="device"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  label={({ device, percentage }) => `${device} (${percentage.toFixed(1)}%)`}
                >
                  {devices.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS.warning[index % 5]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top Content Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-purple-600" />
            Contenu le plus performant
          </CardTitle>
          <CardDescription>Top 10 des contenus par vues</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={performance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="contentTitle" stroke="#6b7280" fontSize={11} angle={-45} textAnchor="end" height={100} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Bar dataKey="views" name="Vues" radius={[8, 8, 0, 0]}>
                {performance.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={
                      entry.contentType === 'course'
                        ? CHART_COLORS.primary[0]
                        : entry.contentType === 'exercise'
                        ? CHART_COLORS.secondary[0]
                        : CHART_COLORS.success[0]
                    }
                  />
                ))}
              </Bar>
              {performance.some((p) => p.participants) && (
                <Bar dataKey="participants" name="Participants" radius={[8, 8, 0, 0]} fill={CHART_COLORS.warning[0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
