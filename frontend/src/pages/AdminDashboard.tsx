import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  RefreshCw,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/components/AppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  deleteAdminUser,
  fetchAdminDaily,
  fetchAdminEvents,
  fetchAdminOverview,
  fetchAdminSystem,
  fetchAdminUsers,
  updateAdminUser,
  type AdminDailyMetric,
  type AdminEventRow,
  type AdminOverview,
  type AdminSystemInfo,
  type AdminUserRow,
} from '@/lib/admin-api';
import { getAuthUser } from '@/lib/auth';

export function AdminDashboard() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [daily, setDaily] = useState<AdminDailyMetric[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [events, setEvents] = useState<AdminEventRow[]>([]);
  const [eventTotal, setEventTotal] = useState(0);
  const [system, setSystem] = useState<AdminSystemInfo | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, dl, us, ev, sys] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminDaily(14),
        fetchAdminUsers(page, search),
        fetchAdminEvents(75),
        fetchAdminSystem(),
      ]);
      setOverview(ov);
      setDaily(dl);
      setUsers(us.users);
      setUserTotal(us.total);
      setEvents(ev.events);
      setEventTotal(ev.total);
      setSystem(sys);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const planChartData = overview
    ? Object.entries(overview.plan_breakdown).map(([name, value]) => ({ name, value }))
    : [];

  const eventChartData = overview
    ? Object.entries(overview.event_breakdown)
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 8)
        .map(([name, value]) => ({ name, value }))
    : [];

  const handleUserUpdate = async (user: AdminUserRow, patch: { plan?: string; role?: string }) => {
    try {
      await updateAdminUser(user.id, patch);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleUserDelete = async (userId: string) => {
    if (!confirm('Delete this user and all their data?')) return;
    try {
      await deleteAdminUser(userId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const adminEmail = getAuthUser()?.email;

  return (
    <AppShell
      title="Admin"
      subtitle="Operations & analytics"
      backTo="/dashboard"
      actions={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      }
    >
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <p className="text-sm text-muted-foreground">
          Signed in as <strong className="text-foreground">{adminEmail}</strong> — full platform access.
        </p>

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="py-4 text-sm text-destructive">{error}</CardContent>
          </Card>
        )}

        <Tabs defaultValue="overview">
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            {overview && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <KpiCard label="Total users" value={overview.total_users} />
                  <KpiCard label="Admins" value={overview.total_admins} />
                  <KpiCard label="Synced decisions" value={overview.total_decisions} />
                  <KpiCard label="Product events" value={overview.total_events} />
                  <KpiCard label="Signups (7d)" value={overview.users_last_7_days} accent />
                  <KpiCard label="Events (7d)" value={overview.events_last_7_days} accent />
                  <KpiCard label="Deleted sync rows" value={overview.total_deleted_decisions} />
                </div>

                <div className="grid lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" /> Plan distribution
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="h-64">
                      {planChartData.length === 0 ? (
                        <EmptyChart />
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={planChartData}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis dataKey="name" fontSize={12} />
                            <YAxis allowDecimals={false} fontSize={12} />
                            <Tooltip />
                            <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Activity className="h-4 w-4" /> Top events
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="h-64">
                      {eventChartData.length === 0 ? (
                        <EmptyChart />
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={eventChartData} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis type="number" allowDecimals={false} fontSize={12} />
                            <YAxis type="category" dataKey="name" width={120} fontSize={11} />
                            <Tooltip />
                            <Bar dataKey="value" fill="hsl(175 60% 40%)" radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Daily activity (14 days)</CardTitle>
                    <CardDescription>Signups vs product events</CardDescription>
                  </CardHeader>
                  <CardContent className="h-72">
                    {daily.length === 0 ? (
                      <EmptyChart />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={daily}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                          <XAxis dataKey="date" fontSize={11} tickFormatter={d => d.slice(5)} />
                          <YAxis allowDecimals={false} fontSize={12} />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="signups" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                          <Line type="monotone" dataKey="events" stroke="hsl(175 60% 40%)" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          <TabsContent value="users" className="space-y-4 mt-6">
            <div className="flex flex-wrap gap-3">
              <Input
                placeholder="Search email or name…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="max-w-sm"
              />
              <Button variant="secondary" onClick={() => { setPage(1); void load(); }}>
                Search
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4" /> Users ({userTotal})
                </CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-4">User</th>
                      <th className="py-2 pr-4">Plan</th>
                      <th className="py-2 pr-4">Role</th>
                      <th className="py-2 pr-4">Decisions</th>
                      <th className="py-2 pr-4">Events</th>
                      <th className="py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id} className="border-b last:border-0">
                        <td className="py-3 pr-4">
                          <p className="font-medium">{u.display_name}</p>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            className="border rounded px-2 py-1 bg-background text-xs"
                            value={u.plan}
                            onChange={e => void handleUserUpdate(u, { plan: e.target.value })}
                          >
                            <option value="free">free</option>
                            <option value="premium">premium</option>
                            <option value="business">business</option>
                          </select>
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            className="border rounded px-2 py-1 bg-background text-xs"
                            value={u.role}
                            onChange={e => void handleUserUpdate(u, { role: e.target.value })}
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="py-3 pr-4">{u.decision_count}</td>
                        <td className="py-3 pr-4">{u.event_count}</td>
                        <td className="py-3">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => void handleUserDelete(u.id)}
                            aria-label="Delete user"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {userTotal > 20 && (
                  <div className="flex gap-2 mt-4">
                    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page * 20 >= userTotal}
                      onClick={() => setPage(p => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="events" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent events ({eventTotal} total)</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-4">Time</th>
                      <th className="py-2 pr-4">Event</th>
                      <th className="py-2 pr-4">User</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map(e => (
                      <tr key={e.id} className="border-b last:border-0">
                        <td className="py-2 pr-4 text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(e.created_at).toLocaleString()}
                        </td>
                        <td className="py-2 pr-4">
                          <Badge variant="secondary">{e.event_name}</Badge>
                        </td>
                        <td className="py-2 pr-4 text-xs">{e.user_email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="mt-6">
            {system && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Shield className="h-4 w-4" /> System
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-4 text-sm">
                  <InfoRow label="App" value={system.app_name} />
                  <InfoRow label="Database" value={system.database_url} />
                  <InfoRow label="Dev mode" value={system.dev_mode ? 'Yes' : 'No'} />
                  <InfoRow label="Admin emails configured" value={String(system.admin_emails_configured)} />
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </AppShell>
  );
}

function KpiCard({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <Card className={accent ? 'border-primary/30 bg-accent/20' : undefined}>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-serif">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function EmptyChart() {
  return (
    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
      No data yet
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs uppercase tracking-wide">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
