import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import Lenis from "lenis";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CloudSun,
  Compass,
  Droplets,
  IndianRupee,
  Languages,
  Layers,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Store,
  TrendingUp,
  Truck,
} from "lucide-react";
import heroFarmImg from "@/assets/hero-farm-editorial.jpg";
import precisionFieldImg from "@/assets/precision-field-rows.jpg";
import directHarvestImg from "@/assets/direct-harvest-produce.jpg";
import { marketplaceApi, publicApi, weatherApi } from "@/api/services";
import { useLocale } from "@/utils/i18n";
import { formatCurrencyINR } from "@/utils/format";
import { HeroFarmLandscape } from "@/components/cinematic/HeroFarmLandscape";
import { SmartFarmingDroneScene } from "@/components/cinematic/SmartFarmingDroneScene";
import { CropGrowthTimelineScene } from "@/components/cinematic/CropGrowthTimelineScene";
import { AiCropDoctorScanScene } from "@/components/cinematic/AiCropDoctorScanScene";
import { FarmToBuyerJourneyScene } from "@/components/cinematic/FarmToBuyerJourneyScene";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Register your farm",
    desc: "Create a free farmer account, record Telangana or pan-India district coordinates, land area, and irrigation type.",
  },
  {
    step: "02",
    title: "Add soil and cultivation information",
    desc: "Enter known soil pH, NPK, and organic carbon values manually—unknown readings remain explicitly disclosed.",
  },
  {
    step: "03",
    title: "Get crop recommendations",
    desc: "Receive ranked crop matches, suitable varieties, sowing windows, input costs, and climate risks.",
  },
  {
    step: "04",
    title: "Manage cultivation",
    desc: "Track stage-by-stage crop calendars, irrigation, fertilizer logs, labour wages, and field observations.",
  },
  {
    step: "05",
    title: "Sell products",
    desc: "List verified produce with retail and wholesale MOQ pricing, manage split orders, and track INR payouts.",
  },
];

const TELANGANA_REGIONS = [
  { district: "Warangal & Hanamkonda", crops: "Cotton, Vanakalam Paddy, Dry Chillies", soil: "Red Sandy Loam & Black Cotton" },
  { district: "Nizamabad & Jagtial", crops: "Armoor Turmeric, Maize, Fine Paddy", soil: "Deep Red Loam & Alluvial" },
  { district: "Karimnagar & Siddipet", crops: "Maize, Groundnut, Red Gram (Tur)", soil: "Chalka Red Loam & Medium Black" },
  { district: "Khammam & Suryapet", crops: "Teja Chillies, Paddy, Green Gram", soil: "Black Vertisol & Canal Clay Loam" },
];

const MARKET_CATEGORIES = [
  "Grains & Millets",
  "Pulses & Red Gram",
  "Fresh Vegetables",
  "Seasonal Fruits",
  "Spices & Turmeric",
  "Oilseeds & Groundnut",
  "Seeds & Planting Material",
  "Approved Agri Inputs",
];

