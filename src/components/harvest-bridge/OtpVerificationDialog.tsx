import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, RotateCw, Smartphone, Sparkles, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { SpeakerButton } from "./SpeakerButton";

interface OtpVerificationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  mobileNumber: string;
  onSuccess: (otp: string) => void;
  purpose?: "login" | "register";
  speechLang?: string;
}

export const OtpVerificationDialog: React.FC<OtpVerificationDialogProps> = ({
  isOpen,
  onClose,
  mobileNumber,
  onSuccess,
  purpose = "login",
  speechLang = "en-IN",
}) => {
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(30);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setOtp("");
      setTimer(30);
      return;
    }

    setTimer(30);
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen]);

  const handleVerify = () => {
    if (otp.length < 6) {
      toast.error("Please enter the complete 6-digit OTP");
      return;
    }

    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      onSuccess(otp);
      onClose();
    }, 600);
  };

  const handleResend = () => {
    if (timer > 0) return;
    setTimer(30);
    toast.success("New OTP sent to +91 " + mobileNumber);
  };

  const handleDemoFill = () => {
    setOtp("123456");
    toast.info("Demo OTP filled: 123456");
  };

  const dialogTitle = purpose === "login" ? "Verify Phone Number" : "Verify & Complete Registration";
  const dialogDesc = `Enter the 6-digit code sent via SMS to +91 ${mobileNumber || "98765 43210"}`;
  const verifyBtnText = purpose === "login" ? "Verify & Login" : "Verify & Complete";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8">
        <DialogHeader className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
              <Smartphone className="w-6 h-6 stroke-[2.2]" />
            </div>
            <SpeakerButton text={dialogTitle} lang={speechLang} size="sm" className="mt-1" />
          </div>
          <DialogTitle className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            {dialogTitle}
          </DialogTitle>
          <DialogDescription className="text-sm text-zinc-500 dark:text-zinc-400 flex items-center justify-center gap-2">
            {dialogDesc}
            <SpeakerButton text={dialogDesc} lang={speechLang} size="sm" />
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-5 my-3">
          {/* Demo helper */}
          <button
            type="button"
            onClick={handleDemoFill}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-full border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Quick Demo: Auto-fill OTP (123456)
          </button>

          <InputOTP
            maxLength={6}
            value={otp}
            onChange={(val) => setOtp(val)}
            className="gap-2"
          >
            <InputOTPGroup className="gap-2">
              <InputOTPSlot index={0} className="w-11 h-12 text-lg font-bold rounded-xl border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800" />
              <InputOTPSlot index={1} className="w-11 h-12 text-lg font-bold rounded-xl border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800" />
              <InputOTPSlot index={2} className="w-11 h-12 text-lg font-bold rounded-xl border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800" />
              <InputOTPSlot index={3} className="w-11 h-12 text-lg font-bold rounded-xl border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800" />
              <InputOTPSlot index={4} className="w-11 h-12 text-lg font-bold rounded-xl border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800" />
              <InputOTPSlot index={5} className="w-11 h-12 text-lg font-bold rounded-xl border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800" />
            </InputOTPGroup>
          </InputOTP>

          <div className="flex items-center justify-between w-full text-xs text-zinc-500 dark:text-zinc-400">
            <span>Didn't receive the OTP?</span>
            {timer > 0 ? (
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                Resend in {timer}s
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <RotateCw className="w-3 h-3" />
                Resend OTP
              </button>
            )}
          </div>

          <div className="flex items-center justify-between w-full gap-2">
            <Button
              type="button"
              onClick={handleVerify}
              disabled={otp.length < 6 || isVerifying}
              className="flex-1 h-12 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-base shadow-sm transition-all flex items-center justify-center gap-2"
            >
              {isVerifying ? (
                <span>Verifying...</span>
              ) : (
                <>
                  <span>
                    {purpose === "login" ? "Verify & Login" : "Verify & Complete"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
            <SpeakerButton text={verifyBtnText} lang={speechLang} size="sm" />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 font-medium"
          >
            Change mobile number
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
