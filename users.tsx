import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Download, Users, Share2, DollarSign, UserCheck } from "lucide-react";

export default function UsersPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: users, isLoading } = useQuery({
    queryKey: ["/api/users"],
    queryFn: api.getUsers,
  });

  const { data: stats } = useQuery({
    queryKey: ["/api/users/stats"],
    queryFn: api.getUserStats,
  });

  const filteredUsers = users?.filter(user => {
    const q = searchTerm.toLowerCase();
    return (
      user.username?.toLowerCase().includes(q) ||
      user.firstName?.toLowerCase().includes(q) ||
      user.lastName?.toLowerCase().includes(q) ||
      user.telegramId.includes(q)
    );
  }) || [];

  const formatName = (user: any) => {
    if (user.firstName) return `${user.firstName} ${user.lastName || ""}`.trim();
    return user.username || "Anonymous";
  };

  const getInitials = (user: any) => {
    if (user.firstName) return (user.firstName[0] + (user.lastName?.[0] || "")).toUpperCase();
    if (user.username) return user.username.substring(0, 2).toUpperCase();
    return "AU";
  };

  const exportUsers = () => {
    if (!users) return;
    const csv = [
      ["ID", "Telegram ID", "Name", "Username", "Balance", "Referrals", "TGE", "Presale", "Joined", "Status"].join(","),
      ...users.map(u => [
        u.id, u.telegramId, formatName(u), u.username || "",
        u.balance.toFixed(2), u.referrals,
        u.tgeJoined ? "Yes" : "No", u.presaleJoined ? "Yes" : "No",
        new Date(u.joinedAt).toLocaleDateString(),
        u.isActive ? "Active" : "Inactive"
      ].join(","))
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `users-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <header className="bg-white border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">User Management</h2>
            <p className="text-muted-foreground text-sm mt-0.5">View and manage all registered bot users</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-muted-foreground" size={15} />
              <Input
                type="search"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-56 h-9"
              />
            </div>
            <Button onClick={exportUsers} size="sm" className="btn-primary h-9">
              <Download size={14} className="mr-1.5" />
              Export CSV
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {/* Summary row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Total Users", value: stats?.totalUsers || 0, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Active Today", value: stats?.activeToday || 0, icon: UserCheck, color: "text-violet-600", bg: "bg-violet-50" },
            { label: "Total Referrals", value: stats?.totalReferrals || 0, icon: Share2, color: "text-pink-600", bg: "bg-pink-50" },
            { label: "Paid Out", value: `$${(stats?.totalPaidOut || 0).toFixed(2)}`, icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-50" },
          ].map(s => (
            <Card key={s.label} className="card-shadow">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <s.icon size={18} className={s.color} />
                </div>
                <div>
                  <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="card-shadow">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              <span>All Users ({filteredUsers.length})</span>
              {searchTerm && <span className="text-sm font-normal text-muted-foreground">of {users?.length || 0} total</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4 animate-pulse">
                    <div className="w-9 h-9 bg-muted rounded-full" />
                    <div className="flex-1"><div className="h-3.5 bg-muted rounded w-36 mb-1.5" /><div className="h-3 bg-muted rounded w-24" /></div>
                    <div className="h-3.5 bg-muted rounded w-12" />
                    <div className="h-3.5 bg-muted rounded w-8" />
                    <div className="h-5 bg-muted rounded w-14" />
                  </div>
                ))}
              </div>
            ) : filteredUsers.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="font-semibold">User</TableHead>
                      <TableHead className="font-semibold">Telegram ID</TableHead>
                      <TableHead className="font-semibold">Balance</TableHead>
                      <TableHead className="font-semibold">Referrals</TableHead>
                      <TableHead className="font-semibold">Memberships</TableHead>
                      <TableHead className="font-semibold">Joined</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id} className="table-row">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-violet-500 rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-white font-semibold text-xs">{getInitials(user)}</span>
                            </div>
                            <div>
                              <p className="font-medium text-sm text-foreground">{formatName(user)}</p>
                              <p className="text-xs text-muted-foreground">@{user.username || "—"}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-xs text-muted-foreground">{user.telegramId}</span>
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold text-emerald-600">${user.balance.toFixed(2)}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Share2 size={12} className="text-muted-foreground" />
                            <span className="font-medium">{user.referrals}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {user.tgeJoined && <Badge className="text-xs bg-blue-100 text-blue-700 border-blue-200 py-0">TGE</Badge>}
                            {user.presaleJoined && <Badge className="text-xs bg-violet-100 text-violet-700 border-violet-200 py-0">Presale</Badge>}
                            {!user.tgeJoined && !user.presaleJoined && <span className="text-xs text-muted-foreground">—</span>}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">{new Date(user.joinedAt).toLocaleDateString()}</span>
                        </TableCell>
                        <TableCell>
                          <Badge className={user.isActive ? "status-active" : "status-pending"}>
                            {user.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-16 text-muted-foreground">
                <Users size={56} className="mx-auto mb-4 opacity-20" />
                <h3 className="text-base font-medium mb-1">{searchTerm ? "No users found" : "No users yet"}</h3>
                <p className="text-sm">{searchTerm ? "Try a different search term" : "Users will appear here once they start your bot"}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
