import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Plus, 
  List, 
  PieChart, 
  Wallet, 
  TrendingUp, 
  Coffee, 
  Car, 
  Home, 
  ShoppingBag, 
  Activity, 
  MoreHorizontal, 
  Smartphone,
  Search,
  LogOut,
  X,
  Sparkles,
  Loader2,
  Download,
  Moon,
  Sun,
  LogIn,
  UserPlus,
  CreditCard,
  Banknote,
  Target,
  AlertCircle,
  PiggyBank,
  CheckCircle2,
  Trash2,
  Bot
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithCustomToken, 
  signInAnonymously, 
  onAuthStateChanged,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  deleteDoc, 
  doc, 
  onSnapshot,
  query,
  setDoc
} from 'firebase/firestore';

// --- Configuration ---

const CATEGORIES = {
    food: { id: 'food', label: 'Food & Drink', icon: Coffee, color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400', hex: '#ea580c', keywords: ['coffee', 'latte', 'burger', 'pizza', 'lunch', 'dinner', 'breakfast', 'restaurant', 'cafe', 'sushi', 'taco', 'starbucks', 'mcdonalds', 'groceries', 'milk', 'bread', 'snack'] },
    transport: { id: 'transport', label: 'Transport', icon: Car, color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400', hex: '#2563eb', keywords: ['uber', 'lyft', 'taxi', 'bus', 'train', 'metro', 'subway', 'fuel', 'gas', 'parking', 'flight', 'plane', 'ticket', 'toll'] },
    housing: { id: 'housing', label: 'Housing', icon: Home, color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400', hex: '#9333ea', keywords: ['rent', 'mortgage', 'electric', 'water', 'utility', 'internet', 'wifi', 'repair', 'clean', 'furniture', 'bill'] },
    shopping: { id: 'shopping', label: 'Shopping', icon: ShoppingBag, color: 'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400', hex: '#db2777', keywords: ['clothes', 'shoes', 'amazon', 'gift', 'electronics', 'game', 'book', 'store', 'mall'] },
    health: { id: 'health', label: 'Health', icon: Activity, color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400', hex: '#16a34a', keywords: ['gym', 'doctor', 'pharmacy', 'medicine', 'pill', 'checkup', 'dentist', 'yoga', 'fitness'] },
    tech: { id: 'tech', label: 'Tech & Subs', icon: Smartphone, color: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400', hex: '#0891b2', keywords: ['netflix', 'spotify', 'apple', 'google', 'phone', 'mobile', 'app', 'software', 'subscription', 'hulu', 'chatgpt'] },
    misc: { id: 'misc', label: 'Misc', icon: MoreHorizontal, color: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300', hex: '#9ca3af', keywords: [] }
};

const CARD_GRADIENTS = [
    'from-slate-700 to-slate-900',
    'from-blue-600 to-blue-800',
    'from-indigo-600 to-purple-700',
    'from-emerald-600 to-teal-800',
    'from-rose-600 to-pink-800',
    'from-amber-500 to-orange-700'
];

// --- Firebase Initialization ---
// This tells the app to look for the variables you just put in the .env file
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Unique ID for your production database path
const appId = 'smart-track-prod'; 

// --- Gemini API Helper ---
// You will add your Gemini Key to the .env file later
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

const callGemini = async (prompt, systemInstruction = "") => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
    const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        systemInstruction: { parts: [{ text: systemInstruction }] }
    };

    let delay = 1000;
    for (let i = 0; i < 5; i++) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                if (response.status === 429) throw new Error('Too many requests');
                const errText = await response.text();
                throw new Error(`API Error: ${response.status} ${errText}`);
            }
            const data = await response.json();
            return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        } catch (error) {
            if (i === 4) throw error;
            await new Promise(r => setTimeout(r, delay));
            delay *= 2;
        }
    }
};

// --- Helpers ---
const getLocalDateString = (dateObj = new Date()) => {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// --- Components ---

const ProgressBar = ({ current, max, label, colorClass = "bg-blue-500", showStatus = true }) => {
    const percentage = max > 0 ? Math.min((current / max) * 100, 100) : 0;
    const isExceeded = current > max && max > 0;
    const isWarning = percentage > 80 && !isExceeded;
    
    let barColor = colorClass;
    if (isExceeded) barColor = "bg-red-500";
    else if (isWarning) barColor = "bg-yellow-500";

    return (
        <div className="w-full">
            <div className="flex justify-between items-end mb-1">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{label}</span>
                <span className={`text-xs font-bold ${isExceeded ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'}`}>
                    ₹{current.toFixed(0)} <span className="text-gray-400 font-normal">/ ₹{max || 0}</span>
                </span>
            </div>
            <div className="h-2.5 w-full bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div 
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${percentage}%` }}
                ></div>
            </div>
            {showStatus && (
                <div className="flex justify-end mt-1">
                    {isExceeded ? (
                        <span className="text-[10px] text-red-500 flex items-center gap-1 font-bold"><AlertCircle size={10} /> Exceeded</span>
                    ) : isWarning ? (
                        <span className="text-[10px] text-yellow-500 flex items-center gap-1 font-bold"><AlertCircle size={10} /> Near Limit</span>
                    ) : (
                        <span className="text-[10px] text-green-500 flex items-center gap-1 font-bold"><CheckCircle2 size={10} /> On Track</span>
                    )}
                </div>
            )}
        </div>
    );
};

const BarGraph = ({ data, isDark }) => {
    // Ensure maxVal is at least 1 to avoid division by zero, and prevent visual glitches
    const maxVal = Math.max(...data.map(d => d.value), 10); 
    
    return (
        <div className="h-48 flex items-end justify-between gap-2 pt-6 pb-2">
            {data.map((d, i) => {
                // Calculate height percentage carefully
                const heightPercent = Math.max((d.value / maxVal) * 100, 4); // Min 4% height so bar is visible
                
                return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer h-full justify-end">
                        <div className="relative w-full flex items-end justify-center h-full">
                            <div 
                                className="w-full bg-blue-500 dark:bg-blue-600 rounded-t-md transition-all duration-500 group-hover:bg-blue-400"
                                style={{ height: `${heightPercent}%` }}
                            ></div>
                            {/* Tooltip */}
                            <div className="absolute -top-8 bg-gray-800 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 shadow-lg pointer-events-none">
                                ₹{d.value.toFixed(0)}
                            </div>
                        </div>
                        <span className={`text-[10px] font-medium uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {d.label}
                        </span>
                    </div>
                );
            })}
        </div>
    );
};

