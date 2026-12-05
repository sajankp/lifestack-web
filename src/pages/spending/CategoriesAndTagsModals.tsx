import React from 'react';
import { Tag, Trash2 } from 'lucide-react';
import { DropdownSelect } from '../../components/DropdownSelect';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import type { Category, SpendingTag } from '../../types/spending';

interface CategoriesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  categoryGroupOptions: Array<{ value: string; label: string }>;
  newCatName: string;
  onNewCatNameChange: (value: string) => void;
  newCatColor: string;
  onNewCatColorChange: (value: string) => void;
  newCatGroupId: string;
  onNewCatGroupIdChange: (value: string) => void;
  isCreatePending: boolean;
  onCreateCategory: () => void;
  getGroupName: (groupId: string | null) => string;
}

export const CategoriesModal: React.FC<CategoriesModalProps> = ({
  open,
  onOpenChange,
  categories,
  categoryGroupOptions,
  newCatName,
  onNewCatNameChange,
  newCatColor,
  onNewCatColorChange,
  newCatGroupId,
  onNewCatGroupIdChange,
  isCreatePending,
  onCreateCategory,
  getGroupName,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>Manage Categories</DialogTitle>
      </DialogHeader>
      <div className="space-y-4 pt-2">
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3">
          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Create Category
          </h4>
          <Input
            placeholder="Category name"
            data-testid="spending-category-name"
            value={newCatName}
            onChange={(e) => onNewCatNameChange(e.target.value)}
            className="bg-slate-800 border-slate-700 text-white text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-slate-400 text-xs mb-1 block">Color</Label>
              <input
                type="color"
                data-testid="spending-category-color"
                value={newCatColor}
                onChange={(e) => onNewCatColorChange(e.target.value)}
                className="h-9 w-full rounded border border-slate-700 bg-slate-800 cursor-pointer"
              />
            </div>
            <div>
              <Label className="text-slate-400 text-xs mb-1 block">Group (optional)</Label>
              <DropdownSelect
                options={categoryGroupOptions}
                value={newCatGroupId}
                onChange={onNewCatGroupIdChange}
                placeholder="No group"
                clearLabel="No group"
              />
            </div>
          </div>
          <Button
            size="sm"
            onClick={onCreateCategory}
            data-testid="spending-category-create"
            disabled={!newCatName.trim() || isCreatePending}
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white"
          >
            Add Category
          </Button>
        </div>

        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Existing Categories ({categories.length})
          </h4>
          {categories.map((cat) => (
            <div
              key={cat.public_id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm text-slate-200"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color ?? '#22c55e' }}
                />
                <span>{cat.name}</span>
              </div>
              {cat.category_group_id && (
                <span className="text-xs text-slate-500">{getGroupName(cat.category_group_id)}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </DialogContent>
  </Dialog>
);

interface TagsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tags: SpendingTag[];
  newTagName: string;
  onNewTagNameChange: (value: string) => void;
  newTagColor: string;
  onNewTagColorChange: (value: string) => void;
  isCreatePending: boolean;
  onCreateTag: () => void;
  onDeleteTag: (tagId: string) => void;
}

export const TagsModal: React.FC<TagsModalProps> = ({
  open,
  onOpenChange,
  tags,
  newTagName,
  onNewTagNameChange,
  newTagColor,
  onNewTagColorChange,
  isCreatePending,
  onCreateTag,
  onDeleteTag,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>Manage Tags</DialogTitle>
      </DialogHeader>
      <div className="space-y-4 pt-2">
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3">
          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Create Tag
          </h4>
          <Input
            placeholder="Tag name"
            value={newTagName}
            onChange={(e) => onNewTagNameChange(e.target.value)}
            className="bg-slate-800 border-slate-700 text-white text-sm"
          />
          <div>
            <Label className="text-slate-400 text-xs mb-1 block">Color</Label>
            <input
              type="color"
              value={newTagColor}
              onChange={(e) => onNewTagColorChange(e.target.value)}
              className="h-9 w-full rounded border border-slate-700 bg-slate-800 cursor-pointer"
            />
          </div>
          <Button
            size="sm"
            onClick={onCreateTag}
            disabled={!newTagName.trim() || isCreatePending}
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white"
          >
            Add Tag
          </Button>
        </div>

        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Existing Tags ({tags.length})
          </h4>
          {tags.map((tag) => (
            <div
              key={tag.public_id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm text-slate-200"
            >
              <div className="flex items-center gap-2">
                <Tag className="h-3.5 w-3.5 text-cyan-400" />
                <span>{tag.name}</span>
              </div>
              <button
                onClick={() => onDeleteTag(tag.public_id)}
                className="text-slate-500 hover:text-red-400 transition-colors p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </DialogContent>
  </Dialog>
);
