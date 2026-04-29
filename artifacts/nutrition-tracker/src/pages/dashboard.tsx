import { useGetCurrentUser, useGetTodayNutrition, useListMeals, useGetRecommendations, useDeleteMeal, getListMealsQueryKey, getGetTodayNutritionQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Plus, Trash2, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: user, isLoading: userLoading } = useGetCurrentUser();
  const { data: todayNutrition, isLoading: todayLoading } = useGetTodayNutrition();
  const { data: meals, isLoading: mealsLoading } = useListMeals();
  const { data: recommendations, isLoading: recLoading } = useGetRecommendations();

  const deleteMealMutation = useDeleteMeal({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMealsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTodayNutritionQueryKey() });
        toast.success("Meal deleted");
      }
    }
  });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const targetCalories = todayNutrition?.targetCalories || 2000;
  const consumed = todayNutrition?.calories || 0;
  const remaining = Math.max(0, targetCalories - consumed);
  
  const pieData = [
    { name: "Consumed", value: consumed, color: "hsl(var(--primary))" },
    { name: "Remaining", value: remaining, color: "hsl(var(--muted))" }
  ];

  const macroBars = [
    { label: "Protein", value: todayNutrition?.protein || 0, color: "bg-chart-2" },
    { label: "Carbs", value: todayNutrition?.carbs || 0, color: "bg-chart-3" },
    { label: "Fat", value: todayNutrition?.fat || 0, color: "bg-chart-4" }
  ];

  const renderSkeleton = () => (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-3xl" />
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </AppLayout>
  );

  if (userLoading || todayLoading || mealsLoading || recLoading) return renderSkeleton();

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-serif text-foreground tracking-tight" data-testid="text-greeting">
            {greeting}, {user?.name}
          </h1>
          <p className="text-muted-foreground mt-2">Here is your summary for today.</p>
        </div>

        {/* Hero Card */}
        <div className="bg-card border border-border p-6 rounded-3xl shadow-sm flex flex-col md:flex-row items-center gap-8">
          <div className="relative w-48 h-48 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-semibold text-foreground" data-testid="text-calories-consumed">{consumed}</span>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">/ {targetCalories} kcal</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-6">
            <div className="space-y-4">
              {macroBars.map(macro => (
                <div key={macro.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-foreground">{macro.label}</span>
                    <span className="text-muted-foreground">{macro.value}g</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    {/* Basic visual representation, assuming ~100g is a decent max for visual scale */}
                    <div className={`h-full ${macro.color} rounded-full`} style={{ width: `${Math.min(100, (macro.value / 150) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Meals List */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-serif text-foreground">Today's Meals</h2>
              <Link href="/add">
                <Button variant="outline" size="sm" className="rounded-full gap-2" data-testid="button-quick-add">
                  <Plus className="w-4 h-4" /> Quick Add
                </Button>
              </Link>
            </div>

            {(!meals || meals.length === 0) ? (
              <div className="bg-card border border-border border-dashed p-8 rounded-3xl text-center">
                <p className="text-muted-foreground" data-testid="text-empty-meals">No meals logged yet — add your first one</p>
                <Link href="/add">
                  <Button className="mt-4 rounded-xl">Add Meal</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {['breakfast', 'lunch', 'dinner', 'snack'].map(type => {
                  const typeMeals = meals.filter(m => m.mealType === type);
                  if (typeMeals.length === 0) return null;
                  return (
                    <div key={type} className="space-y-2">
                      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider ml-1">{type}</h3>
                      {typeMeals.map(meal => (
                        <div key={meal.id} className="bg-card border border-border p-4 rounded-2xl flex items-center justify-between hover-elevate transition-all" data-testid={`card-meal-${meal.id}`}>
                          <div>
                            <p className="font-medium text-foreground">{meal.foodName}</p>
                            <p className="text-sm text-muted-foreground">{meal.quantityG}g • {meal.calories} kcal</p>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                            onClick={() => deleteMealMutation.mutate({ id: meal.id })}
                            disabled={deleteMealMutation.isPending}
                            data-testid={`button-delete-meal-${meal.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Smart Suggestions */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-accent-foreground" />
              <h2 className="text-xl font-serif text-foreground">Smart Suggestions</h2>
            </div>
            
            <div className="bg-card border border-border p-5 rounded-3xl space-y-4">
              <p className="text-sm text-muted-foreground italic mb-4" data-testid="text-rec-reason">{recommendations?.reason}</p>
              
              {recommendations?.items && recommendations.items.length > 0 ? (
                <div className="space-y-3">
                  {recommendations.items.slice(0, 3).map((rec, idx) => (
                    <div key={idx} className="bg-background border border-border p-3 rounded-xl" data-testid={`card-rec-${idx}`}>
                      <p className="font-medium text-sm text-foreground">{rec.food.name}</p>
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-muted-foreground">{rec.suggestedServingG}g</span>
                        <span className="text-xs font-medium text-primary">{rec.calories} kcal</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 opacity-80">{rec.why}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Log more meals to get suggestions.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
