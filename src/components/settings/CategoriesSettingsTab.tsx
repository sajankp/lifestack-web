import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Trash2 } from 'lucide-react';
import { useActiveWorkspace } from '../../hooks/useActiveWorkspace';
import { queryKeys } from '../../lib/queryKeys';
import { spendingService } from '../../services/spending';
import { DropdownSelect } from '../DropdownSelect';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { scrollEditorIntoView } from './settingsUtils';

export const CategoriesSettingsTab: React.FC = () => {
  const queryClient = useQueryClient();
  const { activeWorkspace: currentWorkspace } = useActiveWorkspace(true);
  const activeWorkspaceId = currentWorkspace?.public_id;

  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [editingCategoryColor, setEditingCategoryColor] = useState('');
  const [editingCategoryIcon, setEditingCategoryIcon] = useState('');
  const [editingCategoryGroupId, setEditingCategoryGroupId] = useState('');
  const [categoryPendingDelete, setCategoryPendingDelete] = useState<{
    publicId: string;
    name: string;
  } | null>(null);
  const [deleteCategoryError, setDeleteCategoryError] = useState<string | null>(null);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState('#64748b');
  const [newGroupIcon, setNewGroupIcon] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingGroupName, setEditingGroupName] = useState('');
  const [editingGroupColor, setEditingGroupColor] = useState('');
  const [editingGroupIcon, setEditingGroupIcon] = useState('');
  const [editingGroupMemberIds, setEditingGroupMemberIds] = useState<string[]>([]);
  const [groupPendingDelete, setGroupPendingDelete] = useState<{
    publicId: string;
    name: string;
  } | null>(null);
  const [deleteGroupError, setDeleteGroupError] = useState<string | null>(null);
  const [isMergeDialogOpen, setIsMergeDialogOpen] = useState(false);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [mergeSourceIds, setMergeSourceIds] = useState<string[]>([]);
  const [mergeError, setMergeError] = useState<string | null>(null);

  React.useEffect(() => {
    setEditingCategoryId(null);
    setEditingCategoryName('');
    setEditingCategoryColor('');
    setEditingCategoryIcon('');
    setEditingCategoryGroupId('');
    setCategoryPendingDelete(null);
    setDeleteCategoryError(null);
    setEditingGroupId(null);
    setGroupPendingDelete(null);
    setDeleteGroupError(null);
    setIsMergeDialogOpen(false);
    setMergeTargetId('');
    setMergeSourceIds([]);
    setMergeError(null);
  }, [activeWorkspaceId]);

  const { data: categoriesResponse } = useQuery({
    queryKey: queryKeys.masterConfig.categories(),
    queryFn: () => spendingService.getCategories(200, 0),
  });
  const { data: groupsResponse } = useQuery({
    queryKey: queryKeys.masterConfig.categoryGroups(),
    queryFn: () => spendingService.getCategoryGroups(200, 0),
  });

  const categories = categoriesResponse?.items ?? [];
  const categoryGroups = groupsResponse?.items ?? [];

  const groupById = useMemo(
    () => new Map(categoryGroups.map((g) => [g.public_id, g])),
    [categoryGroups],
  );
  const categoryGroupOptions = useMemo(
    () => categoryGroups.map((g) => ({ value: g.public_id, label: g.name })),
    [categoryGroups],
  );
  const categoryOptionsForMerge = useMemo(
    () => categories.map((c) => ({ value: c.public_id, label: c.name })),
    [categories],
  );

  const updateCategoryMutation = useMutation({
    mutationFn: () =>
      spendingService.updateCategory(editingCategoryId!, {
        name: editingCategoryName.trim() || undefined,
        color: editingCategoryColor.trim() || null,
        icon: editingCategoryIcon.trim() || null,
        category_group_id: editingCategoryGroupId || null,
      }),
    onSuccess: () => {
      setEditingCategoryId(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.masterConfig.categories() });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (publicId: string) => spendingService.deleteCategory(publicId),
    onSuccess: (_, publicId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.masterConfig.categories() });
      if (editingCategoryId === publicId) {
        setEditingCategoryId(null);
      }
      setCategoryPendingDelete(null);
      setDeleteCategoryError(null);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        (err instanceof Error ? err.message : 'Failed to delete category');
      setDeleteCategoryError(msg);
    },
  });

  const mergeCategoriesMutation = useMutation({
    mutationFn: () =>
      spendingService.mergeCategories(mergeTargetId, { source_public_ids: mergeSourceIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.masterConfig.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.transactions() });
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.budgets() });
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.recurring() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      setIsMergeDialogOpen(false);
      setMergeTargetId('');
      setMergeSourceIds([]);
      setMergeError(null);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        (err instanceof Error ? err.message : 'Failed to merge categories');
      setMergeError(msg);
    },
  });

  const createGroupMutation = useMutation({
    mutationFn: () =>
      spendingService.createCategoryGroup({
        name: newGroupName.trim(),
        color: newGroupColor.trim() || null,
        icon: newGroupIcon.trim() || null,
      }),
    onSuccess: () => {
      setNewGroupName('');
      setNewGroupIcon('');
      queryClient.invalidateQueries({ queryKey: queryKeys.masterConfig.categoryGroups() });
    },
  });

  const updateGroupMutation = useMutation({
    mutationFn: async () => {
      await spendingService.updateCategoryGroup(editingGroupId!, {
        name: editingGroupName.trim() || undefined,
        color: editingGroupColor.trim() || null,
        icon: editingGroupIcon.trim() || null,
      });

      const originalMemberIds = categories
        .filter((c) => c.category_group_id === editingGroupId)
        .map((c) => c.public_id);
      const toAdd = editingGroupMemberIds.filter((id) => !originalMemberIds.includes(id));
      const toRemove = originalMemberIds.filter((id) => !editingGroupMemberIds.includes(id));
      await Promise.all([
        ...toAdd.map((id) =>
          spendingService.updateCategory(id, { category_group_id: editingGroupId }),
        ),
        ...toRemove.map((id) => spendingService.updateCategory(id, { category_group_id: null })),
      ]);
    },
    onSuccess: () => {
      setEditingGroupId(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.masterConfig.categoryGroups() });
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.masterConfig.categories() });
    },
  });

  const deleteGroupMutation = useMutation({
    mutationFn: (publicId: string) => spendingService.deleteCategoryGroup(publicId),
    onSuccess: (_, publicId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.masterConfig.categoryGroups() });
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.masterConfig.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.spending.budgets() });
      if (editingGroupId === publicId) {
        setEditingGroupId(null);
      }
      setGroupPendingDelete(null);
      setDeleteGroupError(null);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        (err instanceof Error ? err.message : 'Failed to delete group');
      setDeleteGroupError(msg);
    },
  });

  const openCategoryEditor = (category: (typeof categories)[number]) => {
    setEditingCategoryId(category.public_id);
    setEditingCategoryName(category.name);
    setEditingCategoryColor(category.color ?? '#64748b');
    setEditingCategoryIcon(category.icon ?? '');
    setEditingCategoryGroupId(category.category_group_id ?? '');
    scrollEditorIntoView('master-category-editor');
  };

  const openGroupEditor = (group: (typeof categoryGroups)[number]) => {
    setEditingGroupId(group.public_id);
    setEditingGroupName(group.name);
    setEditingGroupColor(group.color ?? '#64748b');
    setEditingGroupIcon(group.icon ?? '');
    setEditingGroupMemberIds(
      categories.filter((c) => c.category_group_id === group.public_id).map((c) => c.public_id),
    );
    scrollEditorIntoView('master-group-editor');
  };

  const toggleGroupMember = (publicId: string) => {
    setEditingGroupMemberIds((prev) =>
      prev.includes(publicId) ? prev.filter((id) => id !== publicId) : [...prev, publicId],
    );
  };

  const toggleMergeSource = (publicId: string) => {
    setMergeSourceIds((prev) =>
      prev.includes(publicId) ? prev.filter((id) => id !== publicId) : [...prev, publicId],
    );
  };

  const confirmDeleteGroup = () => {
    if (!groupPendingDelete) return;
    deleteGroupMutation.mutate(groupPendingDelete.publicId);
  };

  const confirmDeleteCategory = () => {
    if (!categoryPendingDelete) return;
    deleteCategoryMutation.mutate(categoryPendingDelete.publicId);
  };

  return (
    <>
      <section
        data-testid="master-categories-section"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Categories</h2>
            <p className="mt-1 text-sm text-slate-400">
              Rename, recolor, regroup, and merge spending categories. Recurring rules are managed
              in Spending.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            data-testid="master-category-merge-open"
            onClick={() => {
              setMergeError(null);
              setMergeTargetId('');
              setMergeSourceIds([]);
              setIsMergeDialogOpen(true);
            }}
            disabled={categories.length < 2}
          >
            Merge Categories
          </Button>
        </div>
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
          <Label className="text-slate-400">Category inventory</Label>
          <p className="mt-2 text-2xl font-semibold text-white">{categories.length} categories</p>
          <p className="mt-1 text-sm text-slate-500">
            {categories.filter((category) => category.is_system).length} system categories
          </p>
        </div>

        {editingCategoryId ? (
          <div
            data-testid="master-category-editor"
            className="mt-4 rounded-xl border border-slate-700 bg-slate-950/60 p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Edit category</h3>
              <button
                type="button"
                onClick={() => setEditingCategoryId(null)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
              <Input
                data-testid="master-category-edit-name"
                value={editingCategoryName}
                onChange={(e) => setEditingCategoryName(e.target.value)}
                placeholder="Category name"
              />
              <Input
                data-testid="master-category-edit-color"
                type="color"
                value={editingCategoryColor}
                onChange={(e) => setEditingCategoryColor(e.target.value)}
              />
              <Input
                data-testid="master-category-edit-icon"
                value={editingCategoryIcon}
                onChange={(e) => setEditingCategoryIcon(e.target.value)}
                placeholder="e.g. 🛒"
              />
              <DropdownSelect
                testId="master-category-edit-group"
                value={editingCategoryGroupId}
                onChange={setEditingCategoryGroupId}
                options={categoryGroupOptions}
                placeholder="No group"
                clearLabel="No group"
              />
              <Button
                data-testid="master-category-save"
                type="button"
                onClick={() => updateCategoryMutation.mutate()}
                disabled={updateCategoryMutation.isPending || !editingCategoryName.trim()}
              >
                {updateCategoryMutation.isPending ? 'Saving...' : 'Save Category'}
              </Button>
              {updateCategoryMutation.isError ? (
                <p className="text-sm text-rose-400">Failed to save category. Please try again.</p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm text-slate-300 min-w-[700px]">
            <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Color</th>
                <th className="px-4 py-3 text-left font-medium">Icon</th>
                <th className="px-4 py-3 text-left font-medium">Type</th>
                <th className="px-4 py-3 text-left font-medium">Group</th>
                <th className="px-4 py-3 text-right font-medium">Edit</th>
                <th className="px-4 py-3 text-right font-medium">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {categories.map((category) => (
                <tr
                  key={category.public_id}
                  data-testid={`master-category-row-${category.public_id}`}
                >
                  <td className="px-4 py-3">{category.name}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 rounded-full"
                        style={{ backgroundColor: category.color ?? '#64748b' }}
                      />
                      <span className="text-slate-400">{category.color ?? '-'}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3">{category.icon ?? '-'}</td>
                  <td className="px-4 py-3">{category.is_system ? 'System' : 'Custom'}</td>
                  <td className="px-4 py-3">
                    {category.category_group_id
                      ? (groupById.get(category.category_group_id)?.name ?? '-')
                      : '-'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openCategoryEditor(category)}
                      data-testid={`master-category-edit-${category.public_id}`}
                      className="inline-flex items-center rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                      title="Edit category"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {category.is_system ? (
                      <span className="text-xs text-slate-500">Protected</span>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setDeleteCategoryError(null);
                          setCategoryPendingDelete({
                            publicId: category.public_id,
                            name: category.name,
                          });
                        }}
                        disabled={deleteCategoryMutation.isPending}
                        title="Delete category"
                        aria-label={`Delete category ${category.name}`}
                        data-testid={`master-category-delete-${category.public_id}`}
                      >
                        <Trash2 className="h-4 w-4 text-slate-500 hover:text-rose-300" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {categories.length === 0 ? (
                <tr>
                  <td className="px-4 py-5 text-slate-400" colSpan={7}>
                    No categories configured yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section
        data-testid="master-category-groups-section"
        className="rounded-2xl border border-slate-700/50 bg-slate-900/50 p-6"
      >
        <h2 className="text-lg font-semibold text-white">Category Groups</h2>
        <p className="mt-1 text-sm text-slate-400">
          Group related categories together for combined budgets and dashboard rollups. Deleting a
          group un-groups its categories rather than deleting them.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-4">
          <Input
            data-testid="master-group-name"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="Group name"
          />
          <label className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-300">
            <span>Color</span>
            <Input
              data-testid="master-group-color"
              aria-label="Category group color"
              type="color"
              value={newGroupColor}
              onChange={(e) => setNewGroupColor(e.target.value)}
              className="h-8 w-12 cursor-pointer p-1"
            />
            <span className="h-5 w-5 rounded-full" style={{ backgroundColor: newGroupColor }} />
          </label>
          <Input
            data-testid="master-group-icon"
            value={newGroupIcon}
            onChange={(e) => setNewGroupIcon(e.target.value)}
            placeholder="e.g. 🏠"
          />
          <Button
            data-testid="master-group-create"
            type="button"
            onClick={() => createGroupMutation.mutate()}
            disabled={createGroupMutation.isPending || !newGroupName.trim()}
          >
            {createGroupMutation.isPending ? 'Creating...' : 'Create Group'}
          </Button>
        </div>
        {createGroupMutation.isError ? (
          <p className="mt-2 text-sm text-rose-400">Failed to create group. Please try again.</p>
        ) : null}

        {editingGroupId ? (
          <div
            data-testid="master-group-editor"
            className="mt-4 rounded-xl border border-slate-700 bg-slate-950/60 p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Edit group</h3>
              <button
                type="button"
                onClick={() => setEditingGroupId(null)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <Input
                data-testid="master-group-edit-name"
                value={editingGroupName}
                onChange={(e) => setEditingGroupName(e.target.value)}
                placeholder="Group name"
              />
              <Input
                data-testid="master-group-edit-color"
                type="color"
                value={editingGroupColor}
                onChange={(e) => setEditingGroupColor(e.target.value)}
              />
              <Input
                data-testid="master-group-edit-icon"
                value={editingGroupIcon}
                onChange={(e) => setEditingGroupIcon(e.target.value)}
                placeholder="e.g. 🏠"
              />
              <Button
                data-testid="master-group-save"
                type="button"
                onClick={() => updateGroupMutation.mutate()}
                disabled={updateGroupMutation.isPending || !editingGroupName.trim()}
              >
                {updateGroupMutation.isPending ? 'Saving...' : 'Save Group'}
              </Button>
              {updateGroupMutation.isError ? (
                <p className="text-sm text-rose-400">Failed to save group. Please try again.</p>
              ) : null}
            </div>

            <div className="mt-4">
              <Label className="text-slate-400">Member categories</Label>
              <p className="mt-1 text-xs text-slate-500">
                Check every category that should belong to this group. Unchecking a category removes
                it from the group (it becomes ungrouped unless reassigned elsewhere).
              </p>
              <div
                data-testid="master-group-member-categories"
                className="mt-2 grid grid-cols-1 max-h-48 gap-1.5 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/40 p-3 sm:grid-cols-2 md:grid-cols-3"
              >
                {categories.map((category) => {
                  const isChecked = editingGroupMemberIds.includes(category.public_id);
                  const belongsElsewhere =
                    !isChecked &&
                    category.category_group_id &&
                    category.category_group_id !== editingGroupId
                      ? groupById.get(category.category_group_id)?.name
                      : null;
                  return (
                    <label
                      key={category.public_id}
                      data-testid={`master-group-member-${category.public_id}`}
                      className="flex items-center gap-2 rounded px-1.5 py-1 text-sm text-slate-300 hover:bg-slate-800/60"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleGroupMember(category.public_id)}
                        className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 accent-cyan-500"
                      />
                      <span className="truncate">{category.name}</span>
                      {belongsElsewhere ? (
                        <span className="ml-auto shrink-0 text-[10px] text-slate-500">
                          in {belongsElsewhere}
                        </span>
                      ) : null}
                    </label>
                  );
                })}
                {categories.length === 0 ? (
                  <p className="text-xs text-slate-500">No categories yet.</p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm text-slate-300 min-w-[600px]">
            <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Color</th>
                <th className="px-4 py-3 text-left font-medium">Icon</th>
                <th className="px-4 py-3 text-left font-medium">Categories</th>
                <th className="px-4 py-3 text-right font-medium">Edit</th>
                <th className="px-4 py-3 text-right font-medium">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {categoryGroups.map((group) => (
                <tr key={group.public_id} data-testid={`master-group-row-${group.public_id}`}>
                  <td className="px-4 py-3">{group.name}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 rounded-full"
                        style={{ backgroundColor: group.color ?? '#64748b' }}
                      />
                      <span className="text-slate-400">{group.color ?? '-'}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3">{group.icon ?? '-'}</td>
                  <td className="px-4 py-3">
                    {categories.filter((c) => c.category_group_id === group.public_id).length}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openGroupEditor(group)}
                      data-testid={`master-group-edit-${group.public_id}`}
                      className="inline-flex items-center rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                      title="Edit group"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-9 px-3 text-rose-300 hover:text-rose-200"
                      onClick={() => {
                        setDeleteGroupError(null);
                        setGroupPendingDelete({ publicId: group.public_id, name: group.name });
                      }}
                      disabled={deleteGroupMutation.isPending}
                      title="Delete group"
                      data-testid={`master-group-delete-${group.public_id}`}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
              {categoryGroups.length === 0 ? (
                <tr>
                  <td className="px-4 py-5 text-slate-400" colSpan={6}>
                    No category groups yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <Dialog
        open={!!categoryPendingDelete}
        onOpenChange={(open) => {
          if (!open) {
            setCategoryPendingDelete(null);
            setDeleteCategoryError(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete category?</DialogTitle>
            <DialogDescription>
              {categoryPendingDelete
                ? `Delete category "${categoryPendingDelete.name}"? This cannot be undone.`
                : 'This action cannot be undone.'}
            </DialogDescription>
          </DialogHeader>
          {deleteCategoryError ? (
            <p className="text-sm text-rose-400" data-testid="master-category-delete-error">
              {deleteCategoryError}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCategoryPendingDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="text-rose-300 hover:text-rose-200"
              onClick={confirmDeleteCategory}
              disabled={deleteCategoryMutation.isPending}
              data-testid="master-category-delete-confirm"
            >
              {deleteCategoryMutation.isPending ? 'Deleting...' : 'Delete category'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!groupPendingDelete}
        onOpenChange={(open) => {
          if (!open) {
            setGroupPendingDelete(null);
            setDeleteGroupError(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete group?</DialogTitle>
            <DialogDescription>
              {groupPendingDelete
                ? `Delete group "${groupPendingDelete.name}"? Its categories will be un-grouped, not deleted.`
                : 'Its categories will be un-grouped, not deleted.'}
            </DialogDescription>
          </DialogHeader>
          {deleteGroupError ? (
            <p className="text-sm text-rose-400" data-testid="master-group-delete-error">
              {deleteGroupError}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setGroupPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="text-rose-300 hover:text-rose-200"
              onClick={confirmDeleteGroup}
              disabled={deleteGroupMutation.isPending}
              data-testid="master-group-delete-confirm"
            >
              {deleteGroupMutation.isPending ? 'Deleting...' : 'Delete group'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isMergeDialogOpen}
        onOpenChange={(open) => {
          setIsMergeDialogOpen(open);
          if (!open) {
            setMergeTargetId('');
            setMergeSourceIds([]);
            setMergeError(null);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Merge categories</DialogTitle>
            <DialogDescription>
              Pick a target category and one or more source categories. All transactions, budgets,
              and recurring rules on the sources move onto the target; overlapping budgets are
              summed; the sources are then deleted. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-2 block">Merge into</Label>
              <DropdownSelect
                testId="master-merge-target"
                value={mergeTargetId}
                onChange={(value) => {
                  setMergeTargetId(value);
                  setMergeSourceIds((prev) => prev.filter((id) => id !== value));
                }}
                options={categoryOptionsForMerge}
                placeholder="Select target category"
                showSearch
              />
            </div>
            <div>
              <Label className="mb-2 block">Sources to merge (and delete)</Label>
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-slate-800 p-3">
                {categories
                  .filter((category) => category.public_id !== mergeTargetId)
                  .map((category) => (
                    <label
                      key={category.public_id}
                      className="flex items-center gap-2 text-sm text-slate-300"
                      data-testid={`master-merge-source-${category.public_id}`}
                    >
                      <input
                        type="checkbox"
                        checked={mergeSourceIds.includes(category.public_id)}
                        onChange={() => toggleMergeSource(category.public_id)}
                      />
                      {category.name}
                    </label>
                  ))}
                {categories.length < 2 ? (
                  <p className="text-sm text-slate-500">Need at least two categories to merge.</p>
                ) : null}
              </div>
            </div>
            {mergeError ? (
              <p className="text-sm text-rose-400" data-testid="master-merge-error">
                {mergeError}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setIsMergeDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-rose-600 hover:bg-rose-500 hover:shadow-rose-500/40 shadow-rose-500/20 text-white"
              onClick={() => mergeCategoriesMutation.mutate()}
              disabled={
                mergeCategoriesMutation.isPending || !mergeTargetId || mergeSourceIds.length === 0
              }
              data-testid="master-merge-confirm"
            >
              {mergeCategoriesMutation.isPending ? 'Merging...' : 'Merge categories'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
