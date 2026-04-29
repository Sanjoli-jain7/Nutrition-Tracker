import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSearchFoods, useAddMeal, useParseMeal, getListMealsQueryKey, getGetTodayNutritionQueryKey, getGetMealPatternsQueryKey, getGetRecommendationsQueryKey, getSearchFoodsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Search, Sparkles } from "lucide-react";

export default function AddMealPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [nlpText, setNlpText] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data: searchResults, isLoading: searching } = useSearchFoods({ q: debouncedQuery }, {
    query: { enabled: debouncedQuery.length > 1, queryKey: getSearchFoodsQueryKey({ q: debouncedQuery }) }
  });

  const addMealMutation = useAddMeal({
    mutation: {
      onSuccess: () => {
        toast.success("Meal added successfully");
        queryClient.invalidateQueries({ queryKey: getListMealsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTodayNutritionQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMealPatternsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetRecommendationsQueryKey() });
      },
      onError: () => toast.error("Failed to add meal")
    }
  });

  const parseMealMutation = useParseMeal({
    mutation: {
      onError: () => toast.error("Failed to parse text")
    }
  });

  // State for parsed items from NLP
  const [parsedItems, setParsedItems] = useState<any[]>([]);

  const handleSearchAdd = (food: any, quantity: number, mealType: string) => {
    addMealMutation.mutate({
      data: {
        foodName: food.name,
        quantityG: quantity,
        mealType
      }
    });
  };

  const handleParse = async () => {
    if (!nlpText) return;
    try {
      const res = await parseMealMutation.mutateAsync({ data: { text: nlpText } });
      if (res && res.items) {
        setParsedItems(res.items.map(item => ({ ...item, mealType: 'snack' })));
        toast.success(`Found ${res.items.length} items`);
      }
    } catch (e) {
      // Error handled by mutation
    }
  };

  const handleLogParsedItems = async () => {
    let successCount = 0;
    for (const item of parsedItems) {
      if (item.matched) {
        try {
          await addMealMutation.mutateAsync({
            data: {
              foodName: item.foodName,
              quantityG: item.quantityG,
              mealType: item.mealType
            }
          });
          successCount++;
        } catch (e) {
          console.error("Failed to add item", item);
        }
      }
    }
    if (successCount > 0) {
      setParsedItems([]);
      setNlpText("");
    }
  };

  const SearchResultCard = ({ food }: { food: any }) => {
    const [quantity, setQuantity] = useState(food.defaultServingG);
    const [mealType, setMealType] = useState("snack");

    return (
      <div className="bg-card border border-border p-4 rounded-2xl flex flex-col md:flex-row md:items-center gap-4 hover-elevate transition-all" data-testid={`card-search-result-${food.name}`}>
        <div className="flex-1">
          <h3 className="font-medium text-foreground">{food.name}</h3>
          <p className="text-sm text-muted-foreground">{food.category} • {food.caloriesPer100g} kcal/100g</p>
        </div>
        <div className="flex items-center gap-3">
          <Input 
            type="number" 
            value={quantity} 
            onChange={e => setQuantity(Number(e.target.value))} 
            className="w-20 h-10 rounded-xl bg-background"
            data-testid={`input-qty-${food.name}`}
          />
          <span className="text-sm text-muted-foreground mr-2">g</span>
          <Select value={mealType} onValueChange={setMealType}>
            <SelectTrigger className="w-28 h-10 rounded-xl bg-background" data-testid={`select-mealType-${food.name}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="breakfast">Breakfast</SelectItem>
              <SelectItem value="lunch">Lunch</SelectItem>
              <SelectItem value="dinner">Dinner</SelectItem>
              <SelectItem value="snack">Snack</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            onClick={() => handleSearchAdd(food, quantity, mealType)}
            disabled={addMealMutation.isPending}
            className="h-10 rounded-xl"
            data-testid={`button-add-${food.name}`}
          >
            Add
          </Button>
        </div>
      </div>
    );
  };

  return (
    <AppLayout title="Add Meal">
      <div className="max-w-3xl mx-auto space-y-6">
        <Tabs defaultValue="search" className="w-full">
          <TabsList className="w-full grid grid-cols-2 h-14 bg-muted rounded-2xl p-1 mb-6">
            <TabsTrigger value="search" className="rounded-xl data-[state=active]:bg-card data-[state=active]:shadow-sm">
              Search Foods
            </TabsTrigger>
            <TabsTrigger value="nlp" className="rounded-xl data-[state=active]:bg-card data-[state=active]:shadow-sm gap-2">
              <Sparkles className="w-4 h-4 text-accent-foreground" /> Describe
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="space-y-6 mt-0">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search for an apple, chicken breast..."
                className="w-full pl-12 h-14 rounded-2xl bg-card border-border text-lg shadow-sm"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                data-testid="input-search-foods"
              />
            </div>

            <div className="space-y-3">
              {searching && <div className="text-center py-8 text-muted-foreground flex justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>}
              {!searching && searchResults && searchResults.length === 0 && debouncedQuery.length > 1 && (
                <div className="text-center py-8 text-muted-foreground">No foods found. Try another search.</div>
              )}
              {searchResults?.map((food, idx) => (
                <SearchResultCard key={idx} food={food} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="nlp" className="space-y-6 mt-0">
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4">
              <p className="text-sm text-foreground/80">Tell us what you ate in natural language, and AI will parse it.</p>
              <Textarea 
                placeholder="I had two eggs, a slice of toast, and a glass of milk for breakfast..."
                className="min-h-[120px] rounded-2xl bg-background border-border text-base p-4 resize-none"
                value={nlpText}
                onChange={e => setNlpText(e.target.value)}
                data-testid="textarea-nlp"
              />
              <Button 
                onClick={handleParse} 
                disabled={parseMealMutation.isPending || !nlpText}
                className="w-full h-12 rounded-xl gap-2"
                data-testid="button-parse"
              >
                {parseMealMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                Parse with AI
              </Button>
            </div>

            {parsedItems.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-serif text-xl text-foreground">Matched Items</h3>
                <div className="space-y-3">
                  {parsedItems.map((item, idx) => (
                    <div key={idx} className={`bg-card border p-4 rounded-2xl flex flex-col md:flex-row md:items-center gap-4 ${item.matched ? 'border-primary/30' : 'border-destructive/30 opacity-60'}`} data-testid={`card-parsed-${idx}`}>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-foreground">{item.foodName}</h4>
                          {!item.matched && <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded-full">Not in DB</span>}
                        </div>
                        <p className="text-sm text-muted-foreground">{item.quantityG}g • {item.calories} kcal</p>
                      </div>
                      
                      {item.matched && (
                        <div className="flex items-center gap-3">
                           <Select 
                            value={item.mealType} 
                            onValueChange={(val) => {
                              const newItems = [...parsedItems];
                              newItems[idx].mealType = val;
                              setParsedItems(newItems);
                            }}
                          >
                            <SelectTrigger className="w-32 h-10 rounded-xl bg-background" data-testid={`select-parsed-mealType-${idx}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="breakfast">Breakfast</SelectItem>
                              <SelectItem value="lunch">Lunch</SelectItem>
                              <SelectItem value="dinner">Dinner</SelectItem>
                              <SelectItem value="snack">Snack</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {parsedItems.some(i => i.matched) && (
                  <Button 
                    onClick={handleLogParsedItems}
                    className="w-full h-12 rounded-xl mt-4"
                    disabled={addMealMutation.isPending}
                    data-testid="button-log-parsed"
                  >
                    Log all matched items
                  </Button>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
