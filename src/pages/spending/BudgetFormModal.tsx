import React from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { Trash2 } from 'lucide-react';
import { DropdownSelect } from '../../components/DropdownSelect';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { FormattedNumberInput } from '../../components/ui/formatted-number-input';
import { Label } from '../../components/ui/label';
import type { Budget } from '../../types/spending';
import type { BudgetFormValues } from './spendingSchemas';

interface SelectOption {
  value: string;
  label: string;
}

interface BudgetFormModalProps {
  open: boolean;
  editingBudget: Budget | null;
  form: UseFormReturn<BudgetFormValues>;
  categoryOptions: SelectOption[];
  categoryGroupOptions: SelectOption[];
  monthFilterOptions: SelectOption[];
  displayCurrency: string;
  isSavePending: boolean;
  isDeletePending: boolean;
  onClose: () => void;
  onSubmit: (values: BudgetFormValues) => void;
  onDelete: (budgetId: string) => void;
}

export const BudgetFormModal: React.FC<BudgetFormModalProps> = ({
  open,
  editingBudget,
  form,
  categoryOptions,
  categoryGroupOptions,
  monthFilterOptions,
  displayCurrency,
  isSavePending,
  isDeletePending,
  onClose,
  onSubmit,
  onDelete,
}) => {
  const scope = form.watch('scope');

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editingBudget ? 'Edit Budget' : 'New Budget'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4 pt-2" onSubmit={form.handleSubmit(onSubmit)}>
          <div>
            <Label className="text-slate-300 text-xs mb-1 block">Budget Scope</Label>
            <Controller
              control={form.control}
              name="scope"
              render={({ field }) => (
                <DropdownSelect
                  options={[
                    { value: 'category', label: 'Single Category' },
                    { value: 'group', label: 'Category Group' },
                    { value: 'overall', label: 'Overall monthly limit' },
                  ]}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={!!editingBudget}
                  placeholder="Select scope"
                />
              )}
            />
          </div>

          {scope === 'category' ? (
            <div>
              <Label className="text-slate-300 text-xs mb-1 block">Category *</Label>
              <Controller
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <DropdownSelect
                    testId="spending-budget-category"
                    options={categoryOptions}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    placeholder="Select category"
                    disabled={!!editingBudget}
                  />
                )}
              />
              {form.formState.errors.categoryId && (
                <p className="mt-1 text-xs text-red-400">
                  {form.formState.errors.categoryId.message}
                </p>
              )}
            </div>
          ) : scope === 'group' ? (
            <div>
              <Label className="text-slate-300 text-xs mb-1 block">Category Group *</Label>
              <Controller
                control={form.control}
                name="groupId"
                render={({ field }) => (
                  <DropdownSelect
                    options={categoryGroupOptions}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    placeholder="Select category group"
                    disabled={!!editingBudget}
                  />
                )}
              />
              {form.formState.errors.groupId && (
                <p className="mt-1 text-xs text-red-400">{form.formState.errors.groupId.message}</p>
              )}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300 text-xs mb-1 block">Start Month *</Label>
              <Controller
                control={form.control}
                name="startMonth"
                render={({ field }) => (
                  <DropdownSelect
                    options={monthFilterOptions}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={!!editingBudget}
                    placeholder="Select start month"
                  />
                )}
              />
            </div>

            <div>
              <Label className="text-slate-300 text-xs mb-1 block">End Month</Label>
              <Controller
                control={form.control}
                name="endMonth"
                render={({ field }) => (
                  <DropdownSelect
                    options={[{ value: '', label: 'Ongoing (no end)' }, ...monthFilterOptions]}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    placeholder="Ongoing"
                  />
                )}
              />
            </div>
          </div>

          <div>
            <Label className="text-slate-300 text-xs mb-1 block">
              Budget Amount ({displayCurrency}) *
            </Label>
            <Controller
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormattedNumberInput
                  min="0.01"
                  step="0.01"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="0.00"
                  data-testid="spending-budget-amount"
                  className="bg-slate-800 border-slate-700 text-white"
                />
              )}
            />
            {form.formState.errors.amount && (
              <p className="mt-1 text-xs text-red-400">{form.formState.errors.amount.message}</p>
            )}
          </div>

          <div className="flex gap-3 pt-3">
            {editingBudget && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => onDelete(editingBudget.public_id)}
                disabled={isDeletePending}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white"
              disabled={isSavePending}
              data-testid="spending-budget-save"
            >
              {isSavePending ? 'Saving...' : editingBudget ? 'Update Budget' : 'Create Budget'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
