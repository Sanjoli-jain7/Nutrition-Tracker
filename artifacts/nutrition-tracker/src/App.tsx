import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";
import { AuthGuard } from "@/components/layout/AuthGuard";
import { ThemeProvider } from "@/components/ThemeProvider";

// Pages
import Dashboard from "@/pages/dashboard";
import Login from "@/pages/login";
import Register from "@/pages/register";
import AddMeal from "@/pages/add";
import Insights from "@/pages/insights";
import AiTransparency from "@/pages/ai";
import Profile from "@/pages/profile";

setAuthTokenGetter(() => localStorage.getItem("nutrition_token"));

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <Route path="/">
        <AuthGuard>
          <Dashboard />
        </AuthGuard>
      </Route>
      <Route path="/add">
        <AuthGuard>
          <AddMeal />
        </AuthGuard>
      </Route>
      <Route path="/insights">
        <AuthGuard>
          <Insights />
        </AuthGuard>
      </Route>
      <Route path="/ai">
        <AuthGuard>
          <AiTransparency />
        </AuthGuard>
      </Route>
      <Route path="/profile">
        <AuthGuard>
          <Profile />
        </AuthGuard>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
