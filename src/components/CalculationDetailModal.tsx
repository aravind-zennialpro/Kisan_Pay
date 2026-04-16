import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Download, Info, Leaf, Calendar, Weight, IndianRupee } from 'lucide-react';
import { CalculationRecord } from '../types';
import { formatCurrency, formatWeight } from '../lib/utils';
import { generateCalculationPDF } from '../lib/pdf';
import { format } from 'date-fns';

interface CalculationDetailModalProps {
  record: CalculationRecord | null;
  onClose: () => void;
}

export default function CalculationDetailModal({ record, onClose }: CalculationDetailModalProps) {
  if (!record) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden"
        >
          <div className="relative p-6 border-b border-border bg-slate-50/50">
            <button 
              onClick={onClose}
              className="absolute right-4 top-4 p-2 hover:bg-slate-200 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-muted" />
            </button>
            
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-border shadow-sm">
                <Leaf className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-foreground">{record.cropName}</h3>
                <p className="text-xs text-muted font-bold uppercase tracking-widest">
                  {format(new Date(record.createdAt), 'MMMM dd, yyyy • HH:mm')}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10">
                <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">Final Payable</p>
                <p className="text-xl font-black text-primary-dark">{formatCurrency(record.finalPayable)}</p>
              </div>
              <div className="p-4 bg-secondary/5 rounded-2xl border border-secondary/10">
                <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-1">Total Weight</p>
                <p className="text-xl font-black text-secondary-dark">{formatWeight(record.totalWeight)}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-bold text-muted uppercase tracking-widest flex items-center gap-2">
                <Info className="w-4 h-4" />
                Breakdown
              </h4>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-sm text-muted">Rate (per 100kg)</span>
                  <span className="text-sm font-bold">{formatCurrency(record.rate)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-sm text-muted">Total Bags (70kg)</span>
                  <span className="text-sm font-bold">{record.bags} Bags</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-sm text-muted">Gross Amount</span>
                  <span className="text-sm font-bold">{formatCurrency(record.totalAmount)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-sm text-muted">Deduction Applied</span>
                  <span className="text-sm font-bold text-primary">-{record.deductionApplied} kg</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-sm text-muted">Final Weight</span>
                  <span className="text-sm font-bold">{formatWeight(record.finalWeight)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                  <span className="text-sm text-muted">Labour Charges</span>
                  <span className="text-sm font-bold text-destructive">-{formatCurrency(record.labourCharges)}</span>
                </div>
                {record.tractorCharges > 0 && (
                  <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-sm text-muted">Tractor Charges</span>
                    <span className="text-sm font-bold text-destructive">-{formatCurrency(record.tractorCharges)}</span>
                  </div>
                )}
                {record.cashCut > 0 && (
                  <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-sm text-muted">Cash Cutting Fee</span>
                    <span className="text-sm font-bold text-destructive">-{formatCurrency(record.cashCut)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 bg-slate-50/50 border-t border-border">
            <button 
              onClick={() => generateCalculationPDF(record)}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" />
              Download PDF Receipt
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
