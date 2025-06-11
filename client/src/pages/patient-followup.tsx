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
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Search, FileText, User, Phone, MapPin, Clock, Plus, Printer, CalendarDays } from "lucide-react";

export default function PatientFollowup() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpNotes, setFollowUpNotes] = useState("");

  const { data: patients = [], isLoading } = useQuery({
    queryKey: ["/api/patients"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/patients");
      return await response.json();
    },
  });

  const { data: opdVisits = [] } = useQuery({
    queryKey: ["/api/opd-visits"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/opd-visits");
      return await response.json();
    },
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["/api/appointments"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/appointments");
      return await response.json();
    },
  });

  const createFollowUpMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/appointments", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      setSelectedPatient(null);
      setFollowUpDate("");
      setFollowUpNotes("");
      toast({
        title: "Follow-up Scheduled",
        description: "Patient follow-up appointment has been scheduled successfully.",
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPatientVisits = (patientId: number) => {
    return opdVisits.filter((visit: any) => visit.patientId === patientId);
  };

  const getPatientAppointments = (patientId: number) => {
    return appointments.filter((appointment: any) => appointment.patientId === patientId);
  };

  const filteredPatients = patients.filter((patient: any) => {
    const matchesSearch = !searchQuery || 
      patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.opdNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.phone.includes(searchQuery);
    
    return matchesSearch;
  });

  const patientsWithFollowUp = filteredPatients.filter((patient: any) => {
    const visits = getPatientVisits(patient.id);
    return visits.some((visit: any) => visit.followUpDate && new Date(visit.followUpDate) >= new Date());
  });

  const handleScheduleFollowUp = () => {
    if (!selectedPatient || !followUpDate) return;

    createFollowUpMutation.mutate({
      patientId: selectedPatient.id,
      name: selectedPatient.name,
      phone: selectedPatient.phone,
      appointmentDate: followUpDate,
      appointmentTime: "10:00",
      reason: `Follow-up visit - ${followUpNotes || 'Routine follow-up'}`,
      status: 'scheduled'
    });
  };

  const printReport = (patient: any) => {
    const visits = getPatientVisits(patient.id);
    const appointments = getPatientAppointments(patient.id);
    
    const printContent = `
      <html>
        <head>
          <title>Patient Follow-up Report - ${patient.name}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; border-bottom: 2px solid #8B5A3C; padding-bottom: 10px; margin-bottom: 20px; }
            .section { margin-bottom: 20px; }
            .section h3 { color: #8B5A3C; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f5f5f5; }
            .no-print { display: none; }
            @media print {
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Patient Follow-up Report</h1>
            <p>Generated on: ${formatDateTime(new Date().toISOString())}</p>
          </div>
          
          <div class="section">
            <h3>Patient Information</h3>
            <p><strong>Name:</strong> ${patient.name}</p>
            <p><strong>OPD Number:</strong> ${patient.opdNumber}</p>
            <p><strong>Phone:</strong> ${patient.phone}</p>
            <p><strong>Age:</strong> ${patient.age || 'N/A'} years</p>
            <p><strong>Gender:</strong> ${patient.gender || 'N/A'}</p>
            <p><strong>Registration Date:</strong> ${formatDate(patient.registrationDate)}</p>
          </div>

          <div class="section">
            <h3>Visit History</h3>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Complaints</th>
                  <th>Diagnosis</th>
                  <th>Follow-up Date</th>
                </tr>
              </thead>
              <tbody>
                ${visits.map((visit: any) => `
                  <tr>
                    <td>${formatDate(visit.visitDate)}</td>
                    <td>${visit.complaints || 'N/A'}</td>
                    <td>${visit.diagnosis || 'N/A'}</td>
                    <td>${visit.followUpDate ? formatDate(visit.followUpDate) : 'N/A'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="section">
            <h3>Scheduled Appointments</h3>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${appointments.map((appointment: any) => `
                  <tr>
                    <td>${formatDate(appointment.appointmentDate)}</td>
                    <td>${appointment.appointmentTime || 'N/A'}</td>
                    <td>${appointment.reason || 'N/A'}</td>
                    <td>${appointment.status || 'N/A'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold font-serif text-primary">Patient Follow-up</h1>
            <p className="text-muted-foreground">
              Manage patient follow-up appointments and track treatment progress
            </p>
          </div>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary">Search Patients</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, OPD number, or phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Patients with Pending Follow-up */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary">
              Patients with Pending Follow-up ({patientsWithFollowUp.length})
            </CardTitle>
            <CardDescription>
              Patients who have upcoming follow-up appointments scheduled
            </CardDescription>
          </CardHeader>
          <CardContent>
            {patientsWithFollowUp.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No patients with pending follow-up appointments
              </div>
            ) : (
              <div className="space-y-4">
                {patientsWithFollowUp.map((patient: any) => {
                  const visits = getPatientVisits(patient.id);
                  const nextFollowUp = visits
                    .filter((visit: any) => visit.followUpDate && new Date(visit.followUpDate) >= new Date())
                    .sort((a: any, b: any) => new Date(a.followUpDate).getTime() - new Date(b.followUpDate).getTime())[0];

                  return (
                    <div
                      key={patient.id}
                      className="p-4 bg-ayur-warm rounded-lg border"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div>
                            <div className="font-semibold text-primary">{patient.name}</div>
                            <div className="text-sm text-muted-foreground">
                              OPD: {patient.opdNumber} • Phone: {patient.phone}
                            </div>
                            {nextFollowUp && (
                              <div className="text-sm text-ayur-earth">
                                <CalendarDays className="inline w-3 h-3 mr-1" />
                                Next follow-up: {formatDate(nextFollowUp.followUpDate)}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => printReport(patient)}
                          >
                            <Printer className="w-4 h-4 mr-2" />
                            Print Report
                          </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedPatient(patient)}
                              >
                                <FileText className="w-4 h-4 mr-2" />
                                View Details
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle className="font-serif text-primary">
                                  Patient Follow-up Details
                                </DialogTitle>
                                <DialogDescription>
                                  Complete follow-up information for {patient.name}
                                </DialogDescription>
                              </DialogHeader>
                              
                              <Tabs defaultValue="history" className="w-full">
                                <TabsList className="grid w-full grid-cols-3">
                                  <TabsTrigger value="history">Visit History</TabsTrigger>
                                  <TabsTrigger value="appointments">Appointments</TabsTrigger>
                                  <TabsTrigger value="schedule">Schedule New</TabsTrigger>
                                </TabsList>

                                <TabsContent value="history" className="space-y-4">
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-lg">Visit History</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      {visits.length === 0 ? (
                                        <p className="text-muted-foreground">No visits recorded</p>
                                      ) : (
                                        <div className="space-y-4">
                                          {visits.map((visit: any) => (
                                            <div key={visit.id} className="p-3 border rounded-lg">
                                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                  <strong>Visit Date:</strong> {formatDate(visit.visitDate)}
                                                </div>
                                                <div>
                                                  <strong>OPD Number:</strong> {visit.opdNumber}
                                                </div>
                                                <div className="md:col-span-2">
                                                  <strong>Complaints:</strong> {visit.complaints || 'N/A'}
                                                </div>
                                                <div className="md:col-span-2">
                                                  <strong>Diagnosis:</strong> {visit.diagnosis || 'N/A'}
                                                </div>
                                                {visit.followUpDate && (
                                                  <div>
                                                    <strong>Follow-up Date:</strong> {formatDate(visit.followUpDate)}
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </CardContent>
                                  </Card>
                                </TabsContent>

                                <TabsContent value="appointments" className="space-y-4">
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-lg">Scheduled Appointments</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      {getPatientAppointments(patient.id).length === 0 ? (
                                        <p className="text-muted-foreground">No appointments scheduled</p>
                                      ) : (
                                        <div className="space-y-4">
                                          {getPatientAppointments(patient.id).map((appointment: any) => (
                                            <div key={appointment.id} className="p-3 border rounded-lg">
                                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                  <strong>Date:</strong> {formatDate(appointment.appointmentDate)}
                                                </div>
                                                <div>
                                                  <strong>Time:</strong> {appointment.appointmentTime || 'N/A'}
                                                </div>
                                                <div className="md:col-span-2">
                                                  <strong>Reason:</strong> {appointment.reason || 'N/A'}
                                                </div>
                                                <div>
                                                  <Badge variant={appointment.status === 'completed' ? 'default' : 'secondary'}>
                                                    {appointment.status}
                                                  </Badge>
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </CardContent>
                                  </Card>
                                </TabsContent>

                                <TabsContent value="schedule" className="space-y-4">
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-lg">Schedule New Follow-up</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                      <div className="space-y-2">
                                        <Label htmlFor="followUpDate">Follow-up Date</Label>
                                        <Input
                                          id="followUpDate"
                                          type="date"
                                          value={followUpDate}
                                          onChange={(e) => setFollowUpDate(e.target.value)}
                                          min={new Date().toISOString().split('T')[0]}
                                          className="focus:ring-2 focus:ring-primary"
                                        />
                                      </div>
                                      
                                      <div className="space-y-2">
                                        <Label htmlFor="followUpNotes">Notes</Label>
                                        <Textarea
                                          id="followUpNotes"
                                          placeholder="Reason for follow-up or special instructions..."
                                          value={followUpNotes}
                                          onChange={(e) => setFollowUpNotes(e.target.value)}
                                          className="focus:ring-2 focus:ring-primary"
                                        />
                                      </div>

                                      <Button
                                        onClick={handleScheduleFollowUp}
                                        disabled={!followUpDate || createFollowUpMutation.isPending}
                                        className="w-full bg-primary hover:bg-primary/90"
                                      >
                                        {createFollowUpMutation.isPending ? (
                                          "Scheduling..."
                                        ) : (
                                          <>
                                            <Plus className="w-4 h-4 mr-2" />
                                            Schedule Follow-up
                                          </>
                                        )}
                                      </Button>
                                    </CardContent>
                                  </Card>
                                </TabsContent>
                              </Tabs>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* All Patients */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary">
              All Patients ({filteredPatients.length})
            </CardTitle>
            <CardDescription>
              Complete list of registered patients
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading patients...
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No patients found matching your criteria
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPatients.map((patient: any) => {
                  const visits = getPatientVisits(patient.id);
                  const lastVisit = visits.sort((a: any, b: any) => 
                    new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime()
                  )[0];

                  return (
                    <div
                      key={patient.id}
                      className="p-4 bg-ayur-warm rounded-lg hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div>
                            <div className="font-semibold text-primary">{patient.name}</div>
                            <div className="text-sm text-muted-foreground">
                              OPD: {patient.opdNumber} • Phone: {patient.phone}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {patient.age && `${patient.age} years`}
                              {patient.gender && `, ${patient.gender}`}
                            </div>
                            {lastVisit && (
                              <div className="text-sm text-ayur-earth">
                                Last visit: {formatDate(lastVisit.visitDate)}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">
                            {visits.length} visit{visits.length !== 1 ? 's' : ''}
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => printReport(patient)}
                          >
                            <Printer className="w-4 h-4 mr-2" />
                            Print
                          </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedPatient(patient)}
                              >
                                <Plus className="w-4 h-4 mr-2" />
                                Schedule Follow-up
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-lg">
                              <DialogHeader>
                                <DialogTitle className="font-serif text-primary">
                                  Schedule Follow-up
                                </DialogTitle>
                                <DialogDescription>
                                  Schedule a follow-up appointment for {patient.name}
                                </DialogDescription>
                              </DialogHeader>
                              
                              <div className="space-y-4">
                                <div className="space-y-2">
                                  <Label htmlFor="followUpDate">Follow-up Date</Label>
                                  <Input
                                    id="followUpDate"
                                    type="date"
                                    value={followUpDate}
                                    onChange={(e) => setFollowUpDate(e.target.value)}
                                    min={new Date().toISOString().split('T')[0]}
                                    className="focus:ring-2 focus:ring-primary"
                                  />
                                </div>
                                
                                <div className="space-y-2">
                                  <Label htmlFor="followUpNotes">Notes</Label>
                                  <Textarea
                                    id="followUpNotes"
                                    placeholder="Reason for follow-up..."
                                    value={followUpNotes}
                                    onChange={(e) => setFollowUpNotes(e.target.value)}
                                    className="focus:ring-2 focus:ring-primary"
                                  />
                                </div>

                                <Button
                                  onClick={handleScheduleFollowUp}
                                  disabled={!followUpDate || createFollowUpMutation.isPending}
                                  className="w-full bg-primary hover:bg-primary/90"
                                >
                                  {createFollowUpMutation.isPending ? (
                                    "Scheduling..."
                                  ) : (
                                    "Schedule Follow-up"
                                  )}
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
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