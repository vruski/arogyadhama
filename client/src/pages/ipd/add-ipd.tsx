import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileUpload } from "@/components/ui/file-upload";
import { 
  Bed, 
  Search, 
  Save, 
  Plus, 
  User, 
  Calendar,
  Stethoscope,
  FileText,
  Calculator,
  Activity
} from "lucide-react";

const ipdAdmissionSchema = z.object({
  patientId: z.number(),
  consultantId: z.number(),
  roomNumber: z.string().optional(),
  bedNumber: z.string().optional(),
  admissionDiagnosis: z.string().optional(),
  advanceAmount: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

type IpdAdmissionForm = z.infer<typeof ipdAdmissionSchema>;

export default function AddIPD() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [convertFromOPD, setConvertFromOPD] = useState<any>(null);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  const { data: patients = [] } = useQuery({
    queryKey: ["/api/patients", { search: searchQuery }],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/patients?search=${searchQuery}`);
      return await response.json();
    },
    enabled: searchQuery.length >= 3,
  });

  const { data: opdVisits = [] } = useQuery({
    queryKey: ["/api/opd-visits"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/opd-visits");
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

  const form = useForm<IpdAdmissionForm>({
    resolver: zodResolver(ipdAdmissionSchema),
    defaultValues: {
      patientId: 0,
      consultantId: user?.id || 0,
      roomNumber: "",
      bedNumber: "",
      admissionDiagnosis: "",
      advanceAmount: "",
    },
  });

  const admissionMutation = useMutation({
    mutationFn: (data: IpdAdmissionForm) =>
      apiRequest("POST", "/api/ipd-admissions", data),
    onSuccess: () => {
      toast({
        title: "IPD Admission Created",
        description: "Patient has been admitted successfully.",
      });
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: IpdAdmissionForm) => {
    const admissionData = {
      ...data,
      attachments: uploadedFiles.map((file: File) => file.name),
    };
    admissionMutation.mutate(admissionData);
  };

  const selectPatient = (patient: any) => {
    setSelectedPatient(patient);
    form.setValue("patientId", patient.id);
    setSearchQuery("");
  };

  const convertOPDToIPD = (opdVisit: any) => {
    const patient = patients.find((p: any) => p.id === opdVisit.patientId);
    if (patient) {
      setSelectedPatient(patient);
      setConvertFromOPD(opdVisit);
      form.setValue("patientId", patient.id);
      form.setValue("consultantId", opdVisit.consultantId);
      form.setValue("admissionDiagnosis", opdVisit.diagnosis || "");
    }
  };

  const resetForm = () => {
    setSelectedPatient(null);
    setSearchQuery("");
    setConvertFromOPD(null);
    setUploadedFiles([]);
    form.reset({
      patientId: 0,
      consultantId: user?.id || 0,
      roomNumber: "",
      bedNumber: "",
      admissionDiagnosis: "",
      advanceAmount: "",
    });
  };

  const getPatientInfo = (patientId: number) => {
    return patients.find((p: any) => p.id === patientId);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              Add IPD Admission
            </h1>
            <p className="text-ayur-earth mt-1">
              Admit patients for in-patient treatment and care
            </p>
          </div>
          {selectedPatient && (
            <Button variant="outline" onClick={resetForm}>
              Start New Admission
            </Button>
          )}
        </div>

        {!selectedPatient && (
          <Tabs defaultValue="search" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="search">Search Patient</TabsTrigger>
              <TabsTrigger value="convert">Convert from OPD</TabsTrigger>
            </TabsList>

            <TabsContent value="search" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-primary flex items-center">
                    <Search className="mr-2 h-5 w-5" />
                    Search Existing Patient
                  </CardTitle>
                  <CardDescription>
                    Search for a registered patient to create IPD admission
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="search">Search by name, phone, or OPD number</Label>
                    <Input
                      id="search"
                      placeholder="Type at least 3 characters to search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  {searchQuery.length >= 3 && (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {patients.length === 0 ? (
                        <p className="text-muted-foreground text-center py-4">
                          No patients found matching your search
                        </p>
                      ) : (
                        patients.map((patient: any) => (
                          <div
                            key={patient.id}
                            className="p-3 bg-ayur-warm rounded-lg cursor-pointer hover:bg-accent transition-colors"
                            onClick={() => selectPatient(patient)}
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-medium text-primary">{patient.name}</div>
                                <div className="text-sm text-muted-foreground">
                                  {patient.phone} • OPD: {patient.opdNumber}
                                </div>
                                {patient.age && patient.gender && (
                                  <div className="text-sm text-muted-foreground">
                                    {patient.age} years, {patient.gender}
                                  </div>
                                )}
                              </div>
                              <Badge variant="outline">Select</Badge>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="convert" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-primary flex items-center">
                    <FileText className="mr-2 h-5 w-5" />
                    Convert OPD to IPD
                  </CardTitle>
                  <CardDescription>
                    Convert an existing OPD visit to IPD admission
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {opdVisits.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">
                        No OPD visits available for conversion
                      </p>
                    ) : (
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {opdVisits.slice(0, 10).map((visit: any) => {
                          const patient = getPatientInfo(visit.patientId);
                          return (
                            <div
                              key={visit.id}
                              className="p-4 bg-ayur-warm rounded-lg cursor-pointer hover:bg-accent transition-colors"
                              onClick={() => convertOPDToIPD(visit)}
                            >
                              <div className="flex justify-between items-start">
                                <div>
                                  <div className="font-medium text-primary">
                                    {patient?.name || "Unknown Patient"}
                                  </div>
                                  <div className="text-sm text-muted-foreground">
                                    OPD: {visit.opdNumber} • {formatDate(visit.visitDate)}
                                  </div>
                                  {visit.diagnosis && (
                                    <div className="text-sm text-ayur-earth mt-1">
                                      Diagnosis: {visit.diagnosis}
                                    </div>
                                  )}
                                </div>
                                <Badge variant="outline">Convert to IPD</Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {selectedPatient && (
          <div className="space-y-6">
            {/* Patient Info */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary flex items-center">
                  <User className="mr-2 h-5 w-5" />
                  Patient Information
                  {convertFromOPD && (
                    <Badge variant="secondary" className="ml-2">
                      Converting from OPD
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Name</Label>
                    <p className="font-medium">{selectedPatient.name}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">OPD Number</Label>
                    <p className="font-medium">{selectedPatient.opdNumber}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Phone</Label>
                    <p className="font-medium">{selectedPatient.phone}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Age & Gender</Label>
                    <p className="font-medium">
                      {selectedPatient.age ? `${selectedPatient.age} years` : "N/A"}
                      {selectedPatient.gender ? `, ${selectedPatient.gender}` : ""}
                    </p>
                  </div>
                </div>

                {convertFromOPD && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="text-sm">
                      <strong>Converting from OPD Visit:</strong> {convertFromOPD.opdNumber} 
                      ({formatDate(convertFromOPD.visitDate)})
                    </div>
                    {convertFromOPD.diagnosis && (
                      <div className="text-sm text-muted-foreground mt-1">
                        <strong>Previous Diagnosis:</strong> {convertFromOPD.diagnosis}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Admission Form */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary flex items-center">
                  <Bed className="mr-2 h-5 w-5" />
                  Admission Details
                </CardTitle>
                <CardDescription>
                  Complete the admission information for in-patient care
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="consultant">Consultant *</Label>
                      <Select 
                        value={form.getValues("consultantId")?.toString()}
                        onValueChange={(value) => form.setValue("consultantId", parseInt(value))}
                      >
                        <SelectTrigger className="focus:ring-2 focus:ring-primary">
                          <SelectValue placeholder="Select consultant" />
                        </SelectTrigger>
                        <SelectContent>
                          {consultants.map((consultant: any) => (
                            <SelectItem key={consultant.id} value={consultant.id.toString()}>
                              Dr. {consultant.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="advanceAmount">Advance Amount</Label>
                      <Input
                        id="advanceAmount"
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...form.register("advanceAmount")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="roomNumber">Room Number</Label>
                      <Input
                        id="roomNumber"
                        placeholder="e.g., 101, A-201"
                        {...form.register("roomNumber")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bedNumber">Bed Number</Label>
                      <Input
                        id="bedNumber"
                        placeholder="e.g., 1, A, B1"
                        {...form.register("bedNumber")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="admissionDiagnosis">Admission Diagnosis</Label>
                    <Textarea
                      id="admissionDiagnosis"
                      rows={4}
                      placeholder="Primary diagnosis and reason for admission"
                      {...form.register("admissionDiagnosis")}
                      className="focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <Separator />

                  {/* Document Upload Section */}
                  <div className="space-y-4">
                    <div>
                      <Label className="text-base font-medium flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Upload Documents
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Upload medical reports, test results, or relevant documents
                      </p>
                    </div>
                    <FileUpload
                      onFilesChange={setUploadedFiles}
                      maxFiles={5}
                      acceptedTypes={[".pdf", ".jpg", ".jpeg", ".png"]}
                      maxSizePerFile={10}
                      value={uploadedFiles}
                    />
                  </div>

                  <Separator />

                  <div className="flex justify-end space-x-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetForm}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="bg-primary text-white hover:bg-primary/90"
                      disabled={admissionMutation.isPending}
                    >
                      {admissionMutation.isPending ? (
                        "Admitting Patient..."
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Admit Patient
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
