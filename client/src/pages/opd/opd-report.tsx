import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DocumentViewer } from "@/components/ui/document-viewer";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { 
  FileText, 
  Search, 
  Filter, 
  Eye, 
  Calendar, 
  Users, 
  TrendingUp,
  Download,
  Phone,
  MapPin,
  CreditCard,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";

export default function OPDReport() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedConsultant, setSelectedConsultant] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedVisit, setSelectedVisit] = useState<any>(null);

  const { data: opdVisits = [], isLoading } = useQuery({
    queryKey: ["/api/opd-visits", { 
      consultant_id: user?.role === 'consultant' ? user.id : (selectedConsultant || undefined)
    }],
    queryFn: async () => {
      let url = "/api/opd-visits";
      const params = new URLSearchParams();
      
      if (user?.role === 'consultant') {
        params.append("consultant_id", user.id.toString());
      } else if (selectedConsultant) {
        params.append("consultant_id", selectedConsultant);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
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

  const { data: consultants = [] } = useQuery({
    queryKey: ["/api/consultants"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/consultants");
      return await response.json();
    },
    enabled: user?.role === 'admin',
  });

  const getPatientInfo = (patientId: number) => {
    return patients.find((p: any) => p.id === patientId);
  };

  const getConsultantInfo = (consultantId: number) => {
    return consultants.find((c: any) => c.id === consultantId) || 
           (user?.id === consultantId ? user : null);
  };

  const updatePaymentMutation = useMutation({
    mutationFn: ({ visitId, paymentStatus }: { visitId: number; paymentStatus: string }) =>
      apiRequest("PUT", `/api/opd-visits/${visitId}`, { paymentStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/opd-visits"] });
      toast({
        title: "Payment Status Updated",
        description: "Payment status has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredVisits = opdVisits.filter((visit: any) => {
    const patient = getPatientInfo(visit.patientId);
    const matchesSearch = !searchQuery || 
      patient?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.phone.includes(searchQuery) ||
      visit.opdNumber?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = !statusFilter || statusFilter === "all" || visit.status === statusFilter;
    
    const matchesDate = !dateFilter || 
      new Date(visit.visitDate).toISOString().split('T')[0] === dateFilter;
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      active: "default",
      completed: "secondary",
      "follow-up": "destructive",
    };
    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
  };

  const getPaymentStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive", icon: any }> = {
      paid: { variant: "secondary", icon: CheckCircle },
      pending: { variant: "destructive", icon: Clock },
      partial: { variant: "default", icon: CreditCard },
    };
    const config = variants[status] || { variant: "secondary", icon: XCircle };
    const Icon = config.icon;
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {status}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: string | number) => {
    return `₹${parseFloat(amount?.toString() || "0").toFixed(2)}`;
  };

  const generateSummaryStats = () => {
    const totalVisits = filteredVisits.length;
    const completedVisits = filteredVisits.filter((v: any) => v.status === 'completed').length;
    const totalRevenue = filteredVisits.reduce((sum: number, visit: any) => {
      return sum + parseFloat(visit.totalAmount || "0");
    }, 0);
    const averageConsultationFee = filteredVisits.length > 0 
      ? filteredVisits.reduce((sum: number, visit: any) => {
          return sum + parseFloat(visit.consultationFee || "0");
        }, 0) / filteredVisits.length
      : 0;

    return {
      totalVisits,
      completedVisits,
      totalRevenue,
      averageConsultationFee
    };
  };

  const stats = generateSummaryStats();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              OPD Report
            </h1>
            <p className="text-ayur-earth mt-1">
              View and manage outpatient visit records
            </p>
          </div>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Visits</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats.totalVisits}</div>
              <p className="text-xs text-muted-foreground">
                {stats.completedVisits} completed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {formatCurrency(stats.totalRevenue)}
              </div>
              <p className="text-xs text-muted-foreground">
                From filtered visits
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Consultation</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {formatCurrency(stats.averageConsultationFee)}
              </div>
              <p className="text-xs text-muted-foreground">
                Per visit average
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {stats.totalVisits > 0 ? Math.round((stats.completedVisits / stats.totalVisits) * 100) : 0}%
              </div>
              <p className="text-xs text-muted-foreground">
                Visits completed
              </p>
            </CardContent>
          </Card>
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
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    id="search"
                    placeholder="Patient name, phone, OPD no."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {user?.role === 'admin' && (
                <div className="space-y-2">
                  <Label htmlFor="consultant">Consultant</Label>
                  <Select value={selectedConsultant} onValueChange={setSelectedConsultant}>
                    <SelectTrigger>
                      <SelectValue placeholder="All consultants" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Consultants</SelectItem>
                      {consultants.map((consultant: any) => (
                        <SelectItem key={consultant.id} value={consultant.id.toString()}>
                          {consultant.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="follow-up">Follow-up</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Visit Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>&nbsp;</Label>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedConsultant("");
                    setStatusFilter("");
                    setDateFilter("");
                  }}
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Visits Table */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary">
              OPD Visits ({filteredVisits.length})
            </CardTitle>
            <CardDescription>
              Click on any visit to view detailed information
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading OPD visits...
              </div>
            ) : filteredVisits.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No OPD visits found matching your criteria
              </div>
            ) : (
              <div className="space-y-4">
                {filteredVisits.map((visit: any) => {
                  const patient = getPatientInfo(visit.patientId);
                  const consultant = getConsultantInfo(visit.consultantId);
                  
                  return (
                    <div
                      key={visit.id}
                      className="p-4 bg-ayur-warm rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => setSelectedVisit(visit)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div>
                            <div className="font-semibold text-primary">
                              {patient?.name || "Unknown Patient"}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              OPD: {visit.opdNumber} • {formatDate(visit.visitDate)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Dr. {consultant?.name || "Unknown Consultant"}
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right space-y-2">
                          <div className="flex flex-col gap-1">
                            {getStatusBadge(visit.status)}
                            {getPaymentStatusBadge(visit.paymentStatus || 'pending')}
                          </div>
                          <div className="text-sm font-medium text-primary">
                            {formatCurrency(visit.totalAmount || 0)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            <Phone className="inline w-3 h-3 mr-1" />
                            {patient?.phone}
                          </div>
                        </div>
                      </div>
                      
                      {visit.complaints && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <div className="text-sm text-ayur-earth">
                            <span className="font-medium">Complaints:</span> {visit.complaints}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Visit Details Dialog */}
        <Dialog open={!!selectedVisit} onOpenChange={() => setSelectedVisit(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif text-primary">
                OPD Visit Details
              </DialogTitle>
              <DialogDescription>
                Complete information about the patient visit
              </DialogDescription>
            </DialogHeader>
            
            {selectedVisit && (
              <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="general">General</TabsTrigger>
                  <TabsTrigger value="vitals">Vitals</TabsTrigger>
                  <TabsTrigger value="prescription">Prescription</TabsTrigger>
                  <TabsTrigger value="documents">Documents</TabsTrigger>
                  <TabsTrigger value="billing">Billing</TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Patient Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {(() => {
                          const patient = getPatientInfo(selectedVisit.patientId);
                          return (
                            <>
                              <div><strong>Name:</strong> {patient?.name}</div>
                              <div><strong>OPD Number:</strong> {selectedVisit.opdNumber}</div>
                              <div><strong>Phone:</strong> {patient?.phone}</div>
                              {patient?.age && <div><strong>Age:</strong> {patient.age} years</div>}
                              {patient?.gender && <div><strong>Gender:</strong> {patient.gender}</div>}
                              {patient?.address && <div><strong>Address:</strong> {patient.address}</div>}
                            </>
                          );
                        })()}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Visit Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div><strong>Visit Date:</strong> {formatDate(selectedVisit.visitDate)}</div>
                        <div><strong>Consultant:</strong> Dr. {getConsultantInfo(selectedVisit.consultantId)?.name}</div>
                        <div><strong>Status:</strong> {getStatusBadge(selectedVisit.status)}</div>
                        {selectedVisit.followUpDate && (
                          <div><strong>Follow-up Date:</strong> {new Date(selectedVisit.followUpDate).toLocaleDateString()}</div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Clinical Notes</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedVisit.complaints && (
                        <div>
                          <strong>Chief Complaints:</strong>
                          <p className="mt-1 text-muted-foreground">{selectedVisit.complaints}</p>
                        </div>
                      )}
                      {selectedVisit.diagnosis && (
                        <div>
                          <strong>Diagnosis:</strong>
                          <p className="mt-1 text-muted-foreground">{selectedVisit.diagnosis}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="vitals" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Vital Signs</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {selectedVisit.vitals ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {selectedVisit.vitals.bp && <div><strong>Blood Pressure:</strong> {selectedVisit.vitals.bp}</div>}
                          {selectedVisit.vitals.pulse && <div><strong>Pulse Rate:</strong> {selectedVisit.vitals.pulse}</div>}
                          {selectedVisit.vitals.temp && <div><strong>Temperature:</strong> {selectedVisit.vitals.temp}</div>}
                          {selectedVisit.vitals.weight && <div><strong>Weight:</strong> {selectedVisit.vitals.weight}</div>}
                          {selectedVisit.vitals.height && <div><strong>Height:</strong> {selectedVisit.vitals.height}</div>}
                        </div>
                      ) : (
                        <p className="text-muted-foreground">No vital signs recorded</p>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="prescription" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Prescriptions & Procedures</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedVisit.prescriptions && selectedVisit.prescriptions.length > 0 ? (
                        <div>
                          <h4 className="font-medium mb-2">Medicines:</h4>
                          <div className="space-y-2">
                            {selectedVisit.prescriptions.map((prescription: any, index: number) => (
                              <div key={index} className="p-2 bg-background rounded border">
                                <div className="font-medium">Medicine ID: {prescription.medicineId}</div>
                                <div className="text-sm text-muted-foreground">
                                  Quantity: {prescription.quantity} | 
                                  Dosage: {prescription.dosage} | 
                                  Duration: {prescription.duration}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-muted-foreground">No medicines prescribed</p>
                      )}

                      {selectedVisit.procedures && selectedVisit.procedures.length > 0 ? (
                        <div>
                          <h4 className="font-medium mb-2">Procedures:</h4>
                          <div className="space-y-2">
                            {selectedVisit.procedures.map((procedure: any, index: number) => (
                              <div key={index} className="p-2 bg-background rounded border">
                                <div className="font-medium">Procedure ID: {procedure.procedureId}</div>
                                {procedure.notes && (
                                  <div className="text-sm text-muted-foreground">Notes: {procedure.notes}</div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-muted-foreground">No procedures recommended</p>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="documents" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Uploaded Documents</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {selectedVisit.attachments && selectedVisit.attachments.length > 0 ? (
                        <DocumentViewer 
                          documents={selectedVisit.attachments} 
                          title="Visit Documents" 
                        />
                      ) : (
                        <p className="text-muted-foreground">No documents uploaded for this visit</p>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="billing" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Billing Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <strong>Consultation Fee:</strong> {formatCurrency(selectedVisit.consultationFee || 0)}
                        </div>
                        <div>
                          <strong>Total Amount:</strong> {formatCurrency(selectedVisit.totalAmount || 0)}
                        </div>
                        <div className="col-span-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <strong>Payment Status:</strong> 
                              {getPaymentStatusBadge(selectedVisit.paymentStatus || 'pending')}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updatePaymentMutation.mutate({ 
                                  visitId: selectedVisit.id, 
                                  paymentStatus: 'pending' 
                                })}
                                disabled={updatePaymentMutation.isPending}
                              >
                                Mark Pending
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updatePaymentMutation.mutate({ 
                                  visitId: selectedVisit.id, 
                                  paymentStatus: 'partial' 
                                })}
                                disabled={updatePaymentMutation.isPending}
                              >
                                Mark Partial
                              </Button>
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => updatePaymentMutation.mutate({ 
                                  visitId: selectedVisit.id, 
                                  paymentStatus: 'paid' 
                                })}
                                disabled={updatePaymentMutation.isPending}
                              >
                                Mark Paid
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
