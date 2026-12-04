import { apiClient } from "@/api/client";
import type {
  AdminStats,
  AgronomyProfileSummary,
  AppNotification,
  Appointment,
  AskAssistantResponse,
  AssistantConversation,
  AssistantMessage,
  AssistantStatus,
  AuthResponse,
  BusinessProfile,
  Cart,
  Consultation,
  CropCalendar,
  CropCatalogItem,
  CropDiagnosis,
  CropKnowledgeItem,
  CropObservation,
  CropRecommendation,
  CultivationActivity,
  CultivationTask,
  DeliveryAssignment,
  DeliveryPartnerProfile,
  DeliveryZone,
  Expense,
  ExpertProfile,
  Farm,
  FarmCrop,
  FarmerDashboardSummary,
  FarmerEarningsSummary,
  FarmerProfile,
  FinanceSummary,
  FullUserProfile,
  Income,
  InventoryItem,
  InventoryTransaction,
  LaborRecord,
  MarketPriceFeed,
  MessageResponse,
  NotificationPreference,
  Order,
  OrderDispute,
  OrderItem,
  PagedResponse,
  PaymentTransaction,
  Payout,
  ProduceInquiry,
  ProduceListing,
  Product,
  ProductCategory,
  ProductReview,
  PublicFarmerDetail,
  PublicFarmerStorefront,
  Quotation,
  RecurringOrder,
  Refund,
  SellerOrder,
  SessionItem,
  SoilHealthAssessment,
  SoilRecord,
  SuitabilityReport,
  SupplierProfile,
  SupportTicket,
  UserAddress,
  UserSummary,
  WeatherResponse,
  WishlistItem,
} from "@/types/api";

export const authApi = {
  register: (payload: Record<string, unknown>) =>
    apiClient.post<AuthResponse>("/auth/register", payload).then((r) => r.data),
  login: (payload: { email: string; password: string }) =>
    apiClient.post<AuthResponse>("/auth/login", payload).then((r) => r.data),
  logout: (refreshToken?: string | null) =>
    apiClient.post<MessageResponse>("/auth/logout", { refreshToken }).then((r) => r.data),
  me: () => apiClient.get<UserSummary>("/auth/me").then((r) => r.data),
  forgotPassword: (email: string) =>
    apiClient
      .post<{ message: string; devResetTokenPreview?: string | null }>("/auth/forgot-password", { email })
      .then((r) => r.data),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    apiClient.post<MessageResponse>("/auth/reset-password", payload).then((r) => r.data),
  verifyEmail: (token: string) =>
    apiClient.post<MessageResponse>("/auth/verify-email", { token }).then((r) => r.data),
  resendVerification: () =>
    apiClient
      .post<{ message: string; devResetTokenPreview?: string | null }>("/auth/resend-verification")
      .then((r) => r.data),
};

export const userApi = {
  getProfile: () => apiClient.get<FullUserProfile>("/users/me/profile").then((r) => r.data),
  updateProfile: (payload: Partial<FullUserProfile>) =>
    apiClient.put<FullUserProfile>("/users/me/profile", payload).then((r) => r.data),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiClient.put<MessageResponse>("/users/me/password", payload).then((r) => r.data),
  requestPhoneOtp: (phone: string) =>
    apiClient.post<MessageResponse>("/users/me/phone-otp", { phone }).then((r) => r.data),
  deactivateAccount: () => apiClient.post<MessageResponse>("/users/me/deactivate").then((r) => r.data),
  getSessions: () => apiClient.get<SessionItem[]>("/users/me/sessions").then((r) => r.data),
  revokeSession: (id: string) =>
    apiClient.delete<MessageResponse>(`/users/me/sessions/${id}`).then((r) => r.data),
  revokeAllSessions: () =>
    apiClient.delete<MessageResponse>("/users/me/sessions").then((r) => r.data),
  listAddresses: () => apiClient.get<UserAddress[]>("/users/me/addresses").then((r) => r.data),
  createAddress: (payload: Record<string, unknown>) =>
    apiClient.post<UserAddress>("/users/me/addresses", payload).then((r) => r.data),
  updateAddress: (id: string, payload: Record<string, unknown>) =>
    apiClient.put<UserAddress>(`/users/me/addresses/${id}`, payload).then((r) => r.data),
  deleteAddress: (id: string) =>
    apiClient.delete<MessageResponse>(`/users/me/addresses/${id}`).then((r) => r.data),
  getFarmerProfile: () => apiClient.get<FarmerProfile>("/users/me/farmer-profile").then((r) => r.data),
  updateFarmerProfile: (payload: Record<string, unknown>) =>
    apiClient.put<FarmerProfile>("/users/me/farmer-profile", payload).then((r) => r.data),
  getBusinessProfile: () => apiClient.get<BusinessProfile>("/users/me/business-profile").then((r) => r.data),
  updateBusinessProfile: (payload: Record<string, unknown>) =>
    apiClient.put<BusinessProfile>("/users/me/business-profile", payload).then((r) => r.data),
  getDeliveryProfile: () =>
    apiClient.get<DeliveryPartnerProfile>("/users/me/delivery-profile").then((r) => r.data),
  updateDeliveryProfile: (payload: Record<string, unknown>) =>
    apiClient.put<DeliveryPartnerProfile>("/users/me/delivery-profile", payload).then((r) => r.data),
};

