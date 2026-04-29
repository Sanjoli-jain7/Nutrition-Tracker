import { AppLayout } from "@/components/layout/AppLayout";
import { useGetWeeklyNutrition, useGetMealPatterns } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { format, parseISO } from "date-fns";

export default function InsightsPage() {
  const { data: weeklyData, isLoading: weeklyLoading } = useGetWeeklyNutrition();
  const { data: patterns, isLoading: patternsLoading } = useGetMealPatterns();

  const renderSkeleton = () => (
    <AppLayout title="Insights">
      <div className="space-y-8">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    </AppLayout>
  );

  if (weeklyLoading || patternsLoading) return renderSkeleton();

  // Format weekly data for chart
  const chartData = weeklyData?.map(day => ({
    ...day,
    dayName: format(parseISO(day.date), 'EEE')
  })) || [];

  const pieColors = {
    breakfast: "hsl(var(--chart-1))",
    lunch: "hsl(var(--chart-2))",
    dinner: "hsl(var(--chart-3))",
    snack: "hsl(var(--chart-4))"
  };

  return (
    <AppLayout title="Insights">
      <div className="space-y-10">
        
        {/* Weekly Calories Area Chart */}
        <section className="space-y-4">
          <h2 className="text-2xl font-serif text-foreground">This Week</h2>
          <div className="bg-card border border-border p-6 rounded-3xl shadow-sm h-72">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="dayName" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))' }}
                  />
                  <Area type="monotone" dataKey="calories" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">No data for this week yet.</div>
            )}
          </div>
        </section>

        <div className="grid md:grid-cols-2 gap-8">
          {/* By Hour Bar Chart */}
          <section className="space-y-4">
            <h2 className="text-xl font-serif text-foreground">When you eat</h2>
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm h-64">
               {patterns?.byHour && patterns.byHour.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={patterns.byHour} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="hour" tickFormatter={(h) => `${h}h`} axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                    <RechartsTooltip 
                      cursor={{ fill: 'hsl(var(--muted))' }}
                      contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                    />
                    <Bar dataKey="calories" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">Log meals to see patterns.</div>
              )}
            </div>
          </section>

          {/* By Meal Type Donut */}
          <section className="space-y-4">
            <h2 className="text-xl font-serif text-foreground">By meal type</h2>
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm h-64 flex items-center justify-center">
              {patterns?.byMealType && patterns.byMealType.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={patterns.byMealType}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="calories"
                      nameKey="mealType"
                      stroke="none"
                    >
                      {patterns.byMealType.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={pieColors[entry.mealType as keyof typeof pieColors] || "hsl(var(--muted))"} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">Log meals to see distribution.</div>
              )}
            </div>
          </section>
        </div>

        {/* AI Insights */}
        <section className="space-y-4">
          <h2 className="text-2xl font-serif text-foreground">AI Insights</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {patterns?.insights && patterns.insights.length > 0 ? (
              patterns.insights.map((insight, idx) => {
                let icon = <Info className="w-5 h-5 text-chart-4" />;
                let bgClass = "bg-chart-4/10";
                let borderClass = "border-chart-4/20";
                
                if (insight.severity === 'warn') {
                  icon = <AlertCircle className="w-5 h-5 text-chart-3" />;
                  bgClass = "bg-chart-3/10";
                  borderClass = "border-chart-3/20";
                } else if (insight.severity === 'good') {
                  icon = <CheckCircle2 className="w-5 h-5 text-chart-1" />;
                  bgClass = "bg-chart-1/10";
                  borderClass = "border-chart-1/20";
                }

                return (
                  <div key={idx} className={`p-5 rounded-2xl border ${borderClass} ${bgClass} flex gap-4`} data-testid={`card-insight-${idx}`}>
                    <div className="mt-0.5">{icon}</div>
                    <div>
                      <h3 className="font-medium text-foreground mb-1">{insight.title}</h3>
                      <p className="text-sm text-foreground/80 leading-relaxed">{insight.body}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="md:col-span-2 bg-card border border-border p-8 rounded-3xl text-center text-muted-foreground">
                Keep logging your meals for a few days. Our AI needs more data to generate insights.
              </div>
            )}
          </div>
        </section>

      </div>
    </AppLayout>
  );
}
