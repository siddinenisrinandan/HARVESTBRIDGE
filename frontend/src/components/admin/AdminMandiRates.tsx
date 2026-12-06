import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { CropCategory, MandiPriceRate } from "@/types/dashboard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CARD, CROP_CATEGORIES, ConfirmDelete, formatINR } from "./shared";

interface RateForm {
  id?: string;
  commodity: string;
  category: CropCategory;
  variety: string;
  marketName: string;
  state: string;
  todayPrice: number;
  yesterdayPrice: number;
  minPrice: number;
  maxPrice: number;
}

const EMPTY_FORM: RateForm = {
  commodity: "",
  category: "rice",
  variety: "",
  marketName: "",
  state: "",
  todayPrice: 0,
  yesterdayPrice: 0,
  minPrice: 0,
  maxPrice: 0,
};

export const AdminMandiRates: React.FC = () => {
  const { mandiRates, addMandiRate, updateMandiRate, deleteMandiRate } = useAuth();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<RateForm | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return mandiRates.filter(
      (r) =>
        r.commodity.toLowerCase().includes(q) ||
        r.marketName.toLowerCase().includes(q) ||
        r.state.toLowerCase().includes(q)
    );
  }, [mandiRates, search]);

  const openEdit = (r: MandiPriceRate) =>
    setForm({
      id: r.id,
      commodity: r.commodity,
      category: r.category,
      variety: r.variety,
      marketName: r.marketName,
      state: r.state,
      todayPrice: r.todayPrice,
      yesterdayPrice: r.yesterdayPrice,
      minPrice: r.minPrice,
      maxPrice: r.maxPrice,
    });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.commodity.trim() || !form.marketName.trim() || !form.state.trim()) {
      toast.error("Commodity, market and state are required.");
      return;
    }
    if (form.todayPrice <= 0) {
      toast.error("Today's price must be greater than zero.");
      return;
    }
    if (form.minPrice > form.maxPrice) {
      toast.error("Min price cannot be higher than max price.");
      return;
    }
    const { id, ...data } = form;
    if (id) {
      updateMandiRate(id, data);
      toast.success(`Updated ${data.commodity}`);
    } else {
      addMandiRate(data);
      toast.success(`Added ${data.commodity}`);
    }
    setForm(null);
  };

  const num = (key: keyof RateForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    form && setForm({ ...form, [key]: Number(e.target.value) });
  const txt = (key: keyof RateForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    form && setForm({ ...form, [key]: e.target.value });

  return (
    <div className={`${CARD} p-4 sm:p-5 space-y-4`}>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search commodity, mandi or state…"
            className="pl-9 rounded-xl"
          />
        </div>
        <Button
          onClick={() => setForm({ ...EMPTY_FORM })}
          className="rounded-xl bg-[#1E5E3A] hover:bg-[#174a2d] text-white font-bold gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add mandi rate
        </Button>
      </div>

      {/* Phones: one card per rate */}
      <ul className="md:hidden space-y-3">
        {filtered.length === 0 && <li className="text-center text-sm text-zinc-500 py-8">No mandi rates found.</li>}
        {filtered.map((r) => (
          <li key={r.id} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-sm text-zinc-900 dark:text-zinc-50 truncate">{r.commodity}</p>
                <p className="text-xs text-zinc-500 truncate">{r.marketName}, {r.state}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-black text-base text-zinc-900 dark:text-zinc-50">{formatINR(r.todayPrice)}</p>
                <p className={`text-xs font-bold ${r.trend === "up" ? "text-emerald-600" : r.trend === "down" ? "text-red-600" : "text-zinc-500"}`}>
                  {r.changePercent > 0 ? "+" : ""}{r.changePercent}%
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-500">{formatINR(r.minPrice)} – {formatINR(r.maxPrice)} · {r.updatedTime}</span>
              <div className="flex gap-2 shrink-0">
                <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" aria-label="Edit rate" onClick={() => openEdit(r)}>
                  <Pencil className="w-4 h-4" />
                </Button>
                <ConfirmDelete
                  title="Delete this mandi rate?"
                  description={`${r.commodity} at ${r.marketName} will no longer appear on the price board.`}
                  onConfirm={() => {
                    deleteMandiRate(r.id);
                    toast.success("Mandi rate deleted");
                  }}
                >
                  <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl text-red-600" aria-label="Delete rate">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </ConfirmDelete>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Commodity</TableHead>
              <TableHead>Mandi</TableHead>
              <TableHead className="text-right">Today</TableHead>
              <TableHead className="text-right">Yesterday</TableHead>
              <TableHead className="text-right">Range</TableHead>
              <TableHead className="text-right">Change</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-xs text-zinc-500 py-10">
                  No mandi rates found.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="min-w-[160px]">
                  <p className="font-bold text-xs text-zinc-900 dark:text-zinc-50">{r.commodity}</p>
                  <p className="text-[11px] text-zinc-500 capitalize">{r.category} · {r.variety}</p>
                </TableCell>
                <TableCell className="text-xs min-w-[130px]">
                  <p className="font-semibold">{r.marketName}</p>
                  <p className="text-[11px] text-zinc-500">{r.state}</p>
                </TableCell>
                <TableCell className="text-right text-xs font-black whitespace-nowrap">{formatINR(r.todayPrice)}</TableCell>
                <TableCell className="text-right text-xs whitespace-nowrap text-zinc-500">{formatINR(r.yesterdayPrice)}</TableCell>
                <TableCell className="text-right text-[11px] whitespace-nowrap text-zinc-500">
                  {formatINR(r.minPrice)} – {formatINR(r.maxPrice)}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-0.5 text-xs font-bold ${
                      r.trend === "up" ? "text-emerald-600" : r.trend === "down" ? "text-red-600" : "text-zinc-500"
                    }`}
                  >
                    {r.trend === "up" ? <TrendingUp className="w-3 h-3" /> : r.trend === "down" ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                    {r.changePercent > 0 ? "+" : ""}{r.changePercent}%
                  </span>
                </TableCell>
                <TableCell className="text-[11px] text-zinc-500 whitespace-nowrap">{r.updatedTime}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" title="Edit rate" onClick={() => openEdit(r)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <ConfirmDelete
                    title="Delete this mandi rate?"
                    description={`${r.commodity} at ${r.marketName} will no longer appear on the price board.`}
                    onConfirm={() => {
                      deleteMandiRate(r.id);
                      toast.success("Mandi rate deleted");
                    }}
                  >
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40" title="Delete rate">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </ConfirmDelete>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-[11px] text-zinc-500">
        Prices are ₹ per quintal. Trend and change % are recalculated automatically from today vs yesterday.
      </p>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-h-[90dvh] overflow-y-auto [&>*]:min-w-0 rounded-2xl max-w-lg p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Edit mandi rate" : "Add mandi rate"}</DialogTitle>
          </DialogHeader>
          {form && (
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 col-span-2 sm:col-span-1">
                  <Label className="text-xs">Commodity</Label>
                  <Input value={form.commodity} onChange={txt("commodity")} className="rounded-xl" />
                </div>
                <div className="space-y-1 col-span-2 sm:col-span-1">
                  <Label className="text-xs">Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as CropCategory })}>
                    <SelectTrigger className="rounded-xl capitalize"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CROP_CATEGORIES.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1 col-span-2">
                  <Label className="text-xs">Variety</Label>
                  <Input value={form.variety} onChange={txt("variety")} className="rounded-xl" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Mandi / market</Label>
                  <Input value={form.marketName} onChange={txt("marketName")} className="rounded-xl" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">State</Label>
                  <Input value={form.state} onChange={txt("state")} className="rounded-xl" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Today (₹/qtl)</Label>
                  <Input type="number" min={0} value={form.todayPrice} onChange={num("todayPrice")} className="rounded-xl" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Yesterday (₹/qtl)</Label>
                  <Input type="number" min={0} value={form.yesterdayPrice} onChange={num("yesterdayPrice")} className="rounded-xl" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Min (₹/qtl)</Label>
                  <Input type="number" min={0} value={form.minPrice} onChange={num("minPrice")} className="rounded-xl" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Max (₹/qtl)</Label>
                  <Input type="number" min={0} value={form.maxPrice} onChange={num("maxPrice")} className="rounded-xl" />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setForm(null)}>Cancel</Button>
                <Button type="submit" className="rounded-xl bg-[#1E5E3A] hover:bg-[#174a2d] text-white">
                  {form.id ? "Save changes" : "Add rate"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
