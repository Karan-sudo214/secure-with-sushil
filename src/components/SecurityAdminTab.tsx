import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';

type StaffRole = 'super_admin' | 'admin' | 'advisor' | 'support';

interface SecurityPosture {
  sessionSecretConfigured: boolean;
  dataDirectoryConfigured: boolean;
  httpsProduction: boolean;
  headersActive: boolean;
  lockoutActive: boolean;
  auditLoggingActive: boolean;
  totalUsers: number;
  lockedAccounts: number;
  recentAlertsCount: number;
  dependencyAuditNote: string;
}

interface ActiveSessionRow {
  jti: string;
  userId: number;
  email: string;
  displayName: string;
  role: StaffRole;
  issuedAt: string;
  expiresAt: string;
  userAgent: string;
  ip: string;
  isCurrent: boolean;
}

interface SecurityEventRow {
  id: number;
  type: string;
  severity: 'info' | 'warning' | 'critical';
  actorEmail: string;
  actorRole: string;
  ip: string;
  summary: string;
  createdAt: string;
}

interface StaffUserRow {
  id: number;
  email: string;
  displayName: string;
  role: StaffRole;
  suspended: boolean;
  lastLoginAt: string | null;
  passwordChangedAt: string;
  createdAt: string;
}

interface SecurityAdminTabProps {
  currentUserId: number | null;
  currentRole: StaffRole;
  onFlash: (msg: string) => void;
  onError: (msg: string) => void;
}

const ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  advisor: 'Advisor',
  support: 'Support',
};