export function HomePage() {
  const { t, locale, setLocale } = useLocale();

  const { data: overview } = useQuery({
    queryKey: ["public", "overview"],
    queryFn: publicApi.overview,
    retry: 1,
  });

  const { data: featuredFarmers } = useQuery({
    queryKey: ["public", "farmers", "featured"],
    queryFn: () => publicApi.listFarmers({ verifiedOnly: false }),
    retry: 1,
  });

  const { data: featuredProducts } = useQuery({
    queryKey: ["public", "featured-products"],
    queryFn: () => marketplaceApi.products({ sort: "newest", page: 0, size: 6 }),
    retry: 1,
  });

  const { data: featuredProduce } = useQuery({
    queryKey: ["public", "featured-produce"],
    queryFn: () => marketplaceApi.listProduce(undefined, 0, 6),
    retry: 1,
  });

  const { data: liveWeather } = useQuery({
    queryKey: ["public", "weather-preview", "Warangal"],
    queryFn: () => weatherApi.lookup("Warangal, Telangana"),
    retry: 0,
  });

  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;
    const lenis = new Lenis({ duration: 1.0, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const topProducts = featuredProducts?.items || [];
  const topProduce = featuredProduce?.items || [];

  return (
    <div>
      {/* 2. Hero Section */}
      <section className="fw-hero-mesh relative overflow-hidden border-b border-[#E5E1D8] dark:border-[#2C415A]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-14">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-5 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="orange">{t("tagline")}</Badge>
              <Badge tone="sage">{t("telanganaLaunchBadge")}</Badge>
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[#17283D] dark:text-[#F5F1E8] sm:text-5xl lg:text-[3.35rem]">
              {t("heroHeadline")}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#667085] dark:text-[#CBD4E0] sm:text-lg">
              AI-assisted crop recommendations, manual soil &amp; cultivation management, Open-Meteo climate intelligence,
              and a verified farm-to-buyer marketplace connecting Telangana growers with retail &amp; wholesale buyers.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/crop-recommendations">
                <Button size="lg" variant="accent" icon={<Compass className="h-4 w-4" />}>
                  {t("ctaExploreCropIntelligence")}
                </Button>
              </Link>
              <Link to="/marketplace">
                <Button size="lg" variant="primary" icon={<ShoppingBag className="h-4 w-4" />}>
                  {t("ctaExploreMarket")}
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#667085] dark:text-[#A9B4C4]">
              <Link to="/register?role=FARMER" className="inline-flex items-center gap-1 text-[#17283D] hover:text-[#F18B45] dark:text-[#F5F1E8]">
                <Sprout className="h-3.5 w-3.5 text-[#F18B45]" /> {t("ctaJoinFarmer")} <ArrowRight className="h-3 w-3" />
              </Link>
              <span aria-hidden="true">•</span>
              <Link to="/marketplace?sellerType=FARMER" className="inline-flex items-center gap-1 text-[#17283D] hover:text-[#F18B45] dark:text-[#F5F1E8]">
                <Store className="h-3.5 w-3.5 text-[#2F8F83]" /> {t("ctaBuyDirect")} <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#E5E1D8] pt-5 dark:border-[#2C415A]">
              <div>
                <p className="font-display text-2xl font-extrabold tabular-nums text-[#17283D] dark:text-[#F5F1E8]">
                  {overview ? overview.supportedCrops : "—"}
                </p>
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">Agronomy Crops Cataloged</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold tabular-nums text-[#17283D] dark:text-[#F18B45]">
                  {overview ? overview.productCategories : "—"}
                </p>
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">Verified Market Categories</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-[#17283D] dark:text-[#A8B99B]">INR ₹</p>
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">English • తెలుగు • हिन्दी</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-2xl border border-[#E5E1D8] bg-white shadow-xl dark:border-[#2C415A] dark:bg-[#17283D]">
              <img
                src={heroFarmImg}
                alt="Sunlit terraced Deccan farmland with irrigated crop rows at dawn"
                className="h-80 w-full object-cover sm:h-[25rem]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#17283D]/95 via-[#17283D]/70 to-transparent p-6 text-[#F5F1E8]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#F18B45]">
                    Telangana Field Network
                  </p>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
                    Soil • Weather • Direct Trade
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold leading-snug sm:text-base">
                  Unified agronomy planning, live Open-Meteo advisories, and transparent farm-to-buyer commerce.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. Intelligent Farming Introduction */}
      <section className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <Badge tone="navy">Intelligent Farming Platform</Badge>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Operational precision from sowing decisions to direct harvest settlement
            </h2>
            <p className="text-sm leading-relaxed text-[#667085] dark:text-[#CBD4E0]">
              FarmWise replaces disconnected spreadsheets and middlemen guesswork with one unified account covering crop
              selection, manual NPK/organic carbon logs, stage-by-stage calendars, labour expenses, and curated buyers.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link to="/dashboard">
                <Button size="sm" variant="primary">Open Farmer Dashboard</Button>
              </Link>
              <Link to="/app/soil-intelligence">
                <Button size="sm" variant="outline">Soil &amp; Crop Knowledge</Button>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#E5E1D8] shadow-sm dark:border-[#2C415A]">
              <img
                src={precisionFieldImg}
                alt="Aerial view of drip-irrigated Indian cotton and pulse cultivation rows"
                className="h-60 w-full object-cover sm:h-64"
              />
            </div>
          </div>
        </div>

        <div className="grid items-stretch gap-6 lg:grid-cols-2">
          <HeroFarmLandscape />
          <SmartFarmingDroneScene />
        </div>
      </section>

      {/* 4. AI Crop Recommendation Preview */}
      <section className="border-y border-[#E5E1D8] bg-white py-14 dark:border-[#2C415A] dark:bg-[#17283D]/55">
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <Badge tone="orange">AI Crop Recommendation Engine</Badge>
              <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
                Explainable seasonal recommendations without fabricated promises
              </h2>
              <p className="text-sm leading-relaxed text-[#667085] dark:text-[#CBD4E0]">
                Enter farm coordinates, irrigation method, sowing season, budget, and any known manual soil pH, NPK, or
                organic carbon readings. Unknown values remain unknown and are transparently disclosed alongside risks.
              </p>
              <ul className="space-y-2.5 text-sm text-[#17283D] dark:text-[#F5F1E8]">
                {[
                  "Evaluates soil match, temperature, rainfall, water fit, crop duration & market demand",
                  "Outputs top suitable crops, sowing/harvest windows, fertilizer guidance & cost-profit bands",
                  "Explicitly flags omitted NPK or pH parameters and non-guarantee planning uncertainty",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F8F83]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <Link to="/crop-recommendations">
                <Button variant="accent" icon={<Compass className="h-4 w-4" />}>
                  Launch Crop Intelligence
                </Button>
              </Link>
            </div>
            <div className="lg:col-span-6">
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#17283D] dark:text-[#F5F1E8]">
                    Multi-Factor Agronomic Scoring Engine
                  </span>
                  <Badge tone="teal">Explainable Scoring</Badge>
                </div>
                {[
                  {
                    factor: "Soil Texture & pH Compatibility",
                    metric: "Weighted Match",
                    fit: "Matched against Telangana Black, Red Chalka, Alluvial & Loam profiles",
                  },
                  {
                    factor: "Water, Monsoon & Temperature Fit",
                    metric: "Open-Meteo + Season",
                    fit: "Evaluated for Kharif, Rabi & Zaid climate windows and irrigation availability",
                  },
                  {
                    factor: "Budget & Estimated Gross Margin",
                    metric: "INR Cost Model",
                    fit: "Ranked by cultivation budget, maturity duration, and mandi pricing signals",
                  },
                ].map((row) => (
                  <div
                    key={row.factor}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E1D8] bg-[#FAF7F0] p-3 text-xs dark:border-[#2C415A] dark:bg-[#0F1B2B]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#17283D] dark:text-[#F5F1E8]">{row.factor}</p>
                      <p className="text-[#667085] dark:text-[#A9B4C4]">{row.fit}</p>
                    </div>
                    <Badge tone="orange" className="shrink-0">{row.metric}</Badge>
                  </div>
                ))}
                <p className="text-[11px] text-[#667085] dark:text-[#A9B4C4]">
                  Run a live assessment with your farm profile to generate transparent planning rankings — never yield guarantees.
                </p>
              </Card>
            </div>
          </div>

          <div className="grid items-stretch gap-6 lg:grid-cols-2">
            <CropGrowthTimelineScene />
            <AiCropDoctorScanScene />
          </div>
        </div>
      </section>

      {/* 5. How FarmWise Works (5 exact steps) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <Badge tone="navy">Workflow</Badge>
          <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">How FarmWise works</h2>
          <p className="mt-2 text-sm text-[#667085] dark:text-[#CBD4E0]">
            Five connected steps linking field setup to profitable direct and wholesale sales.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-5">
          {HOW_IT_WORKS_STEPS.map((s) => (
            <Card key={s.step} className="flex flex-col justify-between">
              <div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#17283D] text-xs font-bold tabular-nums text-[#F18B45] dark:bg-[#F18B45] dark:text-[#17283D]">
                  {s.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#17283D] dark:text-[#F5F1E8]">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#667085] dark:text-[#A9B4C4]">{s.desc}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 6. Marketplace Preview */}
      <section className="border-y border-[#E5E1D8] bg-white py-16 dark:border-[#2C415A] dark:bg-[#17283D]/55">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <Badge tone="orange">FarmWise Marketplace</Badge>
              <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
                Direct farm harvests &amp; wholesale trade with verified listings
              </h2>
              <p className="text-sm leading-relaxed text-[#667085] dark:text-[#CBD4E0]">
                Farmers control unit pricing and minimum wholesale quantities. Every storefront and product passes Admin
                moderation before appearing to individual buyers, restaurants, retailers, and wholesale procurement teams.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {MARKET_CATEGORIES.map((cat) => (
                  <Link
                    key={cat}
                    to="/marketplace"
                    className="rounded-full border border-[#E5E1D8] bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-[#17283D] hover:border-[#F18B45] dark:border-[#2C415A] dark:bg-[#0F1B2B] dark:text-[#F5F1E8]"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link to="/marketplace">
                  <Button variant="accent" icon={<ShoppingBag className="h-4 w-4" />}>
                    Explore Marketplace
                  </Button>
                </Link>
                <Link to="/app/wholesale">
                  <Button variant="outline">Wholesale B2B Portal</Button>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[#E5E1D8] shadow-md dark:border-[#2C415A]">
                <img
                  src={directHarvestImg}
                  alt="Freshly harvested turmeric roots, red chillies, paddy grains, and pulses in woven baskets"
                  className="h-64 w-full object-cover sm:h-72"
                />
              </div>
            </div>
          </div>

          <FarmToBuyerJourneyScene />

          {/* Verified Direct Listings & Marketplace Products */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-bold">Featured Direct Produce Listings</h3>
              <Link to="/marketplace" className="text-xs font-semibold text-[#17283D] hover:text-[#F18B45] dark:text-[#F18B45]">
                Browse all listings -&gt;
              </Link>
            </div>
            {topProducts.length === 0 && topProduce.length === 0 ? (
              <Card>
                <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">
                  Verified marketplace listings appear here once sellers submit inventory and Administrators approve listings.
                </p>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {topProducts.slice(0, 3).map((p) => (
                    <Link key={p.id} to={`/marketplace/product/${p.id}`}>
                      <Card className="h-full space-y-2.5 hover:border-[#F18B45]">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-[#17283D] dark:text-[#F5F1E8]">{p.name}</h4>
                          <Badge tone="teal">
                            {p.approvalStatus || "APPROVED"}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                          {p.farmerName || p.supplierName} • {p.district ? `${p.district}, ` : ""}{p.state || "India"}
                        </p>
                        <div className="flex items-baseline justify-between border-t border-[#E5E1D8] pt-2.5 dark:border-[#2C415A]">
                          <span className="font-display text-lg font-extrabold tabular-nums text-[#17283D] dark:text-[#F18B45]">
                            {formatCurrencyINR(p.priceInr)} <span className="text-xs font-normal">/ {p.unit}</span>
                          </span>
                          <span className="text-xs font-medium text-[#667085] dark:text-[#A9B4C4]">
                            Stock: {p.stockQuantity}
                          </span>
                        </div>
                      </Card>
                    </Link>
                ))}
              </div>
            )}
          </div>

          {featuredFarmers && featuredFarmers.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold">Verified Farmer Storefronts</h3>
              <div className="grid gap-4 md:grid-cols-3">
                {featuredFarmers.slice(0, 3).map((sf) => (
                  <Link key={sf.id} to={`/farmers/${sf.storefrontSlug}`}>
                    <Card className="h-full space-y-2 hover:border-[#F18B45]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold">{sf.farmBrandName}</h4>
                          <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                            {sf.district ? `${sf.district}, ` : ""}{sf.state}
                          </p>
                        </div>
                        {sf.verified && <Badge tone="teal">Verified Farm</Badge>}
                      </div>
                      {sf.tagline && <p className="text-xs text-[#667085] dark:text-[#CBD4E0]">{sf.tagline}</p>}
                      <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                        <Badge tone="slate">{sf.activeProductCount} direct items</Badge>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 7. Weather & Climate Intelligence Preview */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Badge tone="teal">Open-Meteo Climate Intelligence</Badge>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              Live weather, 5-day forecast &amp; seasonal rainfall context
            </h2>
            <p className="text-sm leading-relaxed text-[#667085] dark:text-[#CBD4E0]">
              FarmWise distinguishes live observed readings, 5-day forecasts, and seasonal historical references
              strictly—never inventing missing climate metrics. Crop recommendation runs update cleanly when rainfall or
              temperature shifts materially.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/app/weather">
                <Button variant="primary" icon={<CloudSun className="h-4 w-4" />}>
                  Open Weather Console
                </Button>
              </Link>
              <Link to="/app/market-prices">
                <Button variant="outline" icon={<TrendingUp className="h-4 w-4" />}>
                  Mandi Price Comparison
                </Button>
              </Link>
            </div>
          </div>

          <Card className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E1D8] pb-3 dark:border-[#2C415A]">
              <div className="flex items-center gap-2">
                <CloudSun className="h-5 w-5 text-[#F18B45]" />
                <span className="font-bold">
                  {liveWeather?.locationName || "Warangal, Telangana"} — Open-Meteo Feed
                </span>
              </div>
              <Badge tone={liveWeather?.liveDataAvailable ? "teal" : "amber"}>
                {liveWeather?.liveDataAvailable ? "Live Observed + Forecast" : "Feed Status Checked"}
              </Badge>
            </div>

            {liveWeather?.liveDataAvailable ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-[#FAF7F0] p-3 dark:bg-[#0F1B2B]">
                  <p className="text-xs text-[#667085]">Live Temp</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums">{liveWeather.temperatureC ?? "—"}°C</p>
                </div>
                <div className="rounded-xl bg-[#FAF7F0] p-3 dark:bg-[#0F1B2B]">
                  <p className="text-xs text-[#667085]">Humidity</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums">{liveWeather.humidityPct ?? "—"}%</p>
                </div>
                <div className="rounded-xl bg-[#FAF7F0] p-3 dark:bg-[#0F1B2B]">
                  <p className="text-xs text-[#667085]">Rainfall</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums">{liveWeather.rainfallMm ?? "—"} mm</p>
                </div>
                <div className="rounded-xl bg-[#FAF7F0] p-3 dark:bg-[#0F1B2B]">
                  <p className="text-xs text-[#667085]">Wind Speed</p>
                  <p className="mt-1 font-display text-xl font-bold tabular-nums">{liveWeather.windSpeedKmh ?? "—"} km/h</p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E5E1D8] bg-[#FAF7F0] p-4 text-xs text-[#667085] dark:border-[#2C415A] dark:bg-[#0F1B2B] dark:text-[#A9B4C4]">
                <p className="font-semibold text-[#17283D] dark:text-[#F5F1E8]">
                  Weather telemetry requires outbound connectivity or signed-in farm coordinates.
                </p>
                <p className="mt-1">
                  Open the Weather Console inside your portal to fetch live GPS or district forecasts from Open-Meteo.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 text-xs text-[#667085] dark:text-[#A9B4C4]">
              <span className="inline-flex items-center gap-1"><Droplets className="h-3.5 w-3.5 text-[#2F8F83]" /> Irrigation scheduling guidance</span>
              <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-[#F18B45]" /> 5-day rain probability checks</span>
            </div>
          </Card>
        </div>
      </section>

      {/* 8. Farmer Success & Regional Agronomy Impact (Zero fake testimonials / invented stats) */}
      <section className="border-y border-[#E5E1D8] bg-[#17283D] py-16 text-[#F5F1E8]">
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <Badge tone="orange">Regional Impact • Telangana -&gt; Pan-India</Badge>
            <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              Built for real Telangana cropping belts &amp; direct farm realizations
            </h2>
            <p className="text-sm leading-relaxed text-[#CBD4E0]">
              By combining seasonal agronomy profiles with direct buyer and B2B wholesale workflows, farmers keep full
              pricing control while consumers and retailers verify harvest provenance.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TELANGANA_REGIONS.map((r) => (
              <div key={r.district} className="rounded-2xl border border-[#2C415A] bg-[#263B53]/70 p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#F18B45]">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {r.district}
                </div>
                <p className="mt-2 text-sm font-semibold text-white">{r.crops}</p>
                <p className="mt-1 text-xs text-[#A9B4C4]">Soils: {r.soil}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Trust & Platform Benefits */}
      <section className="mx-auto max-w-7xl space-y-10 px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <Badge tone="navy">Architecture &amp; Governance Trust</Badge>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              Enterprise security, honest AI &amp; transparent commerce
            </h2>
            <p className="text-sm text-[#667085] dark:text-[#CBD4E0]">
              Every transaction, order split, moderation approval, and payment callback runs under strict Spring
              Security RBAC and PostgreSQL transactions.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Languages className="h-4 w-4 text-[#F18B45]" />
              {(["en", "te", "hi"] as const).map((code) => (
                <Button
                  key={code}
                  size="sm"
                  variant={locale === code ? "primary" : "outline"}
                  onClick={() => setLocale(code)}
                >
                  {code === "en" ? "English" : code === "te" ? "తెలుగు" : "हिन्दी"}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {[
              {
                icon: ShieldCheck,
                title: "Admin Moderation Gate",
                desc: "No unverified product publishes automatically; farmer storefronts and listings pass Admin verification.",
              },
              {
                icon: IndianRupee,
                title: "HMAC Payment & Webhook Security",
                desc: "Signed checkout callbacks, idempotent webhook processing, and transparent gross/commission/net seller ledgers.",
              },
              {
                icon: Layers,
                title: "Atomic Stock & Split Orders",
                desc: "Multi-seller carts split cleanly per seller with transactional stock deduction and cancellation restoration.",
              },
              {
                icon: Truck,
                title: "Flexible Delivery Modes",
                desc: "Supports farmer-managed delivery, FarmWise delivery partner assignments, and customer farm-gate pickup.",
              },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <Card key={b.title}>
                  <Icon className="mb-2.5 h-6 w-6 text-[#F18B45]" />
                  <h3 className="text-base font-bold text-[#17283D] dark:text-[#F5F1E8]">{b.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#667085] dark:text-[#A9B4C4]">{b.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
