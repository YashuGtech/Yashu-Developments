import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Users, UserCheck, Share2, DollarSign, TrendingUp, Activity, Rocket, Coins, Clock, ArrowUpRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";

function StatCard({ title, value, subtitle, icon: Icon, iconBg, trend }: {
  title: string; value: string; subtitle?: string; icon: any; iconBg: string; trend?: string;
}) {
  return (
    <Card className="card-shadow hover:card-shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            <p className="text-3xl font-bold text-foreground mt-1">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
            {trend && (
              <div className="flex items-center gap-1 mt-2">
                <ArrowUpRight size={12} className="text-green-500" />
                <span className="text-xs text-green-600 font-medium">{trend}</span>
              </div>
            )}
          </div>
          <div className={`w-12 h-12 ${iconBg} rounded-xl flex items-center justify-center flex-shrink-0`}>
            <Icon size={22} className="text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [, setLocation] = useLocation();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/users/stats"],
    queryFn: api.getUserStats,
  });

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["/api/users"],
    queryFn: api.getUsers,
  });

  const { data: pendingWithdrawals } = useQuery({
    queryKey: ["/api/withdrawals/pending"],
    queryFn: api.getPendingWithdrawals,
  });

  const { data: pendingTge } = useQuery({
    queryKey: ["/api/tge-requests/pending"],
    queryFn: api.getPendingTgeRequests,
  });

  const { data: pendingPresale } = useQuery({
    queryKey: ["/api/presale-requests/pending"],
    queryFn: api.getPendingPresaleRequests,
  });

  const { data: announcements } = useQuery({
    queryKey: ["/api/announcements"],
    queryFn: api.getAnnouncements,
  });

  if (statsLoading) {
    return (
      <div className="flex-1 p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded-lg w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-muted rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  const recentUsers = users?.slice(0, 6) || [];
  const totalPending = (pendingWithdrawals?.length || 0) + (pendingTge?.length || 0) + (pendingPresale?.length || 0);

  // Circulating supply from DB stats
  const circulatingGtc = stats?.totalBalance || 0;
  // GTC price: 1 GTC = 0.001 USDT (adjust via settings later)
  const GTC_PRICE = 0.001;
  const circulatingUsdt = circulatingGtc * GTC_PRICE;

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="bg-white border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">Dashboard</h2>
            <p className="text-muted-foreground text-sm mt-0.5">Welcome back — here's what's happening with your bot</p>
          </div>
          <div className="flex items-center gap-3">
            {totalPending > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg">
                <Clock size={14} className="text-amber-600" />
                <span className="text-sm text-amber-700 font-medium">{totalPending} pending actions</span>
              </div>
            )}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-green-700">Bot Online</span>
            </div>
            <Button onClick={() => setLocation("/announcements")} className="btn-primary text-sm" size="sm">
              <TrendingUp size={14} className="mr-1.5" />
              Announce
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Circulating Supply Banner */}
        <div className="rounded-xl p-4 border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow">
                <Zap size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Current Circulating Supply</p>
                <p className="text-xl font-bold text-amber-900 mt-0.5">
                  {circulatingGtc.toLocaleString()} GTC
                  <span className="text-sm font-medium text-amber-600 ml-2">
                    = ${circulatingUsdt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-xs text-amber-600 font-medium">Total Users</p>
                <p className="text-xl font-bold text-amber-900">{(stats?.totalUsers || 0).toLocaleString()}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-amber-600 font-medium">Active Today</p>
                <p className="text-xl font-bold text-amber-900">{(stats?.activeToday || 0).toLocaleString()}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-amber-600 font-medium">GTC Price</p>
                <p className="text-xl font-bold text-amber-900">${GTC_PRICE}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="Total Users"
            value={stats?.totalUsers.toLocaleString() || "0"}
            subtitle="Registered users"
            icon={Users}
            iconBg="bg-blue-500"
          />
          <StatCard
            title="Active Today"
            value={stats?.activeToday.toLocaleString() || "0"}
            subtitle="Users active in last 24h"
            icon={UserCheck}
            iconBg="bg-violet-500"
          />
          <StatCard
            title="Total Referrals"
            value={stats?.totalReferrals.toLocaleString() || "0"}
            subtitle="All-time referrals"
            icon={Share2}
            iconBg="bg-pink-500"
          />
          <StatCard
            title="Total Paid Out"
            value={`$${(stats?.totalPaidOut || 0).toFixed(2)}`}
            subtitle="Approved withdrawals"
            icon={DollarSign}
            iconBg="bg-emerald-500"
          />
        </div>

        {/* Pending Actions */}
        {totalPending > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(pendingWithdrawals?.length || 0) > 0 && (
              <button onClick={() => setLocation("/withdrawals")} className="flex items-center gap-3 p-4 bg-orange-50 border border-orange-200 rounded-xl hover:bg-orange-100 transition-colors text-left">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                  <DollarSign size={18} className="text-orange-600" />
                </div>
                <div>
                  <p className="font-semibold text-orange-800">{pendingWithdrawals?.length} Withdrawals</p>
                  <p className="text-xs text-orange-600">Awaiting review</p>
                </div>
              </button>
            )}
            {(pendingTge?.length || 0) > 0 && (
              <button onClick={() => setLocation("/tge-requests")} className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 transition-colors text-left">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Rocket size={18} className="text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-blue-800">{pendingTge?.length} TGE Requests</p>
                  <p className="text-xs text-blue-600">Awaiting approval</p>
                </div>
              </button>
            )}
            {(pendingPresale?.length || 0) > 0 && (
              <button onClick={() => setLocation("/presale-requests")} className="flex items-center gap-3 p-4 bg-violet-50 border border-violet-200 rounded-xl hover:bg-violet-100 transition-colors text-left">
                <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center">
                  <Coins size={18} className="text-violet-600" />
                </div>
                <div>
                  <p className="font-semibold text-violet-800">{pendingPresale?.length} Presale Requests</p>
                  <p className="text-xs text-violet-600">Awaiting approval</p>
                </div>
              </button>
            )}
          </div>
        )}

        {/* Recent Users + Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 card-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Recent Users</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setLocation("/users")} className="text-primary text-xs">
                  View all →
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="space-y-3">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="w-9 h-9 bg-muted rounded-full" />
                      <div className="flex-1"><div className="h-3.5 bg-muted rounded w-32 mb-1" /><div className="h-3 bg-muted rounded w-20" /></div>
                      <div className="h-3.5 bg-muted rounded w-12" />
                    </div>
                  ))}
                </div>
              ) : recentUsers.length > 0 ? (
                <div className="space-y-1">
                  {recentUsers.map((user) => (
                    <div key={user.id} className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-muted/40 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-violet-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white font-semibold text-xs">
                            {(user.firstName?.[0] || user.username?.[0] || "U").toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-sm text-foreground">
                            {user.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : user.username || "Anonymous"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Joined {new Date(user.joinedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-orange-600">{(user.balance || 0).toLocaleString()} GTC</p>
                        <div className="flex items-center gap-1 justify-end">
                          <Share2 size={10} className="text-muted-foreground" />
                          <p className="text-xs text-muted-foreground">{user.referrals}</p>
                          {user.tgeJoined && <Badge className="text-xs bg-blue-100 text-blue-700 border-blue-200 py-0 px-1">TGE</Badge>}
                          {user.presaleJoined && <Badge className="text-xs bg-violet-100 text-violet-700 border-violet-200 py-0 px-1">PS</Badge>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users size={40} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No users yet. Upload your bot database via Manager Panel.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="card-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: "Send Announcement", icon: TrendingUp, href: "/announcements", color: "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200" },
                { label: "TGE Requests", icon: Rocket, href: "/tge-requests", color: "bg-violet-50 hover:bg-violet-100 text-violet-700 border-violet-200", badge: pendingTge?.length },
                { label: "Presale Requests", icon: Coins, href: "/presale-requests", color: "bg-pink-50 hover:bg-pink-100 text-pink-700 border-pink-200", badge: pendingPresale?.length },
                { label: "Referral Leaderboard", icon: Activity, href: "/leaderboard", color: "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200" },
                { label: "Manage Users", icon: Users, href: "/users", color: "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200" },
              ].map((action) => (
                <button
                  key={action.href}
                  onClick={() => setLocation(action.href)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${action.color}`}
                >
                  <div className="flex items-center gap-2">
                    <action.icon size={15} />
                    <span>{action.label}</span>
                  </div>
                  {action.badge ? (
                    <span className="bg-white/80 text-current text-xs font-bold px-1.5 py-0.5 rounded-full border">{action.badge}</span>
                  ) : (
                    <ArrowUpRight size={13} className="opacity-50" />
                  )}
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent Announcements */}
        {announcements && announcements.length > 0 && (
          <Card className="card-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Recent Announcements</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setLocation("/announcements")} className="text-primary text-xs">
                  View all →
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {announcements.slice(0, 3).map((a) => (
                  <div key={a.id} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      <TrendingUp size={14} className="text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{a.content.substring(0, 80)}{a.content.length > 80 ? "..." : ""}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-muted-foreground">{new Date(a.sentAt).toLocaleDateString()}</span>
                        <span className="text-xs text-emerald-600 font-medium">✓ {a.recipientCount} recipients</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
