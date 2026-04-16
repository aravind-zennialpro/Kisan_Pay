import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Camera, Upload, Calculator as CalcIcon, Trash2, CheckCircle2, Share2, Download, Info, Leaf } from 'lucide-react';
import { performOCR } from '../services/ocrService';
import { addDoc, collection, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { CalculationRecord, DealerRules } from '../types';
import { cn, formatCurrency, formatWeight } from '../lib/utils';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { generateCalculationPDF } from '../lib/pdf';

interface CalculatorProps {
  userUid: string;
  isDealer?: boolean;
}

export default function Calculator({ userUid, isDealer }: CalculatorProps) {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState<{ weight?: number; crop?: string } | null>(null);
  const [rules, setRules] = useState<DealerRules | null>(null);
  
  const [cropName, setCropName] = useState('');
  const [totalWeight, setTotalWeight] = useState('');
  const [rate, setRate] = useState('');
  const [tractorCharges, setTractorCharges] = useState('0');
  const [cashCutEnabled, setCashCutEnabled] = useState(false);
  
  const [result, setResult] = useState<CalculationRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchRules = async () => {
      try {
        const rulesDoc = await getDoc(doc(db, 'dealerRules', userUid));
        if (rulesDoc.exists()) {
          setRules(rulesDoc.data() as DealerRules);
        }
      } catch (err) {
        console.error("Error fetching rules:", err);
      }
    };
    if (isDealer) fetchRules();

    // Check for offline records to sync
    syncOfflineRecords();
  }, [userUid, isDealer]);

  const syncOfflineRecords = async () => {
    const offlineData = localStorage.getItem('pending_calculations');
    if (offlineData && navigator.onLine) {
      const pending: CalculationRecord[] = JSON.parse(offlineData);
      if (pending.length === 0) return;

      toast.info(`Syncing ${pending.length} offline records...`);
      const remaining: CalculationRecord[] = [];

      for (const record of pending) {
        try {
          await addDoc(collection(db, 'calculations'), record);
          await fetch('/api/calculations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(record)
          });
        } catch (err) {
          remaining.push(record);
        }
      }

      if (remaining.length === 0) {
        localStorage.removeItem('pending_calculations');
        toast.success("All offline records synced!");
      } else {
        localStorage.setItem('pending_calculations', JSON.stringify(remaining));
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        processOCR(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processOCR = async (base64: string) => {
    setLoading(true);
    try {
      const data = await performOCR(base64);
      if (data.totalWeight) setTotalWeight(data.totalWeight.toString());
      if (data.cropName) setCropName(data.cropName);
      setOcrResult({ weight: data.totalWeight, crop: data.cropName });
      toast.success("Receipt scanned successfully!");
    } catch (err: any) {
      console.error("OCR failed", err);
      toast.error("Failed to scan receipt: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const validateInputs = () => {
    const w = parseFloat(totalWeight);
    const r = parseFloat(rate);
    const t = parseFloat(tractorCharges);

    if (!totalWeight || isNaN(w) || w <= 0) {
      toast.error("Please enter a valid positive weight");
      return false;
    }
    if (!rate || isNaN(r) || r <= 0) {
      toast.error("Please enter a valid positive rate");
      return false;
    }
    if (isNaN(t) || t < 0) {
      toast.error("Tractor charges cannot be negative");
      return false;
    }
    return true;
  };

  const calculate = async () => {
    if (!validateInputs()) return;
    
    setLoading(true);
    try {
      const activeRules = rules || {
        dealerUid: 'default',
        labourRatePerBag: 10,
        deductions: { low: 25, mid: 37.5, high: 40 },
        updatedAt: new Date().toISOString()
      };

      const weight = parseFloat(totalWeight);
      const cropRate = parseFloat(rate);
      const tractor = parseFloat(tractorCharges) || 0;
      
      const bags = weight / 70;
      let deduction = 0;
      if (bags < 50) deduction = activeRules.deductions.low;
      else if (bags <= 100) deduction = activeRules.deductions.mid;
      else deduction = activeRules.deductions.high;
      
      const finalWeight = weight - deduction;
      const quintals = finalWeight / 100;
      const totalAmount = quintals * cropRate;
      
      const cashCut = cashCutEnabled ? (totalAmount / 100000) * 1000 : 0;
      const labourCharges = bags * activeRules.labourRatePerBag;
      
      const finalPayable = totalAmount - (cashCut + labourCharges + tractor);
      
      const record: CalculationRecord = {
        uid: userUid,
        dealerUid: isDealer ? userUid : undefined,
        cropName: cropName || 'Crop',
        totalWeight: weight,
        rate: cropRate,
        bags: Math.round(bags * 100) / 100,
        deductionApplied: deduction,
        finalWeight,
        totalAmount,
        cashCut,
        labourCharges,
        tractorCharges: tractor,
        finalPayable,
        createdAt: new Date().toISOString()
      };
      
      if (navigator.onLine) {
        // Save to Firestore
        try {
          await addDoc(collection(db, 'calculations'), record);
        } catch (fsErr) {
          console.error("Firestore save failed", fsErr);
        }

        // Save to MongoDB
        try {
          await fetch('/api/calculations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(record)
          });
        } catch (mgErr) {
          console.error("MongoDB save failed", mgErr);
        }
      } else {
        // Save offline
        const offlineData = localStorage.getItem('pending_calculations');
        const pending = offlineData ? JSON.parse(offlineData) : [];
        pending.push(record);
        localStorage.setItem('pending_calculations', JSON.stringify(pending));
        toast.info("Saved offline. Will sync when online.");
      }

      setResult(record);
      toast.success("Calculation complete!");
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#3b82f6', '#f59e0b']
      });
    } catch (err: any) {
      console.error("Calculation failed", err);
      toast.error("Calculation failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = () => {
    if (!result) return;
    generateCalculationPDF(result);
  };

  return (
    <div className="space-y-6">
      {!result ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-3 p-6 rounded-[20px] border border-border bg-white hover:border-primary hover:bg-primary/5 transition-all group shadow-theme">
              <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                <Camera className="w-6 h-6 text-muted group-hover:text-primary" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted group-hover:text-primary">Scan Receipt</span>
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-3 p-6 rounded-[20px] border border-border bg-white hover:border-secondary hover:bg-secondary/5 transition-all group shadow-theme">
              <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center group-hover:bg-secondary/10 transition-colors">
                <Upload className="w-6 h-6 text-muted group-hover:text-secondary" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted group-hover:text-secondary">Upload Image</span>
            </button>
            <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />
          </div>

          {image && (
            <div className="relative rounded-[20px] overflow-hidden border border-border shadow-theme">
              <img src={image} alt="Receipt" className="w-full h-40 object-cover" />
              <button onClick={() => setImage(null)} className="absolute top-2 right-2 p-2 bg-destructive text-white rounded-full shadow-lg"><Trash2 className="w-4 h-4" /></button>
            </div>
          )}

          <div className="glass-card p-8 space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted uppercase tracking-wider ml-1">Crop Name</label>
              <input type="text" className="input-field px-4" placeholder="e.g. Paddy" value={cropName} onChange={(e) => setCropName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted uppercase tracking-wider ml-1">Weight (kg)</label>
                <input type="number" className="input-field px-4" value={totalWeight} onChange={(e) => setTotalWeight(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted uppercase tracking-wider ml-1">Rate (100kg)</label>
                <input type="number" className="input-field px-4" value={rate} onChange={(e) => setRate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted uppercase tracking-wider ml-1">Tractor Charges</label>
              <input type="number" className="input-field px-4" value={tractorCharges} onChange={(e) => setTractorCharges(e.target.value)} />
            </div>
            
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-border">
              <div className="flex items-center gap-3">
                <CalcIcon className="w-5 h-5 text-secondary" />
                <div>
                  <p className="text-sm font-bold">Cash Cutting</p>
                  <p className="text-[10px] text-muted">₹1000 per ₹1,00,000</p>
                </div>
              </div>
              <button 
                onClick={() => setCashCutEnabled(!cashCutEnabled)}
                className={cn(
                  "w-12 h-6 rounded-full transition-all relative",
                  cashCutEnabled ? "bg-primary" : "bg-slate-300"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm",
                  cashCutEnabled ? "left-7" : "left-1"
                )} />
              </button>
            </div>

            <button onClick={calculate} disabled={loading || !totalWeight || !rate} className="btn-primary w-full mt-2">
              {loading ? "Processing..." : "Calculate Payment"}
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="summary-card">
            <div className="flex flex-col">
              <span className="opacity-90 text-[10px] uppercase tracking-widest font-bold mb-1">Final Payable Amount</span>
              <h3 className="text-4xl font-extrabold tracking-tighter">{formatCurrency(result.finalPayable)}</h3>
            </div>
            <div className="mt-6 pt-6 border-t border-white/20 grid grid-cols-2 gap-4">
              <div>
                <span className="opacity-70 text-[10px] uppercase tracking-wider font-bold">Total Weight</span>
                <p className="text-lg font-bold">{formatWeight(result.totalWeight)}</p>
              </div>
              <div>
                <span className="opacity-70 text-[10px] uppercase tracking-wider font-bold">Final Weight</span>
                <p className="text-lg font-bold">{formatWeight(result.finalWeight)}</p>
              </div>
            </div>
          </div>

          <div className="card glass-card p-6 space-y-6">
            <h4 className="text-lg font-bold flex items-center gap-2 border-b border-border pb-4">
              <Info className="w-5 h-5 text-secondary" />
              Calculation Details
            </h4>
            
            <div className="space-y-1">
              <div className="calc-row">
                <span className="text-muted">Gross Amount ({result.cropName})</span>
                <span>{formatCurrency(result.totalAmount)}</span>
              </div>
              <div className="calc-row">
                <span className="text-muted">Total Bags (70kg each)</span>
                <span>{result.bags} Bags</span>
              </div>
              <div className="calc-row">
                <span className="text-muted">Deduction Applied</span>
                <span className="text-primary font-bold">-{result.deductionApplied} kg</span>
              </div>
              <div className="calc-row">
                <span className="text-muted">Labour Charges</span>
                <span className="text-destructive">-{formatCurrency(result.labourCharges)}</span>
              </div>
              {result.tractorCharges > 0 && (
                <div className="calc-row">
                  <span className="text-muted">Tractor Charges</span>
                  <span className="text-destructive">-{formatCurrency(result.tractorCharges)}</span>
                </div>
              )}
              {result.cashCut > 0 && (
                <div className="calc-row">
                  <span className="text-muted">Cash Cutting Fee</span>
                  <span className="text-destructive">-{formatCurrency(result.cashCut)}</span>
                </div>
              )}
              <div className="calc-row">
                <span>Final Payable</span>
                <span>{formatCurrency(result.finalPayable)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <button className="btn-outline flex items-center justify-center gap-2">
                <Share2 className="w-4 h-4" />
                Share
              </button>
              <button 
                onClick={generatePDF}
                className="btn-primary flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                PDF
              </button>
            </div>
          </div>

          <button 
            onClick={() => setResult(null)}
            className="w-full py-4 text-muted font-bold hover:text-primary transition-colors"
          >
            Calculate New Payment
          </button>
        </motion.div>
      )}
    </div>
  );
}
