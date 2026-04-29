import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRegister, useUpdateProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Apple } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  age: z.coerce.number().optional().or(z.literal("")),
  weightKg: z.coerce.number().optional().or(z.literal("")),
  heightCm: z.coerce.number().optional().or(z.literal("")),
  gender: z.string().optional().or(z.literal("")),
  activityLevel: z.string().optional().or(z.literal("")),
  goal: z.string().optional().or(z.literal("")),
});

export default function Register() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { 
      email: "", 
      password: "", 
      name: "",
      age: "",
      weightKg: "",
      heightCm: "",
      gender: "",
      activityLevel: "",
      goal: ""
    },
  });

  const registerMutation = useRegister({
    mutation: {
      onSuccess: (data) => {
        localStorage.setItem("nutrition_token", data.token);
        queryClient.invalidateQueries();
      },
      onError: (error: any) => {
        toast.error(error.message || "Failed to register");
      },
    },
  });

  const updateProfileMutation = useUpdateProfile({
    mutation: {
      onSuccess: () => {
        toast.success("Account created successfully!");
        setLocation("/");
      },
      onError: (error: any) => {
        toast.error(error.message || "Failed to update profile");
        setLocation("/"); // Still go to dashboard if profile update fails
      },
    }
  });

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    try {
      const authResponse = await registerMutation.mutateAsync({
        data: { email: data.email, password: data.password, name: data.name }
      });

      if (authResponse) {
        // Optional profile data
        const hasProfileData = data.age || data.weightKg || data.heightCm || data.gender || data.activityLevel || data.goal;
        
        if (hasProfileData) {
          await updateProfileMutation.mutateAsync({
            data: {
              age: data.age ? Number(data.age) : undefined,
              weightKg: data.weightKg ? Number(data.weightKg) : undefined,
              heightCm: data.heightCm ? Number(data.heightCm) : undefined,
              gender: data.gender || undefined,
              activityLevel: data.activityLevel || undefined,
              goal: data.goal || undefined,
            }
          });
        } else {
          toast.success("Account created successfully!");
          setLocation("/");
        }
      }
    } catch (e) {
      // Error handled by mutation onError
    }
  };

  const isPending = registerMutation.isPending || updateProfileMutation.isPending;

  return (
    <div className="min-h-[100dvh] flex bg-background items-center justify-center p-4 py-12 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md bg-card p-8 rounded-xl shadow-sm border border-border">
        <div className="text-center mb-8">
          <div className="w-10 h-10 bg-foreground rounded-lg mx-auto mb-5 flex items-center justify-center">
            <Apple className="w-5 h-5 text-background" strokeWidth={2.25} />
          </div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">Create account</h1>
          <p className="text-sm text-muted-foreground mt-1.5">Start your personalized nutrition journey</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-4">
              <h2 className="text-lg font-medium text-foreground border-b border-border pb-2">Basic Info</h2>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Jane Doe" className="bg-background border-border h-12 rounded-xl" {...field} data-testid="input-register-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Email *</FormLabel>
                    <FormControl>
                      <Input placeholder="hello@example.com" className="bg-background border-border h-12 rounded-xl" {...field} data-testid="input-register-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Password *</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" className="bg-background border-border h-12 rounded-xl" {...field} data-testid="input-register-password" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-4 pt-4">
              <h2 className="text-lg font-medium text-foreground border-b border-border pb-2">Profile (Optional)</h2>
              <p className="text-sm text-muted-foreground">Used to calculate your custom calorie goals</p>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground/80">Age</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="25" className="bg-background border-border h-12 rounded-xl" {...field} data-testid="input-register-age" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground/80">Gender</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-background border-border h-12 rounded-xl" data-testid="select-register-gender">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="weightKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground/80">Weight (kg)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="70" className="bg-background border-border h-12 rounded-xl" {...field} data-testid="input-register-weight" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="heightCm"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground/80">Height (cm)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="170" className="bg-background border-border h-12 rounded-xl" {...field} data-testid="input-register-height" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="activityLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Activity Level</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background border-border h-12 rounded-xl" data-testid="select-register-activity">
                          <SelectValue placeholder="Select level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="sedentary">Sedentary</SelectItem>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="moderate">Moderate</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="very_active">Very Active</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="goal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Goal</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background border-border h-12 rounded-xl" data-testid="select-register-goal">
                          <SelectValue placeholder="Select goal" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="lose">Lose Weight</SelectItem>
                        <SelectItem value="maintain">Maintain</SelectItem>
                        <SelectItem value="gain">Gain Weight</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 rounded-xl text-primary-foreground font-medium shadow-sm hover:shadow-md transition-all mt-6"
              disabled={isPending}
              data-testid="button-register-submit"
            >
              {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Create Account"}
            </Button>
          </form>
        </Form>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <button 
            onClick={() => setLocation("/login")}
            className="text-primary font-medium hover:underline"
            data-testid="link-login"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}