export const storageApi = {
  upload: (file: File, entityType: string, entityId?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("entityType", entityType);
    if (entityId) fd.append("entityId", entityId);
    return apiClient
      .post<{ id: string; originalFilename: string; publicUrl?: string; storageKey: string }>("/storage/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  status: () => apiClient.get<{ configured: boolean; message: string }>("/storage/status").then((r) => r.data),
};

export const publicApi = {
  overview: () =>
    apiClient
      .get<{
        supportedCrops: number;
        productCategories: number;
        approvedProducts: number;
        registeredExperts: number;
        verifiedFarmers?: number;
        primaryRegion?: string;
        defaultCurrency: string;
      }>("/public/overview")
      .then((r) => r.data),
  listFarmers: (params?: { district?: string; state?: string; verifiedOnly?: boolean; organicOnly?: boolean }) =>
    apiClient.get<PublicFarmerStorefront[]>("/public/farmers", { params }).then((r) => r.data),
  getFarmer: (slugOrId: string) =>
    apiClient.get<PublicFarmerDetail>(`/public/farmers/${slugOrId}`).then((r) => r.data),
  submitContact: (payload: {
    name: string;
    email: string;
    phone?: string;
    roleInterest?: string;
    subject: string;
    message: string;
  }) => apiClient.post<MessageResponse>("/public/contact", payload).then((r) => r.data),
};

export const farmerApi = {
  dashboard: () => apiClient.get<FarmerDashboardSummary>("/farmer/dashboard").then((r) => r.data),
  earnings: () => apiClient.get<FarmerEarningsSummary>("/farmer/earnings").then((r) => r.data),
  payouts: () => apiClient.get<Payout[]>("/farmer/payouts").then((r) => r.data),
  myDirectProducts: () => apiClient.get<Product[]>("/farmer/products").then((r) => r.data),
  createDirectProduct: (payload: Record<string, unknown>) =>
    apiClient.post<Product>("/farmer/products", payload).then((r) => r.data),
  updateDirectProduct: (id: string, payload: Record<string, unknown>) =>
    apiClient.put<Product>(`/farmer/products/${id}`, payload).then((r) => r.data),
  toggleDirectProduct: (id: string, active: boolean) =>
    apiClient.patch<Product>(`/farmer/products/${id}/active`, { active }).then((r) => r.data),
  deleteDirectProduct: (id: string) =>
    apiClient.delete<MessageResponse>(`/farmer/products/${id}`).then((r) => r.data),
  mySellerOrders: () => apiClient.get<SellerOrder[]>("/farmer/orders").then((r) => r.data),
  updateSellerOrderStatus: (sellerOrderId: string, status: string, trackingNote?: string) =>
    apiClient
      .patch<SellerOrder>(`/farmer/seller-orders/${sellerOrderId}/status`, { status, trackingNote })
      .then((r) => r.data),
};

export const recommendationApi = {
  profiles: () => apiClient.get<AgronomyProfileSummary[]>("/recommendations/profiles").then((r) => r.data),
  generate: (payload: Record<string, unknown>) =>
    apiClient.post<CropRecommendation>("/recommendations", payload).then((r) => r.data),
  list: () => apiClient.get<CropRecommendation[]>("/recommendations").then((r) => r.data),
  get: (id: string) => apiClient.get<CropRecommendation>(`/recommendations/${id}`).then((r) => r.data),
  compare: (ids: string[]) =>
    apiClient
      .get<{ reports: CropRecommendation[]; comparisonNote: string }>("/recommendations/compare", {
        params: { ids },
        paramsSerializer: { indexes: null },
      })
      .then((r) => r.data),
  remove: (id: string) => apiClient.delete<MessageResponse>(`/recommendations/${id}`).then((r) => r.data),
  refreshWeather: (id: string) =>
    apiClient
      .post<{ weatherChanged: boolean; statusMessage: string; updatedRecommendation: CropRecommendation }>(
        `/recommendations/${id}/refresh-weather`,
      )
      .then((r) => r.data),
  exportReport: (id: string, format: "PDF" | "CSV") =>
    apiClient
      .get<Blob>(`/recommendations/${id}/export`, { params: { format }, responseType: "blob" })
      .then((r) => r.data),
};

export const diagnosisApi = {
  upload: (payload: { cropName: string; farmId?: string; farmCropId?: string; symptomsNote?: string; file: File }) => {
    const fd = new FormData();
    fd.append("cropName", payload.cropName);
    if (payload.farmId) fd.append("farmId", payload.farmId);
    if (payload.farmCropId) fd.append("farmCropId", payload.farmCropId);
    if (payload.symptomsNote) fd.append("symptomsNote", payload.symptomsNote);
    fd.append("file", payload.file);
    return apiClient
      .post<CropDiagnosis>("/diagnosis", fd, { headers: { "Content-Type": "multipart/form-data" } })
      .then((r) => r.data);
  },
  analyzeUrl: (payload: Record<string, unknown>) =>
    apiClient.post<CropDiagnosis>("/diagnosis/analyze", payload).then((r) => r.data),
  list: () => apiClient.get<CropDiagnosis[]>("/diagnosis").then((r) => r.data),
  get: (id: string) => apiClient.get<CropDiagnosis>(`/diagnosis/${id}`).then((r) => r.data),
  remove: (id: string) => apiClient.delete<MessageResponse>(`/diagnosis/${id}`).then((r) => r.data),
};

export const calendarApi = {
  list: (farmId?: string) =>
    apiClient.get<CropCalendar[]>("/calendar", { params: { farmId } }).then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    apiClient.post<CropCalendar>("/calendar", payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) =>
    apiClient.put<CropCalendar>(`/calendar/${id}`, payload).then((r) => r.data),
  remove: (id: string) => apiClient.delete<MessageResponse>(`/calendar/${id}`).then((r) => r.data),
};

export const farmApi = {
  list: (q?: string, page = 0, size = 20) =>
    apiClient.get<PagedResponse<Farm>>("/farms", { params: { q, page, size } }).then((r) => r.data),
  get: (id: string) => apiClient.get<Farm>(`/farms/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) => apiClient.post<Farm>("/farms", payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) =>
    apiClient.put<Farm>(`/farms/${id}`, payload).then((r) => r.data),
  remove: (id: string) => apiClient.delete<MessageResponse>(`/farms/${id}`).then((r) => r.data),
};

export const cropApi = {
  catalog: () => apiClient.get<CropCatalogItem[]>("/crops/catalog").then((r) => r.data),
  list: (farmId?: string, page = 0, size = 25) =>
    apiClient.get<PagedResponse<FarmCrop>>("/crops", { params: { farmId, page, size } }).then((r) => r.data),
  create: (payload: Record<string, unknown>) => apiClient.post<FarmCrop>("/crops", payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) =>
    apiClient.put<FarmCrop>(`/crops/${id}`, payload).then((r) => r.data),
  remove: (id: string) => apiClient.delete<MessageResponse>(`/crops/${id}`).then((r) => r.data),
};

export const cultivationApi = {
  listActivities: (farmId?: string, page = 0, size = 25) =>
    apiClient
      .get<PagedResponse<CultivationActivity>>("/cultivation/activities", { params: { farmId, page, size } })
      .then((r) => r.data),
  createActivity: (payload: Record<string, unknown>) =>
    apiClient.post<CultivationActivity>("/cultivation/activities", payload).then((r) => r.data),
  deleteActivity: (id: string) =>
    apiClient.delete<MessageResponse>(`/cultivation/activities/${id}`).then((r) => r.data),
  listTasks: (status?: string, page = 0, size = 25) =>
    apiClient
      .get<PagedResponse<CultivationTask>>("/cultivation/tasks", { params: { status, page, size } })
      .then((r) => r.data),
  createTask: (payload: Record<string, unknown>) =>
    apiClient.post<CultivationTask>("/cultivation/tasks", payload).then((r) => r.data),
  updateTaskStatus: (id: string, status: string) =>
    apiClient.patch<CultivationTask>(`/cultivation/tasks/${id}/status`, { status }).then((r) => r.data),
  deleteTask: (id: string) =>
    apiClient.delete<MessageResponse>(`/cultivation/tasks/${id}`).then((r) => r.data),
  listLabor: (farmId?: string) =>
    apiClient.get<LaborRecord[]>("/cultivation/labor", { params: { farmId } }).then((r) => r.data),
  createLabor: (payload: Record<string, unknown>) =>
    apiClient.post<LaborRecord>("/cultivation/labor", payload).then((r) => r.data),
  deleteLabor: (id: string) =>
    apiClient.delete<MessageResponse>(`/cultivation/labor/${id}`).then((r) => r.data),
};

export const inventoryApi = {
  list: (category?: string, page = 0, size = 25) =>
    apiClient
      .get<PagedResponse<InventoryItem>>("/inventory", { params: { category, page, size } })
      .then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    apiClient.post<InventoryItem>("/inventory", payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) =>
    apiClient.put<InventoryItem>(`/inventory/${id}`, payload).then((r) => r.data),
  remove: (id: string) => apiClient.delete<MessageResponse>(`/inventory/${id}`).then((r) => r.data),
  recordTransaction: (id: string, payload: Record<string, unknown>) =>
    apiClient.post<InventoryItem>(`/inventory/${id}/transactions`, payload).then((r) => r.data),
  history: (id: string) =>
    apiClient.get<InventoryTransaction[]>(`/inventory/${id}/transactions`).then((r) => r.data),
};

export const financeApi = {
  listExpenses: (page = 0, size = 25) =>
    apiClient.get<PagedResponse<Expense>>("/finance/expenses", { params: { page, size } }).then((r) => r.data),
  createExpense: (payload: Record<string, unknown>) =>
    apiClient.post<Expense>("/finance/expenses", payload).then((r) => r.data),
  deleteExpense: (id: string) => apiClient.delete<MessageResponse>(`/finance/expenses/${id}`).then((r) => r.data),
  listIncome: (page = 0, size = 25) =>
    apiClient.get<PagedResponse<Income>>("/finance/income", { params: { page, size } }).then((r) => r.data),
  createIncome: (payload: Record<string, unknown>) =>
    apiClient.post<Income>("/finance/income", payload).then((r) => r.data),
  deleteIncome: (id: string) => apiClient.delete<MessageResponse>(`/finance/income/${id}`).then((r) => r.data),
  summary: () => apiClient.get<FinanceSummary>("/finance/summary").then((r) => r.data),
  exportReport: (type: string, format: "CSV" | "PDF") =>
    apiClient
      .get<Blob>("/finance/reports/export", { params: { type, format }, responseType: "blob" })
      .then((r) => r.data),
};

export const weatherApi = {
  forFarm: (farmId: string) => apiClient.get<WeatherResponse>(`/weather/farm/${farmId}`).then((r) => r.data),
  lookup: (location: string, latitude?: number, longitude?: number) =>
    apiClient
      .get<WeatherResponse>("/weather/lookup", { params: { location, latitude, longitude } })
      .then((r) => r.data),
};

export const soilApi = {
  listRecords: (page = 0, size = 25) =>
    apiClient.get<PagedResponse<SoilRecord>>("/soil/records", { params: { page, size } }).then((r) => r.data),
  createRecord: (payload: Record<string, unknown>) =>
    apiClient.post<SoilRecord>("/soil/records", payload).then((r) => r.data),
  deleteRecord: (id: string) => apiClient.delete<MessageResponse>(`/soil/records/${id}`).then((r) => r.data),
  analyzeRecord: (id: string) =>
    apiClient.get<SoilHealthAssessment>(`/soil/records/${id}/analyze`).then((r) => r.data),
  listObservations: (page = 0, size = 25) =>
    apiClient
      .get<PagedResponse<CropObservation>>("/soil/observations", { params: { page, size } })
      .then((r) => r.data),
  createObservation: (payload: Record<string, unknown>) =>
    apiClient.post<CropObservation>("/soil/observations", payload).then((r) => r.data),
  knowledgeBase: (q?: string) =>
    apiClient.get<CropKnowledgeItem[]>("/soil/knowledge", { params: { q } }).then((r) => r.data),
  suitability: (soilType: string, ph: number) =>
    apiClient.get<SuitabilityReport>("/soil/knowledge/suitability", { params: { soilType, ph } }).then((r) => r.data),
};

export const assistantApi = {
  status: () => apiClient.get<AssistantStatus>("/assistant/status").then((r) => r.data),
  conversations: () => apiClient.get<AssistantConversation[]>("/assistant/conversations").then((r) => r.data),
  messages: (id: string) =>
    apiClient.get<AssistantMessage[]>(`/assistant/conversations/${id}/messages`).then((r) => r.data),
  ask: (payload: { conversationId?: string | null; farmId?: string | null; question: string }) =>
    apiClient.post<AskAssistantResponse>("/assistant/ask", payload).then((r) => r.data),
};

export const marketplaceApi = {
  categories: () => apiClient.get<ProductCategory[]>("/marketplace/categories").then((r) => r.data),
  products: (params: {
    categoryId?: string;
    q?: string;
    sellerType?: string;
    state?: string;
    district?: string;
    minPrice?: number;
    maxPrice?: number;
    organicOnly?: boolean;
    wholesaleOnly?: boolean;
    minRating?: number;
    sort?: string;
    page?: number;
    size?: number;
  }) => apiClient.get<PagedResponse<Product>>("/products", { params }).then((r) => r.data),
  getProduct: (id: string) => apiClient.get<Product>(`/products/${id}`).then((r) => r.data),
  compareProducts: (ids: string[]) =>
    apiClient
      .get<Product[]>("/products/compare", { params: { ids }, paramsSerializer: { indexes: null } })
      .then((r) => r.data),
  productReviews: (id: string) => apiClient.get<ProductReview[]>(`/products/${id}/reviews`).then((r) => r.data),
  addProductReview: (id: string, payload: { rating: number; title: string; comment: string }) =>
    apiClient.post<ProductReview>(`/products/${id}/reviews`, payload).then((r) => r.data),
  farmerReviews: (farmerUserId: string) =>
    apiClient.get<ProductReview[]>(`/farmers/${farmerUserId}/reviews`).then((r) => r.data),
  addFarmerReview: (farmerUserId: string, payload: { rating: number; title: string; comment: string }) =>
    apiClient.post<ProductReview>(`/farmers/${farmerUserId}/reviews`, payload).then((r) => r.data),
  wishlist: () => apiClient.get<WishlistItem[]>("/wishlists").then((r) => r.data),
  addToWishlist: (productId: string) =>
    apiClient.post<MessageResponse>(`/wishlists/${productId}`).then((r) => r.data),
  removeFromWishlist: (productId: string) =>
    apiClient.delete<MessageResponse>(`/wishlists/${productId}`).then((r) => r.data),
  createProduct: (payload: Record<string, unknown>) =>
    apiClient.post<Product>("/products", payload).then((r) => r.data),
  updateProduct: (id: string, payload: Record<string, unknown>) =>
    apiClient.put<Product>(`/products/${id}`, payload).then((r) => r.data),
  supplierProfile: () => apiClient.get<SupplierProfile>("/marketplace/supplier/profile").then((r) => r.data),
  updateSupplierProfile: (payload: Record<string, unknown>) =>
    apiClient.put<SupplierProfile>("/marketplace/supplier/profile", payload).then((r) => r.data),
  supplierProducts: () => apiClient.get<Product[]>("/marketplace/supplier/products").then((r) => r.data),
  supplierOrders: () => apiClient.get<OrderItem[]>("/marketplace/supplier/orders").then((r) => r.data),
  updateOrderItemStatus: (itemId: string, fulfillmentStatus: string) =>
    apiClient
      .patch<OrderItem>(`/marketplace/supplier/orders/items/${itemId}/status`, { fulfillmentStatus })
      .then((r) => r.data),
  getCart: () => apiClient.get<Cart>("/marketplace/cart").then((r) => r.data),
  addToCart: (productId: string, quantity = 1) =>
    apiClient.post<Cart>("/marketplace/cart/items", { productId, quantity }).then((r) => r.data),
  updateCartItem: (itemId: string, quantity: number) =>
    apiClient.patch<Cart>(`/marketplace/cart/items/${itemId}`, { quantity }).then((r) => r.data),
  removeCartItem: (itemId: string) =>
    apiClient.delete<Cart>(`/marketplace/cart/items/${itemId}`).then((r) => r.data),
  checkout: (payload: Record<string, unknown>) =>
    apiClient.post<Order>("/orders", payload).then((r) => r.data),
  myOrders: (page = 0, size = 20) =>
    apiClient.get<PagedResponse<Order>>("/orders", { params: { page, size } }).then((r) => r.data),
  getOrder: (id: string) => apiClient.get<Order>(`/orders/${id}`).then((r) => r.data),
  cancelOrder: (id: string, reason?: string) =>
    apiClient.post<Order>(`/orders/${id}/cancel`, { reason }).then((r) => r.data),
  verifyPayment: (payload: {
    orderId: string;
    providerOrderId: string;
    providerPaymentId: string;
    signature: string;
  }) => apiClient.post<Order>("/payments/verify", payload).then((r) => r.data),
  listProduce: (q?: string, page = 0, size = 20) =>
    apiClient.get<PagedResponse<ProduceListing>>("/produce", { params: { q, page, size } }).then((r) => r.data),
  myProduce: () => apiClient.get<ProduceListing[]>("/marketplace/farmer/produce").then((r) => r.data),
  createProduce: (payload: Record<string, unknown>) =>
    apiClient.post<ProduceListing>("/produce", payload).then((r) => r.data),
  deleteProduce: (id: string) => apiClient.delete<MessageResponse>(`/produce/${id}`).then((r) => r.data),
  submitProduceInquiry: (id: string, payload: Record<string, unknown>) =>
    apiClient.post<ProduceInquiry>(`/produce/${id}/inquiries`, payload).then((r) => r.data),
  listingInquiries: (id: string) =>
    apiClient.get<ProduceInquiry[]>(`/produce/${id}/inquiries`).then((r) => r.data),
  myInquiries: () => apiClient.get<ProduceInquiry[]>("/marketplace/buyer/inquiries").then((r) => r.data),
  replyInquiry: (inquiryId: string, payload: { status: string; farmerReply: string }) =>
    apiClient.patch<ProduceInquiry>(`/produce/inquiries/${inquiryId}/reply`, payload).then((r) => r.data),
};

export const wholesaleApi = {
  catalog: (params?: { q?: string; district?: string; page?: number; size?: number }) =>
    apiClient.get<PagedResponse<Product>>("/wholesale/products", { params }).then((r) => r.data),
  listQuotations: () => apiClient.get<Quotation[]>("/quotations").then((r) => r.data),
  getQuotation: (id: string) => apiClient.get<Quotation>(`/quotations/${id}`).then((r) => r.data),
  createQuotation: (payload: Record<string, unknown>) =>
    apiClient.post<Quotation>("/quotations", payload).then((r) => r.data),
  postMessage: (id: string, payload: { offeredTotalInr?: number | null; message: string }) =>
    apiClient.post<Quotation>(`/quotations/${id}/messages`, payload).then((r) => r.data),
  farmerQuote: (id: string, payload: { itemQuotes: { quotationItemId: string; quotedUnitPriceInr: number }[]; message?: string }) =>
    apiClient.patch<Quotation>(`/quotations/${id}/quote`, payload).then((r) => r.data),
  acceptQuotation: (id: string, payload: Record<string, unknown>) =>
    apiClient.post<Order>(`/quotations/${id}/accept`, payload).then((r) => r.data),
  downloadInvoice: (id: string) =>
    apiClient.get<Blob>(`/quotations/${id}/invoice`, { responseType: "blob" }).then((r) => r.data),
  listRecurring: () => apiClient.get<RecurringOrder[]>("/wholesale/recurring").then((r) => r.data),
  createRecurring: (payload: Record<string, unknown>) =>
    apiClient.post<RecurringOrder>("/wholesale/recurring", payload).then((r) => r.data),
  updateRecurringStatus: (id: string, status: string) =>
    apiClient.patch<RecurringOrder>(`/wholesale/recurring/${id}/status`, { status }).then((r) => r.data),
};

export const logisticsApi = {
  zones: () => apiClient.get<DeliveryZone[]>("/deliveries/zones").then((r) => r.data),
  myAssignments: () => apiClient.get<DeliveryAssignment[]>("/deliveries/my-assignments").then((r) => r.data),
  orderTracking: (orderId: string) =>
    apiClient.get<DeliveryAssignment[]>(`/deliveries/order/${orderId}`).then((r) => r.data),
  updateStatus: (id: string, payload: { status: string; notes?: string; recipientConfirmationCode?: string }) =>
    apiClient.patch<DeliveryAssignment>(`/deliveries/assignments/${id}/status`, payload).then((r) => r.data),
  uploadProof: (id: string, payload: { file: File; receiverName?: string; notes?: string }) => {
    const fd = new FormData();
    fd.append("file", payload.file);
    if (payload.receiverName) fd.append("receiverName", payload.receiverName);
    if (payload.notes) fd.append("notes", payload.notes);
    return apiClient
      .post<DeliveryAssignment>(`/deliveries/assignments/${id}/proof-upload`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
};

export const supportApi = {
  myTickets: () => apiClient.get<SupportTicket[]>("/support/tickets").then((r) => r.data),
  createTicket: (payload: Record<string, unknown>) =>
    apiClient.post<SupportTicket>("/support/tickets", payload).then((r) => r.data),
  myDisputes: () => apiClient.get<OrderDispute[]>("/disputes/my").then((r) => r.data),
  raiseDispute: (orderId: string, payload: Record<string, unknown>) =>
    apiClient.post<OrderDispute>(`/orders/${orderId}/disputes`, payload).then((r) => r.data),
};

export const marketPriceApi = {
  search: (params?: { commodity?: string; state?: string; market?: string }) =>
    apiClient.get<MarketPriceFeed>("/market-prices", { params }).then((r) => r.data),
  compare: (params: { commodity: string; state?: string }) =>
    apiClient.get<MarketPriceFeed>("/market-prices/compare", { params }).then((r) => r.data),
};

export const expertApi = {
  list: (q?: string, verifiedOnly?: boolean) =>
    apiClient.get<ExpertProfile[]>("/experts", { params: { q, verifiedOnly } }).then((r) => r.data),
  myProfile: () => apiClient.get<ExpertProfile>("/experts/me/profile").then((r) => r.data),
  updateMyProfile: (payload: Record<string, unknown>) =>
    apiClient.put<ExpertProfile>("/experts/me/profile", payload).then((r) => r.data),
  createConsultation: (payload: Record<string, unknown>) =>
    apiClient.post<Consultation>("/consultations", payload).then((r) => r.data),
  myConsultations: () => apiClient.get<Consultation[]>("/consultations/mine").then((r) => r.data),
  assignedConsultations: () =>
    apiClient.get<Consultation[]>("/consultations/expert/assigned").then((r) => r.data),
  respondConsultation: (id: string, payload: { status: string; expertResponse: string }) =>
    apiClient.patch<Consultation>(`/consultations/${id}/respond`, payload).then((r) => r.data),
  scheduleAppointment: (payload: Record<string, unknown>) =>
    apiClient.post<Appointment>("/consultations/appointments", payload).then((r) => r.data),
  appointments: () => apiClient.get<Appointment[]>("/consultations/appointments").then((r) => r.data),
};

export const notificationApi = {
  list: (unreadOnly?: boolean, page = 0, size = 20) =>
    apiClient
      .get<PagedResponse<AppNotification>>("/notifications", { params: { unreadOnly, page, size } })
      .then((r) => r.data),
  unreadCount: () => apiClient.get<{ unreadCount: number }>("/notifications/unread-count").then((r) => r.data),
  markRead: (id: string) => apiClient.patch<AppNotification>(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => apiClient.patch<MessageResponse>("/notifications/read-all").then((r) => r.data),
  preferences: () => apiClient.get<NotificationPreference>("/notifications/preferences").then((r) => r.data),
  updatePreferences: (payload: Partial<NotificationPreference>) =>
    apiClient.put<NotificationPreference>("/notifications/preferences", payload).then((r) => r.data),
};

export const adminApi = {
  stats: () => apiClient.get<AdminStats>("/admin/stats").then((r) => r.data),
  users: (role?: string, page = 0, size = 25) =>
    apiClient.get<PagedResponse<UserSummary>>("/admin/users", { params: { role, page, size } }).then((r) => r.data),
  updateUserStatus: (id: string, active: boolean) =>
    apiClient.patch<UserSummary>(`/admin/users/${id}/status`, { active }).then((r) => r.data),
  updateUserRole: (id: string, role: string) =>
    apiClient.patch<UserSummary>(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  verifyExpert: (expertId: string, status: string, note?: string) =>
    apiClient.patch<MessageResponse>(`/admin/experts/${expertId}/verify`, { status, note }).then((r) => r.data),
  suppliers: () => apiClient.get<SupplierProfile[]>("/admin/suppliers").then((r) => r.data),
  verifySupplier: (supplierId: string, status: string, note?: string) =>
    apiClient.patch<MessageResponse>(`/admin/suppliers/${supplierId}/verify`, { status, note }).then((r) => r.data),
  farmers: () => apiClient.get<FarmerProfile[]>("/admin/farmers").then((r) => r.data),
  verifyFarmer: (farmerProfileId: string, status: string, note?: string) =>
    apiClient.patch<MessageResponse>(`/admin/farmers/${farmerProfileId}/verify`, { status, note }).then((r) => r.data),
  deliveryPartners: () => apiClient.get<DeliveryPartnerProfile[]>("/admin/delivery-partners").then((r) => r.data),
  verifyDeliveryPartner: (partnerId: string, status: string, note?: string) =>
    apiClient
      .patch<MessageResponse>(`/admin/delivery-partners/${partnerId}/verify`, { status, note })
      .then((r) => r.data),
  products: (page = 0, size = 25) =>
    apiClient.get<PagedResponse<Product>>("/admin/products", { params: { page, size } }).then((r) => r.data),
  moderateProduct: (id: string, status: string, note?: string) =>
    apiClient.patch<Product>(`/admin/products/${id}/moderate`, { status, note }).then((r) => r.data),
  produce: (page = 0, size = 25) =>
    apiClient.get<PagedResponse<ProduceListing>>("/admin/produce", { params: { page, size } }).then((r) => r.data),
  moderateProduce: (id: string, status: string, note?: string) =>
    apiClient.patch<ProduceListing>(`/admin/produce/${id}/moderate`, { status, note }).then((r) => r.data),
  sellerOrders: () => apiClient.get<SellerOrder[]>("/admin/seller-orders").then((r) => r.data),
  deliveries: () => apiClient.get<DeliveryAssignment[]>("/admin/deliveries").then((r) => r.data),
  assignDelivery: (payload: Record<string, unknown>) =>
    apiClient.post<DeliveryAssignment>("/admin/deliveries/assign", payload).then((r) => r.data),
  payouts: () => apiClient.get<Payout[]>("/admin/payouts").then((r) => r.data),
  settlePayout: (payload: { sellerUserId: string; payoutMethod?: string; notes?: string }) =>
    apiClient.post<Payout>("/admin/payouts", payload).then((r) => r.data),
  payments: () => apiClient.get<PaymentTransaction[]>("/admin/payments").then((r) => r.data),
  refunds: () => apiClient.get<Refund[]>("/admin/refunds").then((r) => r.data),
  issueRefund: (payload: { orderId: string; sellerOrderId?: string; amountInr: number; reason: string }) =>
    apiClient.post<Refund>("/admin/refunds", payload).then((r) => r.data),
  supportTickets: () => apiClient.get<SupportTicket[]>("/admin/support/tickets").then((r) => r.data),
  respondTicket: (id: string, payload: { status: string; adminResponse: string }) =>
    apiClient.patch<SupportTicket>(`/admin/support/tickets/${id}`, payload).then((r) => r.data),
  disputes: () => apiClient.get<OrderDispute[]>("/admin/disputes").then((r) => r.data),
  resolveDispute: (id: string, payload: { status: string; resolutionOutcome: string; resolutionNote: string }) =>
    apiClient.patch<OrderDispute>(`/admin/disputes/${id}/resolve`, payload).then((r) => r.data),
  settings: () =>
    apiClient
      .get<{ id: string; settingKey: string; settingValue: string; description?: string }[]>("/admin/settings")
      .then((r) => r.data),
  updateSetting: (key: string, value: string) =>
    apiClient.put(`/admin/settings/${key}`, { value }).then((r) => r.data),
  auditLogs: (action?: string, page = 0, size = 25) =>
    apiClient
      .get<
        PagedResponse<{
          id: string;
          actorEmail?: string;
          action: string;
          entityType: string;
          entityId?: string;
          detailsJson: string;
          ipAddress?: string;
          createdAt: string;
        }>
      >("/admin/audit-logs", { params: { action, page, size } })
      .then((r) => r.data),
  contactInquiries: (page = 0, size = 25) =>
    apiClient
      .get<
        PagedResponse<{
          id: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          status: string;
          adminNotes?: string;
          createdAt: string;
        }>
      >("/admin/contact-inquiries", { params: { page, size } })
      .then((r) => r.data),
  updateContactInquiry: (id: string, status: string, adminNotes?: string) =>
    apiClient.patch(`/admin/contact-inquiries/${id}`, { status, adminNotes }).then((r) => r.data),
  broadcastNotification: (payload: {
    targetUserId?: string;
    notificationType: string;
    title: string;
    message: string;
    actionUrl?: string;
  }) => apiClient.post<MessageResponse>("/admin/notifications", payload).then((r) => r.data),
  systemHealth: () =>
    apiClient
      .get<{
        coreHealth: { status: string; databaseStatus: string; service: string; version: string };
        integrations: { integration: string; provider: string; configured: boolean; statusNote: string }[];
      }>("/admin/system-health")
      .then((r) => r.data),
  categories: () => apiClient.get<ProductCategory[]>("/admin/categories").then((r) => r.data),
  createCategory: (payload: { name: string; description?: string; iconName?: string; active?: boolean }) =>
    apiClient.post<ProductCategory>("/admin/categories", payload).then((r) => r.data),
  updateCategory: (id: string, payload: { name: string; description?: string; iconName?: string; active?: boolean }) =>
    apiClient.patch<ProductCategory>(`/admin/categories/${id}`, payload).then((r) => r.data),
};
