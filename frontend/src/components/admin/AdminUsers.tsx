import React, { useMemo, useState } from "react";
import { Search, BadgeCheck, Ban, RotateCcw, Trash2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CARD, ConfirmDelete, StatusPill } from "./shared";

export const AdminUsers: React.FC = () => {
  const { platformUsers, updatePlatformUser, deletePlatformUser, listings } = useAuth();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "farmer" | "buyer">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended" | "unverified">("all");

  const listingCount = useMemo(() => {
    const m = new Map<string, number>();
    listings.forEach((l) => m.set(l.farmerName, (m.get(l.farmerName) ?? 0) + 1));
    return m;
  }, [listings]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return platformUsers.filter((u) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "unverified" ? !u.verified : u.status === statusFilter);
      return (
        (roleFilter === "all" || u.role === roleFilter) &&
        matchesStatus &&
        (u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.location.toLowerCase().includes(q))
      );
    });
  }, [platformUsers, search, roleFilter, statusFilter]);

  return (
    <div className={`${CARD} p-4 sm:p-5 space-y-4`}>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or location…"
            className="pl-9 rounded-xl"
          />
        </div>
        <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as typeof roleFilter)}>
          <SelectTrigger className="sm:w-36 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="farmer">Farmers</SelectItem>
            <SelectItem value="buyer">Buyers</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger className="sm:w-40 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
            <SelectItem value="unverified">Unverified</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Phones: one card per user */}
      <ul className="md:hidden space-y-3">
        {filtered.length === 0 && <li className="text-center text-sm text-zinc-500 py-8">No users match these filters.</li>}
        {filtered.map((u) => (
          <li key={u.id} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold text-sm flex items-center justify-center shrink-0">
                {u.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-zinc-900 dark:text-zinc-50 truncate">{u.name}</p>
                <p className="text-xs text-zinc-500 truncate">{u.email}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold capitalize px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800">{u.role}</span>
                  <StatusPill status={u.status} />
                  <span className={`text-[11px] font-bold ${u.verified ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>
                    {u.verified ? "Verified" : "Pending"}
                  </span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                className="h-10 rounded-xl text-xs"
                onClick={() => {
                  updatePlatformUser(u.id, { verified: !u.verified });
                  toast.success(`${u.name} ${u.verified ? "unverified" : "verified"}`);
                }}
              >
                {u.verified ? "Unverify" : "Verify"}
              </Button>
              <Button
                variant="outline"
                className={`h-10 rounded-xl text-xs ${u.status === "active" ? "text-amber-700" : "text-emerald-700"}`}
                onClick={() => {
                  const next = u.status === "active" ? "suspended" : "active";
                  updatePlatformUser(u.id, { status: next });
                  toast.success(`${u.name} ${next === "suspended" ? "suspended" : "re-activated"}`);
                }}
              >
                {u.status === "active" ? "Suspend" : "Activate"}
              </Button>
              <ConfirmDelete
                title="Remove this user?"
                description={`${u.name} (${u.email}) will be removed from the platform. Their existing listings stay until you delete them.`}
                onConfirm={() => {
                  deletePlatformUser(u.id);
                  toast.success("User removed");
                }}
              >
                <Button variant="outline" className="h-10 rounded-xl text-xs text-red-600">Remove</Button>
              </ConfirmDelete>
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="text-center">Listings</TableHead>
              <TableHead>Verification</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-xs text-zinc-500 py-10">
                  No users match these filters.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="min-w-[200px]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-xs text-zinc-900 dark:text-zinc-50">{u.name}</p>
                      <p className="text-[11px] text-zinc-500">{u.email} · {u.phone}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span
                    className={`text-[11px] font-bold capitalize px-2 py-0.5 rounded-lg ${
                      u.role === "farmer"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                    }`}
                  >
                    {u.role}
                  </span>
                </TableCell>
                <TableCell className="text-xs whitespace-nowrap">{u.location}</TableCell>
                <TableCell className="text-center text-xs">{u.role === "farmer" ? listingCount.get(u.name) ?? 0 : "—"}</TableCell>
                <TableCell>
                  {u.verified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      <BadgeCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                      <ShieldAlert className="w-3.5 h-3.5" /> Pending
                    </span>
                  )}
                </TableCell>
                <TableCell><StatusPill status={u.status} /></TableCell>
                <TableCell className="text-[11px] text-zinc-500 whitespace-nowrap">
                  {new Date(u.joinedAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-lg text-xs"
                    onClick={() => {
                      updatePlatformUser(u.id, { verified: !u.verified });
                      toast.success(`${u.name} ${u.verified ? "unverified" : "verified"}`);
                    }}
                  >
                    <BadgeCheck className="w-4 h-4 mr-1" />
                    {u.verified ? "Unverify" : "Verify"}
                  </Button>
                  {u.status === "active" ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 rounded-lg text-xs text-amber-700 hover:text-amber-800"
                      onClick={() => {
                        updatePlatformUser(u.id, { status: "suspended" });
                        toast.success(`${u.name} suspended`);
                      }}
                    >
                      <Ban className="w-4 h-4 mr-1" /> Suspend
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 rounded-lg text-xs text-emerald-700 hover:text-emerald-800"
                      onClick={() => {
                        updatePlatformUser(u.id, { status: "active" });
                        toast.success(`${u.name} re-activated`);
                      }}
                    >
                      <RotateCcw className="w-4 h-4 mr-1" /> Activate
                    </Button>
                  )}
                  <ConfirmDelete
                    title="Remove this user?"
                    description={`${u.name} (${u.email}) will be removed from the platform. Their existing listings stay until you delete them.`}
                    onConfirm={() => {
                      deletePlatformUser(u.id);
                      toast.success("User removed");
                    }}
                  >
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40" title="Remove user">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </ConfirmDelete>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-[11px] text-zinc-500">Showing {filtered.length} of {platformUsers.length} users</p>
    </div>
  );
};