export function SecurityAdminTab({
  currentUserId,
  currentRole,
  onFlash,
  onError,
}: SecurityAdminTabProps) {
  const [loading, setLoading] = useState(true);
  const [posture, setPosture] = useState<SecurityPosture | null>(null);
  const [sessions, setSessions] = useState<ActiveSessionRow[]>([]);
  const [events, setEvents] = useState<SecurityEventRow[]>([]);
  const [staff, setStaff] = useState<StaffUserRow[]>([]);
  const [accessRestricted, setAccessRestricted] = useState(false);

  // Change password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  // Add staff form (super_admin only)
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('advisor');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffBusy, setStaffBusy] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setAccessRestricted(false);
    try {
      const res = await fetch('/api/admin/security/overview');
      if (res.status === 403) {
        setAccessRestricted(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load security overview.');
      setPosture(data.posture);
      setSessions(data.activeSessions || []);
      setEvents(data.events || []);
      setStaff(data.staff || []);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to load security panel.');
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const refreshFromServer = () => {
      void loadOverview();
    };
    window.addEventListener('admin-store-change', refreshFromServer);
    return () => window.removeEventListener('admin-store-change', refreshFromServer);
  }, [loadOverview]);

  const handleRevokeSession = async (jti: string) => {
    const res = await fetch(`/api/admin/security/sessions/${encodeURIComponent(jti)}/revoke`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      onError(data.error || 'Could not revoke session.');
      return;
    }
    onFlash('Session revoked immediately.');
    loadOverview();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      onError('New password and confirmation do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch('/api/admin/security/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not change password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onFlash(data.message || 'Password updated and other sessions revoked.');
      loadOverview();
    } finally {
      setPwBusy(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffBusy(true);
    try {
      const res = await fetch('/api/admin/security/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: staffName,
          email: staffEmail,
          role: staffRole,
          password: staffPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not add staff account.');
        return;
      }
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      onFlash(`Staff account created for ${data.staff.email}.`);
      loadOverview();
    } finally {
      setStaffBusy(false);
    }
  };

  const handleUpdateStaff = async (id: number, patch: { role?: StaffRole; suspended?: boolean }) => {
    const res = await fetch(`/api/admin/security/staff/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      onError(data.error || 'Could not update staff access.');
      return;
    }
    onFlash('Staff permissions updated.');
    loadOverview();
  };

  return (
    <div className="space-y-8">
      {/* Password Change — available to all authenticated staff */}
      <div className="rounded-xl border border-[#162033]/10 bg-white p-6">
        <div className="flex items-center gap-2 text-[#162033]">
          <KeyRound className="h-4 w-4 text-[#A8884E]" />
          <h2 className="font-display text-lg">Change My Password</h2>
        </div>
        <p className="mt-1 text-xs text-[#526075]">
          Must be at least 10 characters with uppercase, lowercase, number, and symbol. Changing
          your password signs out all other active devices immediately.
        </p>
        <form onSubmit={handleChangePassword} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
          />
          <input
            type="password"
            required
            placeholder="New strong password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
          />
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={pwBusy}
              className="rounded-md bg-[#081020] px-4 py-2 text-xs font-medium text-[#FAF8F4] hover:bg-[#13223D] disabled:opacity-60"
            >
              {pwBusy ? 'Updating…' : 'Update Password & Rotate Session'}
            </button>
          </div>
        </form>
      </div>

      {accessRestricted && (
        <div className="rounded-xl border border-[#C9A96E]/40 bg-[#FAF8F4] p-6 text-xs text-[#3B485C]">
          Full security posture, audit logs, session revocation, backups, and staff access controls
          are restricted to Admin and Super Admin roles.
        </div>
      )}

      {!accessRestricted && loading && (
        <div className="rounded-xl border border-[#162033]/10 bg-white p-8 text-center text-xs text-[#526075]">
          Loading security overview…
        </div>
      )}

      {!accessRestricted && !loading && posture && (
        <>
          {/* Posture KPIs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#526075]">
              Signed-in role: <span className="font-semibold text-[#162033]">{ROLE_LABELS[currentRole]}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={loadOverview}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#162033]/20 bg-white px-3 py-2 text-xs font-medium text-[#162033] hover:border-[#C9A96E]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
              <a
                href="/api/admin/security/backup"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#C9A96E] px-3.5 py-2 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Sanitized Backup</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
              <div className="text-xs text-[#526075]">Active Sessions</div>
              <div className="mt-2 font-mono text-2xl tabular-nums text-[#162033]">
                {sessions.length}
              </div>
            </div>
            <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
              <div className="text-xs text-[#526075]">Staff Accounts</div>
              <div className="mt-2 font-mono text-2xl tabular-nums text-[#162033]">
                {posture.totalUsers}
              </div>
            </div>
            <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
              <div className="text-xs text-[#526075]">Locked Accounts</div>
              <div className="mt-2 font-mono text-2xl tabular-nums text-[#162033]">
                {posture.lockedAccounts}
              </div>
            </div>
            <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
              <div className="text-xs text-[#526075]">Recent Warnings</div>
              <div className="mt-2 font-mono text-2xl tabular-nums text-[#162033]">
                {posture.recentAlertsCount}
              </div>
            </div>
          </div>

          {/* Protection Checklist */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[#162033]/10 bg-white p-6">
              <div className="flex items-center gap-2 text-[#162033]">
                <Lock className="h-4 w-4 text-[#A8884E]" />
                <h2 className="font-display text-lg">Live Protection Status</h2>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs">
                {[
                  ['Strong password hashing & 10+ char policy', true],
                  ['Brute-force sign-in lockout (5 attempts / 15 min)', posture.lockoutActive],
                  ['Browser security headers & same-origin checks', posture.headersActive],
                  ['Admin activity & security audit log', posture.auditLoggingActive],
                  [
                    'Persistent SESSION_SECRET configured',
                    posture.sessionSecretConfigured,
                  ],
                  [
                    'Persistent disk path configured (DATA_DIR)',
                    posture.dataDirectoryConfigured,
                  ],
                  ['Production HTTPS mode active', posture.httpsProduction],
                ].map(([label, ok]) => (
                  <li key={label as string} className="flex items-center justify-between gap-2">
                    <span className="text-[#3B485C]">{label}</span>
                    {ok ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Set for Launch
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-4 rounded-lg bg-[#FAF8F4] p-3 text-[11px] leading-relaxed text-[#526075]">
                <strong>Dependency check:</strong> {posture.dependencyAuditNote}
              </p>
            </div>

            <div className="rounded-xl border border-[#162033]/10 bg-white p-6">
              <div className="flex items-center gap-2 text-[#162033]">
                <ShieldAlert className="h-4 w-4 text-[#A8884E]" />
                <h2 className="font-display text-lg">Incident Response Checklist</h2>
              </div>
              <ol className="mt-4 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[#3B485C]">
                <li>Revoke suspicious sessions immediately in the Active Sessions table below.</li>
                <li>Change affected passwords and rotate signing/API keys in your host settings.</li>
                <li>Suspend compromised staff accounts to cut off access across all devices.</li>
                <li>Export a sanitized backup snapshot and review recent Audit Log events.</li>
                <li>For confirmed personal-data incidents, notify affected clients and follow DPDP reporting timelines.</li>
              </ol>
              <div className="mt-4 rounded-lg border border-[#C9A96E]/35 bg-[#FAF8F4] p-3 text-[11px] text-[#3B485C]">
                Backups download without password hashes, session tokens, or environment keys. Keep
                downloaded backups in encrypted private storage.
              </div>
            </div>
          </div>

          {/* Active Sessions */}
          <div className="rounded-xl border border-[#162033]/10 bg-white p-6">
            <h2 className="font-display text-lg text-[#162033]">Active Sessions</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#162033]/10 bg-[#FAF8F4] text-[#526075]">
                  <tr>
                    <th className="px-3 py-2.5">User</th>
                    <th className="px-3 py-2.5">Role</th>
                    <th className="px-3 py-2.5">IP</th>
                    <th className="px-3 py-2.5">Signed In</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#162033]/8">
                  {sessions.map((s) => (
                    <tr key={s.jti}>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[#162033]">
                          {s.displayName}{' '}
                          {s.isCurrent && (
                            <span className="text-[11px] font-semibold text-[#A8884E]">
                              (This device)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#526075]">{s.email}</div>
                      </td>
                      <td className="px-3 py-2.5 text-[#3B485C]">{ROLE_LABELS[s.role]}</td>
                      <td className="px-3 py-2.5 font-mono text-[#526075]">{s.ip}</td>
                      <td className="px-3 py-2.5 tabular-nums text-[#526075]">
                        {new Date(s.issuedAt).toLocaleString()}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleRevokeSession(s.jti)}
                          className="font-medium text-red-700 underline underline-offset-4 hover:text-red-900"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Staff Access Control */}
          <div className="rounded-xl border border-[#162033]/10 bg-white p-6 space-y-5">
            <div className="flex items-center gap-2 text-[#162033]">
              <Users className="h-4 w-4 text-[#A8884E]" />
              <h2 className="font-display text-lg">Staff Access Control (RBAC)</h2>
            </div>

            {currentRole === 'super_admin' && (
              <form
                onSubmit={handleCreateStaff}
                className="grid gap-3 rounded-lg border border-[#C9A96E]/35 bg-[#FAF8F4] p-4 sm:grid-cols-4"
              >
                <div className="sm:col-span-4 flex items-center gap-1.5 text-xs font-semibold text-[#162033]">
                  <UserPlus className="h-3.5 w-3.5 text-[#A8884E]" />
                  <span>Add Team Member</span>
                </div>
                <input
                  required
                  placeholder="Full name"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="rounded-md border border-[#162033]/20 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  required
                  placeholder="Email address"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="rounded-md border border-[#162033]/20 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                  className="rounded-md border border-[#162033]/20 bg-white px-3 py-2 text-xs"
                >
                  <option value="support">Support</option>
                  <option value="advisor">Advisor</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
                <input
                  type="password"
                  required
                  placeholder="Initial strong password"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  className="rounded-md border border-[#162033]/20 bg-white px-3 py-2 text-xs"
                />
                <div className="sm:col-span-4">
                  <button
                    type="submit"
                    disabled={staffBusy}
                    className="rounded-md bg-[#081020] px-4 py-2 text-xs font-medium text-[#FAF8F4] disabled:opacity-60"
                  >
                    {staffBusy ? 'Creating…' : 'Create Staff Account'}
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#162033]/10 bg-[#FAF8F4] text-[#526075]">
                  <tr>
                    <th className="px-3 py-2.5">Member</th>
                    <th className="px-3 py-2.5">Role</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Last Sign-In</th>
                    <th className="px-3 py-2.5 text-right">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#162033]/8">
                  {staff.map((u) => {
                    const isSelf = currentUserId === u.id;
                    const canManage = currentRole === 'super_admin' && !isSelf;
                    return (
                      <tr key={u.id}>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[#162033]">
                            {u.displayName} {isSelf ? '(You)' : ''}
                          </div>
                          <div className="text-[11px] text-[#526075]">{u.email}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          {canManage ? (
                            <select
                              value={u.role}
                              onChange={(e) =>
                                handleUpdateStaff(u.id, { role: e.target.value as StaffRole })
                              }
                              className="rounded border border-[#162033]/20 bg-white px-2 py-1 text-xs"
                            >
                              <option value="support">Support</option>
                              <option value="advisor">Advisor</option>
                              <option value="admin">Admin</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          ) : (
                            <span className="text-[#3B485C]">{ROLE_LABELS[u.role]}</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`font-medium ${u.suspended ? 'text-red-700' : 'text-emerald-700'}`}
                          >
                            {u.suspended ? 'Suspended' : 'Active'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-[#526075]">
                          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {canManage ? (
                            <button
                              type="button"
                              onClick={() => handleUpdateStaff(u.id, { suspended: !u.suspended })}
                              className="font-medium text-[#0E1A30] underline underline-offset-4 hover:text-[#A8884E]"
                            >
                              {u.suspended ? 'Reactivate' : 'Suspend'}
                            </button>
                          ) : (
                            <span className="text-[#526075]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Security & Admin Audit Log */}
          <div className="rounded-xl border border-[#162033]/10 bg-white p-6">
            <h2 className="font-display text-lg text-[#162033]">Security &amp; Admin Audit Log</h2>
            <p className="mt-1 text-xs text-[#526075]">
              Records sign-ins, failed attempts, lockouts, exports, deletions, and permission
              changes without storing passwords, tokens, or private message content.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#162033]/10 bg-[#FAF8F4] text-[#526075]">
                  <tr>
                    <th className="px-3 py-2.5">Time</th>
                    <th className="px-3 py-2.5">Level</th>
                    <th className="px-3 py-2.5">Actor</th>
                    <th className="px-3 py-2.5">IP</th>
                    <th className="px-3 py-2.5">Event</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#162033]/8">
                  {events.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-[#526075]">
                        No security events logged yet.
                      </td>
                    </tr>
                  ) : (
                    events.map((ev) => (
                      <tr key={ev.id}>
                        <td className="px-3 py-2 tabular-nums whitespace-nowrap text-[#526075]">
                          {new Date(ev.createdAt).toLocaleString()}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`font-medium capitalize ${
                              ev.severity === 'critical'
                                ? 'text-red-700'
                                : ev.severity === 'warning'
                                  ? 'text-amber-700'
                                  : 'text-[#3B485C]'
                            }`}
                          >
                            {ev.severity}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[#162033]">{ev.actorEmail}</td>
                        <td className="px-3 py-2 font-mono text-[#526075]">{ev.ip}</td>
                        <td className="px-3 py-2 text-[#3B485C]">{ev.summary}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
