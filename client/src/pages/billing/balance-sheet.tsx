import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { 
  BarChart, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  DollarSign,
  Users,
  FileText,
  Calendar,
  Receipt,
  Pill,
  Bed
} from "lucide-react";

export default function BalanceSheet() {
  const { user } = useAuth();
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [selectedConsultant, setSelectedConsultant] = useState("");

  const { data: financialReport, isLoading: reportLoading } = useQuery({
    queryKey: ["/api/reports/financial", { start_date: startDate, end_date: endDate }],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/reports/financial?start_date=${startDate}&end_date=${endDate}`);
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

  const { data: opdVisits = [] } = useQuery({
    queryKey: ["/api/opd-visits", { 
      consultant_id: selectedConsultant || undefined,
      start_date: startDate,
      end_date: endDate 
    }],
    queryFn: async () => {
      let url = "/api/opd-visits";
      const params = new URLSearchParams();
      
      if (selectedConsultant) {
        params.append("consultant_id", selectedConsultant);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const response = await apiRequest("GET", url);
      return await response.json();
    },
  });

  const { data: ipdAdmissions = [] } = useQuery({
    queryKey: ["/api/ipd-admissions", { 
      consultant_id: selectedConsultant || undefined,
      start_date: startDate,
      end_date: endDate 
    }],
    queryFn: async () => {
      let url = "/api/ipd-admissions";
      const params = new URLSearchParams();
      
      if (selectedConsultant) {
        params.append("consultant_id", selectedConsultant);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const response = await apiRequest("GET", url);
      return await response.json();
    },
  });

  const formatCurrency = (amount: string | number) => {
    return `₹${parseFloat(amount?.toString() || "0").toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const filterDataByDateRange = (data: any[], dateField: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Include the entire end date
    
    return data.filter((item: any) => {
      const itemDate = new Date(item[dateField]);
      return itemDate >= start && itemDate <= end;
    });
  };

  const calculateConsultantWiseRevenue = () => {
    const filteredOPD = filterDataByDateRange(opdVisits, 'visitDate');
    const filteredIPD = filterDataByDateRange(ipdAdmissions, 'admissionDate');
    
    const consultantRevenue: Record<string, { 
      name: string; 
      opdRevenue: number; 
      ipdRevenue: number; 
      totalRevenue: number; 
      opdCount: number; 
      ipdCount: number; 
    }> = {};

    // Calculate OPD revenue by consultant
    filteredOPD.forEach((visit: any) => {
      const consultant = consultants.find((c: any) => c.id === visit.consultantId) || 
                        (user?.id === visit.consultantId ? user : null);
      if (consultant) {
        if (!consultantRevenue[consultant.id]) {
          consultantRevenue[consultant.id] = {
            name: consultant.name,
            opdRevenue: 0,
            ipdRevenue: 0,
            totalRevenue: 0,
            opdCount: 0,
            ipdCount: 0,
          };
        }
        consultantRevenue[consultant.id].opdRevenue += parseFloat(visit.consultationFee || "0");
        consultantRevenue[consultant.id].opdCount += 1;
      }
    });

    // Calculate IPD revenue by consultant
    filteredIPD.forEach((admission: any) => {
      const consultant = consultants.find((c: any) => c.id === admission.consultantId) || 
                        (user?.id === admission.consultantId ? user : null);
      if (consultant) {
        if (!consultantRevenue[consultant.id]) {
          consultantRevenue[consultant.id] = {
            name: consultant.name,
            opdRevenue: 0,
            ipdRevenue: 0,
            totalRevenue: 0,
            opdCount: 0,
            ipdCount: 0,
          };
        }
        consultantRevenue[consultant.id].ipdRevenue += parseFloat(admission.totalAmount || "0");
        consultantRevenue[consultant.id].ipdCount += 1;
      }
    });

    // Calculate total revenue
    Object.keys(consultantRevenue).forEach(consultantId => {
      consultantRevenue[consultantId].totalRevenue = 
        consultantRevenue[consultantId].opdRevenue + consultantRevenue[consultantId].ipdRevenue;
    });

    return Object.values(consultantRevenue).sort((a, b) => b.totalRevenue - a.totalRevenue);
  };

  const calculatePeriodComparison = () => {
    const currentPeriodOPD = filterDataByDateRange(opdVisits, 'visitDate');
    const currentPeriodIPD = filterDataByDateRange(ipdAdmissions, 'admissionDate');
    
    const currentRevenue = 
      currentPeriodOPD.reduce((sum: number, visit: any) => sum + parseFloat(visit.totalAmount || "0"), 0) +
      currentPeriodIPD.reduce((sum: number, admission: any) => sum + parseFloat(admission.totalAmount || "0"), 0);

    // Calculate previous period (same duration before start date)
    const periodDuration = new Date(endDate).getTime() - new Date(startDate).getTime();
    const prevEndDate = new Date(new Date(startDate).getTime() - 1);
    const prevStartDate = new Date(prevEndDate.getTime() - periodDuration);

    const prevPeriodOPD = opdVisits.filter((visit: any) => {
      const visitDate = new Date(visit.visitDate);
      return visitDate >= prevStartDate && visitDate <= prevEndDate;
    });

    const prevPeriodIPD = ipdAdmissions.filter((admission: any) => {
      const admissionDate = new Date(admission.admissionDate);
      return admissionDate >= prevStartDate && admissionDate <= prevEndDate;
    });

    const prevRevenue = 
      prevPeriodOPD.reduce((sum: number, visit: any) => sum + parseFloat(visit.totalAmount || "0"), 0) +
      prevPeriodIPD.reduce((sum: number, admission: any) => sum + parseFloat(admission.totalAmount || "0"), 0);

    const growth = prevRevenue > 0 ? ((currentRevenue - prevRevenue) / prevRevenue) * 100 : 0;

    return {
      currentRevenue,
      prevRevenue,
      growth
    };
  };

  const consultantData = calculateConsultantWiseRevenue();
  const periodComparison = calculatePeriodComparison();

  const exportReport = () => {
    // In a real implementation, this would generate and download a comprehensive report
    const reportData = {
      period: `${formatDate(startDate)} to ${formatDate(endDate)}`,
      financialReport,
      consultantData,
      periodComparison
    };
    
    console.log("Export Report Data:", reportData);
    // This would typically trigger a PDF/Excel download
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              Balance Sheet & Financial Report
            </h1>
            <p className="text-ayur-earth mt-1">
              Comprehensive financial analysis and revenue reports
            </p>
          </div>
          <Button onClick={exportReport} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>

        {/* Date Range and Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary">Report Parameters</CardTitle>
            <CardDescription>
              Select date range and filters for financial analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-date">Start Date</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end-date">End Date</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="focus:ring-2 focus:ring-primary"
                />
              </div>

              {user?.role === 'admin' && (
                <div className="space-y-2">
                  <Label htmlFor="consultant">Consultant (Optional)</Label>
                  <Select value={selectedConsultant} onValueChange={setSelectedConsultant}>
                    <SelectTrigger>
                      <SelectValue placeholder="All consultants" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Consultants</SelectItem>
                      {consultants.map((consultant: any) => (
                        <SelectItem key={consultant.id} value={consultant.id.toString()}>
                          Dr. {consultant.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>&nbsp;</Label>
                <div className="text-sm text-muted-foreground">
                  Period: {formatDate(startDate)} to {formatDate(endDate)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Financial Summary */}
        {financialReport && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">OPD Revenue</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">
                  {formatCurrency(financialReport.opdRevenue)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {financialReport.opdCount} consultations
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">IPD Revenue</CardTitle>
                <Bed className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">
                  {formatCurrency(financialReport.ipdRevenue)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {financialReport.ipdCount} admissions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Medicine Sales</CardTitle>
                <Pill className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">
                  {formatCurrency(financialReport.medicineRevenue)}
                </div>
                <p className="text-xs text-muted-foreground">
                  From prescriptions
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
                  {formatCurrency(financialReport.totalRevenue)}
                </div>
                <p className={`text-xs flex items-center ${
                  periodComparison.growth >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {periodComparison.growth >= 0 ? (
                    <TrendingUp className="w-3 h-3 mr-1" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-1" />
                  )}
                  {Math.abs(periodComparison.growth).toFixed(1)}% vs prev period
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Period Comparison */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary flex items-center">
              <BarChart className="mr-2 h-5 w-5" />
              Period Comparison
            </CardTitle>
            <CardDescription>
              Revenue comparison with previous period
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-sm text-muted-foreground mb-1">Current Period</div>
                <div className="text-2xl font-bold text-primary">
                  {formatCurrency(periodComparison.currentRevenue)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatDate(startDate)} to {formatDate(endDate)}
                </div>
              </div>
              
              <div className="text-center">
                <div className="text-sm text-muted-foreground mb-1">Previous Period</div>
                <div className="text-2xl font-bold text-muted-foreground">
                  {formatCurrency(periodComparison.prevRevenue)}
                </div>
                <div className="text-xs text-muted-foreground">
                  Same duration before
                </div>
              </div>
              
              <div className="text-center">
                <div className="text-sm text-muted-foreground mb-1">Growth</div>
                <div className={`text-2xl font-bold flex items-center justify-center ${
                  periodComparison.growth >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {periodComparison.growth >= 0 ? (
                    <TrendingUp className="w-6 h-6 mr-2" />
                  ) : (
                    <TrendingDown className="w-6 h-6 mr-2" />
                  )}
                  {periodComparison.growth.toFixed(1)}%
                </div>
                <div className="text-xs text-muted-foreground">
                  {periodComparison.growth >= 0 ? 'Increase' : 'Decrease'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Consultant-wise Revenue */}
        {user?.role === 'admin' && consultantData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-primary">
                Consultant-wise Revenue Breakdown
              </CardTitle>
              <CardDescription>
                Revenue and patient count by each consultant for the selected period
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {consultantData.map((consultant: any, index: number) => (
                  <div key={index} className="p-4 bg-ayur-warm rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-primary text-lg">
                        Dr. {consultant.name}
                      </h3>
                      <div className="text-right">
                        <div className="text-xl font-bold text-primary">
                          {formatCurrency(consultant.totalRevenue)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Total Revenue
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">OPD Revenue:</span>
                        <div className="font-medium">{formatCurrency(consultant.opdRevenue)}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">IPD Revenue:</span>
                        <div className="font-medium">{formatCurrency(consultant.ipdRevenue)}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">OPD Patients:</span>
                        <div className="font-medium">{consultant.opdCount}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">IPD Patients:</span>
                        <div className="font-medium">{consultant.ipdCount}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Revenue Breakdown */}
        {financialReport && (
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-primary">
                Detailed Revenue Breakdown
              </CardTitle>
              <CardDescription>
                Complete financial analysis for the selected period
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-primary mb-3">Revenue Sources</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>OPD Consultations:</span>
                        <span className="font-medium">{formatCurrency(financialReport.opdRevenue)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>IPD Admissions:</span>
                        <span className="font-medium">{formatCurrency(financialReport.ipdRevenue)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Medicine Sales:</span>
                        <span className="font-medium">{formatCurrency(financialReport.medicineRevenue)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total Revenue:</span>
                        <span className="text-primary">{formatCurrency(financialReport.totalRevenue)}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-primary mb-3">Patient Statistics</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>OPD Consultations:</span>
                        <span className="font-medium">{financialReport.opdCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>IPD Admissions:</span>
                        <span className="font-medium">{financialReport.ipdCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Average OPD Revenue:</span>
                        <span className="font-medium">
                          {formatCurrency(
                            financialReport.opdCount > 0 
                              ? financialReport.opdRevenue / financialReport.opdCount 
                              : 0
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Average IPD Revenue:</span>
                        <span className="font-medium">
                          {formatCurrency(
                            financialReport.ipdCount > 0 
                              ? financialReport.ipdRevenue / financialReport.ipdCount 
                              : 0
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {reportLoading && (
          <Card>
            <CardContent className="py-8">
              <div className="text-center text-muted-foreground">
                Loading financial report...
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
