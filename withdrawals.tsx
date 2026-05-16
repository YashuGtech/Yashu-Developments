import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Check, X, Eye, CreditCard, Copy, Clock, DollarSign } from "lucide-react";

function getStatusBadge(status: string) {
  switch (status) {
    case "pending": return <Badge className="status-pending">Pending</Badge>;
    case "approved": return <Badge className="status-approved">Approved</Badge>;
    case "rejected": return <Badge className="status-rejected">Rejected</Badge>;
    default: return <Badge>{status}</Badge>;
  }
}

export default function WithdrawalsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<any>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: withdrawals, isLoading } = useQuery({
    queryKey: ["/api/withdrawals"],
    queryFn: api.getWithdrawals,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: number; status: string; notes?: string }) =>
      api.updateWithdrawalStatus(id, status, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/withdrawals"] });
      toast({ title: "Updated", description: "Withdrawal status updated successfully." });
      setSelectedWithdrawal(null);
      setAdminNotes("");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const filtered = withdrawals?.filter(w => statusFilter === "all" || w.status === statusFilter) || [];
  const pending = withdrawals?.filter(w => w.status === "pending") || [];

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied", description: "Wallet address copied" });
  };

  const formatWallet = (w: string) => w.length > 20 ? `${w.substring(0, 10)}...${w.substring(w.length - 8)}` : w;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <header className="bg-white border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">Withdrawal Requests</h2>
            <p className="text-muted-foreground text-sm mt-0.5">
              Process user payout requests
              {pending.length > 0 && (
                <span className="ml-2 bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full">
                  {pending.length} pending
                </span>
              )}
            </p>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40 h-9">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total", value: withdrawals?.length || 0, color: "text-foreground", bg: "bg-muted/50" },
            { label: "Pending", value: pending.length, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Approved", value: withdrawals?.filter(w => w.status === "approved").length || 0, color: "text-emerald-600", bg: "bg-emerald-50" },
          ].map(s => (
            <Card key={s.label} className={`card-shadow ${s.bg} border`}>
              <CardContent className="p-4 text-center">
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-sm text-muted-foreground">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="card-shadow">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Withdrawal Requests ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4 animate-pulse">
                    <div className="w-9 h-9 bg-muted rounded-full" />
                    <div className="flex-1"><div className="h-3.5 bg-muted rounded w-32 mb-1.5" /><div className="h-3 bg-muted rounded w-48" /></div>
                    <div className="h-5 bg-muted rounded w-14" />
                    <div className="h-5 bg-muted rounded w-16" />
                  </div>
                ))}
              </div>
            ) : filtered.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="font-semibold">User</TableHead>
                      <TableHead className="font-semibold">Amount</TableHead>
                      <TableHead className="font-semibold">Wallet</TableHead>
                      <TableHead className="font-semibold">Date</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((w) => (
                      <TableRow key={w.id} className="table-row">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-violet-500 rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-white text-xs font-bold">{w.userId}</span>
                            </div>
                            <div>
                              <p className="font-medium text-sm">User #{w.userId}</p>
                              <p className="text-xs text-muted-foreground">ID: {w.userId}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <DollarSign size={14} className="text-emerald-600" />
                            <span className="font-bold text-emerald-600">{w.amount.toFixed(2)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 max-w-40">
                            <span className="font-mono text-xs text-muted-foreground truncate">{formatWallet(w.wallet)}</span>
                            <Button variant="ghost" size="sm" onClick={() => copyToClipboard(w.wallet)} className="h-6 w-6 p-0 flex-shrink-0">
                              <Copy size={11} />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Clock size={12} />
                            <span className="text-sm">{new Date(w.requestedAt).toLocaleDateString()}</span>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(w.status)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="ghost" size="sm" onClick={() => { setSelectedWithdrawal(w); setAdminNotes(""); }} className="h-8 w-8 p-0">
                                  <Eye size={15} className="text-muted-foreground" />
                                </Button>
                              </DialogTrigger>
                              {selectedWithdrawal?.id === w.id && (
                                <DialogContent className="max-w-md">
                                  <DialogHeader>
                                    <DialogTitle className="flex items-center gap-2">
                                      <CreditCard size={18} className="text-primary" />
                                      Withdrawal #{w.id}
                                    </DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-3">
                                      <div className="bg-muted/30 p-3 rounded-lg">
                                        <p className="text-xs text-muted-foreground">User ID</p>
                                        <p className="font-semibold">{w.userId}</p>
                                      </div>
                                      <div className="bg-muted/30 p-3 rounded-lg">
                                        <p className="text-xs text-muted-foreground">Amount</p>
                                        <p className="font-bold text-emerald-600">${w.amount.toFixed(2)}</p>
                                      </div>
                                    </div>
                                    <div>
                                      <p className="text-xs text-muted-foreground mb-1">Wallet Address</p>
                                      <div className="flex items-center gap-2 bg-muted/30 p-2 rounded font-mono text-sm break-all">
                                        {w.wallet}
                                        <Button variant="ghost" size="sm" onClick={() => copyToClipboard(w.wallet)} className="flex-shrink-0 h-6 w-6 p-0">
                                          <Copy size={12} />
                                        </Button>
                                      </div>
                                    </div>
                                    <div>
                                      <p className="text-xs text-muted-foreground mb-1">Status</p>
                                      {getStatusBadge(w.status)}
                                    </div>
                                    {w.adminNotes && (
                                      <div>
                                        <p className="text-xs text-muted-foreground mb-1">Admin Notes</p>
                                        <p className="text-sm bg-muted/30 p-2 rounded">{w.adminNotes}</p>
                                      </div>
                                    )}
                                    {w.status === "pending" && (
                                      <>
                                        <div>
                                          <p className="text-xs text-muted-foreground mb-1">Notes (optional)</p>
                                          <Textarea value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} placeholder="Add notes..." className="text-sm" rows={2} />
                                        </div>
                                        <div className="flex gap-2">
                                          <Button onClick={() => updateMutation.mutate({ id: w.id, status: "approved", notes: adminNotes })} disabled={updateMutation.isPending} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white">
                                            <Check size={14} className="mr-1.5" /> Approve
                                          </Button>
                                          <Button onClick={() => updateMutation.mutate({ id: w.id, status: "rejected", notes: adminNotes })} disabled={updateMutation.isPending} variant="destructive" className="flex-1">
                                            <X size={14} className="mr-1.5" /> Reject
                                          </Button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </DialogContent>
                              )}
                            </Dialog>
                            {w.status === "pending" && (
                              <>
                                <Button size="sm" className="h-8 px-2 bg-emerald-500 hover:bg-emerald-600 text-white" onClick={() => updateMutation.mutate({ id: w.id, status: "approved" })} disabled={updateMutation.isPending}>
                                  <Check size={13} />
                                </Button>
                                <Button size="sm" variant="destructive" className="h-8 px-2" onClick={() => updateMutation.mutate({ id: w.id, status: "rejected" })} disabled={updateMutation.isPending}>
                                  <X size={13} />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-14 text-muted-foreground">
                <CreditCard size={56} className="mx-auto mb-4 opacity-20" />
                <h3 className="text-base font-medium mb-1">
                  {statusFilter === "all" ? "No withdrawal requests" : `No ${statusFilter} withdrawals`}
                </h3>
                <p className="text-sm">Withdrawal requests from users will appear here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
