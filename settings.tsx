import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Hash, X, Plus, Lock, Eye, EyeOff } from "lucide-react";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Confirm your new password"),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type ChangePasswordData = z.infer<typeof changePasswordSchema>;

export default function Settings() {
  const [newChannelUsername, setNewChannelUsername] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: channels, isLoading: channelsLoading } = useQuery({
    queryKey: ["/api/channels"],
    queryFn: api.getRequiredChannels,
  });

  const passForm = useForm<ChangePasswordData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data: ChangePasswordData) => api.changePassword(data.currentPassword, data.newPassword),
    onSuccess: () => {
      toast({ title: "Password changed", description: "Your admin password has been updated." });
      passForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const addChannelMutation = useMutation({
    mutationFn: (u: string) => api.addRequiredChannel(u),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels"] });
      setNewChannelUsername("");
      toast({ title: "Channel added" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteChannelMutation = useMutation({
    mutationFn: (id: number) => api.deleteRequiredChannel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels"] });
      toast({ title: "Channel removed" });
    },
  });

  const handleAddChannel = () => {
    if (!newChannelUsername.trim()) return;
    let username = newChannelUsername.trim();
    if (!username.startsWith("@")) username = "@" + username;
    addChannelMutation.mutate(username);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <header className="bg-white border-b border-border px-6 py-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Settings</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Manage required channels and admin password</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">

          {/* Required Channels */}
          <Card className="card-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Hash size={18} className="text-violet-600" />
                Required Join Channels
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {channelsLoading ? (
                  [...Array(2)].map((_, i) => <div key={i} className="h-12 bg-muted/50 rounded-lg animate-pulse" />)
                ) : channels && channels.length > 0 ? (
                  channels.map((ch) => (
                    <div key={ch.id} className="flex items-center justify-between px-4 py-3 bg-violet-50 rounded-lg border border-violet-200">
                      <div className="flex items-center gap-2">
                        <Hash size={14} className="text-violet-600" />
                        <span className="font-medium text-sm text-violet-800">{ch.channelUsername}</span>
                      </div>
                      <Button
                        variant="ghost" size="sm"
                        onClick={() => deleteChannelMutation.mutate(ch.id)}
                        disabled={deleteChannelMutation.isPending}
                        className="text-destructive hover:text-destructive hover:bg-red-50 h-7 w-7 p-0"
                      >
                        <X size={14} />
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Hash size={32} className="mx-auto mb-2 opacity-20" />
                    <p className="text-sm">No channels configured yet</p>
                  </div>
                )}
                <div className="flex gap-2 mt-3">
                  <Input
                    placeholder="@channel_username"
                    value={newChannelUsername}
                    onChange={(e) => setNewChannelUsername(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddChannel()}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleAddChannel}
                    disabled={addChannelMutation.isPending || !newChannelUsername.trim()}
                    className="bg-violet-600 hover:bg-violet-700 text-white"
                  >
                    <Plus size={15} className="mr-1.5" />
                    Add
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Change Password */}
          <Card className="card-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock size={18} className="text-destructive" />
                Change Admin Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={passForm.handleSubmit((d) => changePasswordMutation.mutate(d))} className="space-y-4">
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Current Password</Label>
                  <div className="relative">
                    <Input
                      type={showCurrentPass ? "text" : "password"}
                      placeholder="Enter current password"
                      className="pr-10"
                      {...passForm.register("currentPassword")}
                    />
                    <button type="button" onClick={() => setShowCurrentPass(!showCurrentPass)}
                      className="absolute right-3 top-3 text-muted-foreground hover:text-foreground">
                      {showCurrentPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {passForm.formState.errors.currentPassword && (
                    <p className="text-destructive text-xs mt-1">{passForm.formState.errors.currentPassword.message}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium mb-1.5 block">New Password</Label>
                    <div className="relative">
                      <Input
                        type={showNewPass ? "text" : "password"}
                        placeholder="Min 6 characters"
                        className="pr-10"
                        {...passForm.register("newPassword")}
                      />
                      <button type="button" onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-3 top-3 text-muted-foreground hover:text-foreground">
                        {showNewPass ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {passForm.formState.errors.newPassword && (
                      <p className="text-destructive text-xs mt-1">{passForm.formState.errors.newPassword.message}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-sm font-medium mb-1.5 block">Confirm Password</Label>
                    <Input
                      type="password"
                      placeholder="Confirm new password"
                      {...passForm.register("confirmPassword")}
                    />
                    {passForm.formState.errors.confirmPassword && (
                      <p className="text-destructive text-xs mt-1">{passForm.formState.errors.confirmPassword.message}</p>
                    )}
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={changePasswordMutation.isPending} variant="destructive" className="px-6">
                    <Lock size={14} className="mr-2" />
                    {changePasswordMutation.isPending ? "Changing..." : "Change Password"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
