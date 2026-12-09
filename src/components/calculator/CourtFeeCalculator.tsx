'use client';

import { useState, useId } from 'react';
import {
  Calculator,
  Scale,
  Receipt,
  Info,
  CheckCircle2,
  X,
  Copy,
  Check,
} from 'lucide-react';
import { calculateCourtFee, formatNpr, parseClaimAmount } from '@/lib/court-fee';

const PRESET_AMOUNTS = [
  { label: 'Rs. 25,000', value: 25000, desc: 'Minimum slab' },
  { label: 'Rs. 1,00,000', value: 100000, desc: '1 lakh' },
  { label: 'Rs. 5,00,000', value: 500000, desc: '5 lakh' },
  { label: 'Rs. 25,00,000', value: 2500000, desc: '25 lakh' },
  { label: 'Rs. 1,00,00,000', value: 10000000, desc: '1 crore' },
];

/**
 * Renders a slab range such as "Rs. 25,001 to Rs. 50,000" with extra breathing
 * room around the connector, so long ranges stay easy to scan on small screens.
 */
function RangeLabel({ label, className = '' }: { label: string; className?: string }) {
  const [from, to] = label.split(' to ');

  if (!to) {
    return <div className={className}>{label}</div>;
  }

  return (
    <div className={className}>
      {from}{' '}
      <span className="mx-1 font-semibold opacity-90">to</span>{' '}
      {to}
    </div>
  );
}

