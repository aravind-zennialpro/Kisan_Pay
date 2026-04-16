import React, { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile } from './types';
import Login from './pages/Login';
import Register from './pages/Register';
import FarmerDashboard from './pages/FarmerDashboard';
import DealerDashboard from './pages/DealerDashboard';
import { LogOut, Leaf, User as UserIcon, Settings, History } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Toaster } from 'sonner';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true });

export const useAuth = () => useContext(AuthContext);

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubscribeProfile = onSnapshot(doc(db, 'users', user.uid), (doc) => {
        if (doc.exists()) {
          setProfile(doc.data() as UserProfile);
        }
        setLoading(false);
      }, (error) => {
        console.error("Error fetching profile:", error);
        setLoading(false);
      });
      return () => unsubscribeProfile();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Leaf className="w-12 h-12 text-primary" />
        </motion.div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      <Router>
        <div className="min-h-screen bg-background text-foreground">
          <Toaster position="top-center" richColors />
          {user && profile && (
            <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-border px-6 py-3 z-50 md:top-0 md:bottom-auto md:border-t-0 md:border-b shadow-[0_-4px_10px_rgba(0,0,0,0.03)]">
              <div className="max-w-md mx-auto flex justify-between items-center md:max-w-4xl">
                <Link to="/" className="flex flex-col items-center gap-1 text-muted hover:text-primary transition-colors">
                  <Leaf className="w-6 h-6" />
                  <span className="text-[10px] font-bold uppercase tracking-tighter">Home</span>
                </Link>
                <Link to="/history" className="flex flex-col items-center gap-1 text-muted hover:text-primary transition-colors">
                  <History className="w-6 h-6" />
                  <span className="text-[10px] font-bold uppercase tracking-tighter">History</span>
                </Link>
                {profile.role === 'dealer' && (
                  <Link to="/settings" className="flex flex-col items-center gap-1 text-muted hover:text-primary transition-colors">
                    <Settings className="w-6 h-6" />
                    <span className="text-[10px] font-bold uppercase tracking-tighter">Rules</span>
                  </Link>
                )}
                <button 
                  onClick={() => auth.signOut()}
                  className="flex flex-col items-center gap-1 text-muted hover:text-destructive transition-colors"
                >
                  <LogOut className="w-6 h-6" />
                  <span className="text-[10px] font-bold uppercase tracking-tighter">Logout</span>
                </button>
              </div>
            </nav>
          )}

          <main className={user ? "pb-24 pt-6 px-4 md:pt-24" : ""}>
            <AnimatePresence mode="wait">
              <Routes>
                <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
                <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
                <Route 
                  path="/" 
                  element={
                    user ? (
                      profile?.role === 'dealer' ? <DealerDashboard /> : <FarmerDashboard />
                    ) : (
                      <Navigate to="/login" />
                    )
                  } 
                />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </AnimatePresence>
          </main>
        </div>
      </Router>
    </AuthContext.Provider>
  );
}
