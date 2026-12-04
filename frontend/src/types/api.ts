export type UserRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "FARMER"
  | "EXPERT"
  | "SUPPLIER"
  | "BUYER"
  | "WHOLESALE_BUYER"
  | "DELIVERY_PARTNER";
export type SupportedLocale = "en" | "te" | "hi" | "pa" | "mr" | "ta";

export interface PagedResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface MessageResponse {
  message: string;
  timestamp: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
  fieldErrors?: { field: string; message: string }[];
}

export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  primaryRole: UserRole;
  roles: string[];
  active: boolean;
  emailVerified: boolean;
  mustChangePassword?: boolean;
  lastLoginAt?: string;
}

export interface AuthResponse {
  tokenType: string;
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string;
  user: UserSummary;
  devEmailVerificationToken?: string | null;
}

export interface FullUserProfile extends UserSummary {
  userId: string;
  avatarUrl?: string;
  bio?: string;
  addressLine?: string;
  villageOrCity?: string;
  district?: string;
  state?: string;
  country: string;
  postalCode?: string;
  preferredLanguage: string;
  preferredCurrency: string;
  farmExperienceYears?: number;
}

export interface SessionItem {
  id: string;
  userAgent?: string;
  ipAddress?: string;
  createdAt: string;
  expiresAt: string;
}

export interface FarmLocation {
  addressLine?: string;
  villageOrCity: string;
  mandal?: string;
  district: string;
  state: string;
  country?: string;
  postalCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  climateZone?: string;
}

export interface Farm {
  id: string;
  farmerId: string;
  name: string;
  landArea: number;
  areaUnit: string;
  soilType: string;
  irrigationType: string;
  photoUrls: string[];
  description?: string;
  active: boolean;
  location: FarmLocation;
  createdAt: string;
  updatedAt: string;
}

export interface CropVariety {
  id: string;
  cropId: string;
  name: string;
  maturityDays?: number;
  expectedYieldPerAcreKg?: number;
  climateNotes?: string;
  diseaseResistance?: string;
}

export interface CropCatalogItem {
  id: string;
  name: string;
  scientificName?: string;
  category: string;
  typicalDurationDays?: number;
  waterRequirement?: string;
  optimalPhMin?: number;
  optimalPhMax?: number;
  seasonSuitability?: string;
  description?: string;
  varieties: CropVariety[];
}

