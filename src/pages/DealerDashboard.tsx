import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, Save, RefreshCw, Info, Briefcase, Percent, User, History, Leaf, Calculator as CalcIcon, Search, Filter } from 'lucide-react';
import { useAuth } from '../App';
import { doc, getDoc, setDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { DealerRules, CalculationRecord } from '../types';
import { formatCurrency, formatWeight, cn } from '../lib/utils';
import { format, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import Calculator from '../components/Calculator';
import CalculationDetailModal from '../components/CalculationDetailModal';

export default function DealerDashboard() {
  const { user } = useAuth();
  const [rules, setRules] = useState<DealerRules | null>(null);
  const [history, setHistory] = useState<CalculationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'history' | 'rules' | 'calc'>('history');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [dateFilter, setDateFilter] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<CalculationRecord | null>(null);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch rules from Firestore (still using Firestore for rules/profiles)
      const rulesDoc = await getDoc(doc(db, 'dealerRules', user!.uid));
      if (rulesDoc.exists()) {
        setRules(rulesDoc.data() as DealerRules);
      }

      // Fetch history from MongoDB
      const response = await fetch(`/api/calculations/user/${user!.uid}`);
      if (response.ok) {
        const historyData = await response.json();
        setHistory(historyData);
      } else {
        console.error("Failed to fetch history from MongoDB");
      }
    } catch (err) {
      console.error("Error fetching dealer data:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      const matchesSearch = item.cropName.toLowerCase().includes(searchQuery.toLowerCase());
      
      let matchesDate = true;
      if (dateFilter.start && dateFilter.end) {
        const itemDate = new Date(item.createdAt);
        matchesDate = isWithinInterval(itemDate, {
          start: startOfDay(new Date(dateFilter.start)),
          end: endOfDay(new Date(dateFilter.end))
        });
      }

      const matchesMin = minAmount === '' || item.finalPayable >= parseFloat(minAmount);
      const matchesMax = maxAmount === '' || item.finalPayable <= parseFloat(maxAmount);

      return matchesSearch && matchesDate && matchesMin && matchesMax;
    });
  }, [history, searchQuery, dateFilter, minAmount, maxAmount]);

  const saveRules = async () => {
    if (!rules) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'dealerRules', user!.uid), {
        ...rules,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Error saving rules:", err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto space-y-6 pb-12">
      <header className="flex justify-between items-start mb-8">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground">Dealer Panel</h2>
          <p className="text-muted text-sm font-medium">Manage rules and view history</p>
        </div>
        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border border-border shadow-sm">
          <Briefcase className="w-6 h-6 text-secondary" />
        </div>
      </header>

      {/* Tabs */}
      <div className="flex p-1 bg-slate-100/50 rounded-2xl border border-border">
        <button 
          onClick={() => setActiveTab('history')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === 'history' ? 'bg-white text-primary shadow-theme' : 'text-muted'
          }`}
        >
          <History className="w-4 h-4" />
          History
        </button>
        <button 
          onClick={() => setActiveTab('calc')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === 'calc' ? 'bg-white text-primary shadow-theme' : 'text-muted'
          }`}
        >
          <CalcIcon className="w-4 h-4" />
          Calc
        </button>
        <button 
          onClick={() => setActiveTab('rules')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === 'rules' ? 'bg-white text-primary shadow-theme' : 'text-muted'
          }`}
        >
          <Settings className="w-4 h-4" />
          Rules
        </button>
      </div>

      {activeTab === 'calc' ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Calculator userUid={user!.uid} isDealer />
        </motion.div>
      ) : activeTab === 'rules' ? (
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-6"
        >
          <div className="card glass-card p-8 space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                <Percent className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Deduction Rules (kg)</h3>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted uppercase tracking-widest ml-1">{"< 50 Bags"}</label>
                <input 
                  type="number" 
                  className="input-field px-4" 
                  value={rules?.deductions.low}
                  onChange={(e) => setRules(prev => prev ? ({ ...prev, deductions: { ...prev.deductions, low: parseFloat(e.target.value) } }) : null)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted uppercase tracking-widest ml-1">{"50 - 100 Bags"}</label>
                <input 
                  type="number" 
                  className="input-field px-4" 
                  value={rules?.deductions.mid}
                  onChange={(e) => setRules(prev => prev ? ({ ...prev, deductions: { ...prev.deductions, mid: parseFloat(e.target.value) } }) : null)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted uppercase tracking-widest ml-1">{"> 100 Bags"}</label>
                <input 
                  type="number" 
                  className="input-field px-4" 
                  value={rules?.deductions.high}
                  onChange={(e) => setRules(prev => prev ? ({ ...prev, deductions: { ...prev.deductions, high: parseFloat(e.target.value) } }) : null)}
                />
              </div>
            </div>

            <div className="h-px bg-border my-6" />

            <div className="space-y-2">
              <label className="text-xs font-bold text-foreground uppercase tracking-wider ml-1">Labour Charge (per bag)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted">₹</span>
                <input 
                  type="number" 
                  className="input-field pl-8 pr-4" 
                  value={rules?.labourRatePerBag}
                  onChange={(e) => setRules(prev => prev ? ({ ...prev, labourRatePerBag: parseFloat(e.target.value) }) : null)}
                />
              </div>
            </div>

            <button 
              onClick={saveRules}
              disabled={saving}
              className="btn-primary w-full flex items-center justify-center gap-2 mt-4"
            >
              <Save className="w-5 h-5" />
              {saving ? "Saving..." : "Save Custom Rules"}
            </button>
          </div>

          <div className="bg-blue-50/50 border border-blue-100 p-4 rounded-2xl flex gap-3">
            <Info className="w-5 h-5 text-blue-500 shrink-0" />
            <p className="text-xs text-blue-700 leading-relaxed font-medium">
              These rules will be applied to all future calculations you perform for farmers. Farmers can see these rules but cannot modify them.
            </p>
          </div>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-4"
        >
          {/* Search & Filters */}
          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold uppercase tracking-widest text-muted">History Filters</h3>
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  showFilters ? "bg-secondary/10 text-secondary" : "hover:bg-slate-100 text-muted"
                )}
              >
                <Filter className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted/50" />
              <input 
                type="text"
                placeholder="Search by crop name..."
                className="input-field pl-10 pr-4 py-3 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <AnimatePresence>
              {showFilters && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="card glass-card p-4 space-y-4 mt-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-muted uppercase tracking-widest ml-1">Start Date</label>
                        <input 
                          type="date" 
                          className="input-field px-3 py-2 text-xs"
                          value={dateFilter.start}
                          onChange={(e) => setDateFilter(prev => ({ ...prev, start: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-muted uppercase tracking-widest ml-1">End Date</label>
                        <input 
                          type="date" 
                          className="input-field px-3 py-2 text-xs"
                          value={dateFilter.end}
                          onChange={(e) => setDateFilter(prev => ({ ...prev, end: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-muted uppercase tracking-widest ml-1">Min Amount</label>
                        <input 
                          type="number" 
                          placeholder="₹ Min"
                          className="input-field px-3 py-2 text-xs"
                          value={minAmount}
                          onChange={(e) => setMinAmount(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-muted uppercase tracking-widest ml-1">Max Amount</label>
                        <input 
                          type="number" 
                          placeholder="₹ Max"
                          className="input-field px-3 py-2 text-xs"
                          value={maxAmount}
                          onChange={(e) => setMaxAmount(e.target.value)}
                        />
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        setDateFilter({ start: '', end: '' });
                        setMinAmount('');
                        setMaxAmount('');
                        setSearchQuery('');
                      }}
                      className="w-full py-2 text-[10px] font-bold uppercase tracking-widest text-destructive hover:bg-destructive/5 rounded-lg transition-colors"
                    >
                      Reset Filters
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-[24px] border border-dashed border-border">
              <History className="w-12 h-12 text-muted/30 mx-auto mb-4" />
              <p className="text-muted font-bold uppercase text-[10px] tracking-widest">
                {history.length === 0 ? "No history yet" : "No matching records"}
              </p>
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div 
                key={item.id || item.createdAt} 
                onClick={() => setSelectedRecord(item)}
                className="card glass-card p-5 flex items-center justify-between hover:scale-[1.02] transition-transform cursor-pointer hover:border-primary"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center border border-border">
                    <Leaf className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground">{item.cropName || 'Crop'}</h4>
                    <p className="text-[10px] text-muted uppercase font-bold tracking-wider">
                      {format(new Date(item.createdAt), 'MMM dd, yyyy • HH:mm')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-primary-dark">{formatCurrency(item.finalPayable)}</p>
                  <p className="text-[10px] text-muted font-bold uppercase tracking-tighter">{formatWeight(item.totalWeight)}</p>
                </div>
              </div>
            ))
          )}
        </motion.div>
      )}

      <CalculationDetailModal 
        record={selectedRecord} 
        onClose={() => setSelectedRecord(null)} 
      />
    </div>
  );
}
