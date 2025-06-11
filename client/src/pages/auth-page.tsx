import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Leaf, UserPlus, LogIn, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  role: z.enum(["admin", "consultant"], {
    required_error: "Please select a role",
  }),
});

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  role: z.enum(["admin", "consultant"], {
    required_error: "Please select a role",
  }),
  registrationNumber: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  specialization: z.string().optional(),
  experience: z.number().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { loginMutation, registerMutation, user } = useAuth();
  const [activeTab, setActiveTab] = useState("login");

  const { data: hospitalSettings } = useQuery({
    queryKey: ["/api/hospital-settings"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/hospital-settings");
      return await response.json();
    },
  });

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      role: undefined,
    },
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      password: "",
      name: "",
      role: undefined,
      registrationNumber: "",
      phone: "",
      email: "",
      specialization: "",
      experience: 0,
    },
  });

  const onLogin = (data: LoginForm) => {
    loginMutation.mutate(data, {
      onSuccess: () => {
        setLocation("/dashboard");
      },
    });
  };

  const onRegister = (data: RegisterForm) => {
    const payload = {
      ...data,
      experience: data.experience || 0,
    };
    registerMutation.mutate(payload, {
      onSuccess: () => {
        setLocation("/dashboard");
      },
    });
  };

  if (user) {
    setLocation("/dashboard");
    return null;
  }

  return (
    <div className="min-h-screen bg-ayur-gradient flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
              <Leaf className="text-secondary text-xl" />
            </div>
            <div>
              <h1 className="font-serif font-bold text-primary text-2xl">
                Ayurveda Hospital
              </h1>
              <p className="text-sm text-ayur-earth">Management System</p>
            </div>
          </div>
        </div>

        <Card className="ayur-shadow">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-serif text-primary">
              Welcome Back
            </CardTitle>
            <CardDescription>
              Sign in to access your dashboard or create a new account
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className={`grid w-full ${hospitalSettings?.allowNewRegistrations !== false ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <TabsTrigger value="login">Login</TabsTrigger>
                {hospitalSettings?.allowNewRegistrations !== false && (
                  <TabsTrigger value="register">Register</TabsTrigger>
                )}
              </TabsList>
              
              <TabsContent value="login" className="space-y-4 mt-6">
                <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-username">Username</Label>
                    <Input
                      id="login-username"
                      placeholder="Enter your username"
                      {...loginForm.register("username")}
                      className="focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    {loginForm.formState.errors.username && (
                      <p className="text-sm text-red-500">
                        {loginForm.formState.errors.username.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="Enter your password"
                      {...loginForm.register("password")}
                      className="focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    {loginForm.formState.errors.password && (
                      <p className="text-sm text-red-500">
                        {loginForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-role">Role</Label>
                    <Select onValueChange={(value: "admin" | "consultant") => loginForm.setValue("role", value)}>
                      <SelectTrigger className="focus:ring-2 focus:ring-primary focus:border-transparent">
                        <SelectValue placeholder="Select your role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrator</SelectItem>
                        <SelectItem value="consultant">Consultant</SelectItem>
                      </SelectContent>
                    </Select>
                    {loginForm.formState.errors.role && (
                      <p className="text-sm text-red-500">
                        {loginForm.formState.errors.role.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-primary text-white hover:bg-primary/90"
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? (
                      "Signing in..."
                    ) : (
                      <>
                        <LogIn className="w-4 h-4 mr-2" />
                        Login to Dashboard
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="register" className="space-y-4 mt-6">
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="register-name">Full Name</Label>
                      <Input
                        id="register-name"
                        placeholder="Enter full name"
                        {...registerForm.register("name")}
                        className="focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                      {registerForm.formState.errors.name && (
                        <p className="text-sm text-red-500">
                          {registerForm.formState.errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-username">Username</Label>
                      <Input
                        id="register-username"
                        placeholder="Choose username"
                        {...registerForm.register("username")}
                        className="focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                      {registerForm.formState.errors.username && (
                        <p className="text-sm text-red-500">
                          {registerForm.formState.errors.username.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password</Label>
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="Create password (min 6 characters)"
                      {...registerForm.register("password")}
                      className="focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    {registerForm.formState.errors.password && (
                      <p className="text-sm text-red-500">
                        {registerForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-role">Role</Label>
                    <Select onValueChange={(value: "admin" | "consultant") => registerForm.setValue("role", value)}>
                      <SelectTrigger className="focus:ring-2 focus:ring-primary focus:border-transparent">
                        <SelectValue placeholder="Select your role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrator</SelectItem>
                        <SelectItem value="consultant">Consultant</SelectItem>
                      </SelectContent>
                    </Select>
                    {registerForm.formState.errors.role && (
                      <p className="text-sm text-red-500">
                        {registerForm.formState.errors.role.message}
                      </p>
                    )}
                  </div>

                  {registerForm.watch("role") === "consultant" && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="register-reg-number">Registration Number</Label>
                          <Input
                            id="register-reg-number"
                            placeholder="Medical reg. number"
                            {...registerForm.register("registrationNumber")}
                            className="focus:ring-2 focus:ring-primary focus:border-transparent"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="register-experience">Experience (Years)</Label>
                          <Input
                            id="register-experience"
                            type="number"
                            placeholder="Years of experience"
                            {...registerForm.register("experience", { valueAsNumber: true })}
                            className="focus:ring-2 focus:ring-primary focus:border-transparent"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="register-specialization">Specialization</Label>
                        <Input
                          id="register-specialization"
                          placeholder="e.g., Panchakarma Specialist"
                          {...registerForm.register("specialization")}
                          className="focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                      </div>
                    </>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="register-phone">Phone</Label>
                      <Input
                        id="register-phone"
                        type="tel"
                        placeholder="Phone number"
                        {...registerForm.register("phone")}
                        className="focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-email">Email</Label>
                      <Input
                        id="register-email"
                        type="email"
                        placeholder="Email address"
                        {...registerForm.register("email")}
                        className="focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-primary text-white hover:bg-primary/90"
                    disabled={registerMutation.isPending}
                  >
                    {registerMutation.isPending ? (
                      "Creating account..."
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4 mr-2" />
                        Create Account
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6 text-center text-sm text-ayur-earth">
              <p>
                Forgot your password?{" "}
                <span className="text-primary hover:underline cursor-pointer">
                  Contact Administrator
                </span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
