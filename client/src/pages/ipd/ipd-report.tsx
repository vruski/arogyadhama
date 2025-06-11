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
  DialogTitle
} from "@/components/ui/dialog";
import { 
  Bed, 
  Search, 
  Filter, 
  Eye, 
  Calendar, 
  Users, 
  TrendingUp,
  Download,
  Phone,
  MapPin,
  Activity,
  FileText,
  Clock,
  CreditCard,
  CheckCircle,
  XCircle
} from "lucide-react";

export default function IPDReport() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedConsultant, setSelectedConsultant] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedAdmission, setSelectedAdmission] = useState<any>(null);

  const { data: ipdAdmissions = [], isLoading } = useQuery({
    queryKey: ["/api/ipd-admissions", { 
      consultant_id: user?.role === 'consultant' ? user.id : (selectedConsultant || undefined)
    }],
    queryFn: async () => {
      let url = "/api/ipd-admissions";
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
    mutationFn: ({ admissionId, paymentStatus }: { admissionId: number; paymentStatus: string }) =>
      apiRequest("PUT", `/api/ipd-admissions/${admissionId}`, { paymentStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ipd-admissions"] });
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

  const filteredAdmissions = ipdAdmissions.filter((admission: any) => {
    const patient = getPatientInfo(admission.patientId);
    const matchesSearch = !searchQuery || 
      patient?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.phone.includes(searchQuery) ||
      admission.ipdNumber?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = !statusFilter || statusFilter === "all" || admission.status === statusFilter;
    
    const matchesDate = !dateFilter || 
      new Date(admission.admissionDate).toISOString().split('T')[0] === dateFilter;
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      admitted: "default",
      discharged: "secondary",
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

  const calculateStayDuration = (admissionDate: string, dischargeDate?: string) => {
    const start = new Date(admissionDate);
    const end = dischargeDate ? new Date(dischargeDate) : new Date();
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const generateSummaryStats = () => {
    const totalAdmissions = filteredAdmissions.length;
    const currentlyAdmitted = filteredAdmissions.filter((a: any) => a.status === 'admitted').length;
    const totalRevenue = filteredAdmissions.reduce((sum: number, admission: any) => {
      return sum + parseFloat(admission.totalAmount || "0");
    }, 0);
    const averageStay = filteredAdmissions.length > 0 
      ? filteredAdmissions.reduce((sum: number, admission: any) => {
          return sum + calculateStayDuration(admission.admissionDate, admission.dischargeDate);
        }, 0) / filteredAdmissions.length
      : 0;

    return {
      totalAdmissions,
      currentlyAdmitted,
      totalRevenue,
      averageStay: Math.round(averageStay)
    };
  };

  const stats = generateSummaryStats();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              IPD Report
            </h1>
            <p className="text-ayur-earth mt-1">
              View and manage in-patient admission records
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
              <CardTitle className="text-sm font-medium">Total Admissions</CardTitle>
              <Bed className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats.totalAdmissions}</div>
              <p className="text-xs text-muted-foreground">
                {stats.currentlyAdmitted} currently admitted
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
                From filtered admissions
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Stay</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {stats.averageStay} days
              </div>
              <p className="text-xs text-muted-foreground">
                Per admission average
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Occupancy Rate</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {stats.totalAdmissions > 0 ? Math.round((stats.currentlyAdmitted / stats.totalAdmissions) * 100) : 0}%
              </div>
              <p className="text-xs text-muted-foreground">
                Currently occupied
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
                    placeholder="Patient name, phone, IPD no."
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
                    <SelectItem value="admitted">Admitted</SelectItem>
                    <SelectItem value="discharged">Discharged</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Admission Date</Label>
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

        {/* Admissions Table */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary">
              IPD Admissions ({filteredAdmissions.length})
            </CardTitle>
            <CardDescription>
              Click on any admission to view detailed information
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading IPD admissions...
              </div>
            ) : filteredAdmissions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No IPD admissions found matching your criteria
              </div>
            ) : (
              <div className="space-y-4">
                {filteredAdmissions.map((admission: any) => {
                  const patient = getPatientInfo(admission.patientId);
                  const consultant = getConsultantInfo(admission.consultantId);
                  const stayDuration = calculateStayDuration(admission.admissionDate, admission.dischargeDate);
                  
                  return (
                    <div
                      key={admission.id}
                      className="p-4 bg-ayur-warm rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => setSelectedAdmission(admission)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div>
                            <div className="font-semibold text-primary">
                              {patient?.name || "Unknown Patient"}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              IPD: {admission.ipdNumber} • Admitted: {formatDate(admission.admissionDate)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Dr. {consultant?.name || "Unknown Consultant"}
                            </div>
                            {admission.roomNumber && (
                              <div className="text-sm text-muted-foreground">
                                Room: {admission.roomNumber}
                                {admission.bedNumber && ` • Bed: ${admission.bedNumber}`}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="text-right space-y-2">
                          {getStatusBadge(admission.status)}
                          <div className="text-sm font-medium text-primary">
                            {formatCurrency(admission.totalAmount || 0)}
                          </div>
                          <div className="flex items-center justify-end space-x-2">
                            <Badge variant={admission.paymentStatus === 'paid' ? 'default' : 'destructive'} className="text-xs">
                              {admission.paymentStatus || 'pending'}
                            </Badge>
                            {admission.paymentStatus !== 'paid' && (
                              <Button
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updatePaymentMutation.mutate({ 
                                    admissionId: admission.id, 
                                    paymentStatus: 'paid' 
                                  });
                                }}
                                disabled={updatePaymentMutation.isPending}
                                className="bg-green-600 hover:bg-green-700 text-white text-xs px-2 py-1 h-6"
                              >
                                Pay
                              </Button>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {stayDuration} day{stayDuration !== 1 ? 's' : ''} stay
                          </div>
                          <div className="text-xs text-muted-foreground">
                            <Phone className="inline w-3 h-3 mr-1" />
                            {patient?.phone}
                          </div>
                        </div>
                      </div>
                      
                      {admission.admissionDiagnosis && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <div className="text-sm text-ayur-earth">
                            <span className="font-medium">Diagnosis:</span> {admission.admissionDiagnosis}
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

        {/* Admission Details Dialog */}
        <Dialog open={!!selectedAdmission} onOpenChange={() => setSelectedAdmission(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif text-primary">
                IPD Admission Details
              </DialogTitle>
              <DialogDescription>
                Complete information about the patient admission
              </DialogDescription>
            </DialogHeader>
            
            {selectedAdmission && (
              <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="general">General</TabsTrigger>
                  <TabsTrigger value="procedures">Procedures</TabsTrigger>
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
                          const patient = getPatientInfo(selectedAdmission.patientId);
                          return (
                            <>
                              <div><strong>Name:</strong> {patient?.name}</div>
                              <div><strong>IPD Number:</strong> {selectedAdmission.ipdNumber}</div>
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
                        <CardTitle className="text-lg">Admission Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div><strong>Admission Date:</strong> {formatDate(selectedAdmission.admissionDate)}</div>
                        {selectedAdmission.dischargeDate && (
                          <div><strong>Discharge Date:</strong> {formatDate(selectedAdmission.dischargeDate)}</div>
                        )}
                        <div><strong>Consultant:</strong> Dr. {getConsultantInfo(selectedAdmission.consultantId)?.name}</div>
                        <div><strong>Status:</strong> {getStatusBadge(selectedAdmission.status)}</div>
                        {selectedAdmission.roomNumber && (
                          <div><strong>Room:</strong> {selectedAdmission.roomNumber}</div>
                        )}
                        {selectedAdmission.bedNumber && (
                          <div><strong>Bed:</strong> {selectedAdmission.bedNumber}</div>
                        )}
                        <div><strong>Stay Duration:</strong> {calculateStayDuration(selectedAdmission.admissionDate, selectedAdmission.dischargeDate)} days</div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Medical Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedAdmission.admissionDiagnosis && (
                        <div>
                          <strong>Admission Diagnosis:</strong>
                          <p className="mt-1 text-muted-foreground">{selectedAdmission.admissionDiagnosis}</p>
                        </div>
                      )}
                      {selectedAdmission.dischargeDiagnosis && (
                        <div>
                          <strong>Discharge Diagnosis:</strong>
                          <p className="mt-1 text-muted-foreground">{selectedAdmission.dischargeDiagnosis}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="procedures" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Daily Procedures</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">
                        Daily procedure tracking functionality will be available here.
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="documents" className="space-y-4">
                  <DocumentViewer documents={selectedAdmission.documents || []} />
                </TabsContent>

                <TabsContent value="billing" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Billing Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <strong>Total Amount:</strong> {formatCurrency(selectedAdmission.totalAmount || 0)}
                        </div>
                        <div>
                          <strong>Advance Amount:</strong> {formatCurrency(selectedAdmission.advanceAmount || 0)}
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <strong>Payment Status:</strong> 
                            <Badge variant={selectedAdmission.paymentStatus === 'paid' ? 'default' : 'destructive'} className="ml-2">
                              {selectedAdmission.paymentStatus || 'pending'}
                            </Badge>
                          </div>
                          {selectedAdmission.paymentStatus !== 'paid' && (
                            <Button
                              size="sm"
                              onClick={() => updatePaymentMutation.mutate({ 
                                admissionId: selectedAdmission.id, 
                                paymentStatus: 'paid' 
                              })}
                              disabled={updatePaymentMutation.isPending}
                              className="bg-green-600 hover:bg-green-700 text-white"
                            >
                              {updatePaymentMutation.isPending ? "Updating..." : "Mark Paid"}
                            </Button>
                          )}
                        </div>
                        <div>
                          <strong>Balance Due:</strong> 
                          <span className="ml-2 font-medium text-primary">
                            {formatCurrency(
                              parseFloat(selectedAdmission.totalAmount || "0") - 
                              parseFloat(selectedAdmission.advanceAmount || "0")
                            )}
                          </span>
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
