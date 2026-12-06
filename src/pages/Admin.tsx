import React from "react";
import {
  LayoutGrid,
  Wheat,
  LineChart,
  Users,
  History,
  ShieldCheck,
  LogOut,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminListings } from "@/components/admin/AdminListings";
import { AdminMandiRates } from "@/components/admin/AdminMandiRates";
import { AdminUsers } from "@/components/admin/AdminUsers";
import { AdminActivityLog } from "@/components/admin/AdminActivityLog";
import { ConfirmDelete } from "@/components/admin/shared";

const TAB_TRIGGER =
  "rounded-xl gap-1.5 text-xs sm:text-sm font-bold data-[state=active]:bg-[#1E5E3A] data-[state=active]:text-white";

export const Admin: React.FC = () => {
  const { isAdmin, adminLogout, resetDemoData, listings, mandiRates, platformUsers } = useAuth();

  if (!isAdmin) return <AdminLoginGate />;

  return (
    <div className="min-h-screen bg-[#F7F9F5] dark:bg-zinc-950 transition-colors">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <div className="rounded-3xl bg-gradient-to-br from-[#1E5E3A] to-[#13432a] text-white p-5 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/10 px-2.5 py-1 rounded-lg">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" /> Admin Console
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">HarvestBridge Control Center</h1>
            <p className="text-emerald-100/90 text-xs sm:text-sm">
              Moderate marketplace listings, publish mandi prices and manage farmer & buyer accounts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ConfirmDelete
              title="Reset all demo data?"
              description="Listings, mandi rates and users will be restored to the original sample data. Any changes made in this browser are lost."
              onConfirm={() => {
                resetDemoData();
                toast.success("Demo data restored");
              }}
            >
              <Button
                variant="outline"
                className="rounded-xl border-white/30 bg-white/10 hover:bg-white/20 text-white hover:text-white font-bold text-xs gap-1.5"
              >
                <RotateCcw className="w-4 h-4" /> Reset demo data
              </Button>
            </ConfirmDelete>
            <Button
              onClick={adminLogout}
              className="rounded-xl bg-white text-[#1B5E38] hover:bg-emerald-50 font-bold text-xs gap-1.5"
            >
              <LogOut className="w-4 h-4" /> Exit admin
            </Button>
          </div>
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="h-auto flex-wrap justify-start gap-1 p-1 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800">
            <TabsTrigger value="overview" className={TAB_TRIGGER}>
              <LayoutGrid className="w-4 h-4" /> Overview
            </TabsTrigger>
            <TabsTrigger value="listings" className={TAB_TRIGGER}>
              <Wheat className="w-4 h-4" /> Listings
              <span className="text-[10px] opacity-70">({listings.length})</span>
            </TabsTrigger>
            <TabsTrigger value="mandi" className={TAB_TRIGGER}>
              <LineChart className="w-4 h-4" /> Mandi Rates
              <span className="text-[10px] opacity-70">({mandiRates.length})</span>
            </TabsTrigger>
            <TabsTrigger value="users" className={TAB_TRIGGER}>
              <Users className="w-4 h-4" /> Users
              <span className="text-[10px] opacity-70">({platformUsers.length})</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className={TAB_TRIGGER}>
              <History className="w-4 h-4" /> Activity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><AdminOverview /></TabsContent>
          <TabsContent value="listings"><AdminListings /></TabsContent>
          <TabsContent value="mandi"><AdminMandiRates /></TabsContent>
          <TabsContent value="users"><AdminUsers /></TabsContent>
          <TabsContent value="activity"><AdminActivityLog /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
};
