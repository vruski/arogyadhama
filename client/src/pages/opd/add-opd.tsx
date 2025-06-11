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
  UserPlus, 
  Search, 
  Save, 
  Plus, 
  Minus, 
  FileText, 
  Activity,
  Stethoscope,
  Pill,
  Calculator,
  Bed
} from "lucide-react";

const patientSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  age: z.number().min(0).max(120).optional(),
  gender: z.string().optional(),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  address: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  emergencyContact: z.string().optional(),
});

const opdVisitSchema = z.object({
  patientId: z.number(),
  consultantId: z.number(),
  vitals: z.object({
    bp: z.string().optional(),
    pulse: z.string().optional(),
    temp: z.string().optional(),
    weight: z.string().optional(),
    height: z.string().optional(),
  }).optional(),
  complaints: z.string().optional(),
  diagnosis: z.string().optional(),
  prescriptions: z.array(z.object({
    medicineId: z.number(),
    quantity: z.number(),
    dosage: z.string(),
    duration: z.string(),
  })).optional(),
  procedures: z.array(z.object({
    procedureId: z.number(),
    notes: z.string().optional(),
  })).optional(),
  followUpDate: z.string().optional(),
  consultationFee: z.string().optional(),
  totalAmount: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

type PatientForm = z.infer<typeof patientSchema>;
type OpdVisitForm = z.infer<typeof opdVisitSchema>;

export default function AddOPD() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [selectedProcedures, setSelectedProcedures] = useState<any[]>([]);
  const [step, setStep] = useState<"patient" | "visit">("patient");
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  const { data: patients = [] } = useQuery({
    queryKey: ["/api/patients", { search: searchQuery }],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/patients?search=${searchQuery}`);
      return await response.json();
    },
    enabled: searchQuery.length >= 3,
  });

  const { data: consultants = [] } = useQuery({
    queryKey: ["/api/consultants"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/consultants");
      return await response.json();
    },
  });

  const { data: medicines = [] } = useQuery({
    queryKey: ["/api/medicines"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/medicines");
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

  const patientForm = useForm<PatientForm>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: "",
      age: undefined,
      gender: "",
      phone: "",
      address: "",
      email: "",
      emergencyContact: "",
    },
  });

  const visitForm = useForm<OpdVisitForm>({
    resolver: zodResolver(opdVisitSchema),
    defaultValues: {
      patientId: 0,
      consultantId: user?.id || 0,
      vitals: {
        bp: "",
        pulse: "",
        temp: "",
        weight: "",
        height: "",
      },
      complaints: "",
      diagnosis: "",
      prescriptions: [],
      procedures: [],
      followUpDate: "",
      consultationFee: "",
      totalAmount: "",
    },
  });

  const patientMutation = useMutation({
    mutationFn: (data: PatientForm) =>
      apiRequest("POST", "/api/patients", data),
    onSuccess: (response) => {
      toast({
        title: "Patient Registered",
        description: "Patient has been registered successfully.",
      });
      response.json().then((patient) => {
        setSelectedPatient(patient);
        visitForm.setValue("patientId", patient.id);
        setStep("visit");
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

  const visitMutation = useMutation({
    mutationFn: (data: any) =>
      apiRequest("POST", "/api/opd-visits", data),
    onSuccess: () => {
      toast({
        title: "OPD Visit Created",
        description: "OPD visit has been recorded successfully.",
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

  const onPatientSubmit = (data: PatientForm) => {
    patientMutation.mutate(data);
  };

  const onVisitSubmit = (data: OpdVisitForm) => {
    const totalAmount = calculateTotal();
    const opdNumber = `OPD${Date.now()}`;
    const visitData = {
      ...data,
      opdNumber,
      prescriptions: prescriptions.length > 0 ? prescriptions : undefined,
      procedures: selectedProcedures.length > 0 ? selectedProcedures : undefined,
      consultationFee: data.consultationFee,
      totalAmount: totalAmount.toString(),
      attachments: uploadedFiles.map((file: File) => file.name),
    };
    visitMutation.mutate(visitData);
  };

  const selectExistingPatient = (patient: any) => {
    setSelectedPatient(patient);
    visitForm.setValue("patientId", patient.id);
    setStep("visit");
    setSearchQuery("");
  };

  const handleOpdToIpdConversion = () => {
    if (!selectedPatient) {
      toast({
        title: "Error",
        description: "Please select a patient first.",
        variant: "destructive",
      });
      return;
    }

    // First create the OPD visit, then convert to IPD
    const visitData = visitForm.getValues();
    const totalAmount = calculateTotal();
    const opdNumber = `OPD${Date.now()}`;
    
    const visitPayload = {
      ...visitData,
      opdNumber,
      prescriptions: prescriptions.length > 0 ? prescriptions : undefined,
      procedures: selectedProcedures.length > 0 ? selectedProcedures : undefined,
      consultationFee: visitData.consultationFee,
      totalAmount: totalAmount.toString(),
      attachments: uploadedFiles.map((file: File) => file.name),
    };

    // Create OPD visit first
    apiRequest("POST", "/api/opd-visits", visitPayload)
      .then(response => response.json())
      .then(opdVisit => {
        // Now create IPD admission
        const ipdData = {
          patientId: selectedPatient.id,
          consultantId: visitData.consultantId,
          ipdNumber: `IPD${Date.now()}`,
          roomType: "general",
          admissionDiagnosis: visitData.diagnosis || "Referred from OPD",
          admissionReason: `Converted from OPD visit ${opdNumber}`,
          status: "admitted",
          totalAmount: "0",
          advanceAmount: "0",
          paymentStatus: "pending"
        };

        return apiRequest("POST", "/api/ipd-admissions", ipdData);
      })
      .then(response => response.json())
      .then(ipdAdmission => {
        toast({
          title: "Conversion Successful",
          description: `Patient converted to IPD admission ${ipdAdmission.ipdNumber}`,
        });
        resetForm();
        // Optionally navigate to IPD section
        window.location.href = "/ipd/report";
      })
      .catch(error => {
        toast({
          title: "Conversion Failed",
          description: error.message || "Failed to convert OPD to IPD",
          variant: "destructive",
        });
      });
  };

  const addPrescription = () => {
    setPrescriptions([...prescriptions, {
      medicineId: 0,
      quantity: 1,
      dosage: "",
      duration: "",
    }]);
  };

  const removePrescription = (index: number) => {
    setPrescriptions(prescriptions.filter((_, i) => i !== index));
  };

  const updatePrescription = (index: number, field: string, value: any) => {
    const updated = [...prescriptions];
    updated[index] = { ...updated[index], [field]: value };
    setPrescriptions(updated);
  };

  const addProcedure = (procedureId: number) => {
    if (!selectedProcedures.find(p => p.procedureId === procedureId)) {
      setSelectedProcedures([...selectedProcedures, {
        procedureId,
        notes: "",
      }]);
    }
  };

  const removeProcedure = (procedureId: number) => {
    setSelectedProcedures(selectedProcedures.filter(p => p.procedureId !== procedureId));
  };

  const calculateTotal = () => {
    let total = parseFloat(visitForm.getValues("consultationFee") || "0");
    
    // Add medicine costs
    prescriptions.forEach((prescription: any) => {
      const medicine = medicines.find((m: any) => m.id === prescription.medicineId);
      if (medicine) {
        total += parseFloat(medicine.price) * prescription.quantity;
      }
    });

    // Add procedure costs
    selectedProcedures.forEach((procedure: any) => {
      const proc = procedures.find((p: any) => p.id === procedure.procedureId);
      if (proc && proc.price) {
        total += parseFloat(proc.price);
      }
    });

    return total;
  };

  const resetForm = () => {
    setSelectedPatient(null);
    setSearchQuery("");
    setPrescriptions([]);
    setSelectedProcedures([]);
    setUploadedFiles([]);
    setStep("patient");
    patientForm.reset();
    visitForm.reset({
      patientId: 0,
      consultantId: user?.id || 0,
      vitals: { bp: "", pulse: "", temp: "", weight: "", height: "" },
      complaints: "",
      diagnosis: "",
      prescriptions: [],
      procedures: [],
      followUpDate: "",
      consultationFee: "",
      totalAmount: "",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              Add OPD Visit
            </h1>
            <p className="text-ayur-earth mt-1">
              Register new patients and record outpatient consultations
            </p>
          </div>
          {selectedPatient && (
            <Button variant="outline" onClick={resetForm}>
              Start New Visit
            </Button>
          )}
        </div>

        {step === "patient" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Search Existing Patient */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary flex items-center">
                  <Search className="mr-2 h-5 w-5" />
                  Search Existing Patient
                </CardTitle>
                <CardDescription>
                  Search for an existing patient to create a new visit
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
                          onClick={() => selectExistingPatient(patient)}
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

            {/* Register New Patient */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary flex items-center">
                  <UserPlus className="mr-2 h-5 w-5" />
                  Register New Patient
                </CardTitle>
                <CardDescription>
                  Create a new patient record
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={patientForm.handleSubmit(onPatientSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        placeholder="Patient's full name"
                        {...patientForm.register("name")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                      {patientForm.formState.errors.name && (
                        <p className="text-sm text-red-500">
                          {patientForm.formState.errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="Phone number"
                        {...patientForm.register("phone")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                      {patientForm.formState.errors.phone && (
                        <p className="text-sm text-red-500">
                          {patientForm.formState.errors.phone.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="age">Age</Label>
                      <Input
                        id="age"
                        type="number"
                        placeholder="Age"
                        {...patientForm.register("age", { valueAsNumber: true })}
                        className="focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender</Label>
                      <Select onValueChange={(value) => patientForm.setValue("gender", value)}>
                        <SelectTrigger className="focus:ring-2 focus:ring-primary">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Email address"
                        {...patientForm.register("email")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      placeholder="Patient's address"
                      {...patientForm.register("address")}
                      className="focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="emergencyContact">Emergency Contact</Label>
                    <Input
                      id="emergencyContact"
                      placeholder="Emergency contact number"
                      {...patientForm.register("emergencyContact")}
                      className="focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-primary text-white hover:bg-primary/90"
                    disabled={patientMutation.isPending}
                  >
                    {patientMutation.isPending ? (
                      "Registering..."
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Register Patient & Continue
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {step === "visit" && selectedPatient && (
          <div className="space-y-6">
            {/* Patient Info */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary">
                  Patient Information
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
              </CardContent>
            </Card>

            {/* Visit Details */}
            <form onSubmit={visitForm.handleSubmit(onVisitSubmit)}>
              <Tabs defaultValue="vitals" className="w-full">
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="vitals">
                    <Activity className="w-4 h-4 mr-2" />
                    Vitals
                  </TabsTrigger>
                  <TabsTrigger value="consultation">
                    <Stethoscope className="w-4 h-4 mr-2" />
                    Consultation
                  </TabsTrigger>
                  <TabsTrigger value="conversion">
                    <Bed className="w-4 h-4 mr-2" />
                    Convert IPD
                  </TabsTrigger>
                  <TabsTrigger value="prescriptions">
                    <Pill className="w-4 h-4 mr-2" />
                    Prescriptions
                  </TabsTrigger>
                  <TabsTrigger value="billing">
                    <Calculator className="w-4 h-4 mr-2" />
                    Billing
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="vitals" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-serif text-primary">
                        Vital Signs
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="bp">Blood Pressure</Label>
                          <Input
                            id="bp"
                            placeholder="120/80"
                            {...visitForm.register("vitals.bp")}
                            className="focus:ring-2 focus:ring-primary"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="pulse">Pulse Rate</Label>
                          <Input
                            id="pulse"
                            placeholder="72 bpm"
                            {...visitForm.register("vitals.pulse")}
                            className="focus:ring-2 focus:ring-primary"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="temp">Temperature</Label>
                          <Input
                            id="temp"
                            placeholder="98.6°F"
                            {...visitForm.register("vitals.temp")}
                            className="focus:ring-2 focus:ring-primary"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="weight">Weight</Label>
                          <Input
                            id="weight"
                            placeholder="70 kg"
                            {...visitForm.register("vitals.weight")}
                            className="focus:ring-2 focus:ring-primary"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="height">Height</Label>
                          <Input
                            id="height"
                            placeholder="170 cm"
                            {...visitForm.register("vitals.height")}
                            className="focus:ring-2 focus:ring-primary"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="consultation" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-serif text-primary">
                        Consultation Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="consultant">Consultant</Label>
                        <Select 
                          value={visitForm.getValues("consultantId")?.toString()}
                          onValueChange={(value) => visitForm.setValue("consultantId", parseInt(value))}
                        >
                          <SelectTrigger className="focus:ring-2 focus:ring-primary">
                            <SelectValue placeholder="Select consultant" />
                          </SelectTrigger>
                          <SelectContent>
                            {consultants.map((consultant: any) => (
                              <SelectItem key={consultant.id} value={consultant.id.toString()}>
                                {consultant.name || consultant.username}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="complaints">Chief Complaints</Label>
                        <Textarea
                          id="complaints"
                          rows={3}
                          placeholder="Patient's main complaints and symptoms"
                          {...visitForm.register("complaints")}
                          className="focus:ring-2 focus:ring-primary"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="diagnosis">Diagnosis</Label>
                        <Textarea
                          id="diagnosis"
                          rows={3}
                          placeholder="Clinical diagnosis and assessment"
                          {...visitForm.register("diagnosis")}
                          className="focus:ring-2 focus:ring-primary"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="followUpDate">Follow-up Date</Label>
                        <Input
                          id="followUpDate"
                          type="date"
                          {...visitForm.register("followUpDate")}
                          className="focus:ring-2 focus:ring-primary"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Recommended Procedures</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {procedures.map((procedure: any) => (
                            <div
                              key={procedure.id}
                              className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                                selectedProcedures.find(p => p.procedureId === procedure.id)
                                  ? "border-primary bg-primary/10"
                                  : "border-border hover:border-accent"
                              }`}
                              onClick={() => {
                                if (selectedProcedures.find(p => p.procedureId === procedure.id)) {
                                  removeProcedure(procedure.id);
                                } else {
                                  addProcedure(procedure.id);
                                }
                              }}
                            >
                              <div className="font-medium">{procedure.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {procedure.duration && `${procedure.duration} • `}
                                {procedure.price && `₹${parseFloat(procedure.price).toFixed(2)}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="conversion" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-serif text-primary">
                        Convert to IPD Admission
                      </CardTitle>
                      <CardDescription>
                        Convert this OPD visit to an IPD admission for further treatment
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <Bed className="h-5 w-5 text-blue-600" />
                          <div>
                            <p className="font-medium text-blue-900">Ready for IPD Conversion</p>
                            <p className="text-sm text-blue-700">
                              Patient details and consultation data will be transferred to IPD admission
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="admissionReason">Reason for Admission</Label>
                          <Textarea
                            id="admissionReason"
                            placeholder="Why is IPD admission required?"
                            rows={3}
                            className="focus:ring-2 focus:ring-primary"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="roomPreference">Room Preference</Label>
                          <Select>
                            <SelectTrigger className="focus:ring-2 focus:ring-primary">
                              <SelectValue placeholder="Select room type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="general">General Ward</SelectItem>
                              <SelectItem value="semi-private">Semi-Private</SelectItem>
                              <SelectItem value="private">Private Room</SelectItem>
                              <SelectItem value="deluxe">Deluxe Room</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Button
                        type="button"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                        onClick={() => handleOpdToIpdConversion()}
                        disabled={!selectedPatient}
                      >
                        <Bed className="w-4 h-4 mr-2" />
                        Convert to IPD Admission
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="prescriptions" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-serif text-primary flex items-center justify-between">
                        Medicine Prescriptions
                        <Button
                          type="button"
                          variant="outline"
                          onClick={addPrescription}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add Medicine
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {prescriptions.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          No medicines prescribed yet. Click "Add Medicine" to start.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {prescriptions.map((prescription, index) => (
                            <div key={index} className="p-4 bg-ayur-warm rounded-lg">
                              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                <div className="space-y-2">
                                  <Label>Medicine</Label>
                                  <Select
                                    value={prescription.medicineId?.toString() || ""}
                                    onValueChange={(value) => 
                                      updatePrescription(index, "medicineId", parseInt(value))
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select medicine" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {medicines.map((medicine: any) => (
                                        <SelectItem key={medicine.id} value={medicine.id.toString()}>
                                          {medicine.name} (₹{parseFloat(medicine.price).toFixed(2)})
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label>Quantity</Label>
                                  <Input
                                    type="number"
                                    min="1"
                                    value={prescription.quantity}
                                    onChange={(e) => 
                                      updatePrescription(index, "quantity", parseInt(e.target.value))
                                    }
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Dosage</Label>
                                  <Input
                                    placeholder="e.g., 1-0-1"
                                    value={prescription.dosage}
                                    onChange={(e) => 
                                      updatePrescription(index, "dosage", e.target.value)
                                    }
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Duration</Label>
                                  <Input
                                    placeholder="e.g., 7 days"
                                    value={prescription.duration}
                                    onChange={(e) => 
                                      updatePrescription(index, "duration", e.target.value)
                                    }
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Actions</Label>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => removePrescription(index)}
                                  >
                                    <Minus className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="billing" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-serif text-primary">
                        Billing Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="consultationFee">Consultation Fee</Label>
                          <Input
                            id="consultationFee"
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            {...visitForm.register("consultationFee")}
                            className="focus:ring-2 focus:ring-primary"
                          />
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-2">
                        <h3 className="font-medium">Bill Breakdown</h3>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Consultation Fee:</span>
                            <span>₹{parseFloat(visitForm.watch("consultationFee") || "0").toFixed(2)}</span>
                          </div>
                          
                          {prescriptions.length > 0 && (
                            <>
                              <div className="font-medium mt-2">Medicines:</div>
                              {prescriptions.map((prescription: any, index: number) => {
                                const medicine = medicines.find((m: any) => m.id === prescription.medicineId);
                                const cost = medicine ? parseFloat(medicine.price) * prescription.quantity : 0;
                                return (
                                  <div key={index} className="flex justify-between text-sm">
                                    <span>{medicine?.name} × {prescription.quantity}:</span>
                                    <span>₹{cost.toFixed(2)}</span>
                                  </div>
                                );
                              })}
                            </>
                          )}

                          {selectedProcedures.length > 0 && (
                            <>
                              <div className="font-medium mt-2">Procedures:</div>
                              {selectedProcedures.map((procedure: any, index: number) => {
                                const proc = procedures.find((p: any) => p.id === procedure.procedureId);
                                const cost = proc?.price ? parseFloat(proc.price) : 0;
                                return (
                                  <div key={index} className="flex justify-between text-sm">
                                    <span>{proc?.name}:</span>
                                    <span>₹{cost.toFixed(2)}</span>
                                  </div>
                                );
                              })}
                            </>
                          )}

                          <Separator className="my-2" />
                          <div className="flex justify-between font-semibold text-lg">
                            <span>Total Amount:</span>
                            <span className="text-primary">₹{calculateTotal().toFixed(2)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Document Upload Section */}
                      <Card className="mt-6">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            Upload Documents
                          </CardTitle>
                          <CardDescription>
                            Upload medical reports, test results, or relevant documents
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <FileUpload
                            onFilesChange={setUploadedFiles}
                            maxFiles={5}
                            acceptedTypes={[".pdf", ".jpg", ".jpeg", ".png"]}
                            maxSizePerFile={10}
                            value={uploadedFiles}
                          />
                        </CardContent>
                      </Card>

                      <Button
                        type="submit"
                        className="w-full bg-primary text-white hover:bg-primary/90 mt-6"
                        disabled={visitMutation.isPending}
                      >
                        {visitMutation.isPending ? (
                          "Saving Visit..."
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            Complete OPD Visit
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
