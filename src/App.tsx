import * as React from 'react';
import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { 
  Search, 
  ShoppingCart, 
  User, 
  Menu, 
  X, 
  Wrench, 
  Car, 
  ShieldCheck, 
  Truck, 
  Clock,
  ChevronRight,
  Star,
  Facebook,
  Twitter,
  Instagram,
  Youtube,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, signInWithEmailAndPassword, onAuthStateChanged, signOut } from './firebase';
import { doc, getDoc, setDoc, getDocFromServer } from 'firebase/firestore';
import { Product, CartItem, UserProfile } from './types';
import { getProducts, seedProducts } from './services/productService';
import { handleFirestoreError, OperationType } from './utils/errorHandlers';
import { useFirestoreSync } from './hooks/useFirebase';
import { useLocalStorage } from './hooks/userLocalStorage';

// Connection test
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firestore connection successful');
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. The client is offline.");
    }
  }
}
testConnection();

// Error Boundary
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class AppErrorBoundary extends React.Component<any, any> {
  declare props: any;
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error && parsed.error.includes("permissions")) {
          errorMessage = `Permission Denied: You don't have permission to ${parsed.operationType} at ${parsed.path}.`;
          if (parsed.authInfo && !parsed.authInfo.userId) {
            errorMessage += " You are not logged in.";
          }
        }
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center border border-slate-100">
            <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <X className="h-8 w-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Application Error</h2>
            <p className="text-slate-600 mb-8">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="bg-orange-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-orange-700 transition-colors w-full"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return (this.props as any).children;
  }
}

