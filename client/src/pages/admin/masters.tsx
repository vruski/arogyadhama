import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { 
  Settings, 
  Building, 
  Stethoscope, 
  Plus, 
  Edit, 
  Trash2, 
  Save,
  Upload,
  Eye,
  EyeOff
} from "lucide-react";

const hospitalSettingsSchema = z.object({
  name: z.string().min(1, "Hospital name is required"),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  tagline: z.string().optional(),
  description: z.string().optional(),
  theme: z.string().optional(),
  allowNewRegistrations: z.boolean().optional(),
});

const procedureSchema = z.object({
  name: z.string().min(1, "Procedure name is required"),
  description: z.string().optional(),
  duration: z.string().optional(),
  price: z.string().min(1, "Price is required"),
  category: z.string().default("panchakarma"),
});

const priceSettingsSchema = z.object({
  consultationFee: z.string().min(1, "Consultation fee is required"),
  emergencyFee: z.string().min(1, "Emergency fee is required"),
  roomCharges: z.string().min(1, "Room charges are required"),
  registrationFee: z.string().min(1, "Registration fee is required"),
});

type HospitalSettingsForm = z.infer<typeof hospitalSettingsSchema>;
type ProcedureForm = z.infer<typeof procedureSchema>;
type PriceSettingsForm = z.infer<typeof priceSettingsSchema>;

