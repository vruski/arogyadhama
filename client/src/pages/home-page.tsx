import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { FileUpload } from "@/components/ui/file-upload";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Leaf, Heart, Shield, Calendar, Play, Star, Award, 
  Phone, Mail, MapPin, Clock, Facebook, Twitter, 
  Instagram, Linkedin, Menu, X, ArrowRight, Bath,
  Stethoscope, UserRound, LogIn
} from "lucide-react";

const appointmentSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  email: z.string().email().optional().or(z.literal("")),
  preferredDate: z.string().min(1, "Please select a date"),
  preferredTime: z.string().optional(),
  complaints: z.string().optional(),
});

type AppointmentForm = z.infer<typeof appointmentSchema>;

export default function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const { toast } = useToast();

  const { data: hospitalSettings } = useQuery({
    queryKey: ["/api/hospital-settings"],
    queryFn: () => apiRequest("GET", "/api/hospital-settings").then(res => res.json()),
  });

  const { data: procedures = [] } = useQuery({
    queryKey: ["/api/procedures"],
    queryFn: () => apiRequest("GET", "/api/procedures").then(res => res.json()),
  });

  const { data: consultants = [] } = useQuery({
    queryKey: ["/api/consultants"],
    queryFn: () => apiRequest("GET", "/api/consultants").then(res => res.json()),
  });

  const form = useForm<AppointmentForm>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      preferredDate: "",
      preferredTime: "",
      complaints: "",
    },
  });

  const appointmentMutation = useMutation({
    mutationFn: (data: AppointmentForm) =>
      apiRequest("POST", "/api/appointments", data),
    onSuccess: () => {
      toast({
        title: "Appointment Request Submitted!",
        description: "We will contact you within 24 hours to confirm your appointment.",
      });
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AppointmentForm) => {
    // Convert uploaded files to base64 strings for storage
    const attachments = uploadedFiles.map((file: File) => file.name);
    appointmentMutation.mutate({
      ...data,
      attachments,
    });
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-ayur-warm font-sans antialiased">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-accent/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Hospital Branding */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Leaf className="text-secondary text-lg" />
              </div>
              <div>
                <h1 className="font-serif font-bold text-primary text-xl">
                  {hospitalSettings?.name || "Ayurveda Hospital"}
                </h1>
                <p className="text-xs text-ayur-earth">
                  {hospitalSettings?.tagline || "Ancient Wisdom, Modern Care"}
                </p>
              </div>
            </div>

            {/* Navigation Menu */}
            <nav className="hidden md:flex items-center space-x-8">
              <button
                onClick={() => scrollToSection('about')}
                className="text-primary hover:text-secondary transition-colors duration-200"
              >
                About
              </button>
              <button
                onClick={() => scrollToSection('consultants')}
                className="text-primary hover:text-secondary transition-colors duration-200"
              >
                Consultants
              </button>
              <button
                onClick={() => scrollToSection('procedures')}
                className="text-primary hover:text-secondary transition-colors duration-200"
              >
                Scheduled Procedures
              </button>
              <button
                onClick={() => scrollToSection('appointment')}
                className="text-primary hover:text-secondary transition-colors duration-200"
              >
                Book Appointment
              </button>
              <Link href="/auth">
                <Button className="bg-primary text-white hover:bg-primary/90">
                  <LogIn className="w-4 h-4 mr-2" />
                  Login
                </Button>
              </Link>
            </nav>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-accent/20 bg-white">
            <div className="px-4 py-3 space-y-3">
              <button
                onClick={() => scrollToSection('about')}
                className="block text-primary hover:text-secondary"
              >
                About
              </button>
              <button
                onClick={() => scrollToSection('consultants')}
                className="block text-primary hover:text-secondary"
              >
                Consultants
              </button>
              <button
                onClick={() => scrollToSection('procedures')}
                className="block text-primary hover:text-secondary"
              >
                Scheduled Procedures
              </button>
              <button
                onClick={() => scrollToSection('appointment')}
                className="block text-primary hover:text-secondary"
              >
                Book Appointment
              </button>
              <Link href="/auth">
                <Button className="w-full bg-primary text-white">Login</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden ayur-gradient">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center px-4 py-2 bg-accent/20 rounded-full text-primary text-sm font-medium">
                  <Bath className="w-4 h-4 mr-2" />
                  Ancient Wisdom, Modern Care
                </div>
                <h1 className="text-4xl lg:text-6xl font-serif font-bold text-primary leading-tight">
                  Holistic Healthcare
                  <span className="text-secondary"> Management</span>
                </h1>
                <p className="text-lg text-ayur-earth leading-relaxed">
                  Experience comprehensive hospital management powered by traditional Ayurvedic principles and modern technology. 
                  Streamline patient care, consultations, and wellness procedures in one integrated platform.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  size="lg"
                  className="bg-primary text-white hover:bg-primary/90 ayur-shadow"
                  onClick={() => scrollToSection('appointment')}
                >
                  <Calendar className="w-5 h-5 mr-2" />
                  Book Consultation
                </Button>
                <Button 
                  variant="outline" 
                  size="lg"
                  className="border-2 border-primary text-primary hover:bg-primary hover:text-white"
                >
                  <Play className="w-5 h-5 mr-2" />
                  Learn More
                </Button>
              </div>

              {/* Statistics */}
              <div className="grid grid-cols-3 gap-6 pt-8 border-t border-accent/20">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">500+</div>
                  <div className="text-sm text-ayur-earth">Patients Served</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{consultants.length}</div>
                  <div className="text-sm text-ayur-earth">Expert Consultants</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{procedures.length}</div>
                  <div className="text-sm text-ayur-earth">Procedures Available</div>
                </div>
              </div>
            </div>

            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1559757148-5c350d0d3c56?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600"
                alt="Traditional Ayurvedic herbs and medicine setup"
                className="rounded-2xl shadow-2xl w-full h-auto"
              />
              
              {/* Floating Cards */}
              <div className="absolute -top-6 -left-6 bg-white p-4 rounded-xl shadow-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center">
                    <Heart className="text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold text-primary">Wellness</div>
                    <div className="text-sm text-ayur-earth">Focused Care</div>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-6 -right-6 bg-white p-4 rounded-xl shadow-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center">
                    <Shield className="text-white" />
                  </div>
                  <div>
                    <div className="font-semibold text-primary">Secure</div>
                    <div className="text-sm text-ayur-earth">Patient Data</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Procedures Section */}
      <section id="procedures" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl lg:text-4xl font-serif font-bold text-primary">
              Panchakarma Procedures
            </h2>
            <p className="text-lg text-ayur-earth max-w-2xl mx-auto">
              Experience authentic Ayurvedic detoxification and rejuvenation treatments performed by certified practitioners.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {procedures.length > 0 ? procedures.map((procedure: any) => (
              <Card key={procedure.id} className="bg-ayur-warm hover:shadow-xl transition-all duration-300">
                <img
                  src="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&h=250"
                  alt="Panchakarma procedure"
                  className="w-full h-48 object-cover rounded-t-lg"
                />
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold text-primary">
                      {procedure.name}
                    </h3>
                    <Badge className="bg-accent/20 text-primary">
                      Available
                    </Badge>
                  </div>
                  <p className="text-ayur-earth">
                    {procedure.description || "Traditional Ayurvedic treatment for holistic wellness"}
                  </p>
                  <div className="flex items-center justify-between pt-4 border-t border-accent/20">
                    <div>
                      <span className="text-sm text-ayur-earth">Duration: </span>
                      <span className="text-primary font-medium">
                        {procedure.duration || "60 mins"}
                      </span>
                    </div>
                    <Button variant="ghost" size="icon">
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )) : (
              <div className="col-span-full text-center py-12">
                <p className="text-ayur-earth text-lg">No procedures available at the moment.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Consultants Section */}
      <section id="consultants" className="py-16 bg-ayur-neutral">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl lg:text-4xl font-serif font-bold text-primary">
              Our Expert Consultants
            </h2>
            <p className="text-lg text-ayur-earth max-w-2xl mx-auto">
              Meet our certified Ayurvedic practitioners dedicated to your holistic wellness journey.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {consultants.length > 0 ? consultants.map((consultant: any) => (
              <Card key={consultant.id} className="bg-white hover:shadow-xl transition-all duration-300 text-center">
                <CardContent className="p-8 space-y-4">
                  <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-accent/20 flex items-center justify-center">
                    <UserRound className="text-primary text-2xl" />
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xl font-semibold text-primary">
                        {consultant.name}
                      </h3>
                      <p className="text-secondary font-medium">
                        {consultant.specialization || "Ayurvedic Specialist"}
                      </p>
                      {consultant.registrationNumber && (
                        <p className="text-sm text-ayur-earth">
                          Reg. No: {consultant.registrationNumber}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-center space-x-4 pt-4 border-t border-accent/20">
                      <div className="text-center">
                        <div className="font-semibold text-primary">
                          {consultant.experience || 5}+
                        </div>
                        <div className="text-xs text-ayur-earth">Years Exp.</div>
                      </div>
                      <div className="text-center">
                        <div className="font-semibold text-primary">200+</div>
                        <div className="text-xs text-ayur-earth">Patients</div>
                      </div>
                    </div>
                    
                    <Button 
                      className="w-full bg-primary text-white hover:bg-primary/90"
                      onClick={() => scrollToSection('appointment')}
                    >
                      <Calendar className="w-4 h-4 mr-2" />
                      Book Consultation
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )) : (
              <div className="col-span-full text-center py-12">
                <p className="text-ayur-earth text-lg">No consultants available at the moment.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Appointment Booking */}
      <section id="appointment" className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl lg:text-4xl font-serif font-bold text-primary">
              Book Your Consultation
            </h2>
            <p className="text-lg text-ayur-earth max-w-2xl mx-auto">
              Schedule your appointment with our expert practitioners. No login required.
            </p>
          </div>

          <Card className="bg-ayur-warm ayur-shadow">
            <CardContent className="p-8">
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      Full Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="name"
                      placeholder="Enter your full name"
                      {...form.register("name")}
                      className="focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    {form.formState.errors.name && (
                      <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">
                      Phone Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="Enter your phone number"
                      {...form.register("phone")}
                      className="focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    {form.formState.errors.phone && (
                      <p className="text-sm text-red-500">{form.formState.errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="preferredDate">
                      Preferred Date <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="preferredDate"
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      {...form.register("preferredDate")}
                      className="focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    {form.formState.errors.preferredDate && (
                      <p className="text-sm text-red-500">{form.formState.errors.preferredDate.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="preferredTime">Preferred Time</Label>
                    <Select onValueChange={(value) => form.setValue("preferredTime", value)}>
                      <SelectTrigger className="focus:ring-2 focus:ring-primary focus:border-transparent">
                        <SelectValue placeholder="Select preferred time" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="morning">Morning (9:00 AM - 12:00 PM)</SelectItem>
                        <SelectItem value="afternoon">Afternoon (12:00 PM - 4:00 PM)</SelectItem>
                        <SelectItem value="evening">Evening (4:00 PM - 7:00 PM)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="complaints">Chief Complaints</Label>
                  <Textarea
                    id="complaints"
                    rows={4}
                    placeholder="Describe your health concerns or symptoms"
                    {...form.register("complaints")}
                    className="focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Upload Reports/Documents (Optional)</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Upload any medical reports, test results, or relevant documents (PDF, JPG, PNG)
                  </p>
                  <FileUpload
                    onFilesChange={setUploadedFiles}
                    maxFiles={3}
                    acceptedTypes={[".pdf", ".jpg", ".jpeg", ".png"]}
                    maxSizePerFile={5}
                    value={uploadedFiles}
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full bg-primary text-white hover:bg-primary/90 ayur-shadow"
                  size="lg"
                  disabled={appointmentMutation.isPending}
                >
                  {appointmentMutation.isPending ? (
                    "Submitting..."
                  ) : (
                    <>
                      <Calendar className="w-5 h-5 mr-2" />
                      Book Appointment
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-16 bg-ayur-neutral">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="space-y-4">
                <h2 className="text-3xl lg:text-4xl font-serif font-bold text-primary">
                  Where Ancient Wisdom Meets Modern Healthcare
                </h2>
                <p className="text-lg text-ayur-earth leading-relaxed">
                  Our hospital combines time-tested Ayurvedic practices with contemporary medical management 
                  to provide comprehensive healthcare solutions. We believe in treating the root cause, 
                  not just the symptoms.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-accent/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Stethoscope className="text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Comprehensive Care</h3>
                    <p className="text-ayur-earth text-sm">
                      From consultation to follow-up, we provide end-to-end healthcare management 
                      with detailed patient records and treatment tracking.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-accent/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Leaf className="text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Natural Healing</h3>
                    <p className="text-ayur-earth text-sm">
                      Our treatments focus on natural remedies and lifestyle modifications 
                      to restore balance and promote long-term wellness.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-accent/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Shield className="text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Secure & Private</h3>
                    <p className="text-ayur-earth text-sm">
                      Your health information is protected with enterprise-grade security 
                      and strict privacy protocols.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-accent/20">
                <div className="space-y-2">
                  <p className="text-ayur-earth">
                    <MapPin className="inline w-4 h-4 mr-2 text-primary" />
                    {hospitalSettings?.address || "123 Wellness Street, Ayurveda City"}
                  </p>
                  <p className="text-ayur-earth">
                    <Phone className="inline w-4 h-4 mr-2 text-primary" />
                    {hospitalSettings?.phone || "+91 98765 43210"}
                  </p>
                  <p className="text-ayur-earth">
                    <Mail className="inline w-4 h-4 mr-2 text-primary" />
                    {hospitalSettings?.email || "info@ayurvedahospital.com"}
                  </p>
                </div>
              </div>
            </div>

            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600"
                alt="Modern Ayurvedic clinic interior"
                className="rounded-2xl shadow-2xl w-full h-auto"
              />
              
              <div className="absolute -bottom-6 left-6 right-6 bg-white p-4 rounded-xl shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Award className="text-secondary text-xl" />
                    <div>
                      <div className="font-medium text-primary">Certified Excellence</div>
                      <div className="text-xs text-ayur-earth">ISO & Ayurveda Council Approved</div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <div className="w-8 h-8 bg-accent/20 rounded-full flex items-center justify-center">
                      <Star className="text-secondary text-xs" />
                    </div>
                    <div className="w-8 h-8 bg-accent/20 rounded-full flex items-center justify-center">
                      <Award className="text-secondary text-xs" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-primary text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center">
                  <Leaf className="text-primary text-lg" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-xl">
                    {hospitalSettings?.name || "Ayurveda Hospital"}
                  </h3>
                </div>
              </div>
              <p className="text-ayur-neutral text-sm">
                {hospitalSettings?.description || "Dedicated to providing holistic healthcare through traditional Ayurvedic practices and modern medical management."}
              </p>
              <div className="flex space-x-4">
                <Facebook className="w-5 h-5 text-secondary hover:text-accent transition-colors cursor-pointer" />
                <Twitter className="w-5 h-5 text-secondary hover:text-accent transition-colors cursor-pointer" />
                <Instagram className="w-5 h-5 text-secondary hover:text-accent transition-colors cursor-pointer" />
                <Linkedin className="w-5 h-5 text-secondary hover:text-accent transition-colors cursor-pointer" />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-lg">Quick Links</h4>
              <div className="space-y-2">
                <button
                  onClick={() => scrollToSection('about')}
                  className="block text-ayur-neutral hover:text-secondary transition-colors text-sm"
                >
                  About Us
                </button>
                <button
                  onClick={() => scrollToSection('consultants')}
                  className="block text-ayur-neutral hover:text-secondary transition-colors text-sm"
                >
                  Our Doctors
                </button>
                <button
                  onClick={() => scrollToSection('procedures')}
                  className="block text-ayur-neutral hover:text-secondary transition-colors text-sm"
                >
                  Treatments
                </button>
                <button
                  onClick={() => scrollToSection('appointment')}
                  className="block text-ayur-neutral hover:text-secondary transition-colors text-sm"
                >
                  Book Appointment
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-lg">Services</h4>
              <div className="space-y-2">
                <div className="text-ayur-neutral text-sm">OPD Consultation</div>
                <div className="text-ayur-neutral text-sm">IPD Treatment</div>
                <div className="text-ayur-neutral text-sm">Panchakarma</div>
                <div className="text-ayur-neutral text-sm">Follow-up Care</div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-lg">Contact Info</h4>
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <MapPin className="text-secondary mt-1 w-4 h-4" />
                  <div className="text-ayur-neutral text-sm">
                    {hospitalSettings?.address || "123 Wellness Street, Ayurveda City"}
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Phone className="text-secondary w-4 h-4" />
                  <div className="text-ayur-neutral text-sm">
                    {hospitalSettings?.phone || "+91 98765 43210"}
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Mail className="text-secondary w-4 h-4" />
                  <div className="text-ayur-neutral text-sm">
                    {hospitalSettings?.email || "info@ayurvedahospital.com"}
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Clock className="text-secondary w-4 h-4" />
                  <div className="text-ayur-neutral text-sm">
                    Mon - Sat: 9:00 AM - 7:00 PM
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Separator className="my-8 bg-accent/20" />
          
          <div className="text-center">
            <p className="text-ayur-neutral text-sm">
              © 2024 {hospitalSettings?.name || "Hospital Management System"}. All rights reserved. 
              Built with modern Ayurvedic principles.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
