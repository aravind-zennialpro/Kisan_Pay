import React, { useState } from 'react';
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Leaf, Lock, Mail, User, Phone, ArrowRight, Briefcase, UserCircle } from 'lucide-react';
import { UserRole } from '../types';
import { toast } from 'sonner';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('farmer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        name,
        email,
        mobile,
        role,
        createdAt: new Date().toISOString(),
      });

      // If dealer, set default rules
      if (role === 'dealer') {
        await setDoc(doc(db, 'dealerRules', user.uid), {
          dealerUid: user.uid,
          labourRatePerBag: 10, // Default 10 per bag
          deductions: {
            low: 25,
            mid: 37.5,
            high: 40
          },
          updatedAt: new Date().toISOString(),
        });
      }

      toast.success('Account created successfully!');
      navigate('/');
    } catch (err: any) {
      setError(err.message);
      toast.error('Registration failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      const profileDoc = await getDoc(doc(db, 'users', user.uid));
      if (!profileDoc.exists()) {
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          name: user.displayName || 'Google User',
          email: user.email || '',
          mobile: '',
          role: role, // Use the selected role
          createdAt: new Date().toISOString(),
        });

        // If dealer, set default rules
        if (role === 'dealer') {
          await setDoc(doc(db, 'dealerRules', user.uid), {
            dealerUid: user.uid,
            labourRatePerBag: 10,
            deductions: { low: 25, mid: 37.5, high: 40 },
            updatedAt: new Date().toISOString(),
          });
        }

        toast.success(`Account created as ${role} with Google!`);
      } else {
        toast.success('Logged in with Google!');
      }
      navigate('/');
    } catch (err: any) {
      toast.error('Google sign-in failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-linear-to-br from-[#10B981] to-[#3B82F6] rounded-2xl flex items-center justify-center shadow-lg mb-4">
            <Leaf className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-extrabold text-foreground tracking-tighter">Join KISAN PAY</h1>
          <p className="text-muted font-medium">Create your account to get started</p>
        </div>

        <form onSubmit={handleRegister} className="card glass-card p-10 space-y-6">
          {error && (
            <div className="bg-destructive/10 text-destructive p-4 rounded-xl text-sm font-bold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 mb-2">
            <button
              type="button"
              onClick={() => setRole('farmer')}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                role === 'farmer' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted'
              }`}
            >
              <UserCircle className="w-8 h-8" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Farmer</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('dealer')}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                role === 'dealer' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted'
              }`}
            >
              <Briefcase className="w-8 h-8" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Dealer</span>
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-widest ml-1">Full Name</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted/50" />
              <input
                type="text"
                required
                className="input-field pl-12 pr-4"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-widest ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted/50" />
              <input
                type="email"
                required
                className="input-field pl-12 pr-4"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-widest ml-1">Mobile Number</label>
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted/50" />
              <input
                type="tel"
                required
                className="input-field pl-12 pr-4"
                placeholder="+91 98765 43210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-widest ml-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted/50" />
              <input
                type="password"
                required
                className="input-field pl-12 pr-4"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2 mt-4 py-5"
          >
            {loading ? "Creating account..." : "Create Account"}
            {!loading && <ArrowRight className="w-5 h-5" />}
          </button>

          <div className="relative py-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-muted font-bold">Or continue with</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="btn-outline w-full flex items-center justify-center gap-3 py-4"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
            Sign up with Google
          </button>

          <p className="text-center text-muted text-sm font-medium">
            Already have an account?{" "}
            <Link to="/login" className="text-primary font-bold hover:text-primary-dark transition-colors">
              Sign In
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
