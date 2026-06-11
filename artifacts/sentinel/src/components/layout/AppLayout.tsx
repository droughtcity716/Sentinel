import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Briefcase, 
  FileText, 
  Building2, 
  ShieldCheck, 
  DollarSign, 
  RefreshCw, 
  BarChart3,
  Search,
  Bell
} from "lucide-react";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarGroup, SidebarGroupContent } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Cases", href: "/cases", icon: Briefcase },
  { name: "Claims", href: "/claims", icon: FileText },
  { name: "Employers", href: "/employers", icon: Building2 },
  { name: "Policies", href: "/policies", icon: ShieldCheck },
  { name: "Reimbursements", href: "/reimbursements", icon: DollarSign },
  { name: "Renewals", href: "/renewals", icon: RefreshCw },
  { name: "Reports", href: "/reports", icon: BarChart3 },
];

function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <SidebarHeader className="p-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-white">
          <div className="bg-amber-500 rounded p-1">
            <ShieldCheck className="h-5 w-5 text-slate-900" />
          </div>
          Sentinel
        </Link>
        <div className="mt-4 px-2 py-1 bg-slate-800 rounded text-xs font-medium text-slate-300 w-fit">
          Stop Loss Coordinator
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.href || (item.href !== "/" && location.startsWith(item.href))}
                    className="hover:bg-slate-800 hover:text-white data-[active=true]:bg-amber-500 data-[active=true]:text-slate-900 font-medium"
                  >
                    <Link href={item.href} className="flex items-center gap-3">
                      <item.icon className="h-4 w-4" />
                      <span>{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function Header() {
  const [, setLocation] = useLocation();

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const q = fd.get("q") as string;
    if (q) {
      setLocation(`/search?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <header className="h-14 border-b bg-card flex items-center px-6 justify-between shrink-0 sticky top-0 z-10">
      <div className="w-full max-w-md">
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            name="q"
            type="search"
            placeholder="Search employers, members, cases..." 
            className="w-full bg-muted/50 pl-9 h-9 text-sm rounded-md focus-visible:ring-1 focus-visible:ring-primary border-transparent focus-visible:border-primary transition-all shadow-none"
          />
        </form>
      </div>
      <div className="flex items-center gap-4">
        <button className="text-muted-foreground hover:text-foreground relative">
          <Bell className="h-5 w-5" />
          <span className="absolute top-0 right-0 h-2 w-2 bg-amber-500 rounded-full border border-card"></span>
        </button>
        <div className="h-8 w-8 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center font-medium text-sm text-slate-700">
          JD
        </div>
      </div>
    </header>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="min-h-screen w-full flex flex-col md:flex-row bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
