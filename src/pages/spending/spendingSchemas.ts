import { z } from 'zod';

export const budgetFormSchema = z
  .object({
    scope: z.enum(['category', 'group', 'overall']),
    categoryId: z.string().optional(),
    groupId: z.string().optional(),
    startMonth: z.string().regex(/^\d{4}-\d{2}$/, 'Select a valid start month'),
    endMonth: z
      .string()
      .regex(/^\d{4}-\d{2}$/)
      .optional()
      .or(z.literal('')),
    amount: z
      .string()
      .min(1, 'Enter a budget amount')
      .refine((value) => {
        const num = Number(value);
        return !Number.isNaN(num) && Number.isFinite(num) && num > 0;
      }, 'Budget must be a valid positive number'),
  })
  .refine((values) => (values.scope === 'category' ? !!values.categoryId : true), {
    message: 'Select a category',
    path: ['categoryId'],
  })
  .refine((values) => (values.scope === 'group' ? !!values.groupId : true), {
    message: 'Select a category group',
    path: ['groupId'],
  })
  .refine((values) => !values.endMonth || values.endMonth >= values.startMonth, {
    message: 'End month must be on or after the start month',
    path: ['endMonth'],
  });

export type BudgetFormValues = z.infer<typeof budgetFormSchema>;

export const recurringFormSchema = z
  .object({
    categoryId: z.string().min(1, 'Select a category'),
    accountId: z.string().optional(),
    amount: z
      .string()
      .min(1, 'Enter an amount')
      .refine((v) => {
        const num = Number(v);
        return !Number.isNaN(num) && Number.isFinite(num) && num > 0;
      }, 'Amount must be a valid positive number'),
    type: z.enum(['income', 'expense']),
    description: z.string().max(500).optional(),
    frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
    interval: z.string().refine((v) => {
      const num = Number(v);
      return Number.isInteger(num) && Number.isFinite(num) && num >= 1;
    }, 'Interval must be a positive integer'),
    anchor_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a start date'),
    end_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal('')),
    monthly_mode: z.enum(['day_of_month', 'last_day', 'nth_weekday']),
    by_weekday: z.string().optional(),
    by_ordinal: z.string().optional(),
  })
  .refine(
    (data) => {
      if (!data.end_date) return true;
      return new Date(data.end_date) >= new Date(data.anchor_date);
    },
    {
      message: 'End date must be after or equal to start date',
      path: ['end_date'],
    },
  );

export type RecurringFormValues = z.infer<typeof recurringFormSchema>;

export const buildMonthlyRecurrenceFields = (values: RecurringFormValues) => {
  const isNthWeekday = values.frequency === 'monthly' && values.monthly_mode === 'nth_weekday';
  const monthlyMode = values.frequency === 'monthly' ? values.monthly_mode : 'day_of_month';
  const byWeekday =
    isNthWeekday && values.by_weekday !== undefined && values.by_weekday !== ''
      ? Number(values.by_weekday)
      : null;
  const byOrdinal =
    isNthWeekday && values.by_ordinal !== undefined && values.by_ordinal !== ''
      ? Number(values.by_ordinal)
      : null;
  return { monthlyMode, byWeekday, byOrdinal };
};
