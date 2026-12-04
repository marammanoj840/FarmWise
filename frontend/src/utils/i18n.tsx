import { createContext, useContext, useState, type ReactNode } from "react";
import type { SupportedLocale } from "@/types/api";

const EN_BASE: Record<string, string> = {
  brandName: "FarmWise",
  tagline: "Smarter Farming. Better Futures.",
  heroHeadline: "Grow Smarter. Harvest Better.",
  navHome: "Home",
  navCropIntelligence: "Crop Intelligence",
  navMarketplace: "Marketplace",
  navHowItWorks: "How It Works",
  navAbout: "About",
  navFeatures: "Features",
  navSolutions: "Solutions",
  navResources: "Resources",
  navContact: "Contact",
  login: "Sign In",
  register: "Get Started",
  dashboard: "Dashboard",
  ctaExploreCropIntelligence: "Explore Crop Intelligence",
  ctaExploreMarket: "Explore Marketplace",
  ctaCropRecommendations: "Explore Crop Intelligence",
  ctaJoinFarmer: "Join as a Farmer",
  ctaBuyDirect: "Buy Directly from Farmers",
  engineAiTitle: "FarmWise AI Intelligence",
  engineMarketTitle: "FarmWise Direct Marketplace",
  telanganaLaunchBadge: "Telangana, India • Expanding Pan-India • INR (₹)",
  recommendationsTitle: "Crop Recommendation Center",
  cropDoctorTitle: "Field Pest & Symptom Advisor",
  soilLabTitle: "Soil Nutrients & Crop Knowledge",
  cropCalendarTitle: "Visual Crop Calendar",
  wholesaleTitle: "Wholesale & Bulk B2B",
  deliveryTitle: "Delivery & Logistics",
  supportTitle: "Support & Order Disputes",
};

const DICTIONARY: Record<SupportedLocale, Record<string, string>> = {
  en: EN_BASE,
  te: {
    ...EN_BASE,
    brandName: "ఫార్మ్‌వైజ్ (FarmWise)",
    tagline: "తెలివైన వ్యవసాయం. మెరుగైన భవిష్యత్తు.",
    heroHeadline: "తెలివిగా పండించండి. మెరుగైన దిగుబడి పొందండి.",
    navHome: "హోమ్",
    navCropIntelligence: "పంట మేధస్సు",
    navMarketplace: "మార్కెట్‌ప్లేస్",
    navHowItWorks: "ఎలా పనిచేస్తుంది",
    navAbout: "మా గురించి",
    navFeatures: "సౌకర్యాలు",
    navSolutions: "పరిష్కారాలు",
    navResources: "రైతు వనరులు",
    navContact: "సంప్రదించండి",
    login: "సైన్ ఇన్",
    register: "ప్రారంభించండి",
    dashboard: "డ్యాష్‌బోర్డ్",
    ctaExploreCropIntelligence: "పంట మేధస్సు చూడండి",
    ctaExploreMarket: "మార్కెట్‌ప్లేస్ చూడండి",
    ctaCropRecommendations: "పంట మేధస్సు చూడండి",
    ctaJoinFarmer: "రైతుగా చేరండి",
    ctaBuyDirect: "రైతుల నుండి నేరుగా కొనండి",
    engineAiTitle: "ఫార్మ్‌వైజ్ AI వ్యవసాయ మేధస్సు",
    engineMarketTitle: "ఫార్మ్‌వైజ్ డైరెక్ట్ మార్కెట్",
    telanganaLaunchBadge: "తెలంగాణలో ప్రారంభం • భారతదేశం అంతటా • INR (₹)",
    recommendationsTitle: "పంట సిఫార్సు కేంద్రం",
    soilLabTitle: "నేల పోషకాలు & పంట పరిజ్ఞానం",
    cropCalendarTitle: "పంట క్యాలెండర్",
    wholesaleTitle: "హోల్‌సేల్ & బల్క్ B2B",
    deliveryTitle: "డెలివరీ & లాజిస్టిక్స్",
    supportTitle: "సహాయం & ఆర్డర్ ఫిర్యాదులు",
  },
  hi: {
    ...EN_BASE,
    brandName: "फार्मवाइज़ (FarmWise)",
    tagline: "स्मार्ट खेती. बेहतर भविष्य.",
    heroHeadline: "समझदारी से उगाएं. बेहतर फसल पाएं.",
    navHome: "होम",
    navCropIntelligence: "फसल बुद्धिमत्ता",
    navMarketplace: "मार्केटप्लेस",
    navHowItWorks: "कैसे काम करता है",
    navAbout: "हमारे बारे में",
    navFeatures: "विशेषताएं",
    navSolutions: "समाधान",
    navResources: "किसान संसाधन",
    navContact: "संपर्क",
    login: "साइन इन",
    register: "शुरू करें",
    dashboard: "डैशबोर्ड",
    ctaExploreCropIntelligence: "फसल बुद्धिमत्ता देखें",
    ctaExploreMarket: "मार्केटप्लेस देखें",
    ctaCropRecommendations: "फसल बुद्धिमत्ता देखें",
    ctaJoinFarmer: "किसान के रूप में जुड़ें",
    ctaBuyDirect: "किसानों से सीधे खरीदें",
    engineAiTitle: "फार्मवाइज़ AI कृषि बुद्धिमत्ता",
    engineMarketTitle: "फार्मवाइज़ डायरेक्ट मार्केटप्लेस",
    telanganaLaunchBadge: "तेलंगाना, भारत से शुरुआत • पैन-इंडिया • INR (₹)",
    recommendationsTitle: "फसल सिफारिश केंद्र",
    soilLabTitle: "मृदा पोषण और फसल ज्ञान",
    cropCalendarTitle: "फसल कैलेंडर",
    wholesaleTitle: "थोक B2B बाज़ार",
    deliveryTitle: "डिलीवरी और लॉजिस्टिक्स",
    supportTitle: "सहायता एवं विवाद समाधान",
  },
  pa: EN_BASE,
  mr: EN_BASE,
  ta: EN_BASE,
};

interface LocaleContextValue {
  locale: SupportedLocale;
  setLocale: (loc: SupportedLocale) => void;
  t: (key: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>(() => {
    const saved = localStorage.getItem("fw_locale") as SupportedLocale | null;
    return saved && DICTIONARY[saved] ? saved : "en";
  });

  const setLocale = (loc: SupportedLocale) => {
    localStorage.setItem("fw_locale", loc);
    setLocaleState(loc);
  };

  const t = (key: string) => DICTIONARY[locale]?.[key] ?? DICTIONARY.en[key] ?? key;

  return <LocaleContext.Provider value={{ locale, setLocale, t }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside LocaleProvider");
  return ctx;
}