// Components
const LoginModal = ({ isOpen, onClose, onLogin }: { isOpen: boolean, onClose: () => void, onLogin: (e: string, p: string) => Promise<void> }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin(email, password);
      onClose();
    } catch (err: any) {
      setError('Password or Email Incorrect');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md border border-slate-100"
          >
            <button onClick={onClose} className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-full transition-colors">
              <X className="h-5 w-5 text-slate-400" />
            </button>
            
            <div className="text-center mb-8">
              <div className="h-16 w-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <User className="h-8 w-8 text-orange-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Welcome Back</h2>
              <p className="text-slate-500">Sign in to your Groupunor account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Email Address</label>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                  placeholder="name@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Password</label>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="p-3 rounded-lg bg-red-50 text-red-600 text-sm font-medium flex items-center"
                >
                  <X className="h-4 w-4 mr-2" /> {error}
                </motion.div>
              )}

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-orange-600/20 disabled:opacity-50"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const Header = ({ cartCount, user, onLogin, onLogout, onSearch }: { cartCount: number, user: any, onLogin: () => void, onLogout: () => void, onSearch: (q: string) => void }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearch(searchQuery.trim());
      // You could also navigate to catalog with filter here
    }
  };

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-white shadow-md py-2' : 'bg-transparent py-4'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
          <Link to="/" className="flex items-center space-x-2">
            <Wrench className={`h-8 w-8 ${isScrolled ? 'text-orange-600' : 'text-orange-500'}`} />
            <span className={`text-2xl font-bold tracking-tighter ${isScrolled ? 'text-slate-900' : 'text-white'}`}>GROUPUNOR</span>
          </Link>

          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/catalog" className={`font-medium hover:text-orange-500 transition-colors ${isScrolled ? 'text-slate-600' : 'text-white/90'}`}>Catalog</Link>
            <Link to="/deals" className={`font-medium hover:text-orange-500 transition-colors ${isScrolled ? 'text-slate-600' : 'text-white/90'}`}>Deals</Link>
            <Link to="/about" className={`font-medium hover:text-orange-500 transition-colors ${isScrolled ? 'text-slate-600' : 'text-white/90'}`}>Our Story</Link>
          </nav>

          <div className="flex items-center space-x-4">
            <form onSubmit={handleSearchSubmit} className="relative hidden sm:block">
              <input 
                type="text" 
                placeholder="Search parts..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`pl-10 pr-4 py-2 rounded-full border focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all ${isScrolled ? 'bg-slate-100 border-transparent w-48 lg:w-64' : 'bg-white/10 border-white/20 text-white placeholder-white/60 w-40 lg:w-48'}`}
              />
              <Search className={`absolute left-3 top-2.5 h-5 w-5 ${isScrolled ? 'text-slate-400' : 'text-white/60'}`} />
            </form>
            
            <Link to="/cart" className="relative p-2 hover:bg-orange-500/10 rounded-full transition-colors">
              <ShoppingCart className={`h-6 w-6 ${isScrolled ? 'text-slate-700' : 'text-white'}`} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[10px] font-bold h-5 w-5 flex items-center justify-center rounded-full border-2 border-white">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center space-x-3">
                <Link to="/account" className="hidden sm:block">
                  <img src={user.photoURL} alt={user.displayName} className="h-8 w-8 rounded-full border-2 border-orange-500" />
                </Link>
                <button onClick={onLogout} className={`p-2 hover:bg-orange-500/10 rounded-full transition-colors ${isScrolled ? 'text-slate-700' : 'text-white'}`}>
                  <LogOut className="h-6 w-6" />
                </button>
              </div>
            ) : (
              <button onClick={onLogin} className={`p-2 hover:bg-orange-500/10 rounded-full transition-colors ${isScrolled ? 'text-slate-700' : 'text-white'}`}>
                <User className="h-6 w-6" />
              </button>
            )}

            <button className="md:hidden p-2" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              {isMenuOpen ? <X className="h-6 w-6 text-slate-900" /> : <Menu className={`h-6 w-6 ${isScrolled ? 'text-slate-700' : 'text-white'}`} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-slate-100 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-1">
              <Link to="/catalog" className="block px-3 py-4 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-lg">Catalog</Link>
              <Link to="/deals" className="block px-3 py-4 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-lg">Deals</Link>
              <Link to="/about" className="block px-3 py-4 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-lg">Our Story</Link>
              <Link to="/account" className="block px-3 py-4 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-lg">My Account</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

const Footer = () => (
  <footer className="bg-slate-900 text-slate-300 pt-16 pb-8">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
        <div>
          <div className="flex items-center space-x-2 mb-6">
            <Wrench className="h-8 w-8 text-orange-500" />
            <span className="text-2xl font-bold tracking-tighter text-white">GROUPUNOR</span>
          </div>
          <p className="text-slate-400 mb-6 leading-relaxed">
            Your trusted partner for premium auto parts. We provide the tools and parts you need to keep your journey moving forward.
          </p>
          <div className="flex space-x-4">
            <a href="#" className="hover:text-orange-500 transition-colors"><Facebook className="h-5 w-5" /></a>
            <a href="#" className="hover:text-orange-500 transition-colors"><Twitter className="h-5 w-5" /></a>
            <a href="#" className="hover:text-orange-500 transition-colors"><Instagram className="h-5 w-5" /></a>
            <a href="#" className="hover:text-orange-500 transition-colors"><Youtube className="h-5 w-5" /></a>
          </div>
        </div>
        
        <div>
          <h3 className="text-white font-bold mb-6 uppercase tracking-wider text-sm">Shop</h3>
          <ul className="space-y-4">
            <li><Link to="/catalog" className="hover:text-orange-500 transition-colors">Brakes & Traction</Link></li>
            <li><Link to="/catalog" className="hover:text-orange-500 transition-colors">Engine & Drivetrain</Link></li>
            <li><Link to="/catalog" className="hover:text-orange-500 transition-colors">Suspension & Steering</Link></li>
            <li><Link to="/catalog" className="hover:text-orange-500 transition-colors">Lighting & Electrical</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-bold mb-6 uppercase tracking-wider text-sm">Support</h3>
          <ul className="space-y-4">
            <li><a href="#" className="hover:text-orange-500 transition-colors">Help Center</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Order Tracking</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Returns & Refunds</a></li>
            <li><a href="#" className="hover:text-orange-500 transition-colors">Shipping Info</a></li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-bold mb-6 uppercase tracking-wider text-sm">Newsletter</h3>
          <p className="text-slate-400 mb-4 text-sm">Get the latest deals and maintenance tips.</p>
          <form className="flex">
            <input 
              type="email" 
              placeholder="Email address" 
              className="bg-slate-800 border-transparent focus:ring-2 focus:ring-orange-500 rounded-l-lg px-4 py-2 w-full text-white"
            />
            <button className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-r-lg transition-colors">
              Join
            </button>
          </form>
        </div>
      </div>
      
      <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center text-sm">
        <p>&copy; 2026 Groupunor Auto Parts. All rights reserved.</p>
        <div className="flex space-x-6 mt-4 md:mt-0">
          <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-white transition-colors">Cookie Policy</a>
        </div>
      </div>
    </div>
  </footer>
);

// Pages
const Home = () => (
  <div className="pt-0">
    {/* Hero Section */}
    <section className="relative h-[90vh] flex items-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&q=80&w=2000" 
          alt="Garage" 
          className="w-full h-full object-cover brightness-50"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/60 to-transparent"></div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-2xl"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-orange-600 text-white text-xs font-bold uppercase tracking-widest mb-6">
            Quality Guaranteed
          </span>
          <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-tight mb-6 tracking-tighter">
            KEEP YOUR <span className="text-orange-500">LEGACY</span> ON THE ROAD.
          </h1>
          <p className="text-xl text-slate-300 mb-10 leading-relaxed">
            From vintage restorations to modern performance, Groupunor provides precision-engineered parts for every vehicle.
          </p>
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-6">
            <Link to="/catalog" className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-4 rounded-lg font-bold text-lg transition-all transform hover:scale-105 flex items-center justify-center">
              Shop All Parts <ChevronRight className="ml-2 h-5 w-5" />
            </Link>
            <Link to="/about" className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/30 px-8 py-4 rounded-lg font-bold text-lg transition-all flex items-center justify-center">
              Our Story
            </Link>
          </div>
        </motion.div>
      </div>
    </section>

    {/* Vehicle Selector Bar */}
    <div className="relative z-20 -mt-12 max-w-5xl mx-auto px-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 md:p-8 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Year</label>
          <select className="w-full bg-slate-50 border-transparent rounded-lg px-4 py-3 focus:ring-2 focus:ring-orange-500">
            <option>Select Year</option>
            <option>2024</option>
            <option>2023</option>
            <option>2022</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Make</label>
          <select className="w-full bg-slate-50 border-transparent rounded-lg px-4 py-3 focus:ring-2 focus:ring-orange-500">
            <option>Select Make</option>
            <option>Toyota</option>
            <option>Ford</option>
            <option>Honda</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Model</label>
          <select className="w-full bg-slate-50 border-transparent rounded-lg px-4 py-3 focus:ring-2 focus:ring-orange-500">
            <option>Select Model</option>
          </select>
        </div>
        <button className="bg-slate-900 text-white font-bold py-3 px-6 rounded-lg hover:bg-slate-800 transition-colors flex items-center justify-center">
          <Car className="mr-2 h-5 w-5" /> Find Parts
        </button>
      </div>
    </div>

    {/* Features */}
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="flex flex-col items-center text-center">
            <div className="h-16 w-16 bg-orange-100 rounded-2xl flex items-center justify-center mb-6">
              <ShieldCheck className="h-8 w-8 text-orange-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-4">Lifetime Warranty</h3>
            <p className="text-slate-600">We stand behind every part we sell. Most of our components come with a limited lifetime warranty.</p>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="h-16 w-16 bg-blue-100 rounded-2xl flex items-center justify-center mb-6">
              <Truck className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-4">Free Next-Day Delivery</h3>
            <p className="text-slate-600">Get your parts when you need them. Free next-day delivery on orders over $35.</p>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="h-16 w-16 bg-green-100 rounded-2xl flex items-center justify-center mb-6">
              <Clock className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-4">24/7 Expert Support</h3>
            <p className="text-slate-600">Our team of certified mechanics is available around the clock to help you find the right fit.</p>
          </div>
        </div>
      </div>
    </section>

    {/* Brand Story */}
    <section className="py-24 bg-slate-50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          <div className="lg:w-1/2 relative">
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-orange-500/10 rounded-full blur-3xl"></div>
            <img 
              src="https://images.unsplash.com/photo-1530046339160-ce3e5b0c7a2f?auto=format&fit=crop&q=80&w=1000" 
              alt="Mechanic" 
              className="rounded-3xl shadow-2xl relative z-10"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="lg:w-1/2">
            <h2 className="text-sm font-bold text-orange-600 uppercase tracking-widest mb-4">The Groupunor Legacy</h2>
            <h3 className="text-4xl font-extrabold text-slate-900 mb-8 leading-tight">Born in a Garage, Built for the Road.</h3>
            <p className="text-lg text-slate-600 mb-6 leading-relaxed">
              Groupunor started in 1984 as a small family-owned machine shop. Our founder, Elias G., believed that every driver deserved access to high-performance parts without the dealership markup.
            </p>
            <p className="text-lg text-slate-600 mb-8 leading-relaxed">
              Today, we've grown into a global leader in automotive e-commerce, but our mission remains the same: empowering every car owner to be their own mechanic. We don't just sell parts; we sell confidence.
            </p>
            <Link to="/about" className="text-orange-600 font-bold flex items-center hover:text-orange-700 transition-colors">
              Read our full story <ChevronRight className="ml-1 h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  </div>
);

const Catalog = ({ addToCart }: { addToCart: (p: Product) => void }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await getProducts();
        setProducts(data);
      } catch (error) {
        console.error("Error fetching products:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const handleSeed = async () => {
    setLoading(true);
    await seedProducts();
    const data = await getProducts();
    setProducts(data);
    setLoading(false);
  };

  return (
    <div className="pt-24 pb-24 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
          <div>
            <h1 className="text-4xl font-extrabold text-slate-900 mb-2">Product Catalog</h1>
            <p className="text-slate-600">Browse our selection of premium auto parts.</p>
          </div>
          <div className="flex space-x-4">
            {products.length === 0 && !loading && (
              <button 
                onClick={handleSeed}
                className="bg-orange-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-orange-700 transition-colors"
              >
                Seed Sample Data
              </button>
            )}
            <select className="bg-white border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500">
              <option>Sort by: Popularity</option>
              <option>Price: Low to High</option>
              <option>Price: High to Low</option>
              <option>Newest Arrivals</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
            <Search className="h-16 w-16 text-slate-200 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-900 mb-2">No products found</h2>
            <p className="text-slate-500 mb-8">Try seeding the database with sample data above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {products.map(product => (
              <motion.div 
                key={product.id}
                whileHover={{ y: -5 }}
                className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col"
              >
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={product.imageUrl} 
                    alt={product.name} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-xs font-bold text-slate-900 flex items-center">
                    <Star className="h-3 w-3 text-orange-500 mr-1 fill-orange-500" /> {product.rating}
                  </div>
                </div>
                <div className="p-6 flex-grow flex flex-col">
                  <span className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-2">{product.category}</span>
                  <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-1">{product.name}</h3>
                  <p className="text-sm text-slate-500 mb-4 line-clamp-2">{product.description}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="text-2xl font-black text-slate-900">${product.price}</span>
                    <button 
                      onClick={() => addToCart(product)}
                      className="bg-slate-900 text-white p-2 rounded-lg hover:bg-orange-600 transition-colors"
                    >
                      <ShoppingCart className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const Cart = ({ items, updateQuantity, removeItem }: { items: CartItem[], updateQuantity: (id: string, q: number) => void, removeItem: (id: string) => void }) => {
  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <div className="pt-24 pb-24 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-extrabold text-slate-900 mb-12">Your Cart</h1>
        
        {items.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-100">
            <div className="h-24 w-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShoppingCart className="h-12 w-12 text-slate-300" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Your cart is empty</h2>
            <p className="text-slate-500 mb-8">Looks like you haven't added any parts to your cart yet.</p>
            <Link to="/catalog" className="bg-orange-600 text-white px-8 py-4 rounded-xl font-bold inline-block hover:bg-orange-700 transition-colors">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2 space-y-6">
              {items.map(item => (
                <div key={item.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex items-center space-x-6">
                  <img src={item.imageUrl} alt={item.name} className="h-24 w-24 object-cover rounded-xl" />
                  <div className="flex-grow">
                    <h3 className="font-bold text-slate-900">{item.name}</h3>
                    <p className="text-sm text-slate-500 mb-4">{item.brand}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <button 
                          onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                        >
                          -
                        </button>
                        <span className="font-bold">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                        >
                          +
                        </button>
                      </div>
                      <button onClick={() => removeItem(item.id)} className="text-red-500 hover:text-red-600 text-sm font-medium">Remove</button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-slate-900">${(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 h-fit">
              <h3 className="text-xl font-bold text-slate-900 mb-6">Order Summary</h3>
              <div className="space-y-4 mb-8">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span className="text-green-600 font-medium">FREE</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax</span>
                  <span>${(total * 0.08).toFixed(2)}</span>
                </div>
                <div className="border-t border-slate-100 pt-4 flex justify-between text-xl font-bold text-slate-900">
                  <span>Total</span>
                  <span>${(total * 1.08).toFixed(2)}</span>
                </div>
              </div>
              <Link to="/checkout" className="w-full bg-orange-600 text-white py-4 rounded-xl font-bold text-center block hover:bg-orange-700 transition-colors shadow-lg shadow-orange-600/20">
                Proceed to Checkout
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const About = () => (
  <div className="pt-32 pb-24 bg-white">
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-16"
      >
        <h1 className="text-5xl font-black text-slate-900 mb-6 tracking-tighter">OUR STORY</h1>
        <div className="h-1.5 w-24 bg-orange-600 mx-auto rounded-full"></div>
      </motion.div>

      <div className="prose prose-lg max-w-none text-slate-600 leading-relaxed space-y-8">
        <p className="text-xl font-medium text-slate-800 italic border-l-4 border-orange-500 pl-6 py-2">
          "A car is more than just transportation. It's a vessel for memories, a tool for freedom, and a testament to engineering. At Groupunor, we treat every part as if it's the one that keeps your family safe."
        </p>
        
        <p>
          The Groupunor story began in 1984 in a small, oil-stained garage in the outskirts of Detroit. Our founder, Elias Groupunor, was a master mechanic who grew frustrated with the declining quality of aftermarket parts and the skyrocketing prices of dealership replacements.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 my-12">
          <img 
            src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800" 
            alt="Vintage Car" 
            className="rounded-2xl shadow-lg"
            referrerPolicy="no-referrer"
          />
          <img 
            src="https://images.unsplash.com/photo-1517524206127-48bbd363f3d7?auto=format&fit=crop&q=80&w=800" 
            alt="Engine Part" 
            className="rounded-2xl shadow-lg"
            referrerPolicy="no-referrer"
          />
        </div>

        <h2 className="text-3xl font-bold text-slate-900 mt-12 mb-6">The Groupunor Standard</h2>
        <p>
          Elias started machining his own brake rotors and suspension components. Word spread quickly among local enthusiasts about the "Groupunor Standard"—parts that didn't just fit, but performed better than the originals.
        </p>

        <p>
          By the 90s, Groupunor had expanded from a single garage to a regional supplier. We were the first to offer a "No-Hassle Fitment Guarantee," a promise that still stands today. We believe that when you're under the hood, the last thing you should worry about is whether the part in your hand is right for the job.
        </p>

        <h2 className="text-3xl font-bold text-slate-900 mt-12 mb-6">Empowering the DIY Generation</h2>
        <p>
          Today, Groupunor is a digital-first automotive powerhouse. We've harnessed the latest in e-commerce technology and logistics to bring the Groupunor Standard to every driveway in the country. 
        </p>
        
        <p>
          But despite our growth, we remain a company of mechanics. Our customer support isn't a call center; it's a workshop. Our developers are car guys. And our mission remains unchanged: to empower every driver to take control of their vehicle's destiny.
        </p>

        <div className="bg-slate-900 rounded-3xl p-12 text-center mt-16">
          <h3 className="text-2xl font-bold text-white mb-6">Join the Groupunor Community</h3>
          <p className="text-slate-400 mb-8">Experience the difference that passion and precision make.</p>
          <Link to="/catalog" className="bg-orange-600 text-white px-8 py-4 rounded-xl font-bold inline-block hover:bg-orange-700 transition-colors">
            Shop the Collection
          </Link>
        </div>
      </div>
    </div>
  </div>
);

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [cart, setCart] = useLocalStorage<CartItem[]>('groupunor_cart', []);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  
  // Use the requested Firestore sync hook
  const firestoreData = useFirestoreSync(user);
  const { 
    cart: firestoreCart, 
    addToCartFirestore, 
    updateCartItemFirestore, 
    removeFromCartFirestore, 
    saveQuery 
  } = firestoreData;

  // Sync local cart to firestore on login
  useEffect(() => {
    if (user && cart.length > 0) {
      const syncCart = async () => {
        for (const item of cart) {
          await addToCartFirestore(item);
        }
        // After syncing, we can clear local cart if we want to rely solely on firestore
        setCart([]);
      };
      syncCart();
    }
  }, [user]);

  // Use firestore cart if logged in, otherwise local cart
  const activeCart = user ? firestoreCart : cart;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (!userDoc.exists()) {
            const newUser: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email!,
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
              photoURL: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${firebaseUser.email?.split('@')[0]}&background=random`,
              role: 'user',
              createdAt: new Date().toISOString(),
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
            setUser(newUser);
          } else {
            setUser(userDoc.data());
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const handleLogout = () => signOut(auth);

  const addToCart = async (product: Product) => {
    if (user) {
      const existing = firestoreCart.find(item => item.id === product.id);
      if (existing) {
        await updateCartItemFirestore({ ...existing, quantity: existing.quantity + 1 });
      } else {
        await addToCartFirestore({ ...product, quantity: 1 });
      }
    } else {
      setCart(prev => {
        const existing = prev.find(item => item.id === product.id);
        if (existing) {
          return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
        }
        return [...prev, { ...product, quantity: 1 }];
      });
    }
  };

  const updateQuantity = async (id: string, quantity: number) => {
    if (user) {
      const item = firestoreCart.find(i => i.id === id);
      if (item) {
        await updateCartItemFirestore({ ...item, quantity });
      }
    } else {
      setCart(prev => prev.map(item => item.id === id ? { ...item, quantity } : item));
    }
  };

  const removeItem = async (id: string) => {
    if (user) {
      await removeFromCartFirestore(id);
    } else {
      setCart(prev => prev.filter(item => item.id !== id));
    }
  };

  const handleSearch = (query: string) => {
    if (user) {
      saveQuery(query);
    }
    // Logic to filter products or navigate to catalog
    console.log('Searching for:', query);
  };

  return (
    <AppErrorBoundary>
      <Router>
        <div className="min-h-screen flex flex-col font-sans selection:bg-orange-200 selection:text-orange-900">
          <Header 
            cartCount={activeCart.reduce((s, i) => s + i.quantity, 0)} 
            user={user} 
            onLogin={() => setIsLoginModalOpen(true)} 
            onLogout={handleLogout} 
            onSearch={handleSearch}
          />
          
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/catalog" element={<Catalog addToCart={addToCart} />} />
              <Route path="/cart" element={<Cart items={activeCart} updateQuantity={updateQuantity} removeItem={removeItem} />} />
              <Route path="/about" element={<About />} />
              <Route path="/checkout" element={<div className="pt-32 px-4 text-center">Checkout Flow Coming Soon</div>} />
              <Route path="/account" element={<div className="pt-32 px-4 text-center">User Account Page Coming Soon</div>} />
            </Routes>
          </main>

          <Footer />

          <LoginModal 
            isOpen={isLoginModalOpen} 
            onClose={() => setIsLoginModalOpen(false)} 
            onLogin={handleLogin} 
          />
        </div>
      </Router>
    </AppErrorBoundary>
  );
}
