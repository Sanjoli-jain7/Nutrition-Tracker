import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useGetModelInfo, usePredictTdee } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Brain, Calculator, Database } from "lucide-react";
import { toast } from "sonner";

export default function AiTransparencyPage() {
  const { data: modelInfo, isLoading } = useGetModelInfo();
  
  const predictMutation = usePredictTdee({
    mutation: {
      onError: () => toast.error("Failed to generate prediction")
    }
  });

  const [form, setForm] = useState({
    age: 30,
    weightKg: 70,
    heightCm: 175,
    gender: "female",
    activityLevel: "moderate"
  });

  const handlePredict = () => {
    predictMutation.mutate({ data: form });
  };

  const renderSkeleton = () => (
    <AppLayout title="How the AI Works">
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    </AppLayout>
  );

  if (isLoading) return renderSkeleton();

  return (
    <AppLayout title="How the AI Works">
      <div className="space-y-8">
        
        {/* Model Explanation */}
        <section className="bg-card border border-border p-6 md:p-8 rounded-3xl shadow-sm space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <Brain className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-serif text-foreground">The Model</h2>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            Our personalized calorie target is calculated using a linear regression model trained on 
            nutritional datasets. Instead of generic formulas, this model learns the optimal weights 
            for each physical feature to predict Total Daily Energy Expenditure (TDEE).
          </p>
          
          <div className="bg-muted/50 p-4 rounded-2xl font-mono text-sm overflow-x-auto text-foreground border border-border">
            calories ≈ (w_weight × weight) + (w_height × height) + (w_age × age) + bias × activity
          </div>
        </section>

        {/* Weights */}
        <section className="bg-card border border-border p-6 md:p-8 rounded-3xl shadow-sm space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <Calculator className="w-6 h-6 text-secondary-foreground" />
            <h2 className="text-2xl font-serif text-foreground">Trained Weights</h2>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-background border border-border p-4 rounded-2xl text-center" data-testid="stat-weight">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Weight</div>
              <div className="text-xl font-medium text-foreground">{modelInfo?.weights.weight.toFixed(2)}</div>
            </div>
            <div className="bg-background border border-border p-4 rounded-2xl text-center" data-testid="stat-height">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Height</div>
              <div className="text-xl font-medium text-foreground">{modelInfo?.weights.height.toFixed(2)}</div>
            </div>
            <div className="bg-background border border-border p-4 rounded-2xl text-center" data-testid="stat-age">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Age</div>
              <div className="text-xl font-medium text-foreground">{modelInfo?.weights.age.toFixed(2)}</div>
            </div>
            <div className="bg-background border border-border p-4 rounded-2xl text-center" data-testid="stat-bias">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Base Bias</div>
              <div className="text-xl font-medium text-foreground">{modelInfo?.weights.bias.toFixed(0)}</div>
            </div>
          </div>
          
          <div className="text-sm text-muted-foreground text-center pt-2">
            Trained on <span className="font-medium text-foreground">{modelInfo?.trainedOn}</span> samples over <span className="font-medium text-foreground">{modelInfo?.iterations}</span> iterations. 
            Final loss: <span className="font-medium text-foreground">{modelInfo?.finalLoss.toFixed(4)}</span>
          </div>
        </section>

        {/* Try it yourself */}
        <section className="bg-card border border-border p-6 md:p-8 rounded-3xl shadow-sm space-y-6">
          <h2 className="text-2xl font-serif text-foreground">Try it yourself</h2>
          
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Age</Label>
                  <Input type="number" value={form.age} onChange={e => setForm({...form, age: Number(e.target.value)})} className="bg-background rounded-xl h-11" />
                </div>
                <div className="space-y-2">
                  <Label>Weight (kg)</Label>
                  <Input type="number" value={form.weightKg} onChange={e => setForm({...form, weightKg: Number(e.target.value)})} className="bg-background rounded-xl h-11" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Height (cm)</Label>
                  <Input type="number" value={form.heightCm} onChange={e => setForm({...form, heightCm: Number(e.target.value)})} className="bg-background rounded-xl h-11" />
                </div>
                <div className="space-y-2">
                  <Label>Gender</Label>
                  <Select value={form.gender} onValueChange={v => setForm({...form, gender: v})}>
                    <SelectTrigger className="bg-background rounded-xl h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Activity Level</Label>
                <Select value={form.activityLevel} onValueChange={v => setForm({...form, activityLevel: v})}>
                  <SelectTrigger className="bg-background rounded-xl h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sedentary">Sedentary</SelectItem>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="very_active">Very Active</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button onClick={handlePredict} disabled={predictMutation.isPending} className="w-full h-11 rounded-xl" data-testid="button-predict">
                Generate Prediction
              </Button>
            </div>

            {predictMutation.data && (
              <div className="bg-muted/30 border border-border p-6 rounded-2xl flex flex-col justify-center space-y-6" data-testid="prediction-result">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground uppercase tracking-wider mb-2">Predicted Target</p>
                  <p className="text-5xl font-serif text-primary">{Math.round(predictMutation.data.predictedTdee)} <span className="text-lg text-muted-foreground font-sans">kcal</span></p>
                  <p className="text-sm text-muted-foreground mt-2">Base BMR: {Math.round(predictMutation.data.bmr)} kcal</p>
                </div>
                
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-foreground mb-3">Formula Breakdown</h4>
                  {predictMutation.data.breakdown.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm border-b border-border/50 pb-2 last:border-0">
                      <span className="text-muted-foreground">{item.feature} ({item.value})</span>
                      <span className="font-mono text-foreground">
                        {item.contribution > 0 ? '+' : ''}{Math.round(item.contribution)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Sample Data */}
        <section className="bg-card border border-border p-6 md:p-8 rounded-3xl shadow-sm space-y-6 overflow-hidden">
          <div className="flex items-center gap-3 mb-2">
            <Database className="w-6 h-6 text-accent-foreground" />
            <h2 className="text-2xl font-serif text-foreground">Sample Training Data</h2>
          </div>
          
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Age</TableHead>
                  <TableHead>Weight (kg)</TableHead>
                  <TableHead>Height (cm)</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Activity</TableHead>
                  <TableHead className="text-right">Target (kcal)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {modelInfo?.sampleData.slice(0, 10).map((row, i) => (
                  <TableRow key={i}>
                    <TableCell>{row.age}</TableCell>
                    <TableCell>{row.weightKg}</TableCell>
                    <TableCell>{row.heightCm}</TableCell>
                    <TableCell className="capitalize">{row.gender}</TableCell>
                    <TableCell className="capitalize">{row.activityLevel.replace('_', ' ')}</TableCell>
                    <TableCell className="text-right font-medium">{row.calories}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
