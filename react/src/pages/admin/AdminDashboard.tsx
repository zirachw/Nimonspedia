import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Toggle from '@/components/ui/Toggle';
import TextArea from '@/components/ui/TextArea';
import Modal from '@/components/ui/Modal';
import Toast from '@/components/ui/Toast';
import Table from '@/components/ui/Table';
import Dropdown from '@/components/ui/Dropdown';
import Pagination from '@/components/ui/Pagination';
import { config } from '@/config';
import api from '@/services/api';
import type { AdminUser, PaginationInfo, FlagName, FlagFormData, GlobalFlag, UserFlag } from '@/types/admin';

interface FlagFormState {
  data: FlagFormData;
  initial: FlagFormData;
}

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'BUYER' | 'SELLER'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [flagsLoading, setFlagsLoading] = useState(true);

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [globalFlags, setGlobalFlags] = useState<GlobalFlag[]>([]);
  const [showUserFlagModal, setShowUserFlagModal] = useState(false);
  const [showGlobalConfirm, setShowGlobalConfirm] = useState(false);
  const [showUnsavedChangesModal, setShowUnsavedChangesModal] = useState(false);

  const [globalFlagState, setGlobalFlagState] = useState<FlagFormState>({
    data: {} as FlagFormData,
    initial: {} as FlagFormData,
  });

  const [userFlagState, setUserFlagState] = useState<FlagFormState>({
    data: {} as FlagFormData,
    initial: {} as FlagFormData,
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [savingFlags, setSavingFlags] = useState(false);
  const [isEditingGlobal, setIsEditingGlobal] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (user && user.role !== 'ADMIN') {
      window.location.href = '/';
    }
  }, [user, authLoading]);

  const showToast = useCallback((message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  }, []);

  const createFlagFormData = useCallback((flags: GlobalFlag[] | UserFlag[]): FlagFormData => {
    return {
      checkout_enabled: {
        is_enabled: flags.find((f) => f.feature_name === 'checkout_enabled')?.is_enabled ?? true,
        reason: flags.find((f) => f.feature_name === 'checkout_enabled')?.reason ?? '',
      },
      chat_enabled: {
        is_enabled: flags.find((f) => f.feature_name === 'chat_enabled')?.is_enabled ?? true,
        reason: flags.find((f) => f.feature_name === 'chat_enabled')?.reason ?? '',
      },
      auction_enabled: {
        is_enabled: flags.find((f) => f.feature_name === 'auction_enabled')?.is_enabled ?? true,
        reason: flags.find((f) => f.feature_name === 'auction_enabled')?.reason ?? '',
      },
    };
  }, []);

  const fetchGlobalFlags = useCallback(async () => {
    try {
      setFlagsLoading(true);
      const token = localStorage.getItem('admin_token');
      const response = await api.get<{ success: boolean; data: GlobalFlag[] }>('/admin/flags/global', {
        headers: { Authorization: `Bearer ${token}` },
      });

      const flags = response.data.data;
      setGlobalFlags(flags);
      const formData = createFlagFormData(flags);
      setGlobalFlagState({ data: formData, initial: formData });
    } catch {
      showToast('Failed to fetch global flags', 'error');
    } finally {
      setFlagsLoading(false);
    }
  }, [showToast, createFlagFormData]);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');
      const params: Record<string, string | number> = {
        page: currentPage,
        limit: config.pagination.defaultLimit,
        search: searchQuery,
      };
      if (roleFilter !== 'ALL') params.role = roleFilter;

      const response = await api.get<{
        success: boolean;
        data: AdminUser[];
        pagination: PaginationInfo;
      }>('/admin/users', {
        params,
        headers: { Authorization: `Bearer ${token}` },
      });

      setUsers(response.data.data);
      setTotalPages(response.data.pagination.totalPages);
    } catch {
      showToast('Failed to fetch users', 'error');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, roleFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  useEffect(() => {
    fetchGlobalFlags();
  }, [fetchGlobalFlags]);

  const openUserFlagModal = useCallback((userId: number) => {
    setSelectedUserId(userId);
    const user = users.find((u) => u.id === userId);
    const userFlags = user?.flags || [];
    const formData = createFlagFormData(userFlags);
    setUserFlagState({ data: formData, initial: formData });
    setShowUserFlagModal(true);
  }, [users, createFlagFormData]);

  const saveUserFlags = useCallback(async () => {
    if (!selectedUserId) return;

    if (JSON.stringify(userFlagState.data) === JSON.stringify(userFlagState.initial)) {
      showToast('No changes detected', 'error');
      return;
    }

    for (const [key, value] of Object.entries(userFlagState.data)) {
      if (!value.is_enabled && value.reason.trim().length < 10) {
        showToast(`Reason for ${key} must be at least 10 characters`, 'error');
        return;
      }
    }

    try {
      setSavingFlags(true);
      const token = localStorage.getItem('admin_token');
      await api.post(
        `/admin/flags/users/${selectedUserId}`,
        { flags: userFlagState.data },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      showToast('User flags updated successfully', 'success');
      setShowUserFlagModal(false);
      setSelectedUserId(null);
      fetchUsers();
    } catch (error) {
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { data?: { error?: string } } };
        showToast(axiosError.response?.data?.error || 'Failed to update flags', 'error');
      } else {
        showToast('Failed to update flags', 'error');
      }
    } finally {
      setSavingFlags(false);
    }
  }, [selectedUserId, userFlagState, showToast, fetchUsers]);

  const handleCancelEdit = useCallback(() => {
    const hasChanges = JSON.stringify(globalFlagState.data) !== JSON.stringify(globalFlagState.initial);
    if (hasChanges) {
      setShowUnsavedChangesModal(true);
    } else {
      setGlobalFlagState((prev) => ({ ...prev, data: prev.initial }));
      setIsEditingGlobal(false);
    }
  }, [globalFlagState]);

  const confirmDiscardChanges = useCallback(() => {
    setGlobalFlagState((prev) => ({ ...prev, data: prev.initial }));
    setIsEditingGlobal(false);
    setShowUnsavedChangesModal(false);
  }, []);

  const saveGlobalFlags = useCallback(async () => {
    if (JSON.stringify(globalFlagState.data) === JSON.stringify(globalFlagState.initial)) {
      showToast('No changes detected', 'error');
      setShowGlobalConfirm(false);
      return;
    }

    for (const [key, value] of Object.entries(globalFlagState.data)) {
      if (!value.is_enabled && value.reason.trim().length < 20) {
        showToast(`Reason for ${key} must be at least 20 characters`, 'error');
        return;
      }
    }

    try {
      setSavingFlags(true);
      const token = localStorage.getItem('admin_token');
      await api.post(
        '/admin/flags/global',
        { flags: globalFlagState.data },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      showToast('Global flags updated successfully', 'success');
      setShowGlobalConfirm(false);
      setIsEditingGlobal(false);
      await fetchGlobalFlags();
    } catch (error) {
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { data?: { error?: string } } };
        showToast(axiosError.response?.data?.error || 'Failed to update global flags', 'error');
      } else {
        showToast('Failed to update global flags', 'error');
      }
    } finally {
      setSavingFlags(false);
    }
  }, [globalFlagState, showToast, fetchGlobalFlags]);

  const getFlagStatus = useCallback((featureName: FlagName) => {
    const flag = globalFlags.find((f) => f.feature_name === featureName);
    return flag?.is_enabled ?? true;
  }, [globalFlags]);

  const flagConfig = useMemo(() => [
    { key: 'auction_enabled' as FlagName, icon: '🎯', label: 'Auction Enabled', description: 'Auction feature for all users' },
    { key: 'chat_enabled' as FlagName, icon: '💬', label: 'Chat Enabled', description: 'Chat feature for all users' },
    { key: 'checkout_enabled' as FlagName, icon: '🛒', label: 'Checkout Enabled', description: 'Checkout feature for all users' },
  ], []);

  if (flagsLoading) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="mb-8">
            <div className="h-10 bg-gray-200 rounded w-64 mb-2 animate-pulse"></div>
            <div className="h-5 bg-gray-200 rounded w-48 animate-pulse"></div>
          </div>

          <div>
            <div className="h-7 bg-gray-200 rounded w-48 mb-4 mt-12 animate-pulse"></div>
            <div className="bg-yellow-50 border-l-4 border-warning p-4 mb-4 rounded">
              <div className="h-4 bg-yellow-100 rounded w-full animate-pulse"></div>
            </div>
            <div className="grid grid-cols-1 min-[769px]:grid-cols-3 gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-200 p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-8 h-8 bg-gray-200 rounded animate-pulse"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-32 mb-2 animate-pulse"></div>
                      <div className="h-3 bg-gray-200 rounded w-full animate-pulse"></div>
                    </div>
                  </div>
                  <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <div className="h-12 bg-gray-200 rounded w-40 animate-pulse"></div>
            </div>
          </div>

          <div>
            <div className="h-7 bg-gray-200 rounded w-48 mb-4 mt-12 animate-pulse"></div>
            <div className="grid grid-cols-1 min-[769px]:grid-cols-[1fr_200px] gap-3 mb-4">
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {['ID', 'Name', 'Email', 'Role', 'Balance', 'Flags', 'Actions'].map((_, i) => (
                        <th key={i} className="px-4 py-3 text-left">
                          <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 10 }).map((_, i) => (
                      <tr key={i} className="border-b border-gray-100">
                        <td className="px-4 py-3">
                          <div className="h-4 bg-gray-200 rounded w-8 animate-pulse"></div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 bg-gray-200 rounded w-40 animate-pulse"></div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-6 bg-gray-200 rounded w-16 animate-pulse"></div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                            <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                            <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-8 bg-gray-200 rounded w-28 animate-pulse"></div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="space-y-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 max-[768px]:text-2xl">Admin Dashboard</h1>
          <p className="text-gray-600 max-[768px]:text-sm">
            Welcome, <span className="font-medium">{user?.full_name || user?.email}</span>
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-4 mt-12">
            <h2 className="text-lg min-[769px]:text-xl font-bold text-gray-900">Global Feature Flags</h2>
          </div>

          <div className="bg-yellow-50 border-l-4 border-warning p-3 min-[769px]:p-4 mb-4 rounded">
            <p className="text-xs min-[769px]:text-sm text-yellow-700">
              <span className="font-semibold">⚠️ Warning:</span> Changing global flags will affect all users except those with individual overrides.
            </p>
          </div>

          <div className="grid grid-cols-1 min-[769px]:grid-cols-3 gap-3">
            {flagConfig.map(({ key, icon, label, description }) => (
              <div key={key} className="bg-white rounded-lg border border-gray-200">
                <div className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl shrink-0">{icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm">{label}</p>
                      <p className="text-xs text-gray-500">{description}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        getFlagStatus(key) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {getFlagStatus(key) ? 'Active' : 'Inactive'}
                    </span>
                    <Toggle
                      checked={globalFlagState.data[key]?.is_enabled ?? true}
                      onChange={(checked) => {
                        setGlobalFlagState((prev) => ({
                          ...prev,
                          data: {
                            ...prev.data,
                            [key]: { ...prev.data[key], is_enabled: checked },
                          },
                        }));
                        setIsEditingGlobal(true);
                      }}
                      disabled={!isEditingGlobal}
                    />
                  </div>
                </div>
                <div className="px-4 pb-4 pt-0 border-t border-gray-100">
                  <p className="text-xs font-medium text-gray-700 mb-2 mt-2">Disable Reason:</p>
                  {globalFlagState.data[key]?.is_enabled ?? true ? (
                    <p className="text-sm text-gray-500">-</p>
                  ) : globalFlagState.data[key]?.reason && !isEditingGlobal ? (
                    <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded border border-gray-200">{globalFlagState.data[key].reason}</p>
                  ) : (
                    <TextArea
                      placeholder="Reason for disabling (min 20 characters)"
                      value={globalFlagState.data[key]?.reason ?? ''}
                      onChange={(e) => {
                        setGlobalFlagState((prev) => ({
                          ...prev,
                          data: {
                            ...prev.data,
                            [key]: { ...prev.data[key], reason: e.target.value },
                          },
                        }));
                        setIsEditingGlobal(true);
                      }}
                      rows={2}
                      className="text-sm"
                      disabled={!isEditingGlobal}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 mt-6 max-[768px]:flex-col">
            {!isEditingGlobal ? (
              <Button variant="primary" size="lg" onClick={() => setIsEditingGlobal(true)}>
                Edit Global Flags
              </Button>
            ) : (
              <>
                <Button variant="secondary" size="lg" onClick={handleCancelEdit}>
                  Cancel
                </Button>
                <Button variant="primary" size="lg" onClick={() => setShowGlobalConfirm(true)}>
                  Save Changes
                </Button>
              </>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-lg min-[769px]:text-xl font-bold text-gray-900 mb-4 mt-12">User Management</h2>

          <div className="grid grid-cols-1 min-[769px]:grid-cols-[1fr_200px] gap-3 mb-4">
            <Input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white w-full"
            />
            <Dropdown
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as 'ALL' | 'BUYER' | 'SELLER');
                setCurrentPage(1);
              }}
              options={[
                { value: 'ALL', label: 'All Roles' },
                { value: 'BUYER', label: 'Buyer' },
                { value: 'SELLER', label: 'Seller' },
              ]}
              className="w-full"
            />
          </div>

          <Table
            columns={[
              {
                key: 'id',
                label: 'ID',
                render: (user: AdminUser) => <span className="text-gray-900">{user.id}</span>,
              },
              {
                key: 'full_name',
                label: 'Name',
                render: (user: AdminUser) => <span className="text-gray-900">{user.full_name}</span>,
              },
              {
                key: 'email',
                label: 'Email',
                render: (user: AdminUser) => <span className="text-gray-600 max-[768px]:max-w-[120px] max-[768px]:truncate block">{user.email}</span>,
              },
              {
                key: 'role',
                label: 'Role',
                render: (user: AdminUser) => (
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      user.role === 'ADMIN'
                        ? 'bg-purple-100 text-purple-800'
                        : user.role === 'SELLER'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {user.role}
                  </span>
                ),
              },
              {
                key: 'balance',
                label: 'Balance',
                hideOnMobile: true,
                render: (user: AdminUser) => <span className="text-gray-900">Rp{user.balance.toLocaleString('id-ID')}</span>,
              },
              {
                key: 'flags',
                label: 'Flags',
                hideOnMobile: true,
                render: (user: AdminUser) => {
                  const getFlag = (flagName: FlagName) => {
                    if (!user.flags) return null;
                    const userFlag = user.flags.find((f) => f.feature_name === flagName);
                    return userFlag ? userFlag.is_enabled : null;
                  };

                  const auctionEnabled = getFlag('auction_enabled');
                  const chatEnabled = getFlag('chat_enabled');
                  const checkoutEnabled = getFlag('checkout_enabled');

                  return (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-700 w-16">Auction</span>
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full w-10 text-center ${auctionEnabled === null ? 'bg-gray-100 text-gray-600' : auctionEnabled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {auctionEnabled === null ? '-' : auctionEnabled ? 'ON' : 'OFF'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-700 w-16">Chat</span>
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full w-10 text-center ${chatEnabled === null ? 'bg-gray-100 text-gray-600' : chatEnabled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {chatEnabled === null ? '-' : chatEnabled ? 'ON' : 'OFF'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-700 w-16">Checkout</span>
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full w-10 text-center ${checkoutEnabled === null ? 'bg-gray-100 text-gray-600' : checkoutEnabled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {checkoutEnabled === null ? '-' : checkoutEnabled ? 'ON' : 'OFF'}
                        </span>
                      </div>
                    </div>
                  );
                },
              },
              {
                key: 'actions',
                label: 'Actions',
                render: (user: AdminUser) => (
                  <button
                    onClick={() => openUserFlagModal(user.id)}
                    className="px-2 min-[769px]:px-3 py-1 bg-primary text-white text-xs min-[769px]:text-sm rounded-md hover:bg-primary-dark transition-colors"
                  >
                    Manage Flags
                  </button>
                ),
              },
            ] as const}
            data={users}
            keyExtractor={(user: AdminUser) => user.id}
            loading={loading}
            emptyMessage="No users found"
          />

          {totalPages > 1 && <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />}
        </div>
      </div>

      <Modal
        isOpen={showUserFlagModal}
        onClose={() => {
          setShowUserFlagModal(false);
          setSelectedUserId(null);
        }}
        title="Manage User Feature Flags"
        size="sm"
        maxHeight="max-h-[280px]"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowUserFlagModal(false)} disabled={savingFlags}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveUserFlags} disabled={savingFlags} isLoading={savingFlags}>
              {savingFlags ? 'Saving...' : 'Save'}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          {flagConfig.map(({ key, icon, label }) => (
            <div key={key} className="border border-gray-200 rounded-lg">
              <div className="flex items-center justify-between p-2">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <span className="text-sm">{icon}</span> {label}
                </span>
                <Toggle
                  checked={userFlagState.data[key]?.is_enabled ?? true}
                  onChange={(checked) => {
                    setUserFlagState((prev) => ({
                      ...prev,
                      data: {
                        ...prev.data,
                        [key]: { ...prev.data[key], is_enabled: checked },
                      },
                    }));
                  }}
                />
              </div>
              {!(userFlagState.data[key]?.is_enabled ?? true) && (
                <div className="px-2 pb-2 border-t border-gray-100">
                  <p className="text-[10px] font-medium text-gray-700 mb-1 mt-1">Disable Reason:</p>
                  <TextArea
                    placeholder="Reason (min 10 characters)"
                    value={userFlagState.data[key]?.reason ?? ''}
                    onChange={(e) => {
                      setUserFlagState((prev) => ({
                        ...prev,
                        data: {
                          ...prev.data,
                          [key]: { ...prev.data[key], reason: e.target.value },
                        },
                      }));
                    }}
                    rows={2}
                    className="text-xs"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </Modal>

      <Modal
        isOpen={showGlobalConfirm}
        onClose={() => setShowGlobalConfirm(false)}
        title="⚠️ Confirm Global Flags Change"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowGlobalConfirm(false)} disabled={savingFlags}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveGlobalFlags} disabled={savingFlags} isLoading={savingFlags}>
              {savingFlags ? 'Saving...' : 'Yes, Save'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          Are you sure you want to change global feature flags? This will affect all users.
        </p>
      </Modal>

      <Modal
        isOpen={showUnsavedChangesModal}
        onClose={() => setShowUnsavedChangesModal(false)}
        title="⚠️ Unsaved Changes"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowUnsavedChangesModal(false)}>
              Keep Editing
            </Button>
            <Button variant="primary" onClick={confirmDiscardChanges}>
              Discard Changes
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          You have unsaved changes. Are you sure you want to discard them?
        </p>
      </Modal>
    </Layout>
  );
}
