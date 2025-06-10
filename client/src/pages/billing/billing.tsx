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
import { Separator } from "@/components/ui/separator";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle
} from "@/components/ui/dialog";
import { 
  Receipt, 
  Search, 
  Filter, 
  Eye, 
  Download, 
  Calendar,
  CreditCard,
  TrendingUp,
  FileText,
  PrinterCheck,
  CheckCircle
} from "lucide-react";

export default function Billing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedBill, setSelectedBill] = useState<any>(null);

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ["/api/bills"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/bills");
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
  });

  const paymentMutation = useMutation({
    mutationFn: ({ billId, status }: { billId: number; status: string }) =>
      apiRequest("PUT", `/api/bills/${billId}`, { paymentStatus: status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bills"] });
      toast({
        title: "Payment Status Updated",
        description: "Bill payment status has been updated successfully.",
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

  const getPatientInfo = (patientId: number) => {
    return patients.find((p: any) => p.id === patientId);
  };

  const getConsultantInfo = (consultantId: number) => {
    return consultants.find((c: any) => c.id === consultantId) || 
           (user?.id === consultantId ? user : null);
  };

  const filteredBills = bills.filter((bill: any) => {
    const patient = getPatientInfo(bill.patientId);
    const matchesSearch = !searchQuery || 
      patient?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.phone.includes(searchQuery) ||
      bill.billNumber?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = !statusFilter || statusFilter === "all" || bill.paymentStatus === statusFilter;
    
    const matchesDate = !dateFilter || 
      new Date(bill.billDate).toISOString().split('T')[0] === dateFilter;
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      paid: "default",
      pending: "destructive",
      partial: "secondary",
    };
    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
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
    const totalBills = filteredBills.length;
    const paidBills = filteredBills.filter((b: any) => b.paymentStatus === 'paid').length;
    const totalRevenue = filteredBills.reduce((sum: number, bill: any) => {
      return sum + parseFloat(bill.totalAmount || "0");
    }, 0);
    const pendingAmount = filteredBills
      .filter((b: any) => b.paymentStatus !== 'paid')
      .reduce((sum: number, bill: any) => {
        return sum + parseFloat(bill.totalAmount || "0");
      }, 0);

    return {
      totalBills,
      paidBills,
      totalRevenue,
      pendingAmount,
      collectionRate: totalBills > 0 ? Math.round((paidBills / totalBills) * 100) : 0
    };
  };

  const stats = generateSummaryStats();

  const updatePaymentStatus = (billId: number, status: string) => {
    paymentMutation.mutate({ billId, status });
  };

  const printBill = (bill: any) => {
    // In a real implementation, this would generate a printable PDF
    toast({
      title: "PrinterCheck Function",
      description: "Bill printing functionality would be implemented here.",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              Billing Management
            </h1>
            <p className="text-ayur-earth mt-1">
              View, manage, and track all patient bills and payments
            </p>
          </div>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Bills
          </Button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Bills</CardTitle>
              <Receipt className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats.totalBills}</div>
              <p className="text-xs text-muted-foreground">
                {stats.paidBills} paid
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
                From all bills
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Amount</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {formatCurrency(stats.pendingAmount)}
              </div>
              <p className="text-xs text-muted-foreground">
                Outstanding payments
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Collection Rate</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {stats.collectionRate}%
              </div>
              <p className="text-xs text-muted-foreground">
                Payment success rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Bill Value</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {formatCurrency(stats.totalBills > 0 ? stats.totalRevenue / stats.totalBills : 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                Average per bill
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    id="search"
                    placeholder="Patient name, phone, bill no."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Payment Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Bill Date</Label>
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
                    setStatusFilter("all");
                    setDateFilter("");
                  }}
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bills List */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary">
              Bills ({filteredBills.length})
            </CardTitle>
            <CardDescription>
              Click on any bill to view detailed information and update payment status
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading bills...
              </div>
            ) : filteredBills.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No bills found matching your criteria
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBills.map((bill: any) => {
                  const patient = getPatientInfo(bill.patientId);
                  const consultant = getConsultantInfo(bill.consultantId);
                  
                  return (
                    <div
                      key={bill.id}
                      className="p-4 bg-ayur-warm rounded-lg hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold text-primary text-lg">
                              {patient?.name || "Unknown Patient"}
                            </h3>
                            {getStatusBadge(bill.paymentStatus)}
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Bill Number:</span>
                              <div className="font-medium">{bill.billNumber}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Date:</span>
                              <div className="font-medium">{formatDate(bill.billDate)}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Consultant:</span>
                              <div className="font-medium">Dr. {consultant?.name || "Unknown"}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Visit Type:</span>
                              <div className="font-medium uppercase">{bill.visitType}</div>
                            </div>
                          </div>

                          <div className="mt-2 text-sm">
                            <span className="text-muted-foreground">Patient Phone:</span>
                            <span className="ml-2 font-medium">{patient?.phone}</span>
                          </div>
                        </div>
                        
                        <div className="text-right space-y-2">
                          <div className="text-2xl font-bold text-primary">
                            {formatCurrency(bill.totalAmount || 0)}
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedBill(bill)}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => printBill(bill)}
                            >
                              <PrinterCheck className="w-4 h-4 mr-1" />
                              Print
                            </Button>
                          </div>
                          {bill.paymentStatus !== 'paid' && (
                            <Button
                              size="sm"
                              className="bg-primary text-white hover:bg-primary/90 w-full"
                              onClick={() => updatePaymentStatus(bill.id, 'paid')}
                              disabled={paymentMutation.isPending}
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Mark Paid
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bill Details Dialog */}
        <Dialog open={!!selectedBill} onOpenChange={() => setSelectedBill(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif text-primary">
                Bill Details - {selectedBill?.billNumber}
              </DialogTitle>
              <DialogDescription>
                Complete billing information and payment details
              </DialogDescription>
            </DialogHeader>
            
            {selectedBill && (
              <div className="space-y-6">
                {/* Bill Header */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Patient Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {(() => {
                        const patient = getPatientInfo(selectedBill.patientId);
                        return (
                          <>
                            <div><strong>Name:</strong> {patient?.name}</div>
                            <div><strong>Phone:</strong> {patient?.phone}</div>
                            <div><strong>OPD Number:</strong> {patient?.opdNumber}</div>
                            {patient?.age && <div><strong>Age:</strong> {patient.age} years</div>}
                            {patient?.gender && <div><strong>Gender:</strong> {patient.gender}</div>}
                          </>
                        );
                      })()}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Bill Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div><strong>Bill Number:</strong> {selectedBill.billNumber}</div>
                      <div><strong>Date:</strong> {formatDate(selectedBill.billDate)}</div>
                      <div><strong>Visit Type:</strong> {selectedBill.visitType.toUpperCase()}</div>
                      <div><strong>Consultant:</strong> Dr. {getConsultantInfo(selectedBill.consultantId)?.name}</div>
                      <div>
                        <strong>Payment Status:</strong> 
                        <span className="ml-2">{getStatusBadge(selectedBill.paymentStatus)}</span>
                      </div>
                      {selectedBill.paymentMethod && (
                        <div><strong>Payment Method:</strong> {selectedBill.paymentMethod}</div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Bill Items */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Bill Items</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {selectedBill.items && selectedBill.items.length > 0 ? (
                      <div className="space-y-2">
                        {selectedBill.items.map((item: any, index: number) => (
                          <div key={index} className="flex justify-between p-3 bg-background rounded border">
                            <div>
                              <div className="font-medium">{item.name}</div>
                              <div className="text-sm text-muted-foreground">
                                Qty: {item.quantity} × {formatCurrency(item.rate)}
                              </div>
                            </div>
                            <div className="font-medium">{formatCurrency(item.amount)}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No itemized bill details available</p>
                    )}
                  </CardContent>
                </Card>

                {/* Bill Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Bill Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>{formatCurrency(selectedBill.subtotal || selectedBill.totalAmount)}</span>
                      </div>
                      {selectedBill.discount && parseFloat(selectedBill.discount) > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span>Discount:</span>
                          <span>-{formatCurrency(selectedBill.discount)}</span>
                        </div>
                      )}
                      {selectedBill.tax && parseFloat(selectedBill.tax) > 0 && (
                        <div className="flex justify-between">
                          <span>Tax:</span>
                          <span>{formatCurrency(selectedBill.tax)}</span>
                        </div>
                      )}
                      <Separator />
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total Amount:</span>
                        <span className="text-primary">{formatCurrency(selectedBill.totalAmount)}</span>
                      </div>
                    </div>

                    {selectedBill.paymentStatus !== 'paid' && (
                      <div className="mt-6 flex space-x-2">
                        <Button
                          onClick={() => updatePaymentStatus(selectedBill.id, 'paid')}
                          disabled={paymentMutation.isPending}
                          className="bg-primary text-white hover:bg-primary/90"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Mark as Paid
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => updatePaymentStatus(selectedBill.id, 'partial')}
                          disabled={paymentMutation.isPending}
                        >
                          Mark as Partial
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
