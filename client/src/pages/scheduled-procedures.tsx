import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle
} from "@/components/ui/dialog";
import { 
  Calendar, 
  Clock, 
  User, 
  CheckCircle, 
  XCircle, 
  Play,
  Pause,
  RotateCcw,
  Filter,
  Search
} from "lucide-react";

export default function ScheduledProcedures() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedProcedure, setSelectedProcedure] = useState<any>(null);
  const [updateNotes, setUpdateNotes] = useState("");

  const { data: scheduledProcedures = [], isLoading } = useQuery({
    queryKey: ["/api/scheduled-procedures", { date: selectedDate, status: statusFilter }],
    queryFn: async () => {
      let url = `/api/scheduled-procedures?date=${selectedDate}`;
      if (statusFilter && statusFilter !== "all") {
        url += `&status=${statusFilter}`;
      }
      const response = await apiRequest("GET", url);
      return await response.json();
    },
  });

  const { data: patients = [] } = useQuery({
    queryKey: ["/api/patients"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/patients");
      return await response.json();
    },
  });

  const { data: procedures = [] } = useQuery({
    queryKey: ["/api/procedures"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/procedures");
      return await response.json();
    },
  });

  const { data: consultants = [] } = useQuery({
    queryKey: ["/api/consultants"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/consultants");
      return await response.json();
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: number; status: string; notes?: string }) =>
      apiRequest("PUT", `/api/scheduled-procedures/${id}`, { status, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scheduled-procedures"] });
      toast({
        title: "Status Updated",
        description: "Procedure status has been updated successfully.",
      });
      setSelectedProcedure(null);
      setUpdateNotes("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getPatientInfo = (patientId: number) => {
    return patients.find((p: any) => p.id === patientId);
  };

  const getProcedureInfo = (procedureId: number) => {
    return procedures.find((p: any) => p.id === procedureId);
  };

  const getConsultantInfo = (consultantId: number) => {
    return consultants.find((c: any) => c.id === consultantId) || 
           (user?.id === consultantId ? user : null);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { variant: "destructive" as const, icon: Clock, label: "Pending" },
      in_progress: { variant: "secondary" as const, icon: Play, label: "In Progress" },
      completed: { variant: "default" as const, icon: CheckCircle, label: "Completed" },
      cancelled: { variant: "outline" as const, icon: XCircle, label: "Cancelled" },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  const updateProcedureStatus = (procedure: any, newStatus: string) => {
    setSelectedProcedure(procedure);
    updateStatusMutation.mutate({
      id: procedure.id,
      status: newStatus,
      notes: updateNotes,
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return "Not set";
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const isPanchakarmaRelated = (procedureName: string) => {
    const panchakarmaKeywords = ['panchakarma', 'abhyanga', 'shirodhara', 'swedana', 'vamana', 'virechana', 'basti', 'nasya', 'raktamokshana'];
    return panchakarmaKeywords.some(keyword => 
      procedureName.toLowerCase().includes(keyword.toLowerCase())
    );
  };

  const panchakarmaQueue = scheduledProcedures.filter((sp: any) => {
    const procedure = getProcedureInfo(sp.procedureId);
    return procedure && isPanchakarmaRelated(procedure.name);
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              Scheduled Procedures Queue
            </h1>
            <p className="text-ayur-earth mt-1">
              Manage panchakarma and other scheduled procedures queue
            </p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary flex items-center">
              <Filter className="mr-2 h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>&nbsp;</Label>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setSelectedDate(new Date().toISOString().split('T')[0]);
                    setStatusFilter("all");
                  }}
                >
                  Reset Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Procedures</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{scheduledProcedures.length}</div>
              <p className="text-xs text-muted-foreground">
                Scheduled for {formatDate(selectedDate)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Panchakarma Queue</CardTitle>
              <RotateCcw className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{panchakarmaQueue.length}</div>
              <p className="text-xs text-muted-foreground">
                Panchakarma procedures
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {scheduledProcedures.filter((sp: any) => sp.status === 'pending').length}
              </div>
              <p className="text-xs text-muted-foreground">
                Awaiting treatment
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {scheduledProcedures.filter((sp: any) => sp.status === 'completed').length}
              </div>
              <p className="text-xs text-muted-foreground">
                Finished today
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Panchakarma Queue */}
        {panchakarmaQueue.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-primary flex items-center">
                <RotateCcw className="mr-2 h-5 w-5" />
                Panchakarma Treatment Queue
              </CardTitle>
              <CardDescription>
                Patients scheduled for panchakarma procedures today
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {panchakarmaQueue.map((scheduledProcedure: any) => {
                  const patient = getPatientInfo(scheduledProcedure.patientId);
                  const procedure = getProcedureInfo(scheduledProcedure.procedureId);
                  const consultant = getConsultantInfo(scheduledProcedure.consultantId);
                  
                  return (
                    <div
                      key={scheduledProcedure.id}
                      className="p-4 bg-orange-50 border border-orange-200 rounded-lg"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold text-primary text-lg">
                              {patient?.name || "Unknown Patient"}
                            </h3>
                            {getStatusBadge(scheduledProcedure.status)}
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Procedure:</span>
                              <div className="font-medium text-orange-700">{procedure?.name || "Unknown"}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Time:</span>
                              <div className="font-medium">{formatTime(scheduledProcedure.scheduledTime)}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Consultant:</span>
                              <div className="font-medium">Dr. {consultant?.name || "Unknown"}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">OPD Number:</span>
                              <div className="font-medium">{patient?.opdNumber}</div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex space-x-2">
                          {scheduledProcedure.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => updateProcedureStatus(scheduledProcedure, 'in_progress')}
                              disabled={updateStatusMutation.isPending}
                            >
                              <Play className="w-4 h-4 mr-1" />
                              Start
                            </Button>
                          )}
                          {scheduledProcedure.status === 'in_progress' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => updateProcedureStatus(scheduledProcedure, 'completed')}
                                disabled={updateStatusMutation.isPending}
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Complete
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateProcedureStatus(scheduledProcedure, 'pending')}
                                disabled={updateStatusMutation.isPending}
                              >
                                <Pause className="w-4 h-4 mr-1" />
                                Pause
                              </Button>
                            </>
                          )}
                          {(scheduledProcedure.status === 'pending' || scheduledProcedure.status === 'in_progress') && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => updateProcedureStatus(scheduledProcedure, 'cancelled')}
                              disabled={updateStatusMutation.isPending}
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                      
                      {scheduledProcedure.notes && (
                        <div className="mt-3 p-2 bg-white rounded border">
                          <div className="text-sm">
                            <span className="font-medium text-muted-foreground">Notes:</span>
                            <div className="mt-1">{scheduledProcedure.notes}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* All Scheduled Procedures */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary">
              All Scheduled Procedures ({scheduledProcedures.length})
            </CardTitle>
            <CardDescription>
              Complete list of procedures scheduled for {formatDate(selectedDate)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading scheduled procedures...
              </div>
            ) : scheduledProcedures.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No procedures scheduled for the selected date
              </div>
            ) : (
              <div className="space-y-4">
                {scheduledProcedures.map((scheduledProcedure: any) => {
                  const patient = getPatientInfo(scheduledProcedure.patientId);
                  const procedure = getProcedureInfo(scheduledProcedure.procedureId);
                  const consultant = getConsultantInfo(scheduledProcedure.consultantId);
                  const isPanchakarma = procedure && isPanchakarmaRelated(procedure.name);
                  
                  return (
                    <div
                      key={scheduledProcedure.id}
                      className={`p-4 rounded-lg ${
                        isPanchakarma ? 'bg-orange-50 border border-orange-200' : 'bg-ayur-warm'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold text-primary text-lg">
                              {patient?.name || "Unknown Patient"}
                            </h3>
                            {getStatusBadge(scheduledProcedure.status)}
                            {isPanchakarma && (
                              <Badge variant="secondary" className="bg-orange-100 text-orange-700">
                                Panchakarma
                              </Badge>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Procedure:</span>
                              <div className="font-medium">{procedure?.name || "Unknown"}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Time:</span>
                              <div className="font-medium">{formatTime(scheduledProcedure.scheduledTime)}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Consultant:</span>
                              <div className="font-medium">Dr. {consultant?.name || "Unknown"}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Duration:</span>
                              <div className="font-medium">{procedure?.duration || "N/A"} min</div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right space-y-2">
                          <div className="text-lg font-bold text-primary">
                            ₹{parseFloat(procedure?.price || "0").toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}