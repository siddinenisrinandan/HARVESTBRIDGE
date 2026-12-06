import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { HarvestLogo } from "@/components/harvest-bridge/HarvestLogo";
import { CARD } from "./shared";

export const AdminLoginGate: React.FC = () => {
  const { adminLogin } = useAuth();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    const ok = await adminLogin(pin.trim()).catch(() => false);
    setChecking(false);
    if (!ok) {
      setError("Incorrect admin PIN, or the server is not reachable.");
      setPin("");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F9F5] dark:bg-zinc-950 px-4">
      <div className={`${CARD} w-full max-w-sm p-6 sm:p-8 space-y-6`}>
        <div className="flex flex-col items-center gap-3 text-center">
          <HarvestLogo variant="dark" />
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-[#1E5E3A] dark:text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-black text-zinc-900 dark:text-zinc-50">Admin Console</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Enter the admin PIN to manage listings, mandi rates and users.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-pin" className="text-xs font-bold">
              Admin PIN
            </Label>
            <Input
              id="admin-pin"
              type="password"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError(null);
              }}
              className="rounded-xl h-11"
              placeholder="••••••"
            />
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
          </div>
          <Button
            type="submit"
            disabled={!pin || checking}
            className="w-full h-11 rounded-xl bg-[#1E5E3A] hover:bg-[#174a2d] text-white font-bold"
          >
            Unlock Admin Console
          </Button>
        </form>

        <Link
          to="/dashboard"
          className="flex items-center justify-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to dashboard
        </Link>
      </div>
    </div>
  );
};
