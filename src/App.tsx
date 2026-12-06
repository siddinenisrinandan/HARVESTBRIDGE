import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, SITE } from "./context/AuthContext";
import Index from "./pages/Index";
import { Dashboard } from "./pages/Dashboard";
import { Profile } from "./pages/Profile";
import { Admin } from "./pages/Admin";
import NotFound from "./pages/NotFound";
import { PageTranslator } from "./components/PageTranslator";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <PageTranslator />
          <Routes>
            {SITE === "admin" ? (
              <>
                <Route path="/" element={<Admin />} />
                <Route path="/admin" element={<Admin />} />
              </>
            ) : (
              <>
                <Route path="/" element={<Index />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />
              </>
            )}
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
