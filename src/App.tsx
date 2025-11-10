import { Suspense, lazy, useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useAuth } from "@/context/AuthContext";
import SignIn from "./pages/SignIn";
import { PrivateRoute } from "./components/PrivateRoute";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import "./App.css";

const Index = lazy(() => import("./pages/Index"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000,
      retry: 1,
    },
  },
});

// ----- Header -----
function Header() {
  return (
    <header className="flex justify-between items-center px-6 py-4 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <Link to="/" className="text-xl font-bold tracking-tight text-foreground">
        Radar Quest
      </Link>
    </header>
  );
}

// ----- App -----
const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <div className="min-h-screen w-full bg-muted/20 text-foreground flex flex-col">
            <Header />
            <main className="flex-1">
              <Suspense
                fallback={
                  <div className="flex justify-center items-center h-[80vh] text-muted-foreground">
                    Loading...
                  </div>
                }
              >
                <Routes>
                  {/* Main Route */}
                  <Route path="/" element={<Index />} />

                  {/* 404 */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>
          </div>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
