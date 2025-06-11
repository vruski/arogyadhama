import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  FileText,
  Bed,
  Package,
  Receipt,
  BarChart3,
  Settings,
  Stethoscope,
  PlusCircle,
  Calendar,
  AlertTriangle,
  TrendingUp,
  CalendarCheck
} from "lucide-react";

interface SidebarItem {
  label: string;
  href: string;
  icon: React.ComponentType<any>;
  roles?: string[];
  badge?: number;
}

export default function Sidebar() {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();

  const { data: dashboardStats } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/dashboard/stats");
      return await response.json();
    },
    enabled: !!user,
  });

  const sidebarItems: SidebarItem[] = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Masters",
      href: "/admin/masters",
      icon: Settings,
      roles: ["admin"],
    },
    {
      label: "Consultants",
      href: "/admin/consultants",
      icon: Users,
      roles: ["admin"],
    },
    {
      label: "Add OPD",
      href: "/opd/add",
      icon: UserPlus,
    },
    {
      label: "OPD Report",
      href: "/opd/report",
      icon: FileText,
    },
    {
      label: "Add IPD",
      href: "/ipd/add",
      icon: Bed,
    },
    {
      label: "IPD Report",
      href: "/ipd/report",
      icon: FileText,
    },
    {
      label: "Stock Management",
      href: "/stock/management",
      icon: Package,
      badge: dashboardStats?.lowStockCount,
    },
    {
      label: "Billing",
      href: "/billing/bills",
      icon: Receipt,
    },
    {
      label: "Balance Sheet",
      href: "/billing/balance-sheet",
      icon: BarChart3,
    },
    {
      label: "Scheduled Procedures",
      href: "/scheduled-procedures",
      icon: Calendar,
    },
    {
      label: "Appointments",
      href: "/appointments",
      icon: Calendar,
      badge: dashboardStats?.pendingAppointments,
    },
    {
      label: "Patient Follow-up",
      href: "/patient-followup",
      icon: CalendarCheck,
    },
  ];

  const filteredItems = sidebarItems.filter(item => 
    !item.roles || item.roles.includes(user?.role || "")
  );

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return location === "/dashboard";
    }
    return location.startsWith(href);
  };

  return (
    <div className="w-64 bg-white border-r border-border h-full flex flex-col">
      <div className="p-4">
        <h2 className="font-serif text-lg font-semibold text-primary mb-4">
          Navigation
        </h2>
        
        {/* Quick Stats */}
        {dashboardStats && (
          <div className="bg-ayur-warm rounded-lg p-3 mb-4">
            <div className="text-sm font-medium text-primary mb-2">Today's Overview</div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-ayur-earth">Appointments</span>
                <span className="font-medium text-primary">{dashboardStats.todaysAppointments}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-ayur-earth">Pending</span>
                <span className="font-medium text-primary">{dashboardStats.pendingAppointments}</span>
              </div>
              {dashboardStats.lowStockCount > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ayur-earth">Low Stock</span>
                  <Badge variant="destructive" className="text-xs">
                    {dashboardStats.lowStockCount}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        )}

        <Separator className="mb-4" />
      </div>

      <nav className="flex-1 px-4 pb-4">
        <div className="space-y-1">
          {filteredItems.map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.href}
                variant={isActive(item.href) ? "default" : "ghost"}
                className={`w-full justify-start ${
                  isActive(item.href) 
                    ? "bg-primary text-white" 
                    : "text-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
                onClick={() => setLocation(item.href)}
              >
                <Icon className="mr-3 h-4 w-4" />
                {item.label}
                {item.badge && item.badge > 0 && (
                  <Badge 
                    variant={isActive(item.href) ? "secondary" : "destructive"}
                    className="ml-auto text-xs"
                  >
                    {item.badge}
                  </Badge>
                )}
              </Button>
            );
          })}
        </div>
      </nav>

      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground text-center">
          Ayurveda Hospital Management System
        </div>
      </div>
    </div>
  );
}
