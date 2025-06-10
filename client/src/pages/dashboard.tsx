import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import {
  Users,
  Calendar,
  AlertTriangle,
  TrendingUp,
  UserCheck,
  Bed,
  Package,
  Receipt,
  Clock,
  DollarSign,
  Activity,
  FileText
} from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/dashboard/stats");
      return await response.json();
    },
  });

  const { data: todaysAppointments = [], isLoading: appointmentsLoading } = useQuery({
    queryKey: ["/api/appointments", { today: true }],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/appointments?today=true");
      return await response.json();
    },
  });

  const { data: lowStockMedicines = [], isLoading: lowStockLoading } = useQuery({
    queryKey: ["/api/medicines/low-stock"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/medicines/low-stock");
      return await response.json();
    },
  });

  const quickActions = [
    {
      title: "Add OPD Patient",
      description: "Register new outpatient",
      icon: UserCheck,
      href: "/dashboard/opd/add",
      color: "bg-green-500",
    },
    {
      title: "Add IPD Patient",
      description: "Admit new inpatient",
      icon: Bed,
      href: "/dashboard/ipd/add",
      color: "bg-blue-500",
    },
    {
      title: "Manage Stock",
      description: "Update inventory",
      icon: Package,
      href: "/dashboard/stock",
      color: "bg-orange-500",
    },
    {
      title: "Generate Bill",
      description: "Create patient bill",
      icon: Receipt,
      href: "/dashboard/billing",
      color: "bg-purple-500",
    },
  ];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              {getGreeting()}, {user?.name}!
            </h1>
            <p className="text-ayur-earth mt-1">
              Welcome to your {user?.role === 'admin' ? 'Admin' : 'Consultant'} dashboard
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {statsLoading ? "..." : stats?.todaysAppointments || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Scheduled for today
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {statsLoading ? "..." : stats?.totalPatients || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Registered patients
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {statsLoading ? "..." : stats?.lowStockCount || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Items need restocking
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Appointments</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {statsLoading ? "..." : stats?.pendingAppointments || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Awaiting confirmation
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="font-serif text-primary">Quick Actions</CardTitle>
              <CardDescription>
                Common tasks and shortcuts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={action.title}
                    variant="outline"
                    className="w-full justify-start h-auto p-4 hover:bg-accent"
                    onClick={() => setLocation(action.href)}
                  >
                    <div className={`w-8 h-8 rounded-lg ${action.color} flex items-center justify-center mr-3`}>
                      <Icon className="h-4 w-4 text-white" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">{action.title}</div>
                      <div className="text-sm text-muted-foreground">{action.description}</div>
                    </div>
                  </Button>
                );
              })}
            </CardContent>
          </Card>

          {/* Today's Appointments */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="font-serif text-primary">Today's Appointments</CardTitle>
              <CardDescription>
                Scheduled consultations for today
              </CardDescription>
            </CardHeader>
            <CardContent>
              {appointmentsLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading appointments...
                </div>
              ) : todaysAppointments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No appointments scheduled for today
                </div>
              ) : (
                <div className="space-y-3">
                  {todaysAppointments.slice(0, 5).map((appointment: any) => (
                    <div key={appointment.id} className="flex items-center justify-between p-3 bg-ayur-warm rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                          <Users className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <div className="font-medium">{appointment.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {appointment.phone}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge 
                          variant={appointment.status === 'confirmed' ? 'default' : 'secondary'}
                          className="mb-1"
                        >
                          {appointment.status}
                        </Badge>
                        <div className="text-sm text-muted-foreground">
                          {appointment.preferredTime || 'Any time'}
                        </div>
                      </div>
                    </div>
                  ))}
                  {todaysAppointments.length > 5 && (
                    <Button 
                      variant="link" 
                      className="w-full mt-2"
                      onClick={() => setLocation('/dashboard/appointments')}
                    >
                      View all {todaysAppointments.length} appointments
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Low Stock Alerts */}
        {lowStockMedicines.length > 0 && (
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="font-serif text-destructive flex items-center">
                <AlertTriangle className="mr-2 h-5 w-5" />
                Low Stock Alerts
              </CardTitle>
              <CardDescription>
                Items that need immediate restocking
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {lowStockMedicines.slice(0, 6).map((medicine: any) => (
                  <div key={medicine.id} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="font-medium text-destructive">{medicine.name}</div>
                    <div className="text-sm text-muted-foreground">
                      Current: {medicine.quantity} {medicine.unit}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Reorder: {medicine.reorderLevel} {medicine.unit}
                    </div>
                  </div>
                ))}
              </div>
              {lowStockMedicines.length > 6 && (
                <Button 
                  variant="destructive" 
                  className="w-full mt-4"
                  onClick={() => setLocation('/dashboard/stock')}
                >
                  View all {lowStockMedicines.length} low stock items
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