export default function CourtFeeCalculator() {
  const [inputValue, setInputValue] = useState<string>('500000');
  const [copied, setCopied] = useState<boolean>(false);
  const inputId = useId();

  const parsed = parseClaimAmount(inputValue);
  const calculation = parsed.valid && parsed.value !== null ? calculateCourtFee(parsed.value) : null;
  const hasError = !parsed.valid && inputValue.trim() !== '';

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Keep the controlled input synchronous so typing stays responsive on
    // low-end phones; the slab calculation itself is cheap enough to run inline.
    setInputValue(e.target.value);
  };

  const handlePresetClick = (amount: number) => {
    setInputValue(amount.toString());
  };

  const handleClear = () => {
    setInputValue('');
    document.getElementById(inputId)?.focus();
  };

  const handleCopyFee = async () => {
    if (!calculation || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(`Rs. ${formatNpr(calculation.totalFee)}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 sm:space-y-8">
      {/* Calculator Main Box */}
      <div className="bg-surface rounded-2xl border border-border shadow-lg overflow-hidden">
        {/* Header bar */}
        <div className="bg-navy px-3.5 py-2.5 sm:px-5 sm:py-3.5 text-white flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-b border-border/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.12),inset_0_-2px_0_rgb(0_0_0/0.25)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 sm:p-2 rounded-lg bg-accent/20 text-[#ddba76] border border-[#ddba76]/30 shrink-0 shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_2px_4px_rgb(0_0_0/0.25)]">
              <Calculator className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[clamp(0.9375rem,3.6vw,1.125rem)] font-bold tracking-tight leading-snug [text-shadow:0_1px_0_rgb(0_0_0/0.4),0_2px_6px_rgb(0_0_0/0.3)]">
                Calculate Your Court Fee{' '}
                <span lang="ne" className="block min-[420px]:inline text-[0.82em] font-semibold tracking-normal text-white/80">
                  (तपाईंको कोर्ट फी हिसाब गर्नुहोस्)
                </span>
              </h2>
              <p className="hidden min-[360px]:block text-[11px] sm:text-xs text-white/70 mt-0.5 leading-snug">
                Pursuant to Section 69, National Civil Procedure (Code) Act, 2017
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-white/10 text-white/90">
            <Scale className="w-3.5 h-3.5 text-[#ddba76]" />
            <span>Nepal Civil Law</span>
          </div>
        </div>

        <div className="p-3.5 sm:p-7 space-y-4 sm:space-y-6">
          {/* Claim Amount Input Section */}
          <div>
            <label htmlFor={inputId} className="block text-xs sm:text-sm font-bold text-text-primary mb-1.5 sm:mb-2">
              Claim Amount / बिगो वा दाबी रकम (NPR)
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 sm:pl-4 flex items-center pointer-events-none text-text-muted font-bold text-sm sm:text-base">
                Rs.
              </div>
              <input
                id={inputId}
                type="text"
                inputMode="numeric"
                value={inputValue}
                onChange={handleInputChange}
                onFocus={(e) => e.currentTarget.select()}
                placeholder="उदा. 500000 वा 25,00,000"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="done"
                aria-invalid={hasError}
                aria-describedby={hasError ? 'input-error' : undefined}
                className={`block w-full pl-11 sm:pl-14 pr-11 py-3 sm:py-3.5 text-base sm:text-lg font-bold tabular-nums rounded-xl border bg-background text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:ring-2 transition-all ${
                  hasError
                    ? 'border-red-500 focus:ring-red-500/20'
                    : 'border-border focus:ring-accent/30 focus:border-accent'
                }`}
              />
              {inputValue.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear claim amount"
                  className="absolute inset-y-0 right-0 flex items-center justify-center w-11 text-text-muted hover:text-text-primary touch-manipulation active:scale-95 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Error prompt */}
            {hasError && (
              <p id="input-error" className="mt-2 text-xs font-semibold text-red-500 flex items-center gap-1.5">
                <Info className="w-4 h-4 shrink-0" />
                {parsed.error}
              </p>
            )}

            {/* Presets — one swipeable row on phones, wrapped row on tablet/desktop */}
            <div className="mt-2.5 sm:mt-4 -mx-3.5 sm:mx-0 overflow-x-auto overscroll-x-contain scroll-px-3.5 sm:scroll-px-0 snap-x snap-mandatory px-3.5 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [-webkit-overflow-scrolling:touch]">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-max sm:min-w-0 sm:flex-wrap" role="group" aria-label="Quick preset claim amounts">
                <span className="text-[11px] sm:text-xs font-medium text-text-muted mr-0.5 sm:mr-1 shrink-0">Presets:</span>
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => handlePresetClick(preset.value)}
                    aria-pressed={parsed.valid && parsed.value === preset.value}
                    className={`snap-start shrink-0 min-h-[40px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-[13px] font-bold tabular-nums transition-all border touch-manipulation active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      parsed.valid && parsed.value === preset.value
                        ? 'bg-accent text-white border-accent shadow-sm'
                        : 'bg-surface-alt hover:bg-black/5 dark:hover:bg-white/5 text-text-secondary border-border'
                    }`}
                    title={preset.desc}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results Display */}
          {calculation && (
            <div className="space-y-4 sm:space-y-6 pt-0.5 sm:pt-2">
              {/* Highlight summary card — fee first on phones, middle on desktop */}
              <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 p-3.5 sm:p-6 rounded-2xl bg-gradient-to-br from-surface-alt to-surface border border-border">
                <div className="min-[340px]:col-span-2 lg:col-span-1 lg:order-2 rounded-xl bg-accent/[0.05] ring-1 ring-accent/15 p-3 lg:p-0 lg:bg-transparent lg:ring-0 lg:border-l lg:border-border lg:pl-6 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wide sm:tracking-wider text-accent leading-tight">
                      Total Court Fee (जम्मा कोर्ट फी)
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyFee}
                      aria-label="Copy total court fee"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-accent/10 text-accent hover:bg-accent/20 transition-colors touch-manipulation active:scale-95 shrink-0"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div
                    className="mt-1 text-[clamp(1.375rem,5.5vw,1.875rem)] font-black tabular-nums text-navy dark:text-[#ddba76] break-words"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    रु. {formatNpr(calculation.totalFee)}
                  </div>
                  <div className="mt-0.5 text-[11px] sm:text-xs text-text-muted flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-500 shrink-0" />
                    Statutory progressive rate
                  </div>
                </div>

                <div className="lg:order-1 min-w-0">
                  <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wide sm:tracking-wider text-text-muted leading-tight">
                    Total Claim (बिगो रकम)
                  </div>
                  <div className="mt-0.5 text-[clamp(0.9375rem,4vw,1.5rem)] font-black tabular-nums text-text-primary break-words">
                    रु. {formatNpr(calculation.claimAmount)}
                  </div>
                  <div className="mt-0.5 text-[11px] sm:text-xs text-text-muted">Assessed Valuation</div>
                </div>

                <div className="lg:order-3 min-w-0">
                  <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wide sm:tracking-wider text-text-muted leading-tight">
                    Effective Rate (प्रभावकारी दर)
                  </div>
                  <div className="mt-0.5 text-[clamp(0.9375rem,4vw,1.5rem)] font-black tabular-nums text-text-primary">
                    {calculation.effectiveRatePercent.toFixed(2)}%
                  </div>
                  <div className="mt-0.5 text-[11px] sm:text-xs text-text-muted">Relative to total claim</div>
                </div>
              </div>

              {/* Progressive Slabs Breakdown */}
              <div className="space-y-2.5 sm:space-y-3">
                <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-xs sm:text-sm font-bold text-text-primary flex items-center gap-2 leading-snug">
                    <Receipt className="w-4 h-4 text-accent shrink-0" />
                    Slab-by-Slab Statutory Breakdown (Section 69)
                  </h3>
                  <span className="text-[11px] sm:text-xs text-text-muted">Progressive Calculation</span>
                </div>

                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <caption className="sr-only">Court fee slab breakdown under Section 69</caption>
                    <thead>
                      <tr className="bg-surface-alt border-b border-border text-text-muted font-bold text-xs">
                        <th scope="col" className="py-3 px-4">Slab / दायरा</th>
                        <th scope="col" className="py-3 px-4">Statutory Rate / दर</th>
                        <th scope="col" className="py-3 px-4">Applicable In Slab / दाबी रकम</th>
                        <th scope="col" className="py-3 px-4 text-right">Fee / दस्तुर (रु.)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {calculation.breakdown.map((row) => (
                        <tr
                          key={row.slabId}
                          className={`transition-colors ${
                            row.isApplicable
                              ? 'bg-accent/5 font-semibold text-text-primary'
                              : 'text-text-muted opacity-60'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <RangeLabel label={row.rangeLabel} className="font-bold" />
                            <div lang="ne" className="text-xs opacity-75">{row.rangeLabelNepali}</div>
                          </td>
                          <td className="py-3 px-4 tabular-nums font-medium">{row.rateLabel}</td>
                          <td className="py-3 px-4 tabular-nums">
                            {row.amountInSlab > 0 ? `रु. ${formatNpr(row.amountInSlab)}` : '—'}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-bold">
                            {row.feeInSlab > 0 ? `रु. ${formatNpr(row.feeInSlab)}` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-surface-alt font-black text-text-primary border-t-2 border-border">
                        <td colSpan={3} className="py-3.5 px-4 text-right">
                          Total Statutory Court Fee (कुल अदालती दस्तुर):
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-base text-navy dark:text-[#ddba76]">
                          रु. {formatNpr(calculation.totalFee)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Mobile slab cards — no horizontal scrolling needed on any phone */}
                <div className="md:hidden rounded-xl border border-border overflow-hidden divide-y divide-border">
                  {calculation.breakdown.map((row) => (
                    <div
                      key={row.slabId}
                      className={`p-3 transition-colors ${
                        row.isApplicable ? 'bg-accent/5' : 'text-text-muted opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <RangeLabel label={row.rangeLabel} className="text-[13px] font-bold leading-snug" />
                          <div lang="ne" className="mt-0.5 text-[11px] leading-snug opacity-75">{row.rangeLabelNepali}</div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-[13px] font-bold tabular-nums">
                            {row.feeInSlab > 0 ? `रु. ${formatNpr(row.feeInSlab)}` : '—'}
                          </div>
                          <div className="mt-0.5 text-[11px] tabular-nums opacity-75">{row.rateLabel}</div>
                        </div>
                      </div>
                      <div className="mt-1 text-[11px] tabular-nums opacity-75">
                        {row.amountInSlab > 0 ? `Amount in slab: रु. ${formatNpr(row.amountInSlab)}` : 'Not applicable'}
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-2.5 bg-surface-alt p-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-text-primary">Total Statutory Court Fee</div>
                      <div lang="ne" className="text-[11px] text-text-muted">कुल अदालती दस्तुर</div>
                    </div>
                    <div className="shrink-0 text-base min-[360px]:text-lg font-black tabular-nums text-navy dark:text-[#ddba76]">
                      रु. {formatNpr(calculation.totalFee)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
