import React from 'react';
import { Info } from 'lucide-react';
import { DropdownSelect } from '../../components/DropdownSelect';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { FormattedNumberInput } from '../../components/ui/formatted-number-input';
import type { Holding, InstrumentType } from '../../types/investing';
import { instrumentTypeOptions } from './format';
import { IdentifierFields, type IdentifierFieldsValue } from './IdentifierFields';
import { extractApiErrorDetail } from './holdingsUtils';

export interface EditHoldingFormState {
  symbol: string;
  quantity: string;
  avg_cost: string;
  currency: string;
  instrument_type: InstrumentType;
}

interface EditHoldingModalProps {
  open: boolean;
  selectedHolding: Holding | null;
  form: EditHoldingFormState;
  onFormChange: React.Dispatch<React.SetStateAction<EditHoldingFormState>>;
  editIdentity: IdentifierFieldsValue;
  onEditIdentityChange: (value: IdentifierFieldsValue) => void;
  editingHoldingInstrumentId: string | null;
  currencyDropdownOptions: Array<{ value: string; label: string }>;
  holdingSaveSucceeded: boolean;
  identitySaveError: string | null;
  isUpdateError: boolean;
  updateError: unknown;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const EditHoldingModal: React.FC<EditHoldingModalProps> = ({
  open,
  selectedHolding,
  form,
  onFormChange,
  editIdentity,
  onEditIdentityChange,
  editingHoldingInstrumentId,
  currencyDropdownOptions,
  holdingSaveSucceeded,
  identitySaveError,
  isUpdateError,
  updateError,
  isPending,
  onClose,
  onSubmit,
}) => (
  <Dialog open={open && !!selectedHolding} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
      {open && selectedHolding && (
        <>
          <DialogHeader className="mb-4 border-b border-slate-800 pb-4">
            <DialogTitle>Edit Holding</DialogTitle>
          </DialogHeader>

          <form
            data-testid="investing-edit-holding-form"
            onSubmit={onSubmit}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  <label className="text-xs font-semibold text-slate-300">Symbol</label>
                  <span className="group relative inline-flex">
                    <button
                      type="button"
                      aria-label="Symbol input help"
                      className="rounded-full text-slate-500 transition-colors hover:text-cyan-300 focus:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-72 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-normal leading-relaxed text-slate-300 shadow-xl group-hover:block group-focus-within:block"
                    >
                      Stocks/ETFs: use the exchange ticker, such as DRREDDY or PHARMABEES. Indian
                      mutual funds: use the numeric AMFI scheme code, such as 122639—not the fund
                      name or ISIN.
                    </span>
                  </span>
                </div>
                <input
                  data-testid="investing-edit-holding-symbol"
                  className="w-full h-10 rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  value={form.symbol}
                  onChange={(event) =>
                    onFormChange((state) => ({ ...state, symbol: event.target.value }))
                  }
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-300">Asset Type</label>
                <DropdownSelect
                  testId="investing-edit-holding-instrument-type"
                  value={form.instrument_type}
                  options={instrumentTypeOptions}
                  onChange={(value) =>
                    onFormChange((s) => ({
                      ...s,
                      instrument_type: value as InstrumentType,
                    }))
                  }
                  placeholder="Asset type"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-300">Account</label>
                <input
                  data-testid="investing-edit-holding-account"
                  className="w-full h-10 rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-slate-300 focus:outline-none"
                  value={selectedHolding.account_name}
                  readOnly
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-300">Currency</label>
                <DropdownSelect
                  testId="investing-edit-holding-currency"
                  value={form.currency}
                  options={currencyDropdownOptions}
                  onChange={(value) => onFormChange((s) => ({ ...s, currency: value }))}
                  placeholder="Currency"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-300">Quantity</label>
                <FormattedNumberInput
                  data-testid="investing-edit-holding-quantity"
                  className="w-full h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
                  maximumFractionDigits={8}
                  step="0.00000001"
                  value={form.quantity}
                  onChange={(e) => onFormChange((s) => ({ ...s, quantity: e.target.value }))}
                  disabled={selectedHolding.source_type === 'order'}
                  required={selectedHolding.source_type !== 'order'}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-300">Avg Cost</label>
                <FormattedNumberInput
                  data-testid="investing-edit-holding-avg-cost"
                  className="w-full h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
                  step="0.01"
                  value={form.avg_cost}
                  onChange={(e) => onFormChange((s) => ({ ...s, avg_cost: e.target.value }))}
                  disabled={selectedHolding.source_type === 'order'}
                  required={selectedHolding.source_type !== 'order'}
                />
              </div>
            </div>
            {selectedHolding.source_type === 'order' && (
              <p className="text-xs text-slate-500">
                Quantity and average cost are computed from orders — edit the order history to change
                these.
              </p>
            )}

            {editingHoldingInstrumentId ? (
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <label className="text-xs font-semibold text-slate-300">Security Identity</label>
                <IdentifierFields
                  idPrefix="investing-edit-holding"
                  value={editIdentity}
                  onChange={onEditIdentityChange}
                  instrumentType={form.instrument_type}
                />
              </div>
            ) : null}

            {isUpdateError && (
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {extractApiErrorDetail(updateError, 'Failed to update holding')}
              </p>
            )}

            {holdingSaveSucceeded && identitySaveError && (
              <p
                data-testid="investing-edit-holding-identity-error"
                className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300"
              >
                Holding saved, but the identifier fields failed to save: {identitySaveError}.
                Retrying only saves the identifier fields.
              </p>
            )}

            <div className="flex gap-3 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="h-10 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-100 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                data-testid="investing-edit-holding-submit"
                disabled={isPending}
                type="submit"
                className="h-10 flex-1 rounded-lg bg-cyan-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPending
                  ? 'Saving...'
                  : holdingSaveSucceeded
                    ? 'Retry Identity Save'
                    : 'Save Holding'}
              </button>
            </div>
          </form>
        </>
      )}
    </DialogContent>
  </Dialog>
);
