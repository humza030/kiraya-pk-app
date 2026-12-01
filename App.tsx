import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import {
  Poppins_300Light, Poppins_400Regular, Poppins_500Medium,
  Poppins_600SemiBold, Poppins_700Bold, Poppins_800ExtraBold,
} from '@expo-google-fonts/poppins';
import {
  Montserrat_600SemiBold, Montserrat_700Bold,
  Montserrat_800ExtraBold, Montserrat_900Black,
} from '@expo-google-fonts/montserrat';
import {
  SafeAreaView, View, Text as RNText, TextInput, ScrollView,
  TouchableOpacity, Image, StatusBar, StyleSheet, Dimensions,
  FlatList, KeyboardAvoidingView, Platform, ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

// ─── API config ───────────────────────────────────────────────────────────────
// For Expo Go on physical device: use your PC's local IP e.g. 'http://192.168.1.5:5000'
// For Android emulator: use 'http://10.0.2.2:5000'
// For iOS simulator:    use 'http://localhost:5000'
const API_BASE = 'http://10.0.2.2:5000/api';   // ← change to your PC IP if on real device

async function apiFetch(path: string, opts: RequestInit = {}, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((opts.headers as Record<string, string>) ?? {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

// ─── Brand tokens ────────────────────────────────────────────────────────────
const GREEN   = '#078847';
const GREEN_D = '#065f32';
const PALE    = '#EAF7EF';
const INK     = '#17251D';
const MUTED   = '#78847D';
const BORDER  = '#E0E9E3';
const BG      = '#F8FCF9';
const WHITE   = '#FFFFFF';
const RED     = '#E53935';
const GOLD    = '#B66B12';
const CHAT_ME = '#DDF4E5';
const { width: W, height: H } = Dimensions.get('window');

// ─── Typography wrapper ───────────────────────────────────────────────────────
function Text({ style, ...props }: any) {
  return <RNText {...props} style={[{ fontFamily: 'Poppins_400Regular', color: INK }, style]} />;
}

// ─── Screen type ─────────────────────────────────────────────────────────────
type Screen = 'splash' | 'onboarding' | 'login' | 'signup' | 'home' |
              'map' | 'listings' | 'details' | 'add' | 'chats' | 'chat' | 'profile';

// ─── Helper: format property for display ─────────────────────────────────────
function formatProperty(p: any) {
  const img = p.images?.[0]?.url ?? 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80';
  const price = `Rs. ${Number(p.price?.amount ?? 0).toLocaleString()}`;
  const beds  = p.bedrooms ? `${p.bedrooms} Bed${p.bedrooms > 1 ? 's' : ''}` : '';
  const baths = p.bathrooms ? `${p.bathrooms} Bath${p.bathrooms > 1 ? 's' : ''}` : '';
  const size  = p.area?.value ? `${p.area.value.toLocaleString()} ${p.area.unit ?? 'sqft'}` : '';
  return {
    id:    p._id,
    title: p.title,
    area:  `${p.location?.area ?? ''}, ${p.location?.city ?? ''}`,
    price, beds, baths, size,
    image: img,
    tag:   p.isFeatured ? 'Featured' : '',
    raw:   p,
  };
}

// ─── Mock / static data ───────────────────────────────────────────────────────
const CATEGORIES = [
  { name: 'Houses',     icon: 'home-outline',       color: '#E4F4E9', type: 'house' },
  { name: 'Flats',      icon: 'business-outline',   color: '#E7F0FF', type: 'apartment' },
  { name: 'Shops',      icon: 'storefront-outline',  color: '#FFF0E3', type: 'shop' },
  { name: 'Offices',    icon: 'briefcase-outline',   color: '#E8F4F5', type: 'office' },
  { name: 'Studios',    icon: 'bed-outline',         color: '#F2EAFE', type: 'studio' },
  { name: 'Villas',     icon: 'home',                color: '#FFF5D9', type: 'villa' },
  { name: 'Plots',      icon: 'map-outline',         color: '#EAF0F5', type: 'plot' },
  { name: 'More',       icon: 'apps-outline',        color: '#F1F3F2', type: '' },
];

const ONBOARD_PAGES = [
  { title: 'Find Your\nNext Rental', desc: 'Houses, Flats, Shops, Offices,\nFactories, Land and More.', icon: 'home', bg: '#E8F6ED', ic: GREEN },
  { title: 'Explore on Map', desc: 'Discover rental properties in your\ndesired city and area.', icon: 'location', bg: '#E7F0FF', ic: '#3B82F6' },
  { title: 'List Your\nProperty', desc: 'Upload your property for rent in\nminutes and reach thousands\nof renters.', icon: 'add-circle', bg: '#FFF0E3', ic: '#F57C00' },
];

// ─── Reusable UI ──────────────────────────────────────────────────────────────
function PrimaryBtn({ title, onPress, style, loading }: any) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.82} style={[s.btn, style]} disabled={loading}>
      {loading
        ? <ActivityIndicator color={WHITE} size="small" />
        : <Text style={s.btnText}>{title}</Text>}
    </TouchableOpacity>
  );
}

function OutlineBtn({ title, onPress, style }: any) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.82} style={[s.btnOutline, style]}>
      <Text style={s.btnOutlineText}>{title}</Text>
    </TouchableOpacity>
  );
}