export interface FarmCrop {
  id: string;
  farmId: string;
  farmName: string;
  farmerId: string;
  cropId?: string;
  varietyId?: string;
  cropName: string;
  varietyName?: string;
  season: string;
  plantedArea: number;
  areaUnit: string;
  sowingDate?: string;
  expectedHarvestDate?: string;
  actualHarvestDate?: string;
  growthStage: string;
  cultivationStatus: string;
  expectedYieldKg?: number;
  actualYieldKg?: number;
  fieldObservations?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CultivationActivity {
  id: string;
  farmId: string;
  farmCropId?: string;
  stage: string;
  title: string;
  activityDate: string;
  inputUsed?: string;
  quantity?: number;
  unit?: string;
  costAmount: number;
  notes?: string;
  createdAt: string;
}

export interface CultivationTask {
  id: string;
  farmId: string;
  farmCropId?: string;
  stage: string;
  title: string;
  dueDate: string;
  reminderAt?: string;
  priority: string;
  status: string;
  notes?: string;
  completedAt?: string;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  farmId?: string;
  name: string;
  category: string;
  sku?: string;
  quantity: number;
  unit: string;
  reorderThreshold: number;
  lowStock: boolean;
  unitCostInr: number;
  supplierName?: string;
  notes?: string;
  updatedAt: string;
}

export interface InventoryTransaction {
  id: string;
  inventoryItemId: string;
  transactionType: string;
  quantityDelta: number;
  unitCostInr: number;
  referenceNote?: string;
  transactionDate: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  farmId?: string;
  farmName?: string;
  farmCropId?: string;
  cropName?: string;
  category: string;
  title: string;
  amountInr: number;
  currency: string;
  expenseDate: string;
  vendorName?: string;
  paymentMethod?: string;
  notes?: string;
  createdAt: string;
}

export interface Income {
  id: string;
  farmId?: string;
  farmName?: string;
  farmCropId?: string;
  cropName?: string;
  category: string;
  title: string;
  amountInr: number;
  currency: string;
  incomeDate: string;
  buyerName?: string;
  quantitySold?: number;
  unit?: string;
  notes?: string;
  createdAt: string;
}

export interface FinanceSummary {
  currency: string;
  totalIncomeInr: number;
  totalExpensesInr: number;
  netProfitLossInr: number;
  expensesByCategory: Record<string, number>;
  incomeByCategory: Record<string, number>;
  byFarm: {
    farmId: string;
    farmName: string;
    totalIncomeInr: number;
    totalExpensesInr: number;
    netBalanceInr: number;
  }[];
  byCrop: {
    farmCropId: string;
    cropName: string;
    totalIncomeInr: number;
    totalExpensesInr: number;
    netBalanceInr: number;
  }[];
  disclaimer: string;
}

export interface DailyForecastItem {
  date: string;
  tempMaxC?: number;
  tempMinC?: number;
  precipitationMm?: number;
  precipitationProbabilityPct?: number;
}

export interface WeatherResponse {
  farmId?: string;
  locationName: string;
  latitude?: number;
  longitude?: number;
  liveDataAvailable: boolean;
  providerName: string;
  statusMessage: string;
  temperatureC?: number;
  humidityPct?: number;
  rainfallMm?: number;
  windSpeedKmh?: number;
  conditionSummary: string;
  alertLevel: string;
  recommendations: string[];
  dailyForecast: DailyForecastItem[];
  observedAt: string;
  dataFreshnessLabel?: string;
  irrigationAdvice?: string;
  sprayWindowAdvice?: string;
}

export interface SoilRecord {
  id: string;
  farmId: string;
  farmName: string;
  soilType: string;
  ph: number;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  organicCarbonPct?: number;
  moisturePct?: number;
  ecDsM?: number;
  fertilityRating?: string;
  testDate: string;
  observations?: string;
  createdAt: string;
}

export interface SoilHealthAssessment {
  recordId: string;
  farmId: string;
  farmName: string;
  phCategory: string;
  nitrogenStatus: string;
  phosphorusStatus: string;
  potassiumStatus: string;
  organicCarbonStatus: string;
  salinityStatus: string;
  overallHealthSummary: string;
  fertilizerGuidance: string[];
  soilImprovementActions: string[];
  suitableCropExamples: string[];
  disclaimer: string;
}

export interface CropObservation {
  id: string;
  farmId: string;
  farmCropId?: string;
  observationType: string;
  severity: string;
  title: string;
  symptoms: string;
  affectedAreaPct?: number;
  recommendedAction?: string;
  expertVerified: boolean;
  observedAt: string;
  advisoryDisclaimer: string;
}

export interface CropKnowledgeItem {
  id: string;
  cropName: string;
  category: string;
  suitableSoilTypes: string;
  idealPhRange: string;
  sowingSeason: string;
  irrigationSchedule: string;
  nutrientGuidance: string;
  commonPestsDiseases: string;
  advisoryDisclaimer: string;
}

export interface SuitabilityReport {
  soilType: string;
  ph: number;
  professionallyVerified: boolean;
  uncertaintyDisclaimer: string;
  candidates: {
    cropName: string;
    category: string;
    matchConfidenceNote: string;
    seasonSuitability?: string;
    phRange: string;
    waterRequirement?: string;
  }[];
}

export interface AssistantStatus {
  aiProviderConfigured: boolean;
  configuredProvider: string;
  notice: string;
}

export interface AssistantConversation {
  id: string;
  farmId?: string;
  title: string;
  providerName: string;
  updatedAt: string;
}

export interface AssistantMessage {
  id: string;
  senderRole: "USER" | "ASSISTANT";
  content: string;
  aiGenerated: boolean;
  contextSummary?: string;
  createdAt: string;
}

export interface AskAssistantResponse {
  conversationId: string;
  title: string;
  aiProviderConfigured: boolean;
  providerName: string;
  contextSummary: string;
  userMessage: AssistantMessage;
  assistantMessage: AssistantMessage;
  referenceTopics: string[];
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  iconName: string;
  active?: boolean;
}

export interface Product {
  id: string;
  supplierId?: string;
  supplierName: string;
  supplierVerified: boolean;
  sellerType?: string;
  farmerId?: string;
  farmerName?: string;
  storefrontSlug?: string;
  farmId?: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string;
  unit: string;
  priceInr: number;
  wholesalePriceInr?: number;
  minOrderQty?: number;
  stockQuantity: number;
  brand?: string;
  imageUrl?: string;
  images?: string[];
  harvestDate?: string;
  expectedAvailabilityDate?: string;
  deliveryOptions?: string;
  organicVerified?: boolean;
  qualityGrade?: string;
  district?: string;
  state?: string;
  avgRating?: number;
  reviewCount?: number;
  approvalStatus: string;
  active: boolean;
  createdAt: string;
}

export interface SupplierProfile {
  id: string;
  userId: string;
  businessName: string;
  gstin?: string;
  description?: string;
  city?: string;
  state?: string;
  phone?: string;
  verificationStatus: string;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  unitPriceInr: number;
  quantity: number;
  lineTotalInr: number;
  availableStock: number;
  imageUrl?: string;
  sellerType?: string;
  sellerName?: string;
  wholesalePriceInr?: number;
  minOrderQty?: number;
  wholesaleApplied?: boolean;
}

export interface Cart {
  cartId: string;
  items: CartItem[];
  subtotalInr: number;
  totalItems: number;
  paymentGatewayConfigured: boolean;
  paymentProvider: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  sellerOrderId?: string;
  productId?: string;
  supplierId?: string;
  sellerUserId?: string;
  sellerType?: string;
  productName: string;
  unit: string;
  unitPriceInr: number;
  quantity: number;
  lineTotalInr: number;
  fulfillmentStatus: string;
}

export interface SellerOrder {
  id: string;
  orderId: string;
  sellerOrderNumber: string;
  sellerUserId: string;
  sellerName: string;
  sellerType: string;
  supplierId?: string;
  subtotalInr: number;
  commissionRatePct: number;
  commissionAmountInr: number;
  netSellerAmountInr: number;
  deliveryMode: string;
  status: string;
  trackingNote?: string;
  items: OrderItem[];
  acceptedAt?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  createdAt: string;
  orderNumber?: string;
  paymentStatus?: string;
  shippingName?: string;
  shippingCity?: string;
  shippingState?: string;
  shippingAddress?: string;
  shippingPostalCode?: string;
}

export interface OrderStatusHistoryItem {
  id: string;
  sellerOrderId?: string;
  fromStatus?: string;
  toStatus: string;
  reason?: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentProvider: string;
  paymentNotice: string;
  subtotalInr?: number;
  deliveryFeeInr?: number;
  taxInr?: number;
  discountInr?: number;
  totalAmountInr: number;
  currency: string;
  deliveryMode?: string;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  notes?: string;
  items: OrderItem[];
  sellerOrders?: SellerOrder[];
  statusHistory?: OrderStatusHistoryItem[];
  createdAt: string;
}

export interface ProduceListing {
  id: string;
  farmerId: string;
  farmerName: string;
  farmId?: string;
  cropName: string;
  variety?: string;
  quantity: number;
  unit: string;
  expectedPriceInr: number;
  location: string;
  qualityGrade: string;
  qualityNotes?: string;
  availableFrom?: string;
  harvestDate?: string;
  listingStatus: string;
  moderationStatus: string;
  createdAt: string;
}

export interface ProduceInquiry {
  id: string;
  produceListingId: string;
  cropName: string;
  buyerUserId: string;
  buyerName: string;
  offeredPriceInr?: number;
  requestedQuantity: number;
  message: string;
  status: string;
  farmerReply?: string;
  createdAt: string;
}

export interface MarketPriceItem {
  id: string;
  commodity: string;
  variety?: string;
  marketName: string;
  district: string;
  state: string;
  minPriceInr: number;
  maxPriceInr: number;
  modalPriceInr: number;
  unit: string;
  priceDate: string;
  dataSource: string;
  sampleData: boolean;
  fetchedAt: string;
}

export interface MarketPriceFeed {
  liveFeedConfigured: boolean;
  providerName: string;
  containsSampleData: boolean;
  notice: string;
  commodities: string[];
  markets: string[];
  prices: MarketPriceItem[];
}

export interface ExpertProfile {
  id: string;
  userId: string;
  fullName: string;
  headline: string;
  specializations: string;
  qualifications?: string;
  experienceYears: number;
  languages: string;
  city?: string;
  state?: string;
  consultationFeeInr: number;
  bio?: string;
  verificationStatus: string;
  verified: boolean;
  verifiedAt?: string;
  available: boolean;
}

export interface Consultation {
  id: string;
  farmerId: string;
  farmerName: string;
  expertId: string;
  expertName: string;
  expertVerified: boolean;
  farmId?: string;
  topic: string;
  cropName?: string;
  question: string;
  urgency: string;
  status: string;
  expertResponse?: string;
  respondedAt?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  consultationRequestId?: string;
  farmerId: string;
  farmerName: string;
  expertId: string;
  expertName: string;
  scheduledStart: string;
  scheduledEnd: string;
  meetingMode: string;
  meetingNotes?: string;
  status: string;
}

export interface AppNotification {
  id: string;
  notificationType: string;
  title: string;
  message: string;
  read: boolean;
  readAt?: string;
  actionUrl?: string;
  createdAt: string;
}

export interface NotificationPreference {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  cultivationReminders: boolean;
  weatherAlerts: boolean;
  inventoryAlerts: boolean;
  orderUpdates: boolean;
  expertUpdates: boolean;
  emailProviderConfigured: boolean;
  smsProviderConfigured: boolean;
}

export interface FarmerDashboardSummary {
  totalFarms: number;
  activeCrops: number;
  totalEstimatedYieldKg: number;
  pendingTasksCount: number;
  lowStockInventoryCount: number;
  unreadNotificationsCount: number;
  totalExpensesInr: number;
  totalIncomeInr: number;
  netBalanceInr: number;
  financeDisclaimer: string;
  primaryFarmWeather: WeatherResponse;
  recentActivities: CultivationActivity[];
  upcomingTasks: CultivationTask[];
  recentExpenses: Expense[];
  marketPriceHighlights: MarketPriceItem[];
  marketPricesAreSample: boolean;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  usersByRole: Record<string, number>;
  totalFarms: number;
  totalActiveCrops: number;
  totalProducts: number;
  pendingProducts: number;
  activeProduceListings: number;
  totalOrders: number;
  totalExperts: number;
  totalSuppliers: number;
  openContactInquiries: number;
}

export interface AgronomyProfileSummary {
  id: string;
  cropName: string;
  category: string;
  priorityStates: string;
  suitableSoilTypes: string;
  waterRequirement: string;
  seasons: string;
  sowingWindow: string;
  durationDaysMin: number;
  durationDaysMax: number;
}

export interface RecommendationItem {
  id: string;
  rankOrder: number;
  cropName: string;
  category: string;
  suitabilityScore: number;
  soilCompatibility: string;
  climateCompatibility: string;
  waterCompatibility: string;
  explanation: string;
  sowingWindow: string;
  cropDuration: string;
  waterRequirement: string;
  nutrientRequirements: string;
  estYieldRange: string;
  cultivationCostRange: string;
  indicativeSellingPrice: string;
  indicativeRevenueRange: string;
  estProfitRange: string;
  majorRisks: string;
  limitations: string;
}

export interface CropRecommendation {
  id: string;
  farmId?: string;
  state: string;
  district: string;
  mandal?: string;
  village?: string;
  latitude?: number;
  longitude?: number;
  farmSize: number;
  areaUnit: string;
  soilType: string;
  soilPh?: number;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  ecDsM?: number;
  organicCarbonPct?: number;
  previousCrop?: string;
  currentCrop?: string;
  irrigationAvailable: boolean;
  waterSource?: string;
  waterAvailability?: string;
  irrigationMethod?: string;
  season: string;
  plannedSowingDate?: string;
  budgetInr?: number;
  investmentPreference?: string;
  riskPreference?: string;
  laborAvailability?: string;
  weatherSummary?: string;
  weatherProvider?: string;
  missingDataNotes?: string;
  assumptions: string[];
  dataSources: string[];
  disclaimer: string;
  recommendations: RecommendationItem[];
  createdAt: string;
}

export interface CropDiagnosis {
  id: string;
  farmId?: string;
  farmCropId?: string;
  cropName: string;
  imageFileId?: string;
  imageUrl: string;
  symptomsNote?: string;
  providerName: string;
  aiConfigured: boolean;
  diagnosisStatus: string;
  predictedIssue: string;
  confidenceScore: number;
  severity: string;
  explanation: string;
  safeGuidance: string;
  recommendedNextSteps: string;
  disclaimer: string;
  createdAt: string;
}

export interface CalendarMilestone {
  stage: string;
  targetDate: string;
  activity: string;
  completed: boolean;
}

export interface CropCalendar {
  id: string;
  farmId?: string;
  cropName: string;
  season: string;
  sowingStart: string;
  sowingEnd: string;
  expectedHarvestStart: string;
  expectedHarvestEnd: string;
  milestones: CalendarMilestone[];
  status: string;
  notes?: string;
  createdAt: string;
}

export interface LaborRecord {
  id: string;
  farmId: string;
  farmCropId?: string;
  workDate: string;
  taskType: string;
  workerCount: number;
  hoursWorked: number;
  wageTotalInr: number;
  notes?: string;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  reviewerUserId: string;
  reviewerName: string;
  targetType: string;
  targetId: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
}

export interface WishlistItem {
  wishlistId: string;
  product: Product;
  savedAt: string;
}

export interface PublicFarmerStorefront {
  id: string;
  userId: string;
  farmerDisplayName: string;
  farmBrandName: string;
  storefrontSlug: string;
  tagline?: string;
  bio?: string;
  village?: string;
  mandal?: string;
  district?: string;
  state: string;
  farmingPractices?: string;
  bannerImageUrl?: string;
  verified: boolean;
  organicCertified: boolean;
  supportsFarmerDelivery: boolean;
  supportsFarmgatePickup: boolean;
  avgRating: number;
  reviewCount: number;
  activeProductCount: number;
}

export interface PublicFarmerDetail {
  storefront: PublicFarmerStorefront;
  products: Product[];
  reviews: ProductReview[];
}

export interface FarmerProfile {
  id: string;
  userId: string;
  farmerName: string;
  farmBrandName: string;
  storefrontSlug: string;
  tagline?: string;
  bio?: string;
  village?: string;
  mandal?: string;
  district?: string;
  state: string;
  farmingPractices?: string;
  bannerImageUrl?: string;
  verificationStatus: string;
  verified: boolean;
  organicCertified: boolean;
  supportsFarmerDelivery: boolean;
  supportsFarmgatePickup: boolean;
  avgRating: number;
  reviewCount: number;
  createdAt: string;
}

export interface BusinessProfile {
  id: string;
  userId: string;
  businessName: string;
  businessType: string;
  gstin?: string;
  fssaiLicense?: string;
  contactPerson?: string;
  city?: string;
  district?: string;
  state: string;
  verificationStatus: string;
}

export interface DeliveryPartnerProfile {
  id: string;
  userId: string;
  partnerName: string;
  vehicleType: string;
  vehicleNumber?: string;
  serviceDistricts: string;
  city?: string;
  state: string;
  verificationStatus: string;
  available: boolean;
  completedDeliveries: number;
}

export interface UserAddress {
  id: string;
  label?: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  villageOrMandal?: string;
  district: string;
  state: string;
  postalCode: string;
  country: string;
  latitude?: number;
  longitude?: number;
  defaultAddress: boolean;
}

export interface FarmerEarningsSummary {
  totalGrossInr: number;
  totalCommissionInr: number;
  pendingSettlementInr: number;
  settledInr: number;
  earnings: {
    id: string;
    sellerOrderId: string;
    grossAmountInr: number;
    commissionRatePct: number;
    commissionAmountInr: number;
    refundAdjustmentInr: number;
    netPayableInr: number;
    settlementStatus: string;
    payoutId?: string;
    createdAt: string;
  }[];
}

export interface Payout {
  id: string;
  sellerUserId: string;
  sellerName: string;
  payoutReference: string;
  amountInr: number;
  payoutMethod: string;
  status: string;
  processedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface Refund {
  id: string;
  orderId: string;
  sellerOrderId?: string;
  amountInr: number;
  reason: string;
  status: string;
  providerRefundId?: string;
  processedAt?: string;
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  orderNumber: string;
  provider: string;
  providerOrderId?: string;
  providerPaymentId?: string;
  amountInr: number;
  currency: string;
  status: string;
  signatureVerified: boolean;
  statusNote?: string;
  createdAt: string;
}

export interface DeliveryZone {
  id: string;
  zoneName: string;
  district: string;
  state: string;
  baseFeeInr: number;
  estimatedHours: number;
  active: boolean;
}

export interface DeliveryAssignment {
  id: string;
  sellerOrderId: string;
  orderId: string;
  deliveryPartnerUserId?: string;
  deliveryPartnerName?: string;
  deliveryMode: string;
  pickupAddress: string;
  dropAddress: string;
  district?: string;
  state?: string;
  status: string;
  scheduledPickupAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  notes?: string;
  history: {
    id: string;
    status: string;
    updatedByUserId?: string;
    notes?: string;
    createdAt: string;
  }[];
  proofs: {
    id: string;
    fileId?: string;
    imageUrl: string;
    receiverName?: string;
    notes?: string;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface Quotation {
  id: string;
  quotationNumber: string;
  buyerUserId: string;
  buyerName: string;
  businessName?: string;
  farmerUserId: string;
  farmerName: string;
  status: string;
  currency: string;
  totalProposedInr: number;
  totalAgreedInr?: number;
  deliveryMode: string;
  deliveryAddress: string;
  validUntil?: string;
  convertedOrderId?: string;
  notes?: string;
  items: {
    id: string;
    productId: string;
    productName: string;
    unit: string;
    requestedQuantity: number;
    proposedUnitPriceInr: number;
    quotedUnitPriceInr?: number;
    lineTotalInr: number;
  }[];
  messages: {
    id: string;
    senderUserId: string;
    senderName: string;
    senderRole: string;
    offeredTotalInr?: number;
    message: string;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface RecurringOrder {
  id: string;
  buyerUserId: string;
  buyerName: string;
  farmerUserId: string;
  farmerName: string;
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  frequency: string;
  nextDeliveryDate: string;
  agreedUnitPriceInr: number;
  status: string;
  notes?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: string;
  userName: string;
  orderId?: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  status: string;
  adminResponse?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface OrderDispute {
  id: string;
  disputeNumber: string;
  orderId: string;
  sellerOrderId?: string;
  raisedByUserId: string;
  raisedByName: string;
  reason: string;
  description: string;
  evidenceUrl?: string;
  status: string;
  resolutionOutcome?: string;
  resolutionNote?: string;
  resolvedAt?: string;
  createdAt: string;
}
