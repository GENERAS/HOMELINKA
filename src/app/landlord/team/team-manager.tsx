"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Permission = string;

type Member = {
  id: string;
  role: string;
  status: string;
  phoneNumber: string;
  fullName: string | null;
  permissions: Permission[];
  inviteExpiresAt: string | null;
  assignments: {
    listingId: string;
    title: string;
    permissions: Permission[];
  }[];
};

const FIELD =
  "min-h-10 w-full rounded-lg border border-[#D7DEDA] px-3 py-2 text-sm outline-none focus:border-[#087E73]";

export function TeamManager({
  organizationId,
  permissionCatalog,
  defaultPermissions,
  members,
  listings,
}: {
  organizationId: string;
  permissionCatalog: { value: string; label: string }[];
  defaultPermissions: string[];
  members: Member[];
  listings: { id: string; title: string; status: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteName, setInviteName] = useState("");
  const [invitePhone, setInvitePhone] = useState("");
  const [invitePermissions, setInvitePermissions] =
    useState<string[]>(defaultPermissions);
  const [permissionDraft, setPermissionDraft] = useState<Record<string, string[]>>(
    Object.fromEntries(members.map((member) => [member.id, member.permissions])),
  );
  const [assignmentDraft, setAssignmentDraft] = useState<Record<string, string>>(
    {},
  );

  async function call(body: Record<string, unknown>, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/landlord/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, ...body }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        invitePath?: string;
      } | null;
      if (!res.ok) {
        setError(
          payload?.error === "already_member"
            ? "This person is already an active representative."
            : payload?.error === "invalid_phone"
              ? "Enter a valid Rwandan phone number."
              : payload?.error === "not_active"
                ? "The representative must accept the invitation first."
                : "The team action could not be completed.",
        );
        return null;
      }
      return payload;
    } catch {
      setError("Network error.");
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function invite() {
    const payload = await call(
      {
        action: "invite",
        phone: invitePhone,
        name: inviteName,
        permissions: invitePermissions,
      },
      "invite",
    );
    if (payload?.invitePath) {
      setInviteLink(
        `${window.location.origin}${payload.invitePath}`,
      );
      setInvitePhone("");
      setInviteName("");
      router.refresh();
    }
  }

  async function savePermissions(memberId: string) {
    const payload = await call(
      {
        action: "set_permissions",
        membershipId: memberId,
        permissions: permissionDraft[memberId] ?? defaultPermissions,
      },
      `permissions-${memberId}`,
    );
    if (payload) router.refresh();
  }

  async function revoke(memberId: string) {
    if (!window.confirm("Revoke this representative's access?")) return;
    const payload = await call(
      { action: "revoke_member", membershipId: memberId },
      `revoke-${memberId}`,
    );
    if (payload) router.refresh();
  }

  async function assign(memberId: string) {
    const listingId = assignmentDraft[memberId];
    if (!listingId) return;
    const payload = await call(
      {
        action: "assign",
        membershipId: memberId,
        listingId,
        permissions: permissionDraft[memberId] ?? defaultPermissions,
      },
      `assign-${memberId}`,
    );
    if (payload) {
      setAssignmentDraft((current) => ({ ...current, [memberId]: "" }));
      router.refresh();
    }
  }

  async function unassign(memberId: string, listingId: string) {
    const payload = await call(
      { action: "remove_assignment", membershipId: memberId, listingId },
      `unassign-${memberId}-${listingId}`,
    );
    if (payload) router.refresh();
  }

  function toggle(
    list: string[],
    value: string,
    set: (next: string[]) => void,
  ) {
    set(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  return (
    <div className="mt-4 space-y-4">
      <section className="rounded-xl border border-[#E5EAE7] bg-white p-4">
        <h2 className="text-sm font-black text-[#26332F]">Invite a representative</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <label>
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">Name</span>
            <input value={inviteName} onChange={(event) => setInviteName(event.target.value)} className={FIELD} />
          </label>
          <label>
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">Rwandan phone number</span>
            <input value={invitePhone} onChange={(event) => setInvitePhone(event.target.value)} placeholder="078..." className={FIELD} />
          </label>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-3">
          {permissionCatalog.map((permission) => (
            <label key={permission.value} className="flex min-h-9 items-center gap-2 rounded border border-[#E5EAE7] px-2">
              <input
                type="checkbox"
                checked={invitePermissions.includes(permission.value)}
                onChange={() =>
                  toggle(invitePermissions, permission.value, setInvitePermissions)
                }
              />
              {permission.label}
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void invite()}
          disabled={busy === "invite" || !invitePhone.trim()}
          className="mt-3 min-h-10 rounded-xl bg-[#087E73] px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy === "invite" ? "Creating invite…" : "Create invite link"}
        </button>
        {inviteLink && (
          <div className="mt-3 rounded-xl bg-[#F7F8F7] p-3 text-xs">
            <p className="font-semibold text-[#26332F]">Share this one-time invitation link:</p>
            <p className="mt-1 break-all font-mono">{inviteLink}</p>
            <button type="button" onClick={() => void navigator.clipboard.writeText(inviteLink)} className="mt-2 min-h-9 rounded-lg border border-[#D7DEDA] bg-white px-3 font-semibold">
              Copy link
            </button>
            <p className="mt-1 text-[#78847F]">Expires in 7 days. The person must verify the invited phone number before accepting.</p>
          </div>
        )}
      </section>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="space-y-3">
        {members.map((member) => {
          const isOwner = member.role === "owner";
          return (
            <div key={member.id} className="rounded-xl border border-[#E5EAE7] bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-[#26332F]">{member.fullName ?? member.phoneNumber}</p>
                  <p className="text-sm text-[#78847F]">
                    {member.phoneNumber} · {member.role} · {member.status} ·{" "}
                    {isOwner
                      ? `${listings.length} ${
                          listings.length === 1 ? "property" : "properties"
                        }`
                      : `${member.assignments.length} assigned`}
                  </p>
                  {member.status === "invited" && member.inviteExpiresAt && (
                    <p className="text-xs text-amber-700">Invite expires {new Date(member.inviteExpiresAt).toLocaleDateString("en-GB")}</p>
                  )}
                </div>
                {!isOwner && (
                  <button type="button" onClick={() => void revoke(member.id)} disabled={busy === `revoke-${member.id}`} className="min-h-9 rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-700">
                    Revoke access
                  </button>
                )}
              </div>

              {!isOwner && (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-3">
                    {permissionCatalog.map((permission) => (
                      <label key={permission.value} className="flex min-h-9 items-center gap-2 rounded border border-[#E5EAE7] px-2">
                        <input
                          type="checkbox"
                          checked={(permissionDraft[member.id] ?? []).includes(permission.value)}
                          onChange={() =>
                            toggle(
                              permissionDraft[member.id] ?? [],
                              permission.value,
                              (next) =>
                                setPermissionDraft((current) => ({
                                  ...current,
                                  [member.id]: next,
                                })),
                            )
                          }
                        />
                        {permission.label}
                      </label>
                    ))}
                  </div>
                  <button type="button" onClick={() => void savePermissions(member.id)} disabled={busy === `permissions-${member.id}`} className="mt-2 min-h-9 rounded-lg border border-[#D7DEDA] px-3 text-xs font-semibold">
                    Save permissions
                  </button>

                  {member.assignments.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-bold text-[#5C6964]">Assigned properties</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {member.assignments.map((assignment) => (
                          <span key={assignment.listingId} className="inline-flex items-center gap-1 rounded-full border border-[#E5EAE7] px-2 py-1 text-xs">
                            {assignment.title}
                            <button type="button" onClick={() => void unassign(member.id, assignment.listingId)} className="min-h-6 min-w-6 rounded-full text-red-600" aria-label={`Unassign ${assignment.title}`}>×</button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {member.status === "active" && listings.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-end gap-2">
                      <label className="min-w-56 flex-1">
                        <span className="mb-1 block text-xs font-bold text-[#5C6964]">Assign a property</span>
                        <select value={assignmentDraft[member.id] ?? ""} onChange={(event) => setAssignmentDraft((current) => ({ ...current, [member.id]: event.target.value }))} className={FIELD}>
                          <option value="">Select property</option>
                          {listings.map((listing) => (
                            <option key={listing.id} value={listing.id}>{listing.title}</option>
                          ))}
                        </select>
                      </label>
                      <button type="button" onClick={() => void assign(member.id)} disabled={!assignmentDraft[member.id] || busy === `assign-${member.id}`} className="min-h-10 rounded-xl bg-[#087E73] px-4 text-sm font-semibold text-white disabled:opacity-60">
                        Assign
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
