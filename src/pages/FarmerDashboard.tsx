import React, { useState, useEffect, useMemo } from 'react';
import { Leaf, History, RefreshCw, Search, Filter, Calendar, ArrowUpDown } from 'lucide-react';
import { useAuth } from '../App';
import Calculator from '../components/Calculator';
import CalculationDetailModal from '../components/CalculationDetailModal';
import { CalculationRecord } from '../types';
import { formatCurrency, formatWeight, cn } from '../lib/utils';
import { format, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const [history, setHistory] = useState<CalculationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [dateFilter, setDateFilter] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<CalculationRecord | null>(null);

  const fetchHistory = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/calculations/user/${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("Error fetching farmer history:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [user]);

  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      // Search by crop name
      const matchesSearch = item.cropName.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Filter by date range
      let matchesDate = true;
      if (dateFilter.start && dateFilter.end) {
        const itemDate = new Date(item.createdAt);
        matchesDate = isWithinInterval(itemDate, {
          start: startOfDay(new Date(dateFilter.start)),
          end: endOfDay(new Date(dateFilter.end))
        });
      }

      // Filter by amount
      const matchesMin = minAmount === '' || item.finalPayable >= parseFloat(minAmount);
      const matchesMax = maxAmount === '' || item.finalPayable <= parseFloat(maxAmount);

      return matchesSearch && matchesDate && matchesMin && matchesMax;
    });
  }, [history, searchQuery, dateFilter, minAmount, maxAmount]);

  return (
    <div className="max-w-md mx-auto space-y-8 pb-12">
      <header className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground">Sale Summary</h2>
          <p className="text-muted text-sm font-medium">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border border-border shadow-sm">
          <Leaf className="w-6 h-6 text-primary" />
        </div>
      </header>

      <Calculator userUid={user!.uid} />

      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <History className="w-5 h-5 text-secondary" />
            Transaction History
          </h3>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                "p-2 rounded-full transition-colors",
                showFilters ? "bg-secondary/10 text-secondary" : "hover:bg-slate-100 text-muted"
              )}
            >
              <Filter className="w-4 h-4" />
            </button>
            <button 
              onClick={fetchHistory}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <RefreshCw className={`w-4 h-4 text-muted ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="space-y-3">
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

        {loading && history.length === 0 ? (
          <div className="flex justify-center p-8">
            <RefreshCw className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-[24px] border border-dashed border-border">
            <p className="text-muted font-bold uppercase text-[10px] tracking-widest">
              {history.length === 0 ? "No history yet" : "No matching records"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredHistory.map((item) => (
              <motion.div 
                key={item.id || item.createdAt} 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setSelectedRecord(item)}
                className="card glass-card p-5 flex items-center justify-between hover:border-primary transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center border border-border">
                    <Leaf className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground">{item.cropName || 'Crop'}</h4>
                    <p className="text-[10px] text-muted uppercase font-bold tracking-wider">
                      {format(new Date(item.createdAt), 'MMM dd, yyyy')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-primary-dark">{formatCurrency(item.finalPayable)}</p>
                  <p className="text-[10px] text-muted font-bold uppercase tracking-tighter">{formatWeight(item.totalWeight)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <CalculationDetailModal 
        record={selectedRecord} 
        onClose={() => setSelectedRecord(null)} 
      />
    </div>
  );
}
