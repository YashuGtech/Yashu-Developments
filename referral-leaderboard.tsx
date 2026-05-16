import { useQuery } from "@tanstack/react-query";
import { api, type User } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, Users, Share2, DollarSign } from "lucide-react";

function getRankIcon(rank: number) {
  if (rank === 1) return <Trophy className="text-yellow-400" size={20} />;
  if (rank === 2) return <Medal className="text-gray-400" size={20} />;
  if (rank === 3) return <Award className="text-amber-600" size={20} />;
  return <span className="text-muted-foreground font-bold text-sm w-5 text-center">#{rank}</span>;
}

function getRankBg(rank: number) {
  if (rank === 1) return "bg-yellow-500/10 border-yellow-500/30";
  if (rank === 2) return "bg-gray-500/10 border-gray-500/30";
  if (rank === 3) return "bg-amber-600/10 border-amber-600/30";
  return "bg-muted/20 border-border";
}

function getInitials(user: User) {
  if (user.firstName) return (user.firstName[0] + (user.lastName?.[0] || "")).toUpperCase();
  if (user.username) return user.username.substring(0, 2).toUpperCase();
  return "U";
}

function formatName(user: User) {
  if (user.firstName) return `${user.firstName} ${user.lastName || ""}`.trim();
  return user.username || `User #${user.id}`;
}

export default function ReferralLeaderboardPage() {
  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ["/api/users/leaderboard"],
    queryFn: () => api.getReferralLeaderboard(50),
  });

  const { data: stats } = useQuery({
    queryKey: ["/api/users/stats"],
    queryFn: api.getUserStats,
  });

  const top3 = leaderboard?.slice(0, 3) || [];
  const rest = leaderboard?.slice(3) || [];

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-2">
              <Trophy className="text-yellow-400" size={24} />
              Referral Leaderboard
            </h2>
            <p className="text-muted-foreground mt-1">Top referrers ranked by total referrals</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-accent/10 border border-accent/20 rounded-lg">
            <Users size={16} className="text-accent" />
            <span className="text-sm font-medium text-accent">{stats?.totalReferrals || 0} Total Referrals</span>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        {/* Top 3 Podium */}
        {!isLoading && top3.length > 0 && (
          <div className="mb-8">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-4">Top Performers</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[top3[1], top3[0], top3[2]].filter(Boolean).map((user, displayIndex) => {
                const actualRank = user?.rank as number;
                const isFirst = actualRank === 1;
                return (
                  <div
                    key={user?.id}
                    className={`relative rounded-2xl border p-6 text-center transition-all ${
                      isFirst
                        ? "bg-yellow-500/10 border-yellow-500/30 scale-105 shadow-lg shadow-yellow-500/10"
                        : actualRank === 2
                        ? "bg-gray-500/10 border-gray-500/30"
                        : "bg-amber-600/10 border-amber-600/30"
                    }`}
                  >
                    {isFirst && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-yellow-400 text-black text-xs font-bold px-2 py-1 rounded-full">CHAMPION</span>
                      </div>
                    )}
                    <div className="flex justify-center mb-3">
                      {getRankIcon(actualRank)}
                    </div>
                    <div className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-3 ${
                      isFirst ? "bg-yellow-400 text-black" : "bg-gradient-to-br from-primary to-secondary text-white"
                    }`}>
                      <span className="font-bold text-lg">{getInitials(user!)}</span>
                    </div>
                    <p className="font-semibold text-foreground">{formatName(user!)}</p>
                    <p className="text-xs text-muted-foreground">@{user?.username || `id_${user?.id}`}</p>
                    <div className="mt-3 space-y-1">
                      <div className="flex items-center justify-center gap-1">
                        <Share2 size={12} className="text-primary" />
                        <span className="text-lg font-bold text-primary">{user?.referrals}</span>
                        <span className="text-xs text-muted-foreground">referrals</span>
                      </div>
                      <div className="flex items-center justify-center gap-1">
                        <DollarSign size={12} className="text-accent" />
                        <span className="text-sm font-medium text-accent">${user?.balance.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Full Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy size={18} className="text-yellow-400" />
              Full Leaderboard
              {leaderboard && <Badge className="ml-2 bg-primary/10 text-primary">{leaderboard.length} users</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted/30 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : leaderboard && leaderboard.length > 0 ? (
              <div className="space-y-2">
                {leaderboard.map((user) => (
                  <div
                    key={user.id}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all hover:border-muted ${getRankBg(user.rank!)}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 flex justify-center flex-shrink-0">
                        {getRankIcon(user.rank!)}
                      </div>
                      <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-semibold text-sm">{getInitials(user)}</span>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{formatName(user)}</p>
                        <p className="text-xs text-muted-foreground">
                          @{user.username || `id_${user.id}`}
                          {user.tgeJoined && (
                            <span className="ml-2 text-primary">TGE</span>
                          )}
                          {user.presaleJoined && (
                            <span className="ml-1 text-secondary">Presale</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-right">
                      <div>
                        <p className="text-xs text-muted-foreground">Referrals</p>
                        <div className="flex items-center gap-1">
                          <Share2 size={12} className="text-primary" />
                          <span className="font-bold text-primary">{user.referrals}</span>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Earned</p>
                        <div className="flex items-center gap-1">
                          <DollarSign size={12} className="text-accent" />
                          <span className="font-bold text-accent">${(user.referrals * 0.1).toFixed(2)}</span>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Balance</p>
                        <span className="font-medium text-foreground">${user.balance.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Trophy size={64} className="mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">No referrals yet</h3>
                <p className="text-sm">The leaderboard will populate as users refer friends</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
