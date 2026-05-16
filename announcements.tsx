import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Send, Upload, X, FileText, Image, Video, Music, FileCheck, Activity, MessageCircle } from "lucide-react";

const announcementSchema = z.object({
  content: z.string().min(1, "Content is required").max(4096, "Content must be less than 4096 characters"),
  messageType: z.enum(["text", "photo", "video", "audio", "document"]),
  buttonText: z.string().optional(),
  buttonUrl: z.string().url().optional().or(z.literal("")),
  pinMessage: z.boolean().default(false),
  disableNotification: z.boolean().default(false),
});

type AnnouncementFormData = z.infer<typeof announcementSchema>;

const messageTypes = [
  { id: "text", label: "Text Only", icon: FileText },
  { id: "photo", label: "Photo + Text", icon: Image },
  { id: "video", label: "Video + Text", icon: Video },
  { id: "audio", label: "Audio + Text", icon: Music },
  { id: "document", label: "Document + Text", icon: FileCheck },
];

export default function Announcements() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<AnnouncementFormData>({
    resolver: zodResolver(announcementSchema),
    defaultValues: {
      content: "",
      messageType: "text",
      buttonText: "",
      buttonUrl: "",
      pinMessage: false,
      disableNotification: false,
    },
  });

  const { data: announcements, isLoading } = useQuery({
    queryKey: ["/api/announcements"],
    queryFn: api.getAnnouncements,
  });

  const createAnnouncementMutation = useMutation({
    mutationFn: (formData: FormData) => api.createAnnouncement(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/announcements"] });
      toast({
        title: "Success",
        description: "Announcement sent successfully!",
      });
      form.reset();
      setSelectedFile(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to send announcement: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const messageType = form.watch("messageType");
  const content = form.watch("content");

  const onSubmit = (data: AnnouncementFormData) => {
    const formData = new FormData();
    formData.append("content", data.content);
    formData.append("messageType", data.messageType);
    formData.append("buttonText", data.buttonText || "");
    formData.append("buttonUrl", data.buttonUrl || "");
    formData.append("pinMessage", data.pinMessage.toString());
    formData.append("disableNotification", data.disableNotification.toString());
    
    if (selectedFile && data.messageType !== "text") {
      formData.append("media", selectedFile);
    }

    createAnnouncementMutation.mutate(formData);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file size (50MB limit)
      if (file.size > 50 * 1024 * 1024) {
        toast({
          title: "Error",
          description: "File size must be less than 50MB",
          variant: "destructive",
        });
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Telegram-only notice */}
      <div className="flex items-center gap-3 px-6 py-2.5 bg-blue-600 text-white text-sm font-medium">
        <MessageCircle size={16} className="flex-shrink-0" />
        <span>Announcements are sent via your <strong>Telegram Bot</strong> only — messages reach users directly inside Telegram.</span>
      </div>

      {/* Header */}
      <header className="bg-white border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">Announcements</h2>
            <p className="text-muted-foreground text-sm mt-0.5">Broadcast messages, media, and links to all your bot users</p>
          </div>
          <Button 
            onClick={form.handleSubmit(onSubmit)}
            disabled={createAnnouncementMutation.isPending}
            className="btn-primary"
          >
            <Send className="mr-2" size={16} />
            {createAnnouncementMutation.isPending ? "Sending..." : "Send Announcement"}
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Announcement Composer */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Create Announcement</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Message Type Selection */}
              <div>
                <Label className="text-sm font-medium mb-3 block">Message Type</Label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {messageTypes.map((type) => {
                    const Icon = type.icon;
                    const isSelected = messageType === type.id;
                    return (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => form.setValue("messageType", type.id as any)}
                        className={`message-type-btn ${
                          isSelected ? "message-type-btn-active" : "message-type-btn-inactive"
                        }`}
                      >
                        <Icon size={20} />
                        <span className="text-sm font-medium">{type.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message Content */}
              <div>
                <Label htmlFor="content" className="text-sm font-medium mb-2 block">Message Content</Label>
                <Textarea
                  id="content"
                  rows={6}
                  placeholder="Enter your announcement message here... You can include links, emojis, and markdown formatting."
                  className="form-textarea"
                  {...form.register("content")}
                />
                <div className="flex items-center justify-between mt-2">
                  <p className="text-xs text-muted-foreground">Supports Telegram markdown formatting</p>
                  <p className="text-xs text-muted-foreground">
                    <span className={content.length > 4000 ? "text-destructive" : ""}>{content.length}</span>/4096 characters
                  </p>
                </div>
                {form.formState.errors.content && (
                  <p className="text-destructive text-sm mt-1">{form.formState.errors.content.message}</p>
                )}
              </div>

              {/* File Upload Area */}
              {messageType !== "text" && (
                <div>
                  <Label className="text-sm font-medium mb-2 block">Upload Media</Label>
                  {!selectedFile ? (
                    <div className="upload-area">
                      <div className="space-y-3">
                        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                          <Upload className="text-2xl text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">Drop files here or click to upload</p>
                          <p className="text-sm text-muted-foreground">Supports images, videos, audio files up to 50MB</p>
                        </div>
                        <input
                          type="file"
                          accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                          onChange={handleFileSelect}
                          className="hidden"
                          id="file-upload"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => document.getElementById("file-upload")?.click()}
                        >
                          Choose Files
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-4 p-4 bg-muted/30 rounded-lg border border-border">
                      <div className="w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center">
                        <FileText className="text-primary text-xl" />
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-medium text-foreground">{selectedFile.name}</p>
                        <p className="text-sm text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={removeFile}
                        className="text-destructive hover:text-destructive/80"
                      >
                        <X size={16} />
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Additional Options */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="buttonUrl" className="text-sm font-medium mb-2 block">Include Links</Label>
                  <Input
                    id="buttonUrl"
                    type="url"
                    placeholder="https://example.com"
                    className="form-input"
                    {...form.register("buttonUrl")}
                  />
                  {form.formState.errors.buttonUrl && (
                    <p className="text-destructive text-sm mt-1">{form.formState.errors.buttonUrl.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="buttonText" className="text-sm font-medium mb-2 block">Link Button Text</Label>
                  <Input
                    id="buttonText"
                    type="text"
                    placeholder="Visit Website"
                    className="form-input"
                    {...form.register("buttonText")}
                  />
                </div>
              </div>

              {/* Send Options */}
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="pinMessage"
                      checked={form.watch("pinMessage")}
                      onCheckedChange={(checked) => form.setValue("pinMessage", !!checked)}
                    />
                    <Label htmlFor="pinMessage" className="text-sm">Pin message</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="disableNotification"
                      checked={form.watch("disableNotification")}
                      onCheckedChange={(checked) => form.setValue("disableNotification", !!checked)}
                    />
                    <Label htmlFor="disableNotification" className="text-sm">Disable notifications</Label>
                  </div>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Recent Announcements */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Recent Announcements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading ? (
                [...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-start space-x-4 p-4 bg-muted/30 rounded-lg animate-pulse">
                    <div className="w-10 h-10 bg-muted rounded-lg flex-shrink-0"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-muted rounded w-1/2 mb-2"></div>
                      <div className="h-3 bg-muted rounded w-1/4"></div>
                    </div>
                  </div>
                ))
              ) : announcements && announcements.length > 0 ? (
                announcements.map((announcement) => (
                  <div key={announcement.id} className="flex items-start space-x-4 p-4 bg-muted/30 rounded-lg">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Send className="text-primary" size={16} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-foreground">
                          {announcement.content.length > 100 
                            ? `${announcement.content.substring(0, 100)}...` 
                            : announcement.content
                          }
                        </h4>
                        <span className="text-xs text-muted-foreground">
                          {new Date(announcement.sentAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Type: {announcement.messageType} {announcement.mediaUrl && "• Media attached"}
                      </p>
                      <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                        <span>
                          <Activity className="inline mr-1" size={12} />
                          {announcement.recipientCount} recipients
                        </span>
                        <span className="text-accent">✓ Delivered</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Send size={48} className="mx-auto mb-4 opacity-50" />
                  <p>No announcements sent yet</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
