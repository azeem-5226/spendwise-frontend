import { useCallback, useEffect, useState } from 'react';
import { LogOut, Shield, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import { ThemeMode, useTheme } from '@/context/ThemeContext';
import { getApiErrorMessage } from '@/services/api';
import { authService, userService } from '@/services/endpoints';
import { ActiveSession } from '@/types';
import { SupportedCurrency } from '@/utils/currency';
import { formatDate } from '@/utils/dates';

export function SettingsPage() {
  const { user, settings, logout, updateSettingsLocal, setUserLocal } = useAuth();
  const { setTheme } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [deletePassword, setDeletePassword] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      setSessions(await userService.getSessions());
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const updated = await userService.updateProfile(fullName);
      setUserLocal(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await userService.changePassword({ currentPassword, newPassword, confirmNewPassword });
      toast.success('Password changed. Please sign in again.');
      await logout();
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateSetting = async (patch: Record<string, unknown>) => {
    try {
      const updated = await userService.updateSettings(patch);
      updateSettingsLocal(updated);
      if (patch.theme) setTheme(patch.theme as ThemeMode);
      toast.success('Preferences saved');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleRevokeSession = async (id: string) => {
    try {
      await userService.revokeSession(id);
      toast.success('Session revoked');
      await loadSessions();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleLogoutAll = async () => {
    try {
      await authService.logoutAll();
      toast.success('Signed out of all devices');
      await logout();
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.error('Please enter your password to confirm deletion');
      return;
    }
    setBusy(true);
    try {
      await userService.deleteAccount(deletePassword);
      toast.success('Account permanently deleted');
      await logout();
      navigate('/register');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
      setConfirmDeleteOpen(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Settings & Security"
        description="Manage your personal profile, currency preferences, notifications, and active sessions."
      />

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="preferences">Preferences & Theme</TabsTrigger>
          <TabsTrigger value="security">Password & Sessions</TabsTrigger>
          <TabsTrigger value="danger">Account Deletion</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Personal Profile</CardTitle>
              <CardDescription>Update your account display name and email status.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
                <div className="space-y-1.5">
                  <Label>Full Name</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Email Address</Label>
                  <div className="flex items-center gap-2">
                    <Input value={user?.email || ''} disabled />
                    <Badge variant={user?.isEmailVerified ? 'success' : 'warning'}>
                      {user?.isEmailVerified ? 'Verified' : 'Unverified'}
                    </Badge>
                  </div>
                </div>
                <Button type="submit" disabled={busy}>
                  {busy ? 'Saving...' : 'Save Profile'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>Currency, Theme & Notification Preferences</CardTitle>
              <CardDescription>
                Changing display currency formats values in your chosen currency without silently
                converting historical numbers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 max-w-lg">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Currency</Label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={settings?.currency || 'INR'}
                    onChange={(e) =>
                      void handleUpdateSetting({ currency: e.target.value as SupportedCurrency })
                    }
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="AED">AED</option>
                    <option value="SGD">SGD</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Theme</Label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={settings?.theme || 'system'}
                    onChange={(e) =>
                      void handleUpdateSetting({ theme: e.target.value as ThemeMode })
                    }
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Budget Threshold Alerts</p>
                    <p className="text-xs text-muted-foreground">Notify at 75%, 90%, and 100%</p>
                  </div>
                  <Switch
                    checked={settings?.budgetAlerts ?? true}
                    onCheckedChange={(checked) => void handleUpdateSetting({ budgetAlerts: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Recurring Payment Reminders</p>
                    <p className="text-xs text-muted-foreground">Notify before scheduled bills</p>
                  </div>
                  <Switch
                    checked={settings?.recurringReminders ?? true}
                    onCheckedChange={(checked) =>
                      void handleUpdateSetting({ recurringReminders: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Email Notifications</p>
                    <p className="text-xs text-muted-foreground">Receive account & summary emails</p>
                  </div>
                  <Switch
                    checked={settings?.emailNotifications ?? true}
                    onCheckedChange={(checked) =>
                      void handleUpdateSetting({ emailNotifications: checked })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Changing your password signs out all active sessions.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                <div className="space-y-1.5">
                  <Label>Current Password</Label>
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>New Password</Label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Confirm New Password</Label>
                  <Input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" disabled={busy}>
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  Active Sessions ({sessions.length})
                </CardTitle>
                <CardDescription>Refresh token sessions tied to your account</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogoutAll}>
                <LogOut className="h-4 w-4" />
                Log Out All Devices
              </Button>
            </CardHeader>
            <CardContent className="divide-y">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-3 text-sm">
                  <div className="min-w-0 pr-4">
                    <p className="font-medium truncate">{s.userAgent}</p>
                    <p className="text-xs text-muted-foreground">
                      IP: {s.ipAddress} • Created {formatDate(s.createdAt)} •{' '}
                      {s.rememberMe ? 'Remembered (30d)' : 'Standard (7d)'}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => void handleRevokeSession(s.id)}>
                    Revoke
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="danger">
          <Card className="border-destructive/40">
            <CardHeader>
              <CardTitle className="text-destructive">Delete Account Permanently</CardTitle>
              <CardDescription>
                This permanently erases your user profile, transactions, budgets, savings goals,
                recurring schedules, receipts, and notifications.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-md">
              <div className="space-y-1.5">
                <Label>Confirm Password</Label>
                <Input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </div>
              <Button variant="destructive" onClick={() => setConfirmDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Delete My Account
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Permanently delete your account?"
        description="This action cannot be undone and all financial history will be deleted immediately."
        confirmLabel="Delete Forever"
        destructive
        loading={busy}
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}
