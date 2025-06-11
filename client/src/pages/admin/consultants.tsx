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
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { FileUpload } from "@/components/ui/file-upload";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { 
  UserPlus, 
  Edit, 
  Trash2, 
  UserRound, 
  Phone, 
  Mail, 
  IdCard,
  Award,
  Save,
  Eye,
  EyeOff
} from "lucide-react";

const consultantSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters").optional(),
  registrationNumber: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  specialization: z.string().optional(),
  experience: z.number().min(0).optional(),
  role: z.literal("consultant"),
  photo: z.string().optional(),
});

type ConsultantForm = z.infer<typeof consultantSchema>;

export default function Consultants() {
  const { toast } = useToast();
  const [editingConsultant, setEditingConsultant] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

  const { data: consultants = [], isLoading } = useQuery({
    queryKey: ["/api/consultants"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/consultants");
      return await response.json();
    },
  });

  const form = useForm<ConsultantForm>({
    resolver: zodResolver(consultantSchema),
    defaultValues: {
      name: "",
      username: "",
      password: "",
      registrationNumber: "",
      phone: "",
      email: "",
      specialization: "",
      experience: 0,
      role: "consultant",
    },
  });

  const consultantMutation = useMutation({
    mutationFn: ({ id, data }: { id?: number; data: ConsultantForm }) => {
      if (id) {
        // For updates, remove password if it's empty
        const updateData = { ...data };
        if (!updateData.password) {
          delete updateData.password;
        }
        return apiRequest("PUT", `/api/consultants/${id}`, updateData);
      } else {
        return apiRequest("POST", "/api/consultants", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/consultants"] });
      toast({
        title: "Success",
        description: `Consultant ${editingConsultant ? 'updated' : 'created'} successfully.`,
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

  const deleteConsultantMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest("DELETE", `/api/consultants/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/consultants"] });
      toast({
        title: "Consultant Deleted",
        description: "Consultant has been deleted successfully.",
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

  const onSubmit = (data: ConsultantForm) => {
    const formData = {
      ...data,
      photo: photoFiles.length > 0 ? photoFiles[0].name : editingConsultant?.photo,
    };
    consultantMutation.mutate({
      id: editingConsultant?.id,
      data: formData,
    });
  };

  const handleEdit = (consultant: any) => {
    setEditingConsultant(consultant);
    form.reset({
      ...consultant,
      password: "", // Don't populate password for editing
      role: "consultant",
    });
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this consultant? This action cannot be undone.")) {
      deleteConsultantMutation.mutate(id);
    }
  };

  const resetForm = () => {
    setEditingConsultant(null);
    setShowForm(false);
    setShowPassword(false);
    setPhotoFiles([]);
    form.reset();
  };

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              Consultant Management
            </h1>
            <p className="text-ayur-earth mt-1">
              Manage consultant profiles, credentials, and access
            </p>
          </div>
          <Button
            onClick={() => setShowForm(true)}
            className="bg-primary text-white hover:bg-primary/90"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Add Consultant
          </Button>
        </div>

        {/* Add/Edit Consultant Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-serif text-primary">
                {editingConsultant ? "Edit Consultant" : "Add New Consultant"}
              </DialogTitle>
              <DialogDescription>
                {editingConsultant 
                  ? "Update consultant information and credentials" 
                  : "Create a new consultant account with login credentials"
                }
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    placeholder="Dr. John Doe"
                    {...form.register("name")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                  {form.formState.errors.name && (
                    <p className="text-sm text-red-500">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="username">Username *</Label>
                  <Input
                    id="username"
                    placeholder="johndoe"
                    {...form.register("username")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                  {form.formState.errors.username && (
                    <p className="text-sm text-red-500">
                      {form.formState.errors.username.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">
                  Password {editingConsultant ? "(leave blank to keep current)" : "*"}
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={editingConsultant ? "Enter new password" : "Create password"}
                    {...form.register("password")}
                    className="focus:ring-2 focus:ring-primary pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {form.formState.errors.password && (
                  <p className="text-sm text-red-500">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="registrationNumber">Registration Number</Label>
                  <Input
                    id="registrationNumber"
                    placeholder="Medical registration number"
                    {...form.register("registrationNumber")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="specialization">Specialization</Label>
                  <Input
                    id="specialization"
                    placeholder="e.g., Panchakarma Specialist"
                    {...form.register("specialization")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="experience">Experience (Years)</Label>
                  <Input
                    id="experience"
                    type="number"
                    min="0"
                    placeholder="5"
                    {...form.register("experience", { valueAsNumber: true })}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Contact number"
                    {...form.register("phone")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@example.com"
                    {...form.register("email")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                  {form.formState.errors.email && (
                    <p className="text-sm text-red-500">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>

                {/* Photo Upload Section */}
                <div className="space-y-2">
                  <Label>Consultant Photo</Label>
                  <p className="text-sm text-muted-foreground">
                    Upload a profile photo for the consultant (JPG, PNG only)
                  </p>
                  <FileUpload
                    onFilesChange={setPhotoFiles}
                    maxFiles={1}
                    acceptedTypes={[".jpg", ".jpeg", ".png"]}
                    maxSizePerFile={5}
                    value={photoFiles}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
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
                  disabled={consultantMutation.isPending}
                >
                  {consultantMutation.isPending ? (
                    "Saving..."
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      {editingConsultant ? "Update" : "Create"} Consultant
                    </>
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Consultants List */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-primary flex items-center">
              <UserRound className="mr-2 h-5 w-5" />
              Registered Consultants
            </CardTitle>
            <CardDescription>
              Manage consultant profiles and their access permissions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading consultants...
              </div>
            ) : consultants.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No consultants registered yet. Add your first consultant to get started.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {consultants.map((consultant: any) => (
                  <Card key={consultant.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-primary text-white">
                              {getUserInitials(consultant.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-semibold text-primary">{consultant.name}</h3>
                            <p className="text-sm text-muted-foreground">@{consultant.username}</p>
                          </div>
                        </div>
                        <Badge variant={consultant.isActive ? "default" : "secondary"}>
                          {consultant.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>

                      <div className="space-y-2 mb-4">
                        {consultant.specialization && (
                          <div className="flex items-center text-sm text-ayur-earth">
                            <Award className="h-4 w-4 mr-2" />
                            {consultant.specialization}
                          </div>
                        )}
                        
                        {consultant.registrationNumber && (
                          <div className="flex items-center text-sm text-ayur-earth">
                            <IdCard className="h-4 w-4 mr-2" />
                            Reg: {consultant.registrationNumber}
                          </div>
                        )}
                        
                        {consultant.phone && (
                          <div className="flex items-center text-sm text-ayur-earth">
                            <Phone className="h-4 w-4 mr-2" />
                            {consultant.phone}
                          </div>
                        )}
                        
                        {consultant.email && (
                          <div className="flex items-center text-sm text-ayur-earth">
                            <Mail className="h-4 w-4 mr-2" />
                            {consultant.email}
                          </div>
                        )}
                      </div>

                      <div className="flex justify-between items-center">
                        <div className="text-sm text-muted-foreground">
                          {consultant.experience ? `${consultant.experience} years exp.` : "Experience not specified"}
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleEdit(consultant)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleDelete(consultant.id)}
                            disabled={deleteConsultantMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