export default function Masters() {
  const { toast } = useToast();
  const [editingProcedure, setEditingProcedure] = useState<any>(null);
  const [showProcedureForm, setShowProcedureForm] = useState(false);
  const [editingPrices, setEditingPrices] = useState(false);

  const { data: hospitalSettings } = useQuery({
    queryKey: ["/api/hospital-settings"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/hospital-settings");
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

  const hospitalForm = useForm<HospitalSettingsForm>({
    resolver: zodResolver(hospitalSettingsSchema),
    defaultValues: hospitalSettings || {
      name: "",
      address: "",
      phone: "",
      email: "",
      tagline: "",
      description: "",
      theme: "default",
    },
  });

  const procedureForm = useForm<ProcedureForm>({
    resolver: zodResolver(procedureSchema),
    defaultValues: {
      name: "",
      description: "",
      duration: "",
      price: "",
      category: "panchakarma",
    },
  });

  const priceForm = useForm<PriceSettingsForm>({
    resolver: zodResolver(priceSettingsSchema),
    defaultValues: {
      consultationFee: hospitalSettings?.consultationFee || "500",
      emergencyFee: hospitalSettings?.emergencyFee || "1000",
      roomCharges: hospitalSettings?.roomCharges || "2000",
      registrationFee: hospitalSettings?.registrationFee || "100",
    },
  });

  // Update forms when data loads
  useState(() => {
    if (hospitalSettings) {
      hospitalForm.reset(hospitalSettings);
      priceForm.reset({
        consultationFee: hospitalSettings.consultationFee || "500",
        emergencyFee: hospitalSettings.emergencyFee || "1000",
        roomCharges: hospitalSettings.roomCharges || "2000",
        registrationFee: hospitalSettings.registrationFee || "100",
      });
    }
  });

  const hospitalSettingsMutation = useMutation({
    mutationFn: (data: HospitalSettingsForm) =>
      apiRequest("PUT", "/api/hospital-settings", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hospital-settings"] });
      toast({
        title: "Settings Updated",
        description: "Hospital settings have been updated successfully.",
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

  const procedureMutation = useMutation({
    mutationFn: ({ id, data }: { id?: number; data: ProcedureForm }) => {
      if (id) {
        return apiRequest("PUT", `/api/procedures/${id}`, data);
      } else {
        return apiRequest("POST", "/api/procedures", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/procedures"] });
      toast({
        title: "Success",
        description: `Procedure ${editingProcedure ? 'updated' : 'created'} successfully.`,
      });
      setEditingProcedure(null);
      setShowProcedureForm(false);
      procedureForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const priceSettingsMutation = useMutation({
    mutationFn: (data: PriceSettingsForm) =>
      apiRequest("PUT", "/api/hospital-settings", {
        ...hospitalSettings,
        ...data,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hospital-settings"] });
      toast({
        title: "Prices Updated",
        description: "Price settings have been updated successfully.",
      });
      setEditingPrices(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteProcedureMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest("DELETE", `/api/procedures/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/procedures"] });
      toast({
        title: "Procedure Deleted",
        description: "Procedure has been deleted successfully.",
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

  const onHospitalSettingsSubmit = (data: HospitalSettingsForm) => {
    hospitalSettingsMutation.mutate(data);
  };

  const onProcedureSubmit = (data: ProcedureForm) => {
    procedureMutation.mutate({
      id: editingProcedure?.id,
      data,
    });
  };

  const handleEditProcedure = (procedure: any) => {
    setEditingProcedure(procedure);
    procedureForm.reset(procedure);
    setShowProcedureForm(true);
  };

  const handleDeleteProcedure = (id: number) => {
    if (confirm("Are you sure you want to delete this procedure?")) {
      deleteProcedureMutation.mutate(id);
    }
  };

  const resetProcedureForm = () => {
    setEditingProcedure(null);
    setShowProcedureForm(false);
    procedureForm.reset();
  };

  const onPriceSettingsSubmit = (data: PriceSettingsForm) => {
    priceSettingsMutation.mutate(data);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              Masters Management
            </h1>
            <p className="text-ayur-earth mt-1">
              Manage hospital settings, procedures, and system configuration
            </p>
          </div>
        </div>

        <Tabs defaultValue="hospital" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="hospital" className="flex items-center">
              <Building className="w-4 h-4 mr-2" />
              Hospital Settings
            </TabsTrigger>
            <TabsTrigger value="prices" className="flex items-center">
              <Settings className="w-4 h-4 mr-2" />
              Price Settings
            </TabsTrigger>
            <TabsTrigger value="procedures" className="flex items-center">
              <Stethoscope className="w-4 h-4 mr-2" />
              Procedures
            </TabsTrigger>
          </TabsList>

          <TabsContent value="hospital" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary flex items-center">
                  <Building className="mr-2 h-5 w-5" />
                  Hospital Information
                </CardTitle>
                <CardDescription>
                  Update hospital branding, contact information, and display settings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={hospitalForm.handleSubmit(onHospitalSettingsSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Hospital Name *</Label>
                      <Input
                        id="name"
                        placeholder="Enter hospital name"
                        {...hospitalForm.register("name")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                      {hospitalForm.formState.errors.name && (
                        <p className="text-sm text-red-500">
                          {hospitalForm.formState.errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tagline">Tagline</Label>
                      <Input
                        id="tagline"
                        placeholder="e.g., Ancient Wisdom, Modern Care"
                        {...hospitalForm.register("tagline")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      rows={3}
                      placeholder="Brief description of the hospital"
                      {...hospitalForm.register("description")}
                      className="focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="Hospital phone number"
                        {...hospitalForm.register("phone")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Hospital email address"
                        {...hospitalForm.register("email")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                      {hospitalForm.formState.errors.email && (
                        <p className="text-sm text-red-500">
                          {hospitalForm.formState.errors.email.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      rows={2}
                      placeholder="Hospital address"
                      {...hospitalForm.register("address")}
                      className="focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="allowNewRegistrations">Allow New Consultant Registrations</Label>
                        <p className="text-sm text-muted-foreground">
                          Enable or disable new consultant registration from the login page
                        </p>
                      </div>
                      <Switch
                        id="allowNewRegistrations"
                        checked={hospitalForm.watch("allowNewRegistrations") ?? true}
                        onCheckedChange={(checked) => hospitalForm.setValue("allowNewRegistrations", checked)}
                      />
                    </div>
                  </div>

                  <Separator />

                  <Button
                    type="submit"
                    className="bg-primary text-white hover:bg-primary/90"
                    disabled={hospitalSettingsMutation.isPending}
                  >
                    {hospitalSettingsMutation.isPending ? (
                      "Saving..."
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Save Settings
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="prices" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary flex items-center">
                  <Settings className="mr-2 h-5 w-5" />
                  Price Settings
                </CardTitle>
                <CardDescription>
                  Configure consultation fees, procedure prices, and other charges
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={priceForm.handleSubmit(onPriceSettingsSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="consultationFee">Consultation Fee (₹) *</Label>
                      <Input
                        id="consultationFee"
                        type="number"
                        step="0.01"
                        placeholder="500"
                        {...priceForm.register("consultationFee")}
                        className="focus:ring-2 focus:ring-primary"
                        disabled={!editingPrices}
                      />
                      {priceForm.formState.errors.consultationFee && (
                        <p className="text-sm text-red-500">
                          {priceForm.formState.errors.consultationFee.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="emergencyFee">Emergency Consultation (₹) *</Label>
                      <Input
                        id="emergencyFee"
                        type="number"
                        step="0.01"
                        placeholder="1000"
                        {...priceForm.register("emergencyFee")}
                        className="focus:ring-2 focus:ring-primary"
                        disabled={!editingPrices}
                      />
                      {priceForm.formState.errors.emergencyFee && (
                        <p className="text-sm text-red-500">
                          {priceForm.formState.errors.emergencyFee.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="roomCharges">Room Charges (₹/day) *</Label>
                      <Input
                        id="roomCharges"
                        type="number"
                        step="0.01"
                        placeholder="2000"
                        {...priceForm.register("roomCharges")}
                        className="focus:ring-2 focus:ring-primary"
                        disabled={!editingPrices}
                      />
                      {priceForm.formState.errors.roomCharges && (
                        <p className="text-sm text-red-500">
                          {priceForm.formState.errors.roomCharges.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="registrationFee">Registration Fee (₹) *</Label>
                      <Input
                        id="registrationFee"
                        type="number"
                        step="0.01"
                        placeholder="100"
                        {...priceForm.register("registrationFee")}
                        className="focus:ring-2 focus:ring-primary"
                        disabled={!editingPrices}
                      />
                      {priceForm.formState.errors.registrationFee && (
                        <p className="text-sm text-red-500">
                          {priceForm.formState.errors.registrationFee.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      {editingPrices ? 
                        "Make changes to price settings and save when ready." : 
                        "Click Edit Prices to modify consultation fees and charges."
                      }
                    </div>
                    <div className="flex space-x-2">
                      {!editingPrices ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setEditingPrices(true)}
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Prices
                        </Button>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setEditingPrices(false);
                              priceForm.reset({
                                consultationFee: hospitalSettings?.consultationFee || "500",
                                emergencyFee: hospitalSettings?.emergencyFee || "1000", 
                                roomCharges: hospitalSettings?.roomCharges || "2000",
                                registrationFee: hospitalSettings?.registrationFee || "100",
                              });
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            disabled={priceSettingsMutation.isPending}
                            className="bg-primary text-white hover:bg-primary/90"
                          >
                            {priceSettingsMutation.isPending ? (
                              <>
                                <Upload className="w-4 h-4 mr-2 animate-spin" />
                                Updating...
                              </>
                            ) : (
                              <>
                                <Save className="w-4 h-4 mr-2" />
                                Save Prices
                              </>
                            )}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="procedures" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-serif font-semibold text-primary">
                  Procedure Management
                </h2>
                <p className="text-sm text-ayur-earth">
                  Manage Panchakarma and other procedures
                </p>
              </div>
              <Button
                onClick={() => setShowProcedureForm(true)}
                className="bg-primary text-white hover:bg-primary/90"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Procedure
              </Button>
            </div>

            {showProcedureForm && (
              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-primary">
                    {editingProcedure ? "Edit Procedure" : "Add New Procedure"}
                  </CardTitle>
                  <CardDescription>
                    {editingProcedure ? "Update procedure information" : "Add a new treatment procedure"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={procedureForm.handleSubmit(onProcedureSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="procedure-name">Procedure Name *</Label>
                        <Input
                          id="procedure-name"
                          placeholder="e.g., Abhyanga, Shirodhara"
                          {...procedureForm.register("name")}
                          className="focus:ring-2 focus:ring-primary"
                        />
                        {procedureForm.formState.errors.name && (
                          <p className="text-sm text-red-500">
                            {procedureForm.formState.errors.name.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="procedure-duration">Duration</Label>
                        <Input
                          id="procedure-duration"
                          placeholder="e.g., 60 minutes, 90 minutes"
                          {...procedureForm.register("duration")}
                          className="focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="procedure-price">Price</Label>
                        <Input
                          id="procedure-price"
                          type="number"
                          step="0.01"
                          placeholder="e.g., 2500.00"
                          {...procedureForm.register("price")}
                          className="focus:ring-2 focus:ring-primary"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="procedure-category">Category</Label>
                        <Input
                          id="procedure-category"
                          placeholder="e.g., panchakarma, consultation"
                          {...procedureForm.register("category")}
                          className="focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="procedure-description">Description</Label>
                      <Textarea
                        id="procedure-description"
                        rows={3}
                        placeholder="Describe the procedure and its benefits"
                        {...procedureForm.register("description")}
                        className="focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div className="flex space-x-2">
                      <Button
                        type="submit"
                        className="bg-primary text-white hover:bg-primary/90"
                        disabled={procedureMutation.isPending}
                      >
                        {procedureMutation.isPending ? (
                          "Saving..."
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            {editingProcedure ? "Update" : "Save"} Procedure
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={resetProcedureForm}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary">
                  Existing Procedures
                </CardTitle>
                <CardDescription>
                  Manage your current procedure offerings
                </CardDescription>
              </CardHeader>
              <CardContent>
                {procedures.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No procedures added yet. Click "Add Procedure" to get started.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {procedures.map((procedure: any) => (
                      <div
                        key={procedure.id}
                        className="flex items-center justify-between p-4 bg-ayur-warm rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <h3 className="font-medium text-primary">{procedure.name}</h3>
                            <Badge variant="secondary">{procedure.category}</Badge>
                          </div>
                          <p className="text-sm text-ayur-earth mt-1">
                            {procedure.description || "No description provided"}
                          </p>
                          <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
                            {procedure.duration && (
                              <span>Duration: {procedure.duration}</span>
                            )}
                            {procedure.price && (
                              <span>Price: ₹{parseFloat(procedure.price).toFixed(2)}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleEditProcedure(procedure)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleDeleteProcedure(procedure.id)}
                            disabled={deleteProcedureMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
