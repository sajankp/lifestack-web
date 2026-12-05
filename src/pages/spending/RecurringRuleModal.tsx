import React from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { AlertCircle } from 'lucide-react';
import { DatePicker } from '../../components/DatePicker';
import { DropdownSelect } from '../../components/DropdownSelect';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { FormattedNumberInput } from '../../components/ui/formatted-number-input';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import type { RecurringTransaction } from '../../types/spending';
import { describeRecurrenceHelp } from '../../utils/recurrenceHelp';
import type { RecurringFormValues } from './spendingSchemas';

interface SelectOption {
  value: string;
  label: string;
}

interface RecurringRuleModalProps {
  open: boolean;
  editingRecurring: RecurringTransaction | null;
  form: UseFormReturn<RecurringFormValues>;
  categoryOptions: SelectOption[];
  accountOptions: SelectOption[];
  isPending: boolean;
  onClose: () => void;
  onSubmit: (values: RecurringFormValues) => void;
}

export const RecurringRuleModal: React.FC<RecurringRuleModalProps> = ({
  open,
  editingRecurring,
  form,
  categoryOptions,
  accountOptions,
  isPending,
  onClose,
  onSubmit,
}) => {
  const frequency = form.watch('frequency');
  const monthlyMode = form.watch('monthly_mode');
  const interval = form.watch('interval');
  const anchorDate = form.watch('anchor_date');
  const byOrdinal = form.watch('by_ordinal');
  const byWeekday = form.watch('by_weekday');
  const isNthWeekdayMode = frequency === 'monthly' && monthlyMode === 'nth_weekday';

  const scheduleHelp = describeRecurrenceHelp({
    frequency,
    interval: Number.parseInt(interval, 10) || 1,
    anchorDate,
    monthlyMode,
    byOrdinal: byOrdinal !== undefined && byOrdinal !== '' ? Number(byOrdinal) : null,
    byWeekday: byWeekday !== undefined && byWeekday !== '' ? Number(byWeekday) : null,
  });

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingRecurring ? 'Edit Recurring Rule' : 'New Recurring Rule'}
          </DialogTitle>
        </DialogHeader>
        <form className="space-y-4 pt-2" onSubmit={form.handleSubmit(onSubmit)}>
          <div>
            <Label className="text-slate-300 text-xs mb-1 block">Category *</Label>
            <Controller
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <DropdownSelect
                  testId="spending-recurring-category"
                  options={categoryOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Select category"
                />
              )}
            />
            {form.formState.errors.categoryId && (
              <p className="mt-1 text-xs text-red-400">
                {form.formState.errors.categoryId.message}
              </p>
            )}
          </div>

          <div>
            <Label className="text-slate-300 text-xs mb-1 block">Account (Optional)</Label>
            <Controller
              control={form.control}
              name="accountId"
              render={({ field }) => (
                <DropdownSelect
                  testId="spending-recurring-account"
                  options={accountOptions}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  placeholder="Select account"
                  clearLabel="No specific account"
                />
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300 text-xs mb-1 block">Amount *</Label>
              <Controller
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormattedNumberInput
                    min="0.01"
                    step="0.01"
                    data-testid="spending-recurring-amount"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="0.00"
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                )}
              />
              {form.formState.errors.amount && (
                <p className="mt-1 text-xs text-red-400">{form.formState.errors.amount.message}</p>
              )}
            </div>

            <div>
              <Label className="text-slate-300 text-xs mb-1 block">Type</Label>
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <DropdownSelect
                    options={[
                      { value: 'expense', label: 'Expense' },
                      { value: 'income', label: 'Income' },
                    ]}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select type"
                  />
                )}
              />
            </div>
          </div>

          <div>
            <Label className="text-slate-300 text-xs mb-1 block">Description</Label>
            <Input
              {...form.register('description')}
              data-testid="spending-recurring-description"
              placeholder="e.g. Netflix Subscription, Gym Membership"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300 text-xs mb-1 block">Frequency</Label>
              <Controller
                control={form.control}
                name="frequency"
                render={({ field }) => (
                  <DropdownSelect
                    testId="spending-recurring-frequency"
                    options={[
                      { value: 'daily', label: 'Daily' },
                      { value: 'weekly', label: 'Weekly' },
                      { value: 'monthly', label: 'Monthly' },
                      { value: 'yearly', label: 'Yearly' },
                    ]}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select frequency"
                  />
                )}
              />
            </div>

            <div>
              <Label className="text-slate-300 text-xs mb-1 block">
                Every N{' '}
                {frequency === 'monthly'
                  ? 'months'
                  : frequency === 'weekly'
                    ? 'weeks'
                    : frequency === 'yearly'
                      ? 'years'
                      : 'days'}
              </Label>
              <Input
                type="number"
                min="1"
                {...form.register('interval')}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
          </div>

          {frequency === 'monthly' && (
            <div className="space-y-3">
              <div>
                <Label className="text-slate-300 text-xs mb-1 block">Monthly mode</Label>
                <Controller
                  control={form.control}
                  name="monthly_mode"
                  render={({ field }) => (
                    <DropdownSelect
                      testId="spending-recurring-monthly-mode"
                      value={field.value ?? 'day_of_month'}
                      onChange={field.onChange}
                      options={[
                        { value: 'day_of_month', label: 'On day N (from Start Date)' },
                        { value: 'last_day', label: 'On the last day of month' },
                        { value: 'nth_weekday', label: 'On the Nth weekday' },
                      ]}
                      placeholder="Select monthly mode"
                    />
                  )}
                />
              </div>
              {isNthWeekdayMode && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-slate-300 text-xs mb-1 block">Occurrence</Label>
                    <Controller
                      control={form.control}
                      name="by_ordinal"
                      render={({ field }) => (
                        <DropdownSelect
                          testId="spending-recurring-ordinal"
                          value={field.value ?? '1'}
                          onChange={field.onChange}
                          options={[
                            { value: '1', label: 'First' },
                            { value: '2', label: 'Second' },
                            { value: '3', label: 'Third' },
                            { value: '4', label: 'Fourth' },
                            { value: '-1', label: 'Last' },
                          ]}
                          placeholder="Occurrence"
                        />
                      )}
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300 text-xs mb-1 block">Weekday</Label>
                    <Controller
                      control={form.control}
                      name="by_weekday"
                      render={({ field }) => (
                        <DropdownSelect
                          testId="spending-recurring-weekday"
                          value={field.value ?? '0'}
                          onChange={field.onChange}
                          options={[
                            { value: '0', label: 'Monday' },
                            { value: '1', label: 'Tuesday' },
                            { value: '2', label: 'Wednesday' },
                            { value: '3', label: 'Thursday' },
                            { value: '4', label: 'Friday' },
                            { value: '5', label: 'Saturday' },
                            { value: '6', label: 'Sunday' },
                          ]}
                          placeholder="Weekday"
                        />
                      )}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div
            data-testid="spending-recurring-schedule-help"
            className="flex gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 text-xs leading-relaxed text-slate-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <p>{scheduleHelp}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300 text-xs mb-1 block">
                {editingRecurring ? 'Start Date (fixed) *' : 'Start Date *'}
              </Label>
              <Controller
                control={form.control}
                name="anchor_date"
                render={({ field }) => (
                  <DatePicker
                    testId="spending-recurring-anchor-date"
                    value={field.value}
                    onChange={field.onChange}
                    required
                    disabled={!!editingRecurring}
                  />
                )}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                {frequency === 'monthly' && monthlyMode === 'last_day'
                  ? 'Sets when the rule can begin; due date is always the month’s final calendar day.'
                  : frequency === 'monthly' && monthlyMode === 'nth_weekday'
                    ? 'Sets the earliest allowed date; Occurrence and Weekday choose the monthly pattern.'
                    : 'Sets the day of month for “On day N” schedules.'}
              </p>
            </div>
            <div>
              <Label className="text-slate-300 text-xs mb-1 block">End Date (Optional)</Label>
              <Controller
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <DatePicker value={field.value || ''} onChange={field.onChange} />
                )}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-3">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white"
              disabled={isPending}
              data-testid={
                editingRecurring ? 'spending-recurring-update' : 'spending-recurring-create'
              }
            >
              {isPending ? 'Saving...' : editingRecurring ? 'Update Rule' : 'Create Rule'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