const DonutChart = ({ data, isDark }) => {
    const chartData = data.filter(d => d.value > 0).sort((a, b) => b.value - a.value);
    const total = chartData.reduce((acc, curr) => acc + curr.value, 0);

    let currentAngle = 0;
    const slices = chartData.map(slice => {
        const percent = slice.value / total;
        const startAngle = currentAngle;
        // eslint-disable-next-line react-hooks/immutability
        currentAngle += percent * 360;
        return { ...slice, percent, startAngle };
    });

    if (total === 0) return (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
            <PieChart size={48} className="mb-2 opacity-20" />
            <p className="text-sm">No spending data</p>
        </div>
    );

    return (
        <div className="relative w-48 h-48 mx-auto my-4">
            <svg viewBox="0 0 100 100" className="transform -rotate-90 w-full h-full">
                {slices.map((slice, i) => {
                    const dashArray = 2 * Math.PI * 40;
                    const dashOffset = dashArray * (1 - slice.percent);
                    return (
                        <circle
                            key={i}
                            r="40"
                            cx="50"
                            cy="50"
                            fill="transparent"
                            stroke={slice.color}
                            strokeWidth="15"
                            strokeDasharray={dashArray}
                            strokeDashoffset={dashOffset}
                            transform={`rotate(${slice.startAngle} 50 50)`}
                            className="transition-all duration-500 ease-out hover:opacity-80"
                        />
                    );
                })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xs text-gray-400 uppercase font-bold">Total</span>
                <span className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>₹{total.toFixed(0)}</span>
            </div>
        </div>
    );
};

const AuthScreen = ({ isDark }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleAuth = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
            }
        } catch (err) {
            setError(err.message.replace('Firebase: ', ''));
        } finally {
            setIsLoading(false);
        }
    };

    const handleGuest = async () => {
        setIsLoading(true);
        try {
            await signInAnonymously(auth);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-200 ${isDark ? 'bg-slate-900' : 'bg-[#f3f4f6]'}`}>
            <div className={`w-full max-w-md p-8 rounded-3xl shadow-2xl ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-gray-100'}`}>
                <div className="text-center mb-8">
                    <div className="inline-flex p-4 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 text-white mb-4 shadow-lg shadow-blue-500/30">
                        <Wallet size={36} />
                    </div>
                    <h1 className={`text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {isLogin ? 'Welcome Back' : 'Join SmartTrack'}
                    </h1>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {isLogin ? 'Control your finances with AI insights' : 'Start your smart financial journey today'}
                    </p>
                </div>

                {error && (
                    <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 text-sm flex items-center gap-2">
                        <span className="font-bold">Error:</span> {error}
                    </div>
                )}

                <form onSubmit={handleAuth} className="space-y-4">
                    <div>
                        <input 
                            type="email" 
                            required 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={`w-full px-5 py-4 rounded-xl border focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-white placeholder-gray-400' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                            placeholder="Email address"
                            aria-label="Email address"
                        />
                    </div>
                    <div>
                        <input 
                            type="password" 
                            required 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`w-full px-5 py-4 rounded-xl border focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-white placeholder-gray-400' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                            placeholder="Password"
                            aria-label="Password"
                        />
                    </div>

                    <button 
                        type="submit" 
                        disabled={isLoading}
                        className="w-full py-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/30 flex justify-center items-center gap-2 text-lg"
                    >
                        {isLoading ? <Loader2 className="animate-spin" /> : (isLogin ? <LogIn size={20} /> : <UserPlus size={20} />)}
                        {isLogin ? 'Sign In' : 'Create Account'}
                    </button>
                </form>

                <div className="mt-8 flex flex-col gap-5">
                    <button 
                        onClick={handleGuest}
                        className={`w-full py-3.5 font-bold rounded-xl border-2 transition-all flex justify-center items-center gap-2 ${isDark ? 'border-slate-600 hover:bg-slate-700 text-gray-300' : 'border-gray-200 hover:bg-gray-50 text-gray-600'}`}
                    >
                        Continue as Guest
                    </button>

                    <p className={`text-center text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {isLogin ? "New here? " : "Already have an account? "}
                        <button 
                            onClick={() => setIsLogin(!isLogin)}
                            className="text-blue-600 hover:text-blue-500 font-bold transition-colors"
                        >
                            {isLogin ? 'Sign Up' : 'Log In'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    )
}

const AIAdvisorModal = ({ isOpen, onClose, transactions, isDark }) => {
    const [analysis, setAnalysis] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isOpen && transactions.length > 0) {
            generateAnalysis();
        } else if (isOpen) {
            setAnalysis("Not enough data to generate insights yet. Add some expenses!");
            setLoading(false);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    const generateAnalysis = async () => {
        setLoading(true);
        const recent = transactions.slice(0, 20).map(t => 
            `${t.date}: ${t.description} (${t.amount}, ${t.category})`
        ).join('\n');
        
        const prompt = `Analyze these expenses:\n${recent}\n
        1. Identify the highest spending category.
        2. Point out any unusual or large transactions.
        3. Give 3 specific, actionable tips to save money based on this data.
        4. Use a friendly, encouraging tone.
        Format with clear headings and bullet points.`;

        try {
            const result = await callGemini(prompt);
            setAnalysis(result);
        } catch (e) { // eslint-disable-line no-unused-vars
            setAnalysis("Sorry, I couldn't generate the analysis right now.");
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
            <div className={`w-full max-w-lg max-h-[80vh] overflow-y-auto p-6 rounded-3xl shadow-2xl relative ${isDark ? 'bg-slate-800 text-white' : 'bg-white text-gray-800'}`}>
                <button onClick={onClose} aria-label="Close modal" className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700"><X size={20} /></button>
                
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
                        <Bot size={28} />
                    </div>
                    <h2 className="text-xl font-bold">Spending Manager</h2>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-12">
                        <Loader2 className="animate-spin text-blue-500 mb-4" size={40} />
                        <p className="text-sm opacity-70">Crunching your numbers...</p>
                    </div>
                ) : (
                    <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed whitespace-pre-wrap">
                        {analysis}
                    </div>
                )}
            </div>
        </div>
    );
};

export default function App() {
    // --- State ---
    const [user, setUser] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [creditCards, setCreditCards] = useState([]);
    const [settings, setSettings] = useState({ income: 0, creditLimit: 0, overallBudget: 0, categoryBudgets: {} });
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState('dashboard'); 
    const [isAddingCard, setIsAddingCard] = useState(false);
    const [newCardName, setNewCardName] = useState('');
    const [newCardLimit, setNewCardLimit] = useState('');
    const [showAIModal, setShowAIModal] = useState(false);
    
    // Theme State
    const [isDarkMode, setIsDarkMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('theme') === 'dark';
        }
        return false;
    });

    // Filtering State
    const [filterType] = useState('all');

    // Form State
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('misc');
    const [paymentMethod, setPaymentMethod] = useState('daily');
    const [selectedCardId, setSelectedCardId] = useState('');
    const [date, setDate] = useState(getLocalDateString());

    // AI Features State
    const [isSmartInputMode, setIsSmartInputMode] = useState(false);
    const [smartInputValue, setSmartInputValue] = useState('');
    const [isAiProcessing, setIsAiProcessing] = useState(false);

    // --- Authentication ---
    useEffect(() => {
        const initAuth = async () => {
            // eslint-disable-next-line no-undef
            if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                // eslint-disable-next-line no-undef
                await signInWithCustomToken(auth, __initial_auth_token);
            } 
        };
        initAuth();
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            if (!currentUser) setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    // --- Data Fetching ---
    useEffect(() => {
        if (!user) {
            setTransactions([]);
            setCreditCards([]);
            setSettings({ income: 0, creditLimit: 0, overallBudget: 0, categoryBudgets: {} });
            return;
        }
        
        // Fetch Transactions
        const q = query(collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'));
        const unsubscribeTrans = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            data.sort((a, b) => new Date(b.date) - new Date(a.date));
            setTransactions(data);
        });

        // Fetch Credit Cards
        const cardsQ = query(collection(db, 'artifacts', appId, 'users', user.uid, 'creditCards'));
        const unsubscribeCards = onSnapshot(cardsQ, (snapshot) => {
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCreditCards(data);
        });

        // Fetch Settings
        const settingsRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'preferences');
        const unsubscribeSettings = onSnapshot(settingsRef, (docSnap) => {
            if (docSnap.exists()) {
                setSettings(docSnap.data());
            }
            setLoading(false);
        });

        return () => {
            unsubscribeTrans();
            unsubscribeCards();
            unsubscribeSettings();
        };
    }, [user]);

    // --- Theme Handling ---
    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    }, [isDarkMode]);

    const toggleTheme = () => setIsDarkMode(!isDarkMode);

    const handleSignOut = async () => {
        try {
            await signOut(auth);
            setView('dashboard'); 
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    };

    // --- Data Helpers ---
    const updateSettings = async (newSettings) => {
        if (!user) return;
        try {
            await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'preferences'), { ...settings, ...newSettings });
        } catch (e) {
            console.error("Error updating settings:", e);
        }
    };

    // --- Computed Data ---
    const filteredTransactions = useMemo(() => {
        if (filterType === 'all') return transactions;
        return transactions.filter(t => t.paymentMethod === filterType || (!t.paymentMethod && filterType === 'daily'));
    }, [transactions, filterType]);

    // Monthly Logic
    const currentMonthTransactions = useMemo(() => {
        const now = new Date();
        return transactions.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });
    }, [transactions]);

    const thisMonthSpent = useMemo(() => currentMonthTransactions.reduce((acc, t) => acc + t.amount, 0), [currentMonthTransactions]);
    
    // Weekly Data for Chart
    const weeklyData = useMemo(() => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const result = [];
        const today = new Date();
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dayStr = getLocalDateString(d);
            const val = filteredTransactions
                .filter(t => t.date.startsWith(dayStr))
                .reduce((acc, t) => acc + t.amount, 0);
            result.push({ label: days[d.getDay()], value: val });
        }
        return result;
    }, [filteredTransactions]);

    // Category Data for Pie Chart
    const categoryData = useMemo(() => {
        const map = {};
        filteredTransactions.forEach(t => {
            if (!map[t.category]) map[t.category] = 0;
            map[t.category] += t.amount;
        });
        return Object.entries(map).map(([key, value]) => ({
            name: CATEGORIES[key]?.label || key,
            value,
            color: CATEGORIES[key]?.hex || '#ccc'
        }));
    }, [filteredTransactions]);

    // Grouping for Transactions View
    const groupedTransactions = useMemo(() => {
        const groups = {};
        filteredTransactions.forEach(t => {
            const date = new Date(t.date);
            const key = `${date.getFullYear()}-${date.getMonth()}`;
            if (!groups[key]) {
                groups[key] = {
                    label: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                    total: 0,
                    items: []
                };
            }
            groups[key].items.push(t);
            groups[key].total += t.amount;
        });
        return Object.values(groups).sort((a, b) => {
            const dateA = new Date(a.items[0].date);
            const dateB = new Date(b.items[0].date);
            return dateB - dateA;
        });
    }, [filteredTransactions]);

    // --- Handlers ---
    const handleAddTransaction = async (e) => {
        e.preventDefault();
        if (!user || !amount || !description) return;
        
        // Basic Validation
        if (paymentMethod === 'credit' && !selectedCardId && creditCards.length > 0) {
            alert("Please select a credit card.");
            return;
        }

        try {
            await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'), {
                description,
                amount: parseFloat(amount),
                category,
                paymentMethod,
                cardId: paymentMethod === 'credit' ? selectedCardId : null,
                date: new Date(date).toISOString(),
                createdAt: new Date().toISOString()
            });
            setDescription('');
            setAmount('');
            setCategory('misc');
            setPaymentMethod('daily');
            setSelectedCardId('');
            setSmartInputValue('');
            setIsSmartInputMode(false);
            setDate(getLocalDateString());
            setView('dashboard'); 
        } catch (error) {
            console.error("Error adding document: ", error);
        }
    };

    const handleAddCard = async (e) => {
        e.preventDefault();
        if (!newCardName || !newCardLimit) return;
        try {
            await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'creditCards'), {
                name: newCardName,
                limit: parseFloat(newCardLimit),
                color: CARD_GRADIENTS[creditCards.length % CARD_GRADIENTS.length],
                createdAt: new Date().toISOString()
            });
            setNewCardName('');
            setNewCardLimit('');
            setIsAddingCard(false);
        } catch (error) {
            console.error("Error adding card:", error);
        }
    };

    const handleDeleteCard = async (id) => {
        if (confirm("Delete this card? History will remain but card will be removed from list.")) {
            try {
                await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'creditCards', id));
            } catch (e) {
                console.error("Error deleting card", e);
            }
        }
    }

    const handleDelete = async (id) => {
        if (!user) return;
        try {
            await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', id));
        } catch (error) {
            console.error("Error removing document: ", error);
        }
    };

    const exportToCSV = () => {
        const headers = ["Date", "Description", "Category", "Payment Method", "Card Name", "Amount (INR)"];
        const csvContent = [
            headers.join(","),
            ...filteredTransactions.map(t => {
                const card = creditCards.find(c => c.id === t.cardId);
                return [
                    new Date(t.date).toLocaleDateString(),
                    `"${t.description.replace(/"/g, '""')}"`,
                    CATEGORIES[t.category]?.label || 'Misc',
                    t.paymentMethod === 'credit' ? 'Credit Card' : 'Daily/Cash',
                    card ? card.name : '-',
                    t.amount
                ].join(",")
            })
        ].join("\n");

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", `smart_track_export_${new Date().toISOString().slice(0,10)}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    // --- AI Handlers ---
    const handleSmartInputSubmit = async () => {
        if (!smartInputValue.trim()) return;
        setIsAiProcessing(true);
        const today = getLocalDateString();
        const y = new Date(); y.setDate(y.getDate() - 1);
        const yesterday = getLocalDateString(y);
        const cardNames = creditCards.map(c => c.name).join(", ");
        
        const systemPrompt = `You are a financial assistant. Extract transaction details. 
        Categories: ${Object.keys(CATEGORIES).join(', ')}. 
        Cards available: [${cardNames}].
        If input mentions a card name (like 'HDFC', 'Amex', 'Credit'), set paymentMethod to 'credit' and extract 'cardName'. 
        Else default paymentMethod 'daily'. 
        Return JSON: { "amount": number, "description": "string", "category": "string", "paymentMethod": "string", "cardName": "string", "date": "YYYY-MM-DD" }. 
        If no date, use ${today}. If 'yesterday', use ${yesterday}.`;

        try {
            const result = await callGemini(smartInputValue, systemPrompt);
            const jsonStr = result.replace(/```json/g, '').replace(/```/g, '').trim();
            const data = JSON.parse(jsonStr);
            
            if (data.amount) setAmount(data.amount);
            if (data.description) setDescription(data.description);
            if (data.category && CATEGORIES[data.category]) setCategory(data.category);
            if (data.paymentMethod) setPaymentMethod(data.paymentMethod);
            if (data.date) setDate(data.date);
            
            // Intelligent Card Selection
            if (data.paymentMethod === 'credit' && data.cardName) {
                const matchedCard = creditCards.find(c => 
                    c.name.toLowerCase().includes(data.cardName.toLowerCase())
                );
                if (matchedCard) {
                    setSelectedCardId(matchedCard.id);
                }
            }
            
            setIsSmartInputMode(false); 
        } catch (error) { 
            console.error("AI parse error", error);
            alert("Could not process text. Please try again."); 
        } finally { 
            setIsAiProcessing(false); 
        }
    };

    if (loading) return <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-slate-900' : 'bg-[#f3f4f6]'}`}><Loader2 className="animate-spin text-blue-600" size={48} /></div>;
    if (!user) return <AuthScreen isDark={isDarkMode} />;

    return (
        <div className={`flex flex-col h-screen font-sans overflow-hidden transition-colors duration-200 ${isDarkMode ? 'dark' : ''}`}>
            <style>{`
                .glass-nav { background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(10px); border-top: 1px solid rgba(0,0,0,0.05); }
                .dark .glass-nav { background: rgba(30, 41, 59, 0.9); border-top: 1px solid rgba(255,255,255,0.05); }
                .add-btn-shadow { box-shadow: 0 4px 14px 0 rgba(37, 99, 235, 0.4); }
                ::-webkit-scrollbar { width: 6px; }
                ::-webkit-scrollbar-track { background: transparent; }
                ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
            `}</style>

            <div className="flex flex-col w-full h-full bg-[#f3f4f6] dark:bg-slate-900 text-gray-800 dark:text-white relative">
                
                {/* --- Top Navbar --- */}
                <header className="h-16 flex-none bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-gray-200 dark:border-slate-700 z-30 sticky top-0">
                    <div className="max-w-3xl mx-auto px-4 h-full flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="bg-gradient-to-tr from-blue-600 to-cyan-500 p-1.5 rounded-lg text-white shadow-sm">
                                <Wallet size={20} />
                            </div>
                            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                                SmartTrack
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button onClick={toggleTheme} aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"} className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-500 dark:text-gray-400 transition-colors">
                                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                            </button>
                            <div className="h-6 w-px bg-gray-200 dark:bg-slate-700 mx-1"></div>
                            <button onClick={handleSignOut} aria-label="Sign out" className="p-2.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors">
                                <LogOut size={20} />
                            </button>
                        </div>
                    </div>
                </header>

                {/* --- Main Content --- */}
                <main className="flex-1 overflow-y-auto pb-24 scroll-smooth">
                    <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
                        {/* VIEW HEADER */}
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800 dark:text-white capitalize tracking-tight">
                                    {view === 'cards' ? 'Credit Cards' : view}
                                </h2>
                                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                                    {view === 'dashboard' && 'Overview & Stats'}
                                    {view === 'history' && 'Spending History'}
                                    {view === 'cards' && 'Manage Cards & Limits'}
                                    {view === 'budgets' && 'Plans & Goals'}
                                    {view === 'add' && 'New Entry'}
                                </p>
                            </div>
                            {view === 'dashboard' && (
                                <div className="flex flex-col items-end gap-2">
                                    <div className="text-right">
                                        <p className="text-xs text-gray-400">Balance</p>
                                        <p className={`font-bold text-lg ${(settings.income - thisMonthSpent) < 0 ? 'text-red-500' : 'text-green-500'}`}>
                                            ₹{(settings.income - thisMonthSpent).toFixed(0)}
                                        </p>
                                    </div>
                                    <button 
                                        onClick={exportToCSV} 
                                        className="flex items-center gap-1 text-xs font-bold bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-800/50 transition-colors"
                                    >
                                        <Download size={12} /> Download Report
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* DASHBOARD */}
                        {view === 'dashboard' && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-cyan-600 rounded-3xl p-6 text-white shadow-xl shadow-blue-500/20">
                                    <div className="absolute top-0 right-0 p-6 opacity-10"><Wallet size={120} /></div>
                                    <div className="relative z-10">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="text-blue-100 text-sm font-medium mb-1">Total Spent This Month</p>
                                                <h3 className="text-4xl font-extrabold tracking-tight mb-6">₹{thisMonthSpent.toFixed(2)}</h3>
                                            </div>
                                            {filterType !== 'all' && (
                                                <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                                                    {filterType === 'credit' ? <CreditCard size={24} /> : <Banknote size={24} />}
                                                </div>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3">
                                                <div className="text-xs text-blue-200 mb-1">Income</div>
                                                <div className="font-bold text-lg">₹{settings.income || 0}</div>
                                            </div>
                                            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3">
                                                <div className="text-xs text-blue-200 mb-1">Entries</div>
                                                <div className="font-bold text-lg">{currentMonthTransactions.length}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                                        <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
                                            <TrendingUp size={16} className="text-blue-500" /> Weekly Activity
                                        </h3>
                                        <BarGraph data={weeklyData} isDark={isDarkMode} />
                                    </div>
                                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                                        <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
                                            <PieChart size={16} className="text-purple-500" /> Category Breakdown
                                        </h3>
                                        <DonutChart data={categoryData} isDark={isDarkMode} />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* HISTORY (Transactions) */}
                        {view === 'history' && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="bg-white dark:bg-slate-800 p-2 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 flex gap-2">
                                    <div className="relative flex-1">
                                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                        <input 
                                            type="text" 
                                            placeholder="Search..." 
                                            aria-label="Search transactions"
                                            className="w-full pl-10 pr-4 py-3 rounded-xl bg-transparent text-sm focus:outline-none text-gray-800 dark:text-white placeholder-gray-400" 
                                        />
                                    </div>
                                </div>

                                {groupedTransactions.length === 0 ? (
                                    <div className="py-20 text-center text-gray-400">No transactions found.</div>
                                ) : (
                                    groupedTransactions.map((group) => (
                                        <div key={group.label} className="space-y-2">
                                            <div className="flex items-center justify-between px-2">
                                                <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider sticky top-0 bg-[#f3f4f6] dark:bg-slate-900 py-1 z-10">{group.label}</h3>
                                                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded-md">Total: ₹{group.total.toFixed(2)}</span>
                                            </div>
                                            <div className="space-y-3">
                                                {group.items.map((t) => {
                                                    const card = creditCards.find(c => c.id === t.cardId);
                                                    const CatIcon = CATEGORIES[t.category]?.icon || MoreHorizontal;
                                                    return (
                                                    <div key={t.id} className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 flex items-center justify-between">
                                                        <div className="flex items-center gap-4">
                                                            <div className={`p-3 rounded-2xl ${CATEGORIES[t.category]?.color || 'bg-gray-100'}`}><CatIcon size={20} /></div>
                                                            <div>
                                                                <p className="font-bold text-gray-800 dark:text-white text-sm">{t.description}</p>
                                                                <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mt-0.5">
                                                                    <span>{new Date(t.date).toLocaleDateString()}</span>
                                                                    <span>•</span>
                                                                    <span className="capitalize">{CATEGORIES[t.category]?.label}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex flex-col items-end gap-1">
                                                            <span className="font-bold text-gray-800 dark:text-white">-₹{t.amount.toFixed(2)}</span>
                                                            <div className="flex items-center gap-2">
                                                                {t.paymentMethod === 'credit' 
                                                                    ? <div className="text-[10px] bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                                                                        <CreditCard size={8}/> {card ? card.name : 'Credit'}
                                                                      </div>
                                                                    : <div className="text-[10px] bg-green-100 text-green-600 px-1.5 py-0.5 rounded font-bold flex items-center gap-1"><Banknote size={8}/> Daily</div>
                                                                }
                                                                <button onClick={() => handleDelete(t.id)} aria-label="Delete transaction" className="text-gray-300 hover:text-red-500 transition-colors"><X size={14}/></button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )})}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {/* CARDS VIEW */}
                        {view === 'cards' && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="flex justify-between items-center">
                                    <h3 className="font-bold text-gray-800 dark:text-white">Your Cards</h3>
                                    <button 
                                        onClick={() => setIsAddingCard(!isAddingCard)} 
                                        className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700"
                                    >
                                        <Plus size={14} /> Add Card
                                    </button>
                                </div>

                                {isAddingCard && (
                                    <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 animate-in slide-in-from-top-2">
                                        <div className="flex gap-3 mb-3">
                                            <input type="text" value={newCardName} onChange={(e) => setNewCardName(e.target.value)} placeholder="Card Name (e.g. HDFC)" className="flex-1 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm outline-none" />
                                            <input type="number" value={newCardLimit} onChange={(e) => setNewCardLimit(e.target.value)} placeholder="Limit" className="w-24 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm outline-none" />
                                        </div>
                                        <button onClick={handleAddCard} className="w-full py-2 bg-blue-600 text-white text-sm font-bold rounded-xl">Save Card</button>
                                    </div>
                                )}

                                <div className="grid gap-4">
                                    {creditCards.length === 0 && !isAddingCard ? (
                                        <div className="text-center py-10 bg-gray-50 dark:bg-slate-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-slate-700">
                                            <CreditCard className="mx-auto text-gray-300 dark:text-slate-600 mb-2" size={40} />
                                            <p className="text-gray-500 dark:text-gray-400 text-sm">No cards added yet.</p>
                                        </div>
                                    ) : (
                                        creditCards.map((card, idx) => {
                                            const cardSpend = currentMonthTransactions.filter(t => t.cardId === card.id).reduce((acc, t) => acc + t.amount, 0);
                                            return (
                                                <div key={card.id} className={`relative overflow-hidden bg-gradient-to-br ${card.color || 'from-gray-700 to-gray-900'} rounded-2xl p-5 text-white shadow-lg`}>
                                                    <div className="flex justify-between items-start mb-6">
                                                        <div>
                                                            <h4 className="font-bold text-lg">{card.name}</h4>
                                                            <p className="text-xs opacity-70">**** **** **** {1000 + idx}</p>
                                                        </div>
                                                        <button onClick={() => handleDeleteCard(card.id)} aria-label={`Delete card ${card.name}`} className="opacity-50 hover:opacity-100"><Trash2 size={16} /></button>
                                                    </div>
                                                    <div className="space-y-2">
                                                        <div className="flex justify-between text-xs font-medium opacity-90">
                                                            <span>Used: ₹{cardSpend.toFixed(0)}</span>
                                                            <span>Limit: ₹{card.limit}</span>
                                                        </div>
                                                        <div className="h-1.5 w-full bg-black/30 rounded-full overflow-hidden">
                                                            <div className={`h-full rounded-full ${cardSpend > card.limit ? 'bg-red-400' : 'bg-white/80'}`} style={{ width: `${Math.min((cardSpend / card.limit) * 100, 100)}%` }}></div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    )}
                                </div>
                            </div>
                        )}

                        {/* BUDGETS VIEW */}
                        {view === 'budgets' && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                {/* Income & Overview */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                                        <div className="flex items-center gap-2 mb-4 text-green-600 dark:text-green-400">
                                            <PiggyBank size={20} />
                                            <h3 className="font-bold text-sm uppercase tracking-wider">Monthly Income</h3>
                                        </div>
                                        <input 
                                            type="number" 
                                            value={settings.income || ''}
                                            onChange={(e) => updateSettings({ income: parseFloat(e.target.value) })}
                                            placeholder="Set Income"
                                            className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl px-4 py-3 text-lg font-bold text-gray-800 dark:text-white focus:ring-2 focus:ring-green-500 outline-none"
                                        />
                                    </div>
                                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                                        <div className="flex items-center gap-2 mb-4 text-blue-600 dark:text-blue-400">
                                            <Target size={20} />
                                            <h3 className="font-bold text-sm uppercase tracking-wider">Overall Budget</h3>
                                        </div>
                                        <input 
                                            type="number" 
                                            value={settings.overallBudget || ''}
                                            onChange={(e) => updateSettings({ overallBudget: parseFloat(e.target.value) })}
                                            placeholder="Set Total Budget"
                                            className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl px-4 py-3 text-lg font-bold text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                {/* Progress Bars */}
                                <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                                    <h3 className="font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2 text-sm uppercase tracking-wider">
                                        <Activity size={16} className="text-blue-500" /> Budget Tracking
                                    </h3>
                                    
                                    <div className="space-y-6">
                                        <ProgressBar current={thisMonthSpent} max={settings.overallBudget} label="Total Monthly Budget" colorClass="bg-blue-600" />
                                        
                                        <div className="h-px bg-gray-100 dark:bg-slate-700 my-4"></div>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Category Budgets</p>
                                        
                                        <div className="space-y-5">
                                            {Object.values(CATEGORIES).map(cat => {
                                                const catSpend = currentMonthTransactions.filter(t => t.category === cat.id).reduce((acc, t) => acc + t.amount, 0);
                                                const catBudget = settings.categoryBudgets?.[cat.id] || 0;
                                                
                                                return (
                                                    <div key={cat.id} className="space-y-2">
                                                        <div className="flex justify-between items-center">
                                                            <div className="flex items-center gap-2">
                                                                <div className={`p-1.5 rounded-lg ${cat.color}`}><cat.icon size={12} /></div>
                                                                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{cat.label}</span>
                                                            </div>
                                                            <input 
                                                                type="number"
                                                                placeholder="Set Limit"
                                                                className="w-20 text-right bg-transparent border-b border-gray-200 dark:border-slate-600 text-xs focus:outline-none focus:border-blue-500 text-gray-500"
                                                                value={catBudget || ''}
                                                                onChange={(e) => {
                                                                    const newBudgets = { ...settings.categoryBudgets, [cat.id]: parseFloat(e.target.value) };
                                                                    updateSettings({ categoryBudgets: newBudgets });
                                                                }}
                                                            />
                                                        </div>
                                                        {catBudget > 0 && <ProgressBar current={catSpend} max={catBudget} label="" colorClass="bg-cyan-500" showStatus={false} />}
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ADD EXPENSE */}
                        {view === 'add' && (
                            <div className="animate-in zoom-in-95 duration-300">
                                <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-lg border border-gray-100 dark:border-slate-700 p-6 md:p-8">
                                    <div className="flex justify-between items-center mb-8">
                                        <h3 className="text-lg font-bold text-gray-800 dark:text-white">New Entry</h3>
                                        <button onClick={() => setIsSmartInputMode(!isSmartInputMode)} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border ${isSmartInputMode ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/30' : 'bg-gray-50 dark:bg-slate-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-600'}`}>
                                            <Sparkles size={14} /> AI Magic
                                        </button>
                                    </div>
                                    {isSmartInputMode ? (
                                        <div className="space-y-6">
                                            <textarea value={smartInputValue} onChange={(e) => setSmartInputValue(e.target.value)} placeholder='e.g., "Paid ₹1200 for Pizza Hut last night with HDFC Card"' className="w-full bg-gray-50 dark:bg-slate-900 border-2 border-blue-100 dark:border-slate-700 rounded-2xl p-4 text-gray-800 dark:text-white focus:outline-none focus:border-blue-500 min-h-[120px] font-medium resize-none" />
                                            <button onClick={handleSmartInputSubmit} disabled={!smartInputValue || isAiProcessing} className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-all">
                                                {isAiProcessing ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />} Process
                                            </button>
                                        </div>
                                    ) : (
                                        <form onSubmit={handleAddTransaction} className="space-y-6">
                                            <div className="flex bg-gray-100 dark:bg-slate-700 p-1 rounded-2xl">
                                                <button type="button" onClick={() => setPaymentMethod('daily')} className={`flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${paymentMethod === 'daily' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500'}`}><Banknote size={16} /> Daily</button>
                                                <button type="button" onClick={() => setPaymentMethod('credit')} className={`flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${paymentMethod === 'credit' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500'}`}><CreditCard size={16} /> Credit Card</button>
                                            </div>
                                            
                                            {/* Card Selection Logic */}
                                            {paymentMethod === 'credit' && (
                                                <div className="animate-in fade-in slide-in-from-top-1">
                                                    {creditCards.length > 0 ? (
                                                        <div>
                                                            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">Select Card</label>
                                                            <div className="grid grid-cols-2 gap-2">
                                                                {creditCards.map(card => (
                                                                    <button
                                                                        key={card.id}
                                                                        type="button"
                                                                        onClick={() => setSelectedCardId(card.id)}
                                                                        className={`p-3 rounded-xl border-2 text-sm font-bold text-left transition-all ${selectedCardId === card.id ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' : 'border-transparent bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300'}`}
                                                                    >
                                                                        {card.name}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 text-sm rounded-xl border border-yellow-200 dark:border-yellow-800">
                                                            No cards found. Please add a card in the "Cards" tab first.
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            <div>
                                                <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xl">₹</span><input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount" className="w-full pl-10 pr-4 py-4 bg-gray-50 dark:bg-slate-700 border-2 border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 rounded-2xl outline-none text-2xl font-bold text-gray-800 dark:text-white transition-all" placeholder="0.00" /></div>
                                            </div>
                                            <div><input type="text" required value={description} onChange={(e) => setDescription(e.target.value)} aria-label="Description" className="w-full px-4 py-4 bg-gray-50 dark:bg-slate-700 border-2 border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 rounded-2xl outline-none font-semibold text-gray-800 dark:text-white transition-all" placeholder="Description" /></div>
                                            <div className="grid grid-cols-3 gap-3">
                                                {Object.values(CATEGORIES).map(cat => (
                                                    <button
                                                        key={cat.id}
                                                        type="button"
                                                        onClick={() => setCategory(cat.id)}
                                                        aria-label={cat.label}
                                                        className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${category === cat.id ? `bg-blue-50 dark:bg-blue-900/20 border-blue-500 text-blue-700 dark:text-blue-400` : 'bg-white dark:bg-slate-800 border-transparent text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                                                    >
                                                        <cat.icon size={24} />
                                                        <span className="text-[10px] font-medium">{cat.label}</span>
                                                    </button>
                                                ))}
                                            </div>
                                            <button type="submit" className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 active:scale-[0.98] transition-all shadow-lg shadow-blue-500/30 text-lg">Save</button>
                                        </form>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </main>

                {/* --- Floating AI Button --- */}
                <button
                    onClick={() => setShowAIModal(true)}
                    className="fixed bottom-24 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
                    title="Ask AI Manager"
                    aria-label="Open AI Assistant"
                >
                    <Bot size={28} />
                </button>

                {/* --- AI Manager Modal --- */}
                <AIAdvisorModal 
                    isOpen={showAIModal} 
                    onClose={() => setShowAIModal(false)} 
                    transactions={transactions}
                    isDark={isDarkMode}
                />

                {/* --- Bottom Nav --- */}
                <nav className="glass-nav fixed bottom-0 left-0 right-0 h-20 pb-2 z-40 flex items-center justify-between px-6 md:justify-center md:gap-12">
                    <button onClick={() => setView('dashboard')} aria-current={view === 'dashboard' ? 'page' : undefined} className={`flex flex-col items-center gap-1 transition-colors ${view === 'dashboard' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}><LayoutDashboard size={24} /><span className="text-[10px] font-medium">Overview</span></button>
                    <button onClick={() => setView('history')} aria-current={view === 'history' ? 'page' : undefined} className={`flex flex-col items-center gap-1 transition-colors ${view === 'history' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}><List size={24} /><span className="text-[10px] font-medium">History</span></button>
                    <div className="relative -top-6"><button onClick={() => setView('add')} aria-label="Add new expense" aria-current={view === 'add' ? 'page' : undefined} className={`w-14 h-14 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-600 flex items-center justify-center text-white add-btn-shadow transition-transform hover:scale-105 active:scale-95 ${view === 'add' ? 'ring-4 ring-blue-100 dark:ring-blue-900' : ''}`}><Plus size={28} strokeWidth={3} /></button></div>
                    <button onClick={() => setView('cards')} aria-current={view === 'cards' ? 'page' : undefined} className={`flex flex-col items-center gap-1 transition-colors ${view === 'cards' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}><CreditCard size={24} /><span className="text-[10px] font-medium">Cards</span></button>
                    <button onClick={() => setView('budgets')} aria-current={view === 'budgets' ? 'page' : undefined} className={`flex flex-col items-center gap-1 transition-colors ${view === 'budgets' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}><Target size={24} /><span className="text-[10px] font-medium">Budgets</span></button>
                </nav>
            </div>
        </div>
    );
}