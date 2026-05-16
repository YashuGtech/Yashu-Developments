import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Megaphone, Users, CreditCard, Settings,
  Bot, LogOut, Rocket, Coins, Trophy, ChevronRight
} from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

interface SidebarProps {
  onLogout: () => void;
}

const navSections = [
  {
    label: "Overview",
    color: "from-blue-500 to-cyan-500",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, activeColor: "bg-blue-500", activeBorder: "border-blue-400" },
      { href: "/users", label: "Users", icon: Users, activeColor: "bg-cyan-500", activeBorder: "border-cyan-400" },
    ],
  },
  {
    label: "Requests",
    color: "from-violet-500 to-purple-500",
    items: [
      { href: "/tge-requests", label: "TGE Requests", icon: Rocket, activeColor: "bg-violet-500", activeBorder: "border-violet-400" },
      { href: "/presale-requests", label: "Presale", icon: Coins, activeColor: "bg-purple-500", activeBorder: "border-purple-400" },
      { href: "/withdrawals", label: "Withdrawals", icon: CreditCard, activeColor: "bg-indigo-500", activeBorder: "border-indigo-400" },
    ],
  },
  {
    label: "Community",
    color: "from-pink-500 to-rose-500",
    items: [
      { href: "/leaderboard", label: "Leaderboard", icon: Trophy, activeColor: "bg-amber-500", activeBorder: "border-amber-400" },
      { href: "/announcements", label: "Announcements", icon: Megaphone, activeColor: "bg-pink-500", activeBorder: "border-pink-400" },
    ],
  },
  {
    label: "System",
    color: "from-slate-400 to-slate-500",
    items: [
      { href: "/settings", label: "Settings", icon: Settings, activeColor: "bg-slate-600", activeBorder: "border-slate-500" },
    ],
  },
];

export default function Sidebar({ onLogout }: SidebarProps) {
  const [location] = useLocation();
  const { toast } = useToast();
  const email = localStorage.getItem("admin_email") || "Gtech@panel";

  const handleLogout = async () => {
    try { await api.logout(); } catch {}
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_email");
    queryClient.clear();
    toast({ title: "Logged out", description: "See you next time!" });
    onLogout();
  };

  return (
    <nav style={{ background: "linear-gradient(180deg, #0f172a 0%, #1e1b4b 100%)" }}
      className="w-60 flex flex-col h-screen flex-shrink-0 shadow-xl">

      {/* Logo */}
      <div className="px-4 py-5" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg"
            style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
            <Bot className="text-white" size={18} />
          </div>
          <div>
            <h1 className="font-bold text-base text-white leading-tight">GTC Admin</h1>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Bot Control Panel</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {navSections.map((section) => (
          <div key={section.label}>
            <p className="text-xs font-bold uppercase tracking-widest px-2 mb-2"
              style={{ color: "rgba(255,255,255,0.3)" }}>
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = location === item.href;
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href}>
                    <a className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium cursor-pointer ${
                      isActive
                        ? `${item.activeColor} text-white shadow-md`
                        : "text-white/60 hover:text-white hover:bg-white/10"
                    }`}
                    style={isActive ? { borderLeft: `3px solid rgba(255,255,255,0.4)` } : {}}>
                      <Icon size={16} className="flex-shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {isActive && <ChevronRight size={13} className="opacity-60" />}
                    </a>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* User + Logout */}
      <div className="px-3 py-4" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center gap-3 px-2 py-2 mb-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
            <span className="text-white text-xs font-bold">
              {(email[0] || "G").toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{email}</p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>Administrator</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200"
          style={{ color: "rgba(255,255,255,0.5)" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#f87171"; (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.1)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.5)"; (e.currentTarget as HTMLElement).style.background = ""; }}
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </nav>
  );
}
