import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Sprout, ShoppingCart, LogOut, ArrowRight } from "lucide-react";
import { HarvestLogo } from "./HarvestLogo";

interface AuthSuccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userData: {
    fullName?: string;
    role: "farmer" | "buyer";
    identifier: string; // email or phone
    type: "login" | "register";
  } | null;
}

export const AuthSuccessDialog: React.FC<AuthSuccessDialogProps> = ({
  isOpen,
  onClose,
  userData,
}) => {
  const navigate = useNavigate();

  if (!userData) return null;

  const titleText =
    userData.type === "login"
      ? "Welcome back to HarvestBridge!"
      : "Account Created Successfully!";

  const descText =
    userData.type === "login"
      ? `You have successfully logged in as a verified ${userData.role}.`
      : `Your account is ready. Welcome to India's premier agricultural marketplace.`;

  const handleGoToDashboard = () => {
    onClose();
    navigate("/dashboard");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-h-[90dvh] overflow-y-auto [&>*]:min-w-0 sm:max-w-md bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 text-center">
        <DialogHeader className="space-y-3">
          <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-10 h-10 stroke-[2.2]" />
          </div>

          <div className="flex justify-center">
            <HarvestLogo variant="dark" className="scale-90" />
          </div>

          <DialogTitle className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            {titleText}
          </DialogTitle>
          <DialogDescription className="text-sm text-zinc-500 dark:text-zinc-400">
            {descText}
          </DialogDescription>
        </DialogHeader>

        <div className="bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 rounded-2xl p-4 my-3 text-left space-y-2 text-sm">
          {userData.fullName && (
            <div className="flex justify-between items-center py-1 border-b border-emerald-100 dark:border-emerald-900/60">
              <span className="text-zinc-500 dark:text-zinc-400 text-xs">Name:</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {userData.fullName}
              </span>
            </div>
          )}

          <div className="flex justify-between items-center py-1 border-b border-emerald-100 dark:border-emerald-900/60">
            <span className="text-zinc-500 dark:text-zinc-400 text-xs">Account Type:</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300 capitalize text-xs bg-white dark:bg-zinc-800 px-2.5 py-1 rounded-full shadow-xs">
              {userData.role === "farmer" ? (
                <>
                  <Sprout className="w-3.5 h-3.5 text-emerald-600" />
                  Farmer (किसान)
                </>
              ) : (
                <>
                  <ShoppingCart className="w-3.5 h-3.5 text-blue-600" />
                  Buyer (खरीदार)
                </>
              )}
            </span>
          </div>

          <div className="flex justify-between items-center py-1">
            <span className="text-zinc-500 dark:text-zinc-400 text-xs">Contact / ID:</span>
            <span className="font-mono text-xs text-zinc-800 dark:text-zinc-200">
              {userData.identifier}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <Button
            type="button"
            onClick={handleGoToDashboard}
            className="w-full h-12 rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2"
          >
            <span>Go to Farm Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Dismiss / Stay Here
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
