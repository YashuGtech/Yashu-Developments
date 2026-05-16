import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type PresaleRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Check, X, Eye, Coins, Copy, DollarSign } from "lucide-react";

function getStatusBadge(status: string) {
  switch (status) {
    case "pending": return <Badge className="status-pending">Pending</Badge>;
    case "approved": return <Badge className="status-approved">Approved</Badge>;
    case "rejected": return <Badge className="status-rejected">Rejected</Badge>;
    default: return <Badge className="status-pending">{status}</Badge>;
  }
}

function getUserName(req: PresaleRequest) {
  if (!req.user) return `User #${req.userId}`;
  if (req.user.firstName) return `${req.user.firstName} ${req.user.lastName || ""}`.trim();
  return req.user.username || `User #${req.userId}`;
}

export default function PresaleRequestsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedRequest, setSelectedRequest] = useState<PresaleRequest | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: requests, isLoading } = useQuery({
    queryKey: ["/api/presale-requests"],
    queryFn: api.getPresaleRequests,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: number; status: string; notes?: string }) =>
      api.updatePresaleRequestStatus(id, status, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/presale-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Success", description: "Presale request updated" });
      setSelectedRequest(null);
      setAdminNotes("");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const filtered = requests?.filter(r => statusFilter === "all" || r.status === statusFilter) || [];
  const pendingCount = requests?.filter(r => r.status === "pending").length || 0;

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied", description: `${label} copied to clipboard` });
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-2">
              <Coins className="text-secondary" size={24} />
              Presale Requests
            </h2>
            <p className="text-muted-foreground mt-1">
              Manage presale participation requests (+10 USDT bonus on approval)
              {pendingCount > 0 && (
                <span className="ml-2 bg-yellow-500/20 text-yellow-500 text-xs px-2 py-0.5 rounded-full">
                  {pendingCount} pending
                </span>
              )}
            </p>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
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

      <div className="flex-1 overflow-y-auto p-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: "Total Requests", value: requests?.length || 0, color: "text-foreground" },
            { label: "Pending Review", value: pendingCount, color: "text-yellow-500" },
            { label: "Approved", value: requests?.filter(r => r.status === "approved").length || 0, color: "text-accent" },
          ].map(stat => (
            <Card key={stat.label} className="text-center py-4">
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Presale Requests ({filtered.length})</span>
              <div className="flex items-center text-sm text-muted-foreground font-normal">
                <DollarSign size={14} className="text-accent mr-1" />
                +10 USDT credited on approval
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted/30 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : filtered.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>OxaPay Track</TableHead>
                      <TableHead>TX Hash</TableHead>
                      <TableHead>Balance</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((req) => (
                      <TableRow key={req.id} className="table-row">
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div className="w-9 h-9 bg-gradient-to-br from-secondary to-primary rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-white font-semibold text-xs">
                                {getUserName(req)[0]?.toUpperCase() || "U"}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{getUserName(req)}</p>
                              <p className="text-xs text-muted-foreground">
                                @{req.user?.username || `id_${req.userId}`}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {req.oxapayTrack ? (
                            <div className="flex items-center space-x-1">
                              <span className="font-mono text-xs text-muted-foreground truncate max-w-24">
                                {req.oxapayTrack}
                              </span>
                              <Button variant="ghost" size="sm" onClick={() => copyText(req.oxapayTrack!, "Track ID")}>
                                <Copy size={10} />
                              </Button>
                            </div>
                          ) : <span className="text-muted-foreground text-xs">—</span>}
                        </TableCell>
                        <TableCell>
                          {req.txHash ? (
                            <div className="flex items-center space-x-1">
                              <span className="font-mono text-xs text-muted-foreground truncate max-w-24">
                                {req.txHash.substring(0, 10)}...
                              </span>
                              <Button variant="ghost" size="sm" onClick={() => copyText(req.txHash!, "TX Hash")}>
                                <Copy size={10} />
                              </Button>
                            </div>
                          ) : <span className="text-muted-foreground text-xs">—</span>}
                        </TableCell>
                        <TableCell>
                          <span className="font-medium text-accent">${req.user?.balance?.toFixed(2) || "0.00"}</span>
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground text-sm">
                            {new Date(req.createdAt).toLocaleDateString()}
                          </span>
                        </TableCell>
                        <TableCell>{getStatusBadge(req.status)}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="ghost" size="sm" onClick={() => { setSelectedRequest(req); setAdminNotes(""); }}>
                                  <Eye size={16} className="text-muted-foreground hover:text-foreground" />
                                </Button>
                              </DialogTrigger>
                              {selectedRequest?.id === req.id && (
                                <DialogContent className="max-w-lg">
                                  <DialogHeader>
                                    <DialogTitle className="flex items-center gap-2">
                                      <Coins className="text-secondary" size={18} />
                                      Presale Request #{req.id}
                                    </DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4 mt-2">
                                    <div className="grid grid-cols-2 gap-4">
                                      <div>
                                        <p className="text-xs text-muted-foreground">User</p>
                                        <p className="font-medium">{getUserName(req)}</p>
                                      </div>
                                      <div>
                                        <p className="text-xs text-muted-foreground">Current Balance</p>
                                        <p className="font-medium text-accent">${req.user?.balance?.toFixed(2) || "0.00"}</p>
                                      </div>
                                      <div>
                                        <p className="text-xs text-muted-foreground">Status</p>
                                        {getStatusBadge(req.status)}
                                      </div>
                                      <div>
                                        <p className="text-xs text-muted-foreground">Date</p>
                                        <p className="text-sm">{new Date(req.createdAt).toLocaleString()}</p>
                                      </div>
                                    </div>
                                    <div className="bg-secondary/10 border border-secondary/20 rounded-lg p-3">
                                      <p className="text-secondary text-sm font-medium">
                                        ✨ Approval gives +10 USDT bonus to user's balance
                                      </p>
                                    </div>
                                    {req.oxapayTrack && (
                                      <div>
                                        <p className="text-xs text-muted-foreground mb-1">OxaPay Track ID</p>
                                        <div className="flex items-center gap-2 bg-muted/30 p-2 rounded font-mono text-sm break-all">
                                          {req.oxapayTrack}
                                          <Button variant="ghost" size="sm" onClick={() => copyText(req.oxapayTrack!, "Track ID")}>
                                            <Copy size={12} />
                                          </Button>
                                        </div>
                                      </div>
                                    )}
                                    {req.txHash && (
                                      <div>
                                        <p className="text-xs text-muted-foreground mb-1">TX Hash</p>
                                        <div className="flex items-center gap-2 bg-muted/30 p-2 rounded font-mono text-sm break-all">
                                          {req.txHash}
                                          <Button variant="ghost" size="sm" onClick={() => copyText(req.txHash!, "TX Hash")}>
                                            <Copy size={12} />
                                          </Button>
                                        </div>
                                      </div>
                                    )}
                                    {req.adminNotes && (
                                      <div>
                                        <p className="text-xs text-muted-foreground mb-1">Admin Notes</p>
                                        <p className="text-sm bg-muted/30 p-2 rounded">{req.adminNotes}</p>
                                      </div>
                                    )}
                                    {req.status === "pending" && (
                                      <>
                                        <div>
                                          <p className="text-xs text-muted-foreground mb-1">Admin Notes (Optional)</p>
                                          <Textarea
                                            value={adminNotes}
                                            onChange={(e) => setAdminNotes(e.target.value)}
                                            placeholder="Add notes about this request..."
                                            className="text-sm"
                                          />
                                        </div>
                                        <div className="flex gap-2">
                                          <Button
                                            onClick={() => updateMutation.mutate({ id: req.id, status: "approved", notes: adminNotes })}
                                            disabled={updateMutation.isPending}
                                            className="flex-1 bg-accent hover:bg-accent/80"
                                          >
                                            <Check className="mr-2" size={14} />
                                            Approve (+10 USDT)
                                          </Button>
                                          <Button
                                            onClick={() => updateMutation.mutate({ id: req.id, status: "rejected", notes: adminNotes })}
                                            disabled={updateMutation.isPending}
                                            variant="destructive"
                                            className="flex-1"
                                          >
                                            <X className="mr-2" size={14} />
                                            Reject
                                          </Button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </DialogContent>
                              )}
                            </Dialog>
                            {req.status === "pending" && (
                              <>
                                <Button
                                  size="sm"
                                  className="bg-accent hover:bg-accent/80 text-accent-foreground"
                                  onClick={() => updateMutation.mutate({ id: req.id, status: "approved" })}
                                  disabled={updateMutation.isPending}
                                >
                                  <Check size={14} />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => updateMutation.mutate({ id: req.id, status: "rejected" })}
                                  disabled={updateMutation.isPending}
                                >
                                  <X size={14} />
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
              <div className="text-center py-12 text-muted-foreground">
                <Coins size={64} className="mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">
                  {statusFilter === "all" ? "No presale requests yet" : `No ${statusFilter} presale requests`}
                </h3>
                <p className="text-sm">Presale participation requests will appear here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