function Header({ title, onBack, right }: any) {
  return (
    <View style={s.header}>
      <TouchableOpacity onPress={onBack} style={s.iconBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Ionicons name="chevron-back" size={24} color={INK} />
      </TouchableOpacity>
      <Text style={s.headerTitle}>{title}</Text>
      {right ?? <View style={{ width: 40 }} />}
    </View>
  );
}

function SearchBar({ value, onChange, placeholder = 'Search city, area or property...' }: any) {
  return (
    <View style={s.searchBar}>
      <Ionicons name="search" size={18} color={MUTED} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#98A39C"
        style={s.searchInput}
      />
      <Ionicons name="mic-outline" size={18} color={GREEN} />
    </View>
  );
}

function LangToggle({ lang, setLang }: any) {
  return (
    <TouchableOpacity onPress={() => setLang(lang === 'EN' ? 'اردو' : 'EN')} style={s.langPill}>
      <Text style={s.langText}>EN</Text>
      <View style={[s.langActive, lang === 'EN' && s.langActiveLeft]} />
      <Text style={s.langText}>اردو</Text>
    </TouchableOpacity>
  );
}

function PropertyCard({ item, onPress, onWishlist, isSaved }: any) {
  const chips = [item.beds, item.baths, item.size].filter(Boolean);
  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.88}>
      <Image source={{ uri: item.image }} style={s.cardImg} resizeMode="cover" />
      <View style={s.cardBody}>
        {item.tag ? <View style={s.tagBadge}><Text style={s.tagText}>{item.tag}</Text></View> : null}
        <Text style={s.cardTitle} numberOfLines={2}>{item.title}</Text>
        <View style={s.cardLocRow}>
          <Ionicons name="location-outline" size={12} color={MUTED} />
          <Text style={s.cardLoc} numberOfLines={1}>{item.area}</Text>
        </View>
        <Text style={s.cardPrice}>{item.price}<Text style={s.perMonth}> / month</Text></Text>
        {chips.length > 0 && <Text style={s.cardChips}>{chips.join('  ·  ')}</Text>}
      </View>
      <TouchableOpacity
        style={s.heartBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        onPress={() => onWishlist?.(item.id)}
      >
        <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={19} color={isSaved ? RED : MUTED} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

function TabBar({ active, setScreen, unreadChats }: any) {
  const tabs: [Screen, string, string][] = [
    ['home', 'Home', 'home-outline'],
    ['map', 'Map', 'map-outline'],
    ['add', 'List', 'add'],
    ['chats', 'Chats', 'chatbubble-ellipses-outline'],
    ['profile', 'Profile', 'person-outline'],
  ];
  return (
    <View style={s.tabBar}>
      {tabs.map(([id, label, ico]) =>
        id === 'add' ? (
          <TouchableOpacity key={id} onPress={() => setScreen(id)} style={s.tab} activeOpacity={0.85}>
            <View style={s.addFab}><Ionicons name="add" size={28} color={WHITE} /></View>
            <Text style={[s.tabLabel, { color: GREEN }]}>{label}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity key={id} onPress={() => setScreen(id)} style={s.tab} activeOpacity={0.85}>
            <View>
              <Ionicons name={ico as any} size={22} color={active === id ? GREEN : '#87928B'} />
              {id === 'chats' && unreadChats > 0 && (
                <View style={s.tabBadge}><Text style={s.tabBadgeText}>{unreadChats}</Text></View>
              )}
            </View>
            <Text style={[s.tabLabel, active === id && s.tabLabelActive]}>{label}</Text>
          </TouchableOpacity>
        )
      )}
    </View>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [fontsLoaded] = useFonts({
    Poppins_300Light, Poppins_400Regular, Poppins_500Medium,
    Poppins_600SemiBold, Poppins_700Bold, Poppins_800ExtraBold,
    Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold, Montserrat_900Black,
  });

  // ── Auth state ─────────────────────────────────────────────────────────────
  const [token, setToken]   = useState<string | null>(null);
  const [user, setUser]     = useState<any>(null);

  // ── UI state ───────────────────────────────────────────────────────────────
  const [screen, setScreen]     = useState<Screen>('splash');
  const [onboard, setOnboard]   = useState(0);
  const [lang, setLang]         = useState<'EN' | 'اردو'>('EN');
  const [query, setQuery]       = useState('');
  const [filterIdx, setFilterIdx] = useState(0);
  const filterTabs = ['All', 'Houses', 'Flats', 'Shops', 'Offices'];

  // ── Data state ─────────────────────────────────────────────────────────────
  const [properties, setProperties]     = useState<any[]>([]);
  const [featured, setFeatured]         = useState<any[]>([]);
  const [selectedProp, setSelectedProp] = useState<any>(null);
  const [wishlist, setWishlist]         = useState<Set<string>>(new Set());
  const [conversations, setConversations] = useState<any[]>([]);
  const [currentConv, setCurrentConv]   = useState<any>(null);
  const [msgs, setMsgs]                 = useState<any[]>([]);
  const [loading, setLoading]           = useState(false);
  const [propsLoading, setPropsLoading] = useState(false);

  // ── Form state ─────────────────────────────────────────────────────────────
  const [loginEmail, setLoginEmail]     = useState('');
  const [loginPass, setLoginPass]       = useState('');
  const [signupName, setSignupName]     = useState('');
  const [signupEmail, setSignupEmail]   = useState('');
  const [signupPhone, setSignupPhone]   = useState('');
  const [signupPass, setSignupPass]     = useState('');
  const [message, setMessage]           = useState('');

  const scrollRef = useRef<ScrollView>(null);

  // ── Splash timer ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (screen !== 'splash') return;
    const t = setTimeout(() => setScreen('onboarding'), 2800);
    return () => clearTimeout(t);
  }, [screen]);

  const go = (v: Screen) => setScreen(v);

  // ── Fetch featured on home load ────────────────────────────────────────────
  useEffect(() => {
    if (screen !== 'home') return;
    fetchFeatured();
    if (token) fetchConversations();
  }, [screen]);

  // ── Fetch listings ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (screen !== 'listings') return;
    fetchProperties();
  }, [screen, filterIdx]);

  const fetchFeatured = async () => {
    try {
      const data = await apiFetch('/properties/featured');
      setFeatured(data.data.map(formatProperty));
    } catch (e) {
      // silent — show nothing
    }
  };

  const fetchProperties = async () => {
    setPropsLoading(true);
    try {
      const typeMap: Record<number, string> = { 1: 'house', 2: 'apartment', 3: 'shop', 4: 'office' };
      const typeParam = typeMap[filterIdx] ? `&type=${typeMap[filterIdx]}` : '';
      const qParam    = query ? `&q=${encodeURIComponent(query)}` : '';
      const endpoint  = query
        ? `/search?${qParam}${typeParam}`
        : `/properties?limit=20${typeParam}`;
      const data = await apiFetch(endpoint);
      setProperties((data.data || []).map(formatProperty));
    } catch (e) {
      setProperties([]);
    } finally {
      setPropsLoading(false);
    }
  };

  // Re-fetch when query changes
  useEffect(() => {
    if (screen !== 'listings') return;
    const t = setTimeout(() => fetchProperties(), 400);
    return () => clearTimeout(t);
  }, [query]);

  const fetchConversations = async () => {
    if (!token) return;
    try {
      const data = await apiFetch('/chats', {}, token);
      setConversations(data.data);
      // Count total unread
    } catch (_) {}
  };

  const fetchMessages = async (convId: string) => {
    if (!token) return;
    try {
      const data = await apiFetch(`/chats/${convId}/messages`, {}, token);
      setMsgs(data.data.map((m: any) => ({
        id: m._id,
        text: m.text,
        me: m.sender._id === user?._id,
      })));
    } catch (_) {}
  };

  const toggleWishlist = async (propId: string) => {
    if (!token) { Alert.alert('Login Required', 'Please login to save properties.'); return; }
    try {
      await apiFetch(`/wishlist/${propId}`, { method: 'POST' }, token);
      setWishlist(prev => {
        const next = new Set(prev);
        next.has(propId) ? next.delete(propId) : next.add(propId);
        return next;
      });
    } catch (e) {}
  };

  // ── Auth: Login ────────────────────────────────────────────────────────────
  const handleLogin = async () => {
    if (!loginEmail || !loginPass) { Alert.alert('Error', 'Please fill all fields'); return; }
    setLoading(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      setToken(data.token);
      setUser(data.user);
      go('home');
    } catch (e: any) {
      Alert.alert('Login Failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Auth: Signup ───────────────────────────────────────────────────────────
  const handleSignup = async () => {
    if (!signupName || !signupEmail || !signupPass) { Alert.alert('Error', 'Please fill all fields'); return; }
    setLoading(true);
    try {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: signupName, email: signupEmail, phone: signupPhone, password: signupPass }),
      });
      setToken(data.token);
      setUser(data.user);
      go('home');
    } catch (e: any) {
      Alert.alert('Signup Failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Auth: Logout ───────────────────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => {
        setToken(null); setUser(null);
        setWishlist(new Set());
        go('login');
      }},
    ]);
  };

  // ── Chat: Send message ─────────────────────────────────────────────────────
  const sendMsg = async () => {
    if (!message.trim() || !currentConv || !token) return;
    const text = message.trim();
    setMessage('');
    // Optimistic UI
    setMsgs(prev => [...prev, { id: String(Date.now()), text, me: true }]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    try {
      await apiFetch(`/chats/${currentConv._id}/messages`, {
        method: 'POST', body: JSON.stringify({ text }),
      }, token);
    } catch (_) {}
  };

  // ── Computed ───────────────────────────────────────────────────────────────
  const unreadChats = conversations.reduce((sum, c) => {
    const count = c.unreadCount?.[user?._id] ?? 0;
    return sum + count;
  }, 0);

  const hasTabBar = ['home', 'map', 'listings', 'chats', 'profile'].includes(screen);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: BG }}>
        <ActivityIndicator color={GREEN} size="large" />
      </View>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  SCREENS
  // ══════════════════════════════════════════════════════════════════════════

  // ── Splash ─────────────────────────────────────────────────────────────────
  const Splash = (
    <View style={s.splash}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />
      <View style={s.splashGlow} />
      <View style={s.splashArtWrap}>
        <View style={s.splashHalo} />
        <View style={s.splashHouseBox}>
          <Ionicons name="home" size={96} color={GREEN} />
        </View>
        <View style={s.splashShadow} />
      </View>
      <View style={s.splashBrand}>
        <Text style={s.splashLogoText}>kiraya<Text style={{color: GREEN}}>.pk</Text></Text>
        <Text style={s.splashTagline}>Find your space. Make it home.</Text>
      </View>
      <View style={s.splashLoader}>
        <View style={s.splashDots}>
          {[0.45, 0.70, 1].map((op, i) => <View key={i} style={[s.splashDot, { opacity: op }]} />)}
        </View>
        <Text style={s.splashLoaderText}>FINDING YOUR PLACE</Text>
      </View>
      <View pointerEvents="none" style={[s.wave, s.waveBack]} />
      <View pointerEvents="none" style={[s.wave, s.waveMid]} />
      <View pointerEvents="none" style={[s.wave, s.waveFront]} />
    </View>
  );

  // ── Onboarding ─────────────────────────────────────────────────────────────
  const page = ONBOARD_PAGES[onboard];
  const Onboarding = (
    <View style={s.onboard}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />
      <TouchableOpacity onPress={() => go('login')} style={s.skipBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Text style={s.skipText}>Skip</Text>
      </TouchableOpacity>
      <View style={[s.onboardArt, { backgroundColor: page.bg }]}>
        <Ionicons name={page.icon as any} size={110} color={page.ic} />
      </View>
      <View style={s.onboardContent}>
        <Text style={s.onboardTitle}>{page.title}</Text>
        <Text style={s.onboardDesc}>{page.desc}</Text>
        <View style={s.dots}>
          {ONBOARD_PAGES.map((_, i) => <View key={i} style={[s.dot, i === onboard && s.dotActive]} />)}
        </View>
        <PrimaryBtn
          title={onboard === 2 ? 'Get Started  →' : 'Next  →'}
          onPress={() => onboard === 2 ? go('login') : setOnboard(onboard + 1)}
        />
      </View>
    </View>
  );

  // ── Login ──────────────────────────────────────────────────────────────────
  const Login = (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.authScroll} keyboardShouldPersistTaps="handled">
        <StatusBar barStyle="dark-content" backgroundColor={WHITE} />
        <View style={s.langRow}><LangToggle lang={lang} setLang={setLang} /></View>
        <View style={s.authLogoWrap}>
          <Text style={s.splashLogoText}>kiraya<Text style={{color: GREEN}}>.pk</Text></Text>
        </View>
        <Text style={s.authTitle}>Welcome Back</Text>
        <Text style={s.authSub}>Login to your account</Text>
        <View style={s.fieldWrap}>
          <Ionicons name="person-outline" size={18} color={MUTED} style={s.fieldIcon} />
          <TextInput
            style={s.field} placeholder="Email" placeholderTextColor={MUTED}
            keyboardType="email-address" autoCapitalize="none"
            value={loginEmail} onChangeText={setLoginEmail}
          />
        </View>
        <View style={s.fieldWrap}>
          <Ionicons name="lock-closed-outline" size={18} color={MUTED} style={s.fieldIcon} />
          <TextInput
            style={s.field} placeholder="Password" placeholderTextColor={MUTED}
            secureTextEntry value={loginPass} onChangeText={setLoginPass}
          />
        </View>
        <TouchableOpacity style={s.forgotWrap}>
          <Text style={s.forgot}>Forgot Password?</Text>
        </TouchableOpacity>
        <PrimaryBtn title="Login" onPress={handleLogin} loading={loading} style={{ marginTop: 4 }} />
        <View style={s.divider}>
          <View style={s.divLine} />
          <Text style={s.divText}>Or continue with</Text>
          <View style={s.divLine} />
        </View>
        <OutlineBtn title="Continue as Guest" onPress={() => go('home')} />
        <View style={s.authFooter}>
          <Text style={s.authFooterText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => go('signup')}>
            <Text style={s.authLink}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // ── Signup ─────────────────────────────────────────────────────────────────
  const Signup = (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title="Create Account" onBack={() => go('login')} />
      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={[s.authTitle, { textAlign: 'left', marginBottom: 20 }]}>Join Kiraya.pk</Text>
        <View style={[s.fieldWrap, { marginBottom: 12 }]}>
          <Ionicons name="person-outline" size={18} color={MUTED} style={s.fieldIcon} />
          <TextInput style={s.field} placeholder="Full Name" placeholderTextColor={MUTED}
            autoCapitalize="words" value={signupName} onChangeText={setSignupName} />
        </View>
        <View style={[s.fieldWrap, { marginBottom: 12 }]}>
          <Ionicons name="mail-outline" size={18} color={MUTED} style={s.fieldIcon} />
          <TextInput style={s.field} placeholder="Email" placeholderTextColor={MUTED}
            keyboardType="email-address" autoCapitalize="none" value={signupEmail} onChangeText={setSignupEmail} />
        </View>
        <View style={[s.fieldWrap, { marginBottom: 12 }]}>
          <Ionicons name="call-outline" size={18} color={MUTED} style={s.fieldIcon} />
          <TextInput style={s.field} placeholder="Phone (+923...)" placeholderTextColor={MUTED}
            keyboardType="phone-pad" value={signupPhone} onChangeText={setSignupPhone} />
        </View>
        <View style={[s.fieldWrap, { marginBottom: 12 }]}>
          <Ionicons name="lock-closed-outline" size={18} color={MUTED} style={s.fieldIcon} />
          <TextInput style={s.field} placeholder="Password" placeholderTextColor={MUTED}
            secureTextEntry value={signupPass} onChangeText={setSignupPass} />
        </View>
        <PrimaryBtn title="Create Account" onPress={handleSignup} loading={loading} style={{ marginTop: 22 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // ── Home ───────────────────────────────────────────────────────────────────
  const displayFeatured = featured.length > 0 ? featured : [];
  const Home = (
    <>
      <StatusBar barStyle="light-content" backgroundColor={GREEN_D} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.homeScroll}>
        <View style={[s.homeHero, {backgroundColor: GREEN_D, borderBottomLeftRadius: 20, borderBottomRightRadius: 20}]}>
          <LinearGradient colors={['rgba(3,56,30,0.85)', 'rgba(7,136,71,0.60)']} style={s.homeHeroGrad}>
            <View style={s.homeTopBar}>
              <Text style={s.homeLogoText}>kiraya<Text style={{color: '#a8e6bf'}}>.pk</Text></Text>
              <View style={s.homeTopRight}>
                <LangToggle lang={lang} setLang={setLang} />
                <TouchableOpacity style={s.bellBtn}>
                  <Ionicons name="notifications-outline" size={22} color={WHITE} />
                  <View style={s.bellDot} />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={s.homeHello}>{user ? `Hello, ${user.name.split(' ')[0]}!` : 'Hello!'}</Text>
            <Text style={s.homeSub}>Find a property for rent</Text>
          </LinearGradient>
        </View>

        <View style={s.homeSearchWrap}>
          <SearchBar value={query} onChange={(v: string) => { setQuery(v); go('listings'); }} />
        </View>

        <Text style={[s.sectionTitle, { marginLeft: 16 }]}>Browse Categories</Text>
        <View style={[s.catGrid, { paddingHorizontal: 16 }]}>
          {CATEGORIES.map(c => (
            <TouchableOpacity key={c.name} style={s.catItem}
              onPress={() => { setFilterIdx(CATEGORIES.indexOf(c)); go('listings'); }} activeOpacity={0.78}>
              <View style={[s.catIcon, { backgroundColor: c.color }]}>
                <Ionicons name={c.icon as any} size={25} color={GREEN} />
              </View>
              <Text style={s.catLabel}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity onPress={() => go('add')} activeOpacity={0.88} style={s.promoBanner}>
          <LinearGradient colors={[GREEN, '#065f32']} style={s.promoGrad}>
            <View style={{ flex: 1 }}>
              <Text style={s.promoTitle}>List Your Property{'\n'}for Rent</Text>
              <Text style={s.promoSub}>Reach thousands of potential tenants</Text>
            </View>
            <View style={[s.promoImg, {alignItems:'center', justifyContent:'center'}]}><Ionicons name="home" size={48} color="rgba(255,255,255,0.3)" /></View>
            <View style={s.promoArrow}><Ionicons name="arrow-forward" size={16} color={GREEN} /></View>
          </LinearGradient>
        </TouchableOpacity>

        <View style={[s.sectionRow, { paddingHorizontal: 16 }]}>
          <Text style={s.sectionTitle}>Featured Properties</Text>
          <TouchableOpacity onPress={() => go('listings')}>
            <Text style={s.seeAll}>See all →</Text>
          </TouchableOpacity>
        </View>

        {displayFeatured.length === 0 ? (
          <ActivityIndicator color={GREEN} style={{ marginTop: 20 }} />
        ) : (
          <View style={{ paddingHorizontal: 16 }}>
            {displayFeatured.slice(0, 3).map(p => (
              <PropertyCard
                key={p.id} item={p}
                isSaved={wishlist.has(p.id)}
                onWishlist={toggleWishlist}
                onPress={() => { setSelectedProp(p); go('details'); }}
              />
            ))}
          </View>
        )}
      </ScrollView>
      <TabBar active={screen} setScreen={go} unreadChats={unreadChats} />
    </>
  );

  // ── Map ────────────────────────────────────────────────────────────────────
  const mapPins = [
    { label: 'Rs. 65K', left: 0.16, top: 0.28 },
    { label: 'Rs. 75K', left: 0.55, top: 0.18 },
    { label: 'Rs. 50K', left: 0.38, top: 0.58 },
    { label: 'Rs. 120K', left: 0.68, top: 0.44 },
  ];
  const MAP_H = H * 0.42;
  const Map = (
    <>
      <Header title="Explore Map" onBack={() => go('home')}
        right={<TouchableOpacity style={s.iconBtn}><Ionicons name="options-outline" size={22} color={INK} /></TouchableOpacity>}
      />
      <View style={{ paddingHorizontal: 16 }}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search area or city" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow} contentContainerStyle={{ gap: 8 }}>
          {['Property Type', 'Rent ▾', 'More Filters'].map(x => (
            <TouchableOpacity key={x} style={s.filterChip}>
              <Text style={s.filterChipText}>{x}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <View style={[s.mapCanvas, { height: MAP_H }]}>
        <Text style={s.mapAreaLabel}>Pakistan</Text>
        {mapPins.map((pin, i) => (
          <View key={i} style={[s.mapPin, { left: pin.left * (W - 32), top: pin.top * MAP_H }]}>
            <Text style={s.mapPinText}>{pin.label}</Text>
          </View>
        ))}
      </View>
      <View style={s.mapBottom}>
        {displayFeatured[0] && (
          <PropertyCard item={displayFeatured[0]}
            isSaved={wishlist.has(displayFeatured[0]?.id)}
            onWishlist={toggleWishlist}
            onPress={() => { setSelectedProp(displayFeatured[0]); go('details'); }}
          />
        )}
        <OutlineBtn title="List View  →" onPress={() => go('listings')} style={{ marginTop: 6 }} />
      </View>
      <TabBar active={screen} setScreen={go} unreadChats={unreadChats} />
    </>
  );

  // ── Listings ───────────────────────────────────────────────────────────────
  const Listings = (
    <>
      <Header title="Properties for Rent" onBack={() => go('home')} />
      <View style={{ paddingHorizontal: 16 }}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search city, area..." />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow} contentContainerStyle={{ gap: 8 }}>
          {filterTabs.map((x, i) => (
            <TouchableOpacity key={x} onPress={() => setFilterIdx(i)}
              style={[s.filterChip, i === filterIdx && s.filterChipActive]}>
              <Text style={[s.filterChipText, i === filterIdx && s.filterChipTextActive]}>{x}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      {propsLoading ? (
        <ActivityIndicator color={GREEN} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={properties}
          keyExtractor={p => p.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
          renderItem={({ item }) => (
            <PropertyCard item={item}
              isSaved={wishlist.has(item.id)}
              onWishlist={toggleWishlist}
              onPress={() => { setSelectedProp(item); go('details'); }}
            />
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Ionicons name="search" size={42} color={MUTED} />
              <Text style={{ color: MUTED, marginTop: 12 }}>No properties found</Text>
            </View>
          }
          onRefresh={fetchProperties}
          refreshing={propsLoading}
        />
      )}
      <TabBar active={screen} setScreen={go} unreadChats={unreadChats} />
    </>
  );

  // ── Property Detail ────────────────────────────────────────────────────────
  const p = selectedProp;
  const raw = p?.raw;
  const isSaved = p ? wishlist.has(p.id) : false;
  const Details = p ? (
    <>
      <Header
        title="Property Details"
        onBack={() => go('listings')}
        right={
          <TouchableOpacity style={s.iconBtn} onPress={() => toggleWishlist(p.id)}>
            <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={22} color={isSaved ? RED : INK} />
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <Image source={{ uri: p.image }} style={s.detailImg} resizeMode="cover" />
        <View style={s.detailBody}>
          <Text style={s.detailTitle}>{p.title}</Text>
          <View style={s.detailLocRow}>
            <Ionicons name="location-outline" size={14} color={MUTED} />
            <Text style={s.detailLoc}>{p.area}</Text>
          </View>
          <Text style={s.detailPrice}>{p.price}<Text style={s.perMonth}> / {raw?.price?.period ?? 'month'}</Text></Text>
          <View style={s.statRow}>
            {[p.beds, p.baths, p.size].filter(Boolean).map(x => (
              <View key={x} style={s.statBox}><Text style={s.statVal}>{x}</Text></View>
            ))}
          </View>
          {raw?.amenities?.length > 0 && (
            <>
              <Text style={s.sectionTitle}>Amenities</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {raw.amenities.map((a: string) => (
                  <View key={a} style={[s.filterChip, { paddingHorizontal: 10, paddingVertical: 6 }]}>
                    <Text style={[s.filterChipText, { textTransform: 'capitalize' }]}>{a.replace('_', ' ')}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
          <Text style={s.sectionTitle}>Description</Text>
          <Text style={s.bodyText}>{raw?.description ?? 'Beautiful property available for rent.'}</Text>
          <Text style={s.sectionTitle}>Location</Text>
          <View style={s.locationBox}>
            <Ionicons name="location" size={26} color={GREEN} />
            <Text style={[s.bodyText, { flex: 1, marginLeft: 10 }]}>{p.area}</Text>
          </View>
          {raw?.owner && (
            <View style={[s.locationBox, { marginTop: 12, flexDirection: 'row', alignItems: 'center' }]}>
              <View style={s.avatar}><Text style={s.avatarText}>{raw.owner.name?.[0] ?? 'O'}</Text></View>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: INK }}>{raw.owner.name}</Text>
                <Text style={{ fontSize: 12, color: MUTED }}>Property Owner</Text>
              </View>
              {raw.owner.isVerified && <Ionicons name="checkmark-circle" size={18} color={GREEN} />}
            </View>
          )}
          <View style={s.ctaRow}>
            <OutlineBtn title="Chat" onPress={() => go('chats')} style={{ flex: 1 }} />
            <OutlineBtn title="Call" onPress={() => {}} style={{ flex: 1 }} />
            <PrimaryBtn title="WhatsApp" onPress={() => {}} style={{ flex: 1 }} />
          </View>
        </View>
      </ScrollView>
    </>
  ) : null;

  // ── Add Listing ────────────────────────────────────────────────────────────
  const AddListing = (
    <>
      <Header title="List Your Property" onBack={() => go('home')} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        {!token && (
          <TouchableOpacity onPress={() => go('login')} style={[s.btn, { marginBottom: 16 }]}>
            <Text style={s.btnText}>Login to List Your Property</Text>
          </TouchableOpacity>
        )}
        <View style={s.stepRow}>
          {['1  Details', '2  Location', '3  Photos', '4  Review'].map((x, i) => (
            <View key={x} style={[s.stepItem, i === 0 && s.stepItemActive]}>
              <Text style={[s.stepText, i === 0 && s.stepTextActive]}>{x}</Text>
            </View>
          ))}
        </View>
        <Text style={s.sectionTitle}>Property Type *</Text>
        <View style={s.catGrid}>
          {CATEGORIES.slice(0, 6).map((c, i) => (
            <TouchableOpacity key={c.name} style={[s.catItem, i === 0 && s.catItemActive]} activeOpacity={0.78}>
              <View style={[s.catIcon, { backgroundColor: i === 0 ? GREEN : c.color }]}>
                <Ionicons name={c.icon as any} size={24} color={i === 0 ? WHITE : GREEN} />
              </View>
              <Text style={[s.catLabel, i === 0 && { color: GREEN, fontFamily: 'Poppins_700Bold' }]}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {['Property Title *', 'Monthly Rent (PKR) *', 'Bedrooms', 'Bathrooms', 'Area (Sq. Ft.)'].map(x => (
          <View key={x} style={[s.fieldWrap, { marginBottom: 12 }]}>
            <TextInput
              style={s.field} placeholder={x} placeholderTextColor={MUTED}
              keyboardType={x.includes('Rent') || x.includes('Area') || x.includes('Bed') || x.includes('Bath') ? 'numeric' : 'default'}
            />
          </View>
        ))}
        <View style={[s.fieldWrap, { marginBottom: 12 }]}>
          <TextInput style={[s.field, { height: 90, textAlignVertical: 'top', paddingTop: 12 }]}
            placeholder="Description" placeholderTextColor={MUTED} multiline />
        </View>
        <PrimaryBtn title="Next  →" onPress={() => {}} style={{ marginTop: 8 }} />
      </ScrollView>
    </>
  );

  // ── Chats List ─────────────────────────────────────────────────────────────
  const ChatsScreen = (
    <>
      <Header title="Messages" onBack={() => go('home')} />
      {!token ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Ionicons name="chatbubble-ellipses-outline" size={56} color={MUTED} />
          <Text style={{ color: MUTED, marginTop: 16, textAlign: 'center', marginBottom: 24 }}>Login to view your messages</Text>
          <PrimaryBtn title="Login" onPress={() => go('login')} />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={c => c._id}
          contentContainerStyle={{ padding: 16 }}
          onRefresh={fetchConversations}
          refreshing={false}
          renderItem={({ item }) => {
            const other = item.participants?.find((p: any) => p._id !== user?._id);
            const unread = item.unreadCount?.[user?._id] ?? 0;
            return (
              <TouchableOpacity style={s.chatPreview}
                onPress={() => { setCurrentConv(item); fetchMessages(item._id); go('chat'); }} activeOpacity={0.82}>
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{(other?.name ?? 'U').split(' ').map((n: string) => n[0]).join('').slice(0, 2)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.chatPreviewName}>{other?.name ?? 'User'}</Text>
                  <Text style={s.chatPreviewMsg} numberOfLines={1}>{item.lastMessage?.text ?? 'Start a conversation'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={s.chatTime}>{item.lastMessageAt ? new Date(item.lastMessageAt).toLocaleDateString() : ''}</Text>
                  {unread > 0 && <View style={s.unreadBadge}><Text style={s.unreadText}>{unread}</Text></View>}
                </View>
              </TouchableOpacity>
            );
          }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Ionicons name="chatbubble-outline" size={48} color={MUTED} />
              <Text style={{ color: MUTED, marginTop: 12 }}>No conversations yet</Text>
            </View>
          }
        />
      )}
      <TabBar active={screen} setScreen={go} unreadChats={unreadChats} />
    </>
  );

  // ── Chat Conversation ──────────────────────────────────────────────────────
  const other = currentConv?.participants?.find((p: any) => p._id !== user?._id);
  const ChatConvo = (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header
        title={other?.name ?? 'Chat'}
        onBack={() => go('chats')}
        right={<Ionicons name="call-outline" size={22} color={INK} />}
      />
      {currentConv?.property && (
        <TouchableOpacity style={s.chatPropCard}
          onPress={() => { if (currentConv.property) { setSelectedProp(formatProperty(currentConv.property)); go('details'); } }}>
          <Image source={{ uri: currentConv.property.images?.[0]?.url }} style={s.chatPropImg} resizeMode="cover" />
          <View style={{ flex: 1 }}>
            <Text style={s.chatPropTitle} numberOfLines={1}>{currentConv.property.title}</Text>
            <Text style={s.chatPropPrice}>Rs. {Number(currentConv.property.price?.amount).toLocaleString()} / month</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={MUTED} />
        </TouchableOpacity>
      )}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ padding: 16, paddingBottom: 12 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
      >
        {msgs.map(m => (
          <View key={m.id} style={[s.bubble, m.me ? s.bubbleMe : s.bubbleOther]}>
            <Text style={s.bubbleText}>{m.text}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={s.msgBar}>
        <TextInput
          value={message} onChangeText={setMessage}
          placeholder="Type a message..." placeholderTextColor={MUTED}
          style={s.msgInput} multiline
        />
        <TouchableOpacity onPress={sendMsg} style={s.sendBtn} activeOpacity={0.82}>
          <Ionicons name="send" size={20} color={WHITE} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );

  // ── Profile ────────────────────────────────────────────────────────────────
  const profileMenu = [
    { label: 'Edit Profile',          icon: 'person-outline',           isRed: false },
    { label: `Language / زبان`,       icon: 'language-outline',          isRed: false, right: lang },
    { label: 'Notifications',         icon: 'notifications-outline',     isRed: false },
    { label: 'Help & Support',        icon: 'help-circle-outline',       isRed: false },
    { label: 'Privacy Policy',        icon: 'shield-checkmark-outline',  isRed: false },
    { label: 'Logout',                icon: 'log-out-outline',           isRed: true },
  ];
  const Profile = (
    <>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={s.profileHead}>
          <View style={s.profileAvatar}>
            <Ionicons name="person" size={44} color={GREEN} />
            <View style={s.profileCamBtn}><Ionicons name="camera" size={14} color={WHITE} /></View>
          </View>
          <Text style={s.profileName}>{user?.name ?? 'Guest'}</Text>
          <View style={s.profileVerified}>
            {user?.isVerified && <Ionicons name="checkmark-circle" size={16} color={GREEN} />}
            <Text style={s.profilePhone}>{user?.phone ?? user?.email ?? 'Not logged in'}</Text>
          </View>
        </View>
        <View style={s.profileStats}>
          {[
            { val: '0', label: 'My\nListings',   icon: 'home-outline' },
            { val: wishlist.size.toString(), label: 'Saved', icon: 'heart-outline' },
            { val: conversations.length.toString(), label: 'Messages', icon: 'mail-outline' },
          ].map((x, i) => (
            <React.Fragment key={x.label}>
              <View style={s.profileStat}>
                <Ionicons name={x.icon as any} size={20} color={GREEN} />
                <Text style={s.profileStatVal}>{x.val}</Text>
                <Text style={s.profileStatLabel}>{x.label}</Text>
              </View>
              {i < 2 && <View style={s.statDivider} />}
            </React.Fragment>
          ))}
        </View>
        {profileMenu.map((item, i) => (
          <TouchableOpacity
            key={item.label}
            style={[s.menuRow, i === profileMenu.length - 1 && { borderBottomWidth: 0 }]}
            onPress={
              item.label.includes('Language') ? () => setLang(lang === 'EN' ? 'اردو' : 'EN') :
              item.label === 'Logout' ? handleLogout : () => {}
            }
            activeOpacity={0.75}
          >
            <View style={[s.menuIcon, item.isRed && { backgroundColor: '#FEE8E8' }]}>
              <Ionicons name={item.icon as any} size={19} color={item.isRed ? RED : INK} />
            </View>
            <Text style={[s.menuLabel, item.isRed && { color: RED }]}>{item.label}</Text>
            <Text style={s.menuRight}>{item.right ?? '›'}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <TabBar active={screen} setScreen={go} unreadChats={unreadChats} />
    </>
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />
      {screen === 'splash'     && Splash}
      {screen === 'onboarding' && Onboarding}
      {screen === 'login'      && Login}
      {screen === 'signup'     && Signup}
      {screen === 'home'       && Home}
      {screen === 'map'        && Map}
      {screen === 'listings'   && Listings}
      {screen === 'details'    && Details}
      {screen === 'add'        && AddListing}
      {screen === 'chats'      && ChatsScreen}
      {screen === 'chat'       && ChatConvo}
      {screen === 'profile'    && Profile}
    </SafeAreaView>
  );
}

// ─── Styles (same as original — no design changes) ────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },

  splash: { flex: 1, backgroundColor: BG, alignItems: 'center', overflow: 'hidden' },
  splashGlow: { position: 'absolute', width: 320, height: 320, borderRadius: 160, top: '18%', backgroundColor: '#F0FAF4', opacity: 0.95 },
  splashArtWrap: { position: 'absolute', top: '20%', width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  splashHalo: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: '#DDF4E6' },
  splashHouseBox: { width: 170, height: 150, borderRadius: 28, backgroundColor: WHITE, borderWidth: 3.5, borderColor: '#0A8742', alignItems: 'center', justifyContent: 'center', shadowColor: '#075D32', shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  splashShadow: { position: 'absolute', bottom: 22, width: 170, height: 10, borderRadius: 50, backgroundColor: '#B8E4C9', opacity: 0.5 },
  splashBrand: { position: 'absolute', top: '52%', alignItems: 'center' },
  splashLogo: { width: 200, height: 44 },
  splashLogoText: { fontFamily: 'Montserrat_900Black', fontSize: 32, color: INK, letterSpacing: -1 },
  homeLogoText: { fontFamily: 'Montserrat_900Black', fontSize: 22, color: WHITE, letterSpacing: -0.5 },
  splashTagline: { fontSize: 13, color: '#51645A', marginTop: 8, letterSpacing: 0.1 },
  splashLoader: { position: 'absolute', bottom: '14%', alignItems: 'center' },
  splashDots: { flexDirection: 'row', gap: 7, marginBottom: 10 },
  splashDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: GREEN },
  splashLoaderText: { fontSize: 10, letterSpacing: 1.6, color: '#779283', fontFamily: 'Poppins_700Bold' },
  wave: { position: 'absolute', left: -30, width: '120%' },
  waveBack:  { bottom: -6,  height: 82, backgroundColor: '#E1F5E8', borderTopLeftRadius: 110, borderTopRightRadius: 90, transform: [{ rotate: '-2deg' }] },
  waveMid:   { bottom: -26, height: 80, backgroundColor: '#BCE8CC', borderTopLeftRadius: 100, borderTopRightRadius: 130, transform: [{ rotate: '3deg' }] },
  waveFront: { bottom: -50, height: 80, backgroundColor: '#78CA94', borderTopLeftRadius: 100, borderTopRightRadius: 100, transform: [{ rotate: '-1deg' }] },

  onboard: { flex: 1, backgroundColor: WHITE, paddingHorizontal: 24, paddingTop: 20 },
  skipBtn: { alignSelf: 'flex-end', paddingVertical: 4 },
  skipText: { color: GREEN, fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  onboardArt: { height: 300, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginVertical: 24 },
  onboardContent: { flex: 1 },
  onboardTitle: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 30, color: INK, lineHeight: 38, marginBottom: 12 },
  onboardDesc: { fontSize: 14, color: MUTED, lineHeight: 22 },
  dots: { flexDirection: 'row', gap: 7, marginVertical: 22 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#C8D7CE' },
  dotActive: { width: 24, backgroundColor: GREEN },

  authScroll: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  langRow: { alignItems: 'flex-end', marginBottom: 8 },
  langPill: { flexDirection: 'row', backgroundColor: '#E4F4E9', borderRadius: 20, padding: 4, alignItems: 'center' },
  langText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: GREEN, paddingHorizontal: 10, paddingVertical: 4 },
  langActive: { position: 'absolute', right: 4, top: 4, bottom: 4, width: '45%', backgroundColor: GREEN, borderRadius: 16 },
  langActiveLeft: { right: undefined, left: 4 },
  authLogoWrap: { alignItems: 'center', marginBottom: 24 },
  authLogo: { width: 180, height: 40 },
  authTitle: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 26, color: INK, textAlign: 'center', marginBottom: 6 },
  authSub: { fontSize: 13, color: MUTED, textAlign: 'center', marginBottom: 22 },
  fieldWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: WHITE, borderWidth: 1, borderColor: BORDER, borderRadius: 12, paddingHorizontal: 14, marginBottom: 14, minHeight: 52 },
  fieldIcon: { marginRight: 10 },
  field: { flex: 1, fontSize: 14, color: INK, fontFamily: 'Poppins_400Regular', paddingVertical: 14 },
  forgotWrap: { alignSelf: 'flex-end', marginBottom: 18, marginTop: -4 },
  forgot: { color: GREEN, fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  divLine: { flex: 1, height: 1, backgroundColor: BORDER },
  divText: { marginHorizontal: 12, fontSize: 12, color: MUTED },
  authFooter: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  authFooterText: { color: MUTED, fontSize: 13 },
  authLink: { color: GREEN, fontFamily: 'Poppins_700Bold', fontSize: 13 },

  btn: { backgroundColor: GREEN, borderRadius: 13, paddingVertical: 15, alignItems: 'center', marginTop: 10 },
  btnText: { color: WHITE, fontFamily: 'Poppins_700Bold', fontSize: 15 },
  btnOutline: { backgroundColor: WHITE, borderWidth: 1.5, borderColor: BORDER, borderRadius: 13, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  btnOutlineText: { color: INK, fontFamily: 'Poppins_600SemiBold', fontSize: 14 },

  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, backgroundColor: WHITE, borderBottomWidth: 1, borderBottomColor: '#F0F4F1' },
  headerTitle: { fontFamily: 'Montserrat_700Bold', fontSize: 17, color: INK },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },

  searchBar: { height: 48, backgroundColor: WHITE, borderRadius: 12, borderWidth: 1, borderColor: BORDER, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10, marginVertical: 10 },
  searchInput: { flex: 1, fontSize: 13, color: INK, fontFamily: 'Poppins_400Regular' },

  tabBar: { height: 66, backgroundColor: WHITE, borderTopWidth: 1, borderTopColor: '#E7EEE9', flexDirection: 'row', alignItems: 'center', paddingBottom: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 8 },
  tabLabel: { fontSize: 10, color: '#87928B', fontFamily: 'Poppins_500Medium', marginTop: 2 },
  tabLabelActive: { color: GREEN, fontFamily: 'Poppins_700Bold' },
  addFab: { width: 46, height: 46, borderRadius: 15, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center', marginTop: -20, shadowColor: GREEN, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  tabBadge: { position: 'absolute', top: -4, right: -6, backgroundColor: RED, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  tabBadgeText: { color: WHITE, fontSize: 9, fontFamily: 'Poppins_700Bold' },

  catGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 4 },
  catItem: { width: '23%', alignItems: 'center', marginBottom: 16 },
  catItemActive: {},
  catIcon: { width: 56, height: 56, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  catLabel: { fontSize: 11, fontFamily: 'Poppins_600SemiBold', color: INK, marginTop: 7, textAlign: 'center' },

  sectionTitle: { fontFamily: 'Montserrat_700Bold', fontSize: 16, color: INK, marginTop: 18, marginBottom: 12 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  seeAll: { color: GREEN, fontFamily: 'Poppins_600SemiBold', fontSize: 12 },

  card: { backgroundColor: WHITE, borderRadius: 14, flexDirection: 'row', marginBottom: 12, borderWidth: 1, borderColor: '#ECF1EE', overflow: 'hidden', elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  cardImg: { width: 118, height: 130, backgroundColor: '#DDEBE1' },
  cardBody: { flex: 1, padding: 10, justifyContent: 'center' },
  tagBadge: { backgroundColor: '#FEF3E2', borderRadius: 5, alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, marginBottom: 5 },
  tagText: { fontSize: 10, color: GOLD, fontFamily: 'Poppins_700Bold' },
  cardTitle: { fontFamily: 'Montserrat_700Bold', fontSize: 13, color: INK, lineHeight: 18, marginBottom: 3 },
  cardLocRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 4 },
  cardLoc: { fontSize: 11, color: MUTED, flex: 1 },
  cardPrice: { fontFamily: 'Montserrat_700Bold', fontSize: 14, color: GREEN, marginBottom: 4 },
  cardChips: { fontSize: 10, color: MUTED, fontFamily: 'Poppins_500Medium' },
  perMonth: { fontSize: 10, color: MUTED, fontFamily: 'Poppins_400Regular' },
  heartBtn: { position: 'absolute', top: 8, right: 8, backgroundColor: WHITE, padding: 6, borderRadius: 20, elevation: 2 },

  homeScroll: { paddingBottom: 100 },
  homeHero: { height: 200 },
  homeHeroGrad: { flex: 1, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 20, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  homeTopBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  homeLogo: { width: 110, height: 26 },
  homeTopRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bellBtn: { position: 'relative' },
  bellDot: { position: 'absolute', top: 0, right: 0, width: 8, height: 8, borderRadius: 4, backgroundColor: '#F5A623', borderWidth: 1.5, borderColor: WHITE },
  homeHello: { fontFamily: 'Montserrat_900Black', fontSize: 26, color: WHITE, marginBottom: 2 },
  homeSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', fontFamily: 'Poppins_500Medium' },
  homeSearchWrap: { paddingHorizontal: 16 },
  promoBanner: { marginHorizontal: 16, marginTop: 6, marginBottom: 4, borderRadius: 14, overflow: 'hidden' },
  promoGrad: { flexDirection: 'row', alignItems: 'center', padding: 14, minHeight: 86, overflow: 'hidden' },
  promoTitle: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 16, color: WHITE, lineHeight: 22, marginBottom: 4 },
  promoSub: { fontSize: 11, color: 'rgba(255,255,255,0.8)', fontFamily: 'Poppins_400Regular' },
  promoImg: { width: 95, height: 86, position: 'absolute', right: 0, top: 0, opacity: 0.88 },
  promoArrow: { width: 28, height: 28, borderRadius: 14, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center' },

  filterRow: { marginBottom: 2 },
  filterChip: { borderRadius: 18, borderWidth: 1, borderColor: BORDER, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: WHITE },
  filterChipActive: { backgroundColor: GREEN, borderColor: GREEN },
  filterChipText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: INK },
  filterChipTextActive: { color: WHITE },

  mapCanvas: { margin: 12, borderRadius: 16, backgroundColor: '#E5F1E8', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  mapAreaLabel: { fontSize: 20, fontFamily: 'Montserrat_700Bold', color: '#4B6558' },
  mapPin: { position: 'absolute', backgroundColor: GREEN, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, shadowColor: GREEN, shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  mapPinText: { color: WHITE, fontFamily: 'Poppins_700Bold', fontSize: 11 },
  mapBottom: { padding: 12, backgroundColor: WHITE },

  detailImg: { width: W, height: 260, backgroundColor: '#DCE9DF' },
  detailBody: { padding: 18 },
  detailTitle: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 20, color: INK, lineHeight: 28, marginBottom: 6 },
  detailLocRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  detailLoc: { fontSize: 13, color: MUTED },
  detailPrice: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 22, color: GREEN, marginBottom: 16 },
  statRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: PALE, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  statVal: { fontFamily: 'Poppins_700Bold', fontSize: 12, color: INK },
  bodyText: { fontSize: 13, color: '#53615A', lineHeight: 22 },
  locationBox: { backgroundColor: '#EDF7F0', borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  ctaRow: { flexDirection: 'row', gap: 8, marginTop: 18 },

  stepRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, backgroundColor: WHITE, borderRadius: 12, padding: 12 },
  stepItem: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  stepItemActive: { backgroundColor: PALE, borderRadius: 8 },
  stepText: { fontSize: 10, color: MUTED, fontFamily: 'Poppins_600SemiBold' },
  stepTextActive: { color: GREEN },

  chatPreview: { backgroundColor: WHITE, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: PALE, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: GREEN, fontFamily: 'Poppins_700Bold', fontSize: 15 },
  chatPreviewName: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: INK, marginBottom: 2 },
  chatPreviewMsg: { fontSize: 12, color: MUTED },
  chatTime: { fontSize: 11, color: MUTED },
  unreadBadge: { backgroundColor: GREEN, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  unreadText: { color: WHITE, fontSize: 11, fontFamily: 'Poppins_700Bold' },

  chatPropCard: { backgroundColor: '#F5FAF7', borderBottomWidth: 1, borderBottomColor: BORDER, flexDirection: 'row', alignItems: 'center', padding: 10, gap: 10 },
  chatPropImg: { width: 50, height: 50, borderRadius: 10, backgroundColor: '#DCE9DF' },
  chatPropTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: INK },
  chatPropPrice: { fontSize: 12, color: GREEN, fontFamily: 'Poppins_700Bold' },
  bubble: { maxWidth: '78%', borderRadius: 14, padding: 10, marginBottom: 8 },
  bubbleMe: { backgroundColor: CHAT_ME, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: WHITE, alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: BORDER },
  bubbleText: { fontSize: 13, color: INK, lineHeight: 20 },
  msgBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 10, backgroundColor: WHITE, borderTopWidth: 1, borderTopColor: BORDER, gap: 10 },
  msgInput: { flex: 1, backgroundColor: BG, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, fontFamily: 'Poppins_400Regular', color: INK, maxHeight: 100 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },

  profileHead: { backgroundColor: WHITE, alignItems: 'center', paddingVertical: 28, borderBottomWidth: 1, borderBottomColor: BORDER },
  profileAvatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: PALE, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderWidth: 2.5, borderColor: GREEN },
  profileCamBtn: { position: 'absolute', bottom: 0, right: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: WHITE },
  profileName: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 20, color: INK, marginBottom: 4 },
  profileVerified: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  profilePhone: { fontSize: 13, color: MUTED },
  profileStats: { flexDirection: 'row', backgroundColor: WHITE, marginTop: 12, marginHorizontal: 16, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: BORDER },
  profileStat: { flex: 1, alignItems: 'center', gap: 4 },
  profileStatVal: { fontFamily: 'Montserrat_700Bold', fontSize: 15, color: INK },
  profileStatLabel: { fontSize: 10, color: MUTED, fontFamily: 'Poppins_500Medium', textAlign: 'center' },
  statDivider: { width: 1, backgroundColor: BORDER, marginVertical: 4 },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: WHITE, borderBottomWidth: 1, borderBottomColor: '#F5F7F5' },
  menuIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: BG, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  menuLabel: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 14, color: INK },
  menuRight: { fontSize: 16, color: MUTED },
});
