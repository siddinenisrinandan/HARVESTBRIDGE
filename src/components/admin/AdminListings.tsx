import React, { useMemo, useState } from "react";
import { Search, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { GoodsListing } from "@/types/dashboard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CARD, CROP_CATEGORIES, ConfirmDelete, StatusPill, formatINR } from "./shared";

type Status = GoodsListing["status"];
const STATUSES: Status[] = ["active", "in_negotiation", "sold"];
const GRADES: GoodsListing["qualityGrade"][] = [
  "Grade A - Export / Premium",
  "Grade A - Premium",
  "Grade B - Standard",
  "Fair Average Quality (FAQ)",
];

export const AdminListings: React.FC = () => {
  const { listings, updateListing, deleteListing } = useAuth();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editing, setEditing] = useState<GoodsListing | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return listings.filter(
      (l) =>
        (statusFilter === "all" || l.status === statusFilter) &&
        (categoryFilter === "all" || l.category === categoryFilter) &&
        (l.cropName.toLowerCase().includes(q) ||
          l.farmerName.toLowerCase().includes(q) ||
          l.farmerDistrict.toLowerCase().includes(q))
    );
  }, [listings, search, statusFilter, categoryFilter]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.totalQuantityKg <= 0 || editing.expectedPricePerQuintal <= 0) {
      toast.error("Quantity and price must be greater than zero.");
      return;
    }
    updateListing(editing.id, {
      totalQuantityKg: editing.totalQuantityKg,
      expectedPricePerQuintal: editing.expectedPricePerQuintal,
      qualityGrade: editing.qualityGrade,
      status: editing.status,
      notes: editing.notes,
    });
    toast.success(`Updated ${editing.cropName}`);
    setEditing(null);
  };

  return (
    <div className={`${CARD} p-4 sm:p-5 space-y-4`}>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search crop, farmer or district…"
            className="pl-9 rounded-xl"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="sm:w-40 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CROP_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as Status | "all")}>
          <SelectTrigger className="sm:w-40 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Phones: one card per listing */}
      <ul className="md:hidden space-y-3">
        {filtered.length === 0 && (
          <li className="text-center text-sm text-zinc-500 py-8">No listings match these filters.</li>
        )}
        {filtered.map((l) => (
          <li key={l.id} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-3">
            <div className="flex gap-3">
              <img src={l.cropImage || l.bagImage} alt="" className="w-14 h-14 rounded-xl object-cover bg-zinc-100 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-zinc-900 dark:text-zinc-50 truncate">{l.cropName}</p>
                <p className="text-xs text-zinc-500 truncate">{l.farmerName} · {l.farmerDistrict}</p>
                <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-0.5">
                  {l.totalTonnes} t · {formatINR(l.expectedPricePerQuintal)}/qtl · <span className="font-bold">{formatINR(l.expectedTotalAmount)}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={l.status}
                onValueChange={(v) => {
                  updateListing(l.id, { status: v as Status });
                  toast.success(`${l.cropName} marked ${v.replace("_", " ")}`);
                }}
              >
                <SelectTrigger className="h-10 flex-1 rounded-xl capitalize" aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((st) => (
                    <SelectItem key={st} value={st} className="capitalize">{st.replace("_", " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" aria-label="Edit listing" onClick={() => setEditing({ ...l })}>
                <Pencil className="w-4 h-4" />
              </Button>
              <ConfirmDelete
                title="Delete this listing?"
                description={`${l.cropName} (${l.totalTonnes} t) by ${l.farmerName} will be removed from the marketplace. This cannot be undone.`}
                onConfirm={() => {
                  deleteListing(l.id);
                  toast.success("Listing deleted");
                }}
              >
                <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl text-red-600" aria-label="Delete listing">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </ConfirmDelete>
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Crop</TableHead>
              <TableHead>Farmer</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">₹ / qtl</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-center">Requests</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-xs text-zinc-500 py-10">
                  No listings match these filters.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((l) => (
              <TableRow key={l.id}>
                <TableCell>
                  <div className="flex items-center gap-2.5 min-w-[180px]">
                    <img src={l.cropImage || l.bagImage} alt="" className="w-9 h-9 rounded-lg object-cover bg-zinc-100" />
                    <div>
                      <p className="font-bold text-xs text-zinc-900 dark:text-zinc-50">{l.cropName}</p>
                      <p className="text-[11px] text-zinc-500 capitalize">{l.category} · {l.qualityGrade}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs min-w-[140px]">
                  <p className="font-semibold">{l.farmerName}</p>
                  <p className="text-zinc-500 text-[11px]">{l.farmerDistrict}</p>
                </TableCell>
                <TableCell className="text-right text-xs font-semibold whitespace-nowrap">{l.totalTonnes} t</TableCell>
                <TableCell className="text-right text-xs whitespace-nowrap">{formatINR(l.expectedPricePerQuintal)}</TableCell>
                <TableCell className="text-right text-xs font-bold whitespace-nowrap">{formatINR(l.expectedTotalAmount)}</TableCell>
                <TableCell className="text-center text-xs">{l.buyerRequestsCount}</TableCell>
                <TableCell>
                  <Select
                    value={l.status}
                    onValueChange={(v) => {
                      updateListing(l.id, { status: v as Status });
                      toast.success(`${l.cropName} marked ${v.replace("_", " ")}`);
                    }}
                  >
                    <SelectTrigger className="h-8 w-[140px] rounded-lg border-0 bg-transparent px-1 shadow-none">
                      <StatusPill status={l.status} />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" title="Edit listing" onClick={() => setEditing({ ...l })}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <ConfirmDelete
                    title="Delete this listing?"
                    description={`${l.cropName} (${l.totalTonnes} t) by ${l.farmerName} will be removed from the marketplace. This cannot be undone.`}
                    onConfirm={() => {
                      deleteListing(l.id);
                      toast.success("Listing deleted");
                    }}
                  >
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40" title="Delete listing">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </ConfirmDelete>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-[11px] text-zinc-500">Showing {filtered.length} of {listings.length} listings</p>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-h-[90dvh] overflow-y-auto [&>*]:min-w-0 rounded-2xl max-w-md p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>Edit listing</DialogTitle>
            <DialogDescription>
              {editing?.cropName} — {editing?.farmerName}
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Quantity (kg)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={editing.totalQuantityKg}
                    onChange={(e) => setEditing({ ...editing, totalQuantityKg: Number(e.target.value) })}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Price (₹ / quintal)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={editing.expectedPricePerQuintal}
                    onChange={(e) => setEditing({ ...editing, expectedPricePerQuintal: Number(e.target.value) })}
                    className="rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Quality grade</Label>
                <Select
                  value={editing.qualityGrade}
                  onValueChange={(v) => setEditing({ ...editing, qualityGrade: v as GoodsListing["qualityGrade"] })}
                >
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Status</Label>
                <Select value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: v as Status })}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Notes</Label>
                <Textarea
                  value={editing.notes ?? ""}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                  className="rounded-xl"
                  rows={3}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                New total: {formatINR((editing.totalQuantityKg / 100) * editing.expectedPricePerQuintal)}
              </p>
              <DialogFooter>
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setEditing(null)}>Cancel</Button>
                <Button type="submit" className="rounded-xl bg-[#1E5E3A] hover:bg-[#174a2d] text-white">Save changes</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
