package com.farmwise.backend.admin;

import com.farmwise.backend.admin.AdminDtos.AuditLogItem;
import com.farmwise.backend.admin.AdminDtos.BroadcastNotificationRequest;
import com.farmwise.backend.admin.AdminDtos.CategoryUpsertRequest;
import com.farmwise.backend.admin.AdminDtos.ContactInquiryUpdateRequest;
import com.farmwise.backend.admin.AdminDtos.IntegrationHealthItem;
import com.farmwise.backend.admin.AdminDtos.ModerationDecisionRequest;
import com.farmwise.backend.admin.AdminDtos.PlatformStatsResponse;
import com.farmwise.backend.auth.AuthDtos.UserSummary;
import com.farmwise.backend.auth.AuthService;
import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.common.PagedResponse;
import com.farmwise.backend.config.IntegrationConfig.IntegrationProperties;
import com.farmwise.backend.crop.FarmCropRepository;
import com.farmwise.backend.dto.HealthResponse;
import com.farmwise.backend.entity.RoleEntity;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.expert.ExpertEntity;
import com.farmwise.backend.expert.ExpertRepository;
import com.farmwise.backend.farm.FarmRepository;
import com.farmwise.backend.marketplace.MarketplaceDtos.CategoryResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProduceListingResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProductResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.SupplierProfileResponse;
import com.farmwise.backend.marketplace.MarketplaceService;
import com.farmwise.backend.marketplace.OrderRepository;
import com.farmwise.backend.marketplace.ProduceListingEntity;
import com.farmwise.backend.marketplace.ProduceListingRepository;
import com.farmwise.backend.marketplace.ProductCategoryEntity;
import com.farmwise.backend.marketplace.ProductCategoryRepository;
import com.farmwise.backend.marketplace.ProductEntity;
import com.farmwise.backend.marketplace.ProductRepository;
import com.farmwise.backend.marketplace.SupplierEntity;
import com.farmwise.backend.marketplace.SupplierRepository;
import com.farmwise.backend.notification.NotificationService;
import com.farmwise.backend.repository.RoleRepository;
import com.farmwise.backend.security.FarmWiseUserPrincipal;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.service.HealthService;
import com.farmwise.backend.user.DeliveryPartnerProfileEntity;
import com.farmwise.backend.user.DeliveryPartnerProfileRepository;
import com.farmwise.backend.user.FarmerProfileEntity;
import com.farmwise.backend.user.FarmerProfileRepository;
import com.farmwise.backend.user.UserDtos.DeliveryPartnerProfileResponse;
import com.farmwise.backend.user.UserDtos.FarmerProfileResponse;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import com.farmwise.backend.user.UserService;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final FarmRepository farmRepository;
    private final FarmCropRepository farmCropRepository;
    private final ProductRepository productRepository;
    private final ProduceListingRepository produceListingRepository;
    private final OrderRepository orderRepository;
    private final ExpertRepository expertRepository;
    private final SupplierRepository supplierRepository;
    private final FarmerProfileRepository farmerProfileRepository;
    private final DeliveryPartnerProfileRepository deliveryPartnerProfileRepository;
    private final UserService userService;
    private final ContactInquiryRepository contactInquiryRepository;
    private final SystemSettingRepository settingRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;
    private final MarketplaceService marketplaceService;
    private final ProductCategoryRepository categoryRepository;
    private final HealthService healthService;
    private final IntegrationProperties integrationProperties;
    private final Clock utcClock;

    public AdminService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            FarmRepository farmRepository,
            FarmCropRepository farmCropRepository,
            ProductRepository productRepository,
            ProduceListingRepository produceListingRepository,
            OrderRepository orderRepository,
            ExpertRepository expertRepository,
            SupplierRepository supplierRepository,
            FarmerProfileRepository farmerProfileRepository,
            DeliveryPartnerProfileRepository deliveryPartnerProfileRepository,
            UserService userService,
            ContactInquiryRepository contactInquiryRepository,
            SystemSettingRepository settingRepository,
            AuditLogRepository auditLogRepository,
            AuditLogService auditLogService,
            NotificationService notificationService,
            MarketplaceService marketplaceService,
            ProductCategoryRepository categoryRepository,
            HealthService healthService,
            IntegrationProperties integrationProperties,
            Clock utcClock) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.farmRepository = farmRepository;
        this.farmCropRepository = farmCropRepository;
        this.productRepository = productRepository;
        this.produceListingRepository = produceListingRepository;
        this.orderRepository = orderRepository;
        this.expertRepository = expertRepository;
        this.supplierRepository = supplierRepository;
        this.farmerProfileRepository = farmerProfileRepository;
        this.deliveryPartnerProfileRepository = deliveryPartnerProfileRepository;
        this.userService = userService;
        this.contactInquiryRepository = contactInquiryRepository;
        this.settingRepository = settingRepository;
        this.auditLogRepository = auditLogRepository;
        this.auditLogService = auditLogService;
        this.notificationService = notificationService;
        this.marketplaceService = marketplaceService;
        this.categoryRepository = categoryRepository;
        this.healthService = healthService;
        this.integrationProperties = integrationProperties;
        this.utcClock = utcClock;
    }

    @Transactional(readOnly = true)
    public PlatformStatsResponse getStats() {
        Map<String, Long> byRole = new LinkedHashMap<>();
        for (String r : List.of(
                "SUPER_ADMIN", "ADMIN", "FARMER", "EXPERT", "SUPPLIER", "BUYER", "WHOLESALE_BUYER", "DELIVERY_PARTNER")) {
            byRole.put(r, userRepository.countByPrimaryRole(r));
        }
        long openContacts = contactInquiryRepository.findAll().stream()
                .filter(c -> "OPEN".equalsIgnoreCase(c.getStatus()))
                .count();
        long activeCrops = farmCropRepository.findAll().stream()
                .filter(c -> !"HARVESTED".equalsIgnoreCase(c.getCultivationStatus())
                        && !"CANCELLED".equalsIgnoreCase(c.getCultivationStatus()))
                .count();

        return new PlatformStatsResponse(
                userRepository.count(),
                userRepository.countByActiveTrue(),
                byRole,
                farmRepository.count(),
                activeCrops,
                productRepository.count(),
                productRepository.countByApprovalStatus("PENDING"),
                produceListingRepository.countByListingStatus("ACTIVE"),
                orderRepository.count(),
                expertRepository.count(),
                supplierRepository.count(),
                openContacts);
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserSummary> listUsers(String role, int page, int size) {
        PageRequest pageable = PageRequest.of(
                Math.max(0, page), Math.min(100, Math.max(1, size)), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<UserEntity> users = (role != null && !role.isBlank())
                ? userRepository.findByPrimaryRoleIgnoreCase(role.trim().toUpperCase(), pageable)
                : userRepository.findAll(pageable);
        return PagedResponse.from(users.map(AuthService::toUserSummary));
    }

    @Transactional
    public UserSummary updateUserStatus(UUID targetUserId, boolean active, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        UserEntity user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (actor.getUserId().equals(targetUserId) && !active) {
            throw new BusinessValidationException("Administrators cannot deactivate their own active account.");
        }
        user.setActive(active);
        user = userRepository.save(user);
        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                active ? "ADMIN_USER_ACTIVATED" : "ADMIN_USER_DEACTIVATED",
                "USER",
                targetUserId.toString(),
                Map.of("active", active),
                ipAddress);
        return AuthService.toUserSummary(user);
    }

    @Transactional
    public UserSummary updateUserRole(UUID targetUserId, String rawRole, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        String roleName = rawRole.trim().toUpperCase();
        if ("SUPER_ADMIN".equals(roleName) && !SecurityUtils.isSuperAdmin()) {
            throw new com.farmwise.backend.exception.ForbiddenOperationException(
                    "Only SUPER_ADMIN may assign SUPER_ADMIN privileges.");
        }
        RoleEntity roleEntity = roleRepository.findByName(roleName)
                .orElseThrow(() -> new BusinessValidationException("Unknown role: " + roleName));
        UserEntity user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if ("SUPER_ADMIN".equals(user.getPrimaryRole()) && !SecurityUtils.isSuperAdmin()) {
            throw new com.farmwise.backend.exception.ForbiddenOperationException(
                    "Only SUPER_ADMIN may modify a SUPER_ADMIN account.");
        }
        user.setPrimaryRole(roleName);
        user.getRoles().clear();
        user.getRoles().add(roleEntity);
        user = userRepository.save(user);

        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_ROLE_UPDATED",
                "USER",
                targetUserId.toString(),
                Map.of("newRole", roleName),
                ipAddress);
        return AuthService.toUserSummary(user);
    }

    @Transactional
    public MessageResponse verifyExpert(UUID expertId, ModerationDecisionRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        ExpertEntity expert = expertRepository.findById(expertId)
                .orElseThrow(() -> new ResourceNotFoundException("Expert not found."));
        String status = req.status().trim().toUpperCase();
        if (!List.of("APPROVED", "REJECTED", "PENDING").contains(status)) {
            throw new BusinessValidationException("Status must be APPROVED, REJECTED, or PENDING.");
        }
        OffsetDateTime now = OffsetDateTime.now(utcClock);
        expert.setVerificationStatus(status);
        if ("APPROVED".equals(status)) {
            expert.setVerifiedBy(actor.getUserId());
            expert.setVerifiedAt(now);
        } else {
            expert.setVerifiedBy(null);
            expert.setVerifiedAt(null);
        }
        expertRepository.save(expert);

        notificationService.notify(
                expert.getUserId(),
                "ACCOUNT",
                "Expert Verification " + status,
                "Your agricultural expert profile verification status is now " + status + ".",
                "/app/expert");

        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_EXPERT_VERIFICATION",
                "EXPERT",
                expertId.toString(),
                Map.of("status", status),
                ipAddress);
        return new MessageResponse("Expert verification updated to " + status + ".", now);
    }

    @Transactional(readOnly = true)
    public List<SupplierProfileResponse> listSuppliers() {
        return supplierRepository.findAll().stream()
                .map(s -> new SupplierProfileResponse(
                        s.getId(),
                        s.getUserId(),
                        s.getBusinessName(),
                        s.getGstin(),
                        s.getDescription(),
                        s.getCity(),
                        s.getState(),
                        s.getPhone(),
                        s.getVerificationStatus()))
                .toList();
    }

    @Transactional
    public MessageResponse verifySupplier(UUID supplierId, ModerationDecisionRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        SupplierEntity supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found."));
        String status = req.status().trim().toUpperCase();
        OffsetDateTime now = OffsetDateTime.now(utcClock);
        supplier.setVerificationStatus(status);
        supplier.setVerifiedAt("APPROVED".equals(status) ? now : null);
        supplierRepository.save(supplier);

        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_SUPPLIER_VERIFICATION",
                "SUPPLIER",
                supplierId.toString(),
                Map.of("status", status),
                ipAddress);
        return new MessageResponse("Supplier verification updated to " + status + ".", now);
    }

    @Transactional(readOnly = true)
    public List<FarmerProfileResponse> listFarmers() {
        return farmerProfileRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(fp -> {
                    String name = userRepository.findById(fp.getUserId()).map(UserEntity::getFullName).orElse("Farmer");
                    return userService.toFarmerProfileResponse(fp, name);
                })
                .toList();
    }

    @Transactional
    public MessageResponse verifyFarmer(UUID farmerProfileId, ModerationDecisionRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        FarmerProfileEntity fp = farmerProfileRepository.findById(farmerProfileId)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found."));
        String status = req.status().trim().toUpperCase();
        if (!List.of("APPROVED", "REJECTED", "PENDING").contains(status)) {
            throw new BusinessValidationException("Status must be APPROVED, REJECTED, or PENDING.");
        }
        OffsetDateTime now = OffsetDateTime.now(utcClock);
        fp.setVerificationStatus(status);
        fp.setVerificationNotes(req.note());
        if ("APPROVED".equals(status)) {
            fp.setVerifiedBy(actor.getUserId());
            fp.setVerifiedAt(now);
        } else {
            fp.setVerifiedBy(null);
            fp.setVerifiedAt(null);
        }
        farmerProfileRepository.save(fp);

        notificationService.notify(
                fp.getUserId(),
                "ACCOUNT",
                "Farmer Verification " + status,
                "Your farmer storefront verification status is now " + status + ".",
                "/app/farmer");

        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_FARMER_VERIFICATION",
                "FARMER_PROFILE",
                farmerProfileId.toString(),
                Map.of("status", status),
                ipAddress);
        return new MessageResponse("Farmer verification updated to " + status + ".", now);
    }

    @Transactional(readOnly = true)
    public List<DeliveryPartnerProfileResponse> listDeliveryPartners() {
        return deliveryPartnerProfileRepository.findAll().stream()
                .map(dp -> {
                    String name = userRepository.findById(dp.getUserId()).map(UserEntity::getFullName).orElse("Delivery Partner");
                    return new DeliveryPartnerProfileResponse(
                            dp.getId(), dp.getUserId(), name, dp.getVehicleType(), dp.getVehicleNumber(),
                            dp.getServiceDistricts(), dp.getCity(), dp.getState(), dp.getVerificationStatus(),
                            dp.isAvailable(), dp.getCompletedDeliveries());
                })
                .toList();
    }

    @Transactional
    public MessageResponse verifyDeliveryPartner(UUID partnerId, ModerationDecisionRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        DeliveryPartnerProfileEntity dp = deliveryPartnerProfileRepository.findById(partnerId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery partner profile not found."));
        String status = req.status().trim().toUpperCase();
        OffsetDateTime now = OffsetDateTime.now(utcClock);
        dp.setVerificationStatus(status);
        deliveryPartnerProfileRepository.save(dp);

        notificationService.notify(
                dp.getUserId(),
                "ACCOUNT",
                "Delivery Partner Verification " + status,
                "Your delivery partner verification status is now " + status + ".",
                "/app/delivery");

        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_DELIVERY_PARTNER_VERIFICATION",
                "DELIVERY_PARTNER",
                partnerId.toString(),
                Map.of("status", status),
                ipAddress);
        return new MessageResponse("Delivery partner verification updated to " + status + ".", now);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProductResponse> listAllProducts(int page, int size) {
        PageRequest pageable = PageRequest.of(
                Math.max(0, page), Math.min(100, Math.max(1, size)), Sort.by(Sort.Direction.DESC, "createdAt"));
        return PagedResponse.from(productRepository.findAll(pageable).map(marketplaceService::toProductResponse));
    }

    @Transactional
    public ProductResponse moderateProduct(UUID productId, ModerationDecisionRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        ProductEntity product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        String status = req.status().trim().toUpperCase();
        product.setApprovalStatus(status);
        product.setModerationNote(req.note());
        product = productRepository.save(product);

        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_PRODUCT_MODERATION",
                "PRODUCT",
                productId.toString(),
                Map.of("status", status),
                ipAddress);
        return marketplaceService.toProductResponse(product);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProduceListingResponse> listAllProduce(int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        Page<ProduceListingEntity> pageRes = produceListingRepository.findAllByOrderByCreatedAtDesc(pageable);
        return PagedResponse.from(pageRes.map(l -> {
            String farmerName = userRepository.findById(l.getFarmerId()).map(UserEntity::getFullName).orElse("Farmer");
            return marketplaceService.toProduceResponse(l, farmerName);
        }));
    }

    @Transactional
    public ProduceListingResponse moderateProduce(UUID listingId, ModerationDecisionRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        ProduceListingEntity listing = produceListingRepository.findById(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Produce listing not found."));
        String status = req.status().trim().toUpperCase();
        listing.setModerationStatus(status);
        listing = produceListingRepository.save(listing);

        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_PRODUCE_MODERATION",
                "PRODUCE_LISTING",
                listingId.toString(),
                Map.of("status", status),
                ipAddress);
        String farmerName = userRepository.findById(listing.getFarmerId()).map(UserEntity::getFullName).orElse("Farmer");
        return marketplaceService.toProduceResponse(listing, farmerName);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AuditLogItem> listAuditLogs(String action, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        Page<AuditLogEntity> logs = (action != null && !action.isBlank())
                ? auditLogRepository.findByActionContainingIgnoreCaseOrderByCreatedAtDesc(action.trim(), pageable)
                : auditLogRepository.findAllByOrderByCreatedAtDesc(pageable);
        return PagedResponse.from(logs.map(l -> new AuditLogItem(
                l.getId(),
                l.getActorUserId(),
                l.getActorEmail(),
                l.getAction(),
                l.getEntityType(),
                l.getEntityId(),
                l.getDetailsJson(),
                l.getIpAddress(),
                l.getCreatedAt())));
    }

    @Transactional(readOnly = true)
    public PagedResponse<ContactInquiryEntity> listContactInquiries(int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        return PagedResponse.from(contactInquiryRepository.findAllByOrderByCreatedAtDesc(pageable));
    }

    @Transactional
    public ContactInquiryEntity updateContactInquiry(UUID id, ContactInquiryUpdateRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        ContactInquiryEntity entity = contactInquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact inquiry not found."));
        entity.setStatus(req.status().trim().toUpperCase());
        entity.setAdminNotes(req.adminNotes());
        entity = contactInquiryRepository.save(entity);
        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_CONTACT_UPDATED",
                "CONTACT_INQUIRY",
                id.toString(),
                Map.of("status", entity.getStatus()),
                ipAddress);
        return entity;
    }

    @Transactional
    public MessageResponse sendNotification(BroadcastNotificationRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        if (req.targetUserId() != null) {
            notificationService.notify(
                    req.targetUserId(), req.notificationType(), req.title(), req.message(), req.actionUrl());
        } else {
            for (UserEntity user : userRepository.findAll()) {
                if (user.isActive()) {
                    notificationService.notify(
                            user.getId(), req.notificationType(), req.title(), req.message(), req.actionUrl());
                }
            }
        }
        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_NOTIFICATION_SENT",
                "NOTIFICATION",
                req.targetUserId() != null ? req.targetUserId().toString() : "ALL_ACTIVE_USERS",
                Map.of("title", req.title()),
                ipAddress);
        return new MessageResponse("Notification dispatched.", OffsetDateTime.now(utcClock));
    }

    @Transactional(readOnly = true)
    public List<SystemSettingEntity> listSettings() {
        return settingRepository.findAll();
    }

    @Transactional
    public SystemSettingEntity updateSetting(String key, String value, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        SystemSettingEntity setting = settingRepository.findBySettingKey(key)
                .orElseThrow(() -> new ResourceNotFoundException("System setting not found."));
        setting.setSettingValue(value);
        setting = settingRepository.save(setting);
        auditLogService.record(
                actor.getUserId(),
                actor.getEmail(),
                "ADMIN_SETTING_UPDATED",
                "SYSTEM_SETTING",
                key,
                Map.of("value", value),
                ipAddress);
        return setting;
    }

    public Map<String, Object> systemHealthOverview() {
        HealthResponse coreHealth = healthService.checkHealth();
        List<IntegrationHealthItem> integrations = List.of(
                new IntegrationHealthItem(
                        "Weather",
                        integrationProperties.getWeather().getProvider(),
                        !"none".equalsIgnoreCase(integrationProperties.getWeather().getProvider()),
                        "Open-Meteo HTTP adapter"),
                new IntegrationHealthItem(
                        "AI Assistant",
                        integrationProperties.getAi().getProvider(),
                        integrationProperties.getAi().isConfigured(),
                        integrationProperties.getAi().isConfigured()
                                ? "External AI credentials configured"
                                : "Unconfigured (agronomic reference fallback active)"),
                new IntegrationHealthItem(
                        "Market Data (Agmarknet/eNAM)",
                        integrationProperties.getMarket().getProvider(),
                        integrationProperties.getMarket().isLiveConfigured(),
                        integrationProperties.getMarket().isLiveConfigured()
                                ? "Live feed configured"
                                : "Sample-labeled reference mandi dataset"),
                new IntegrationHealthItem(
                        "Payment Gateway",
                        integrationProperties.getPayment().getProvider(),
                        integrationProperties.getPayment().isConfigured(),
                        integrationProperties.getPayment().isConfigured()
                                ? "Configured"
                                : "Unconfigured (no live charges processed)"),
                new IntegrationHealthItem(
                        "Email / SMTP",
                        integrationProperties.getEmail().getProvider(),
                        !integrationProperties.getEmail().getSmtpHost().isBlank(),
                        "Email interface ready"),
                new IntegrationHealthItem(
                        "SMS / OTP",
                        integrationProperties.getSms().getProvider(),
                        !integrationProperties.getSms().getApiKey().isBlank(),
                        "SMS interface ready"),
                new IntegrationHealthItem(
                        "File Storage (S3)",
                        integrationProperties.getStorage().getProvider(),
                        !integrationProperties.getStorage().getBucket().isBlank(),
                        "Storage adapter interface ready"),
                new IntegrationHealthItem(
                        "Maps / Geolocation",
                        integrationProperties.getMaps().getProvider(),
                        true,
                        "Coordinates & Open-Meteo geocoding ready"));

        return Map.of(
                "coreHealth", coreHealth,
                "integrations", integrations);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listAllCategoriesAdmin() {
        return categoryRepository.findAll().stream()
                .map(c -> new CategoryResponse(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.getIconName()))
                .toList();
    }

    @Transactional
    public CategoryResponse createCategory(CategoryUpsertRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        String name = req.name().trim();
        String slug = name.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        ProductCategoryEntity entity = new ProductCategoryEntity();
        entity.setName(name);
        entity.setSlug(slug.isBlank() ? "category-" + UUID.randomUUID().toString().substring(0, 6) : slug);
        entity.setDescription(req.description() != null ? req.description().trim() : null);
        entity.setIconName(req.iconName() != null && !req.iconName().isBlank() ? req.iconName().trim() : "Sprout");
        entity.setActive(req.active() == null || req.active());
        entity = categoryRepository.save(entity);
        auditLogService.record(actor.getUserId(), actor.getEmail(), "ADMIN_CATEGORY_CREATED", "CATEGORY",
                entity.getId().toString(), Map.of("name", entity.getName()), ipAddress);
        return new CategoryResponse(entity.getId(), entity.getName(), entity.getSlug(), entity.getDescription(), entity.getIconName());
    }

    @Transactional
    public CategoryResponse updateCategory(UUID id, CategoryUpsertRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        ProductCategoryEntity entity = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found."));
        entity.setName(req.name().trim());
        if (req.description() != null) entity.setDescription(req.description().trim());
        if (req.iconName() != null && !req.iconName().isBlank()) entity.setIconName(req.iconName().trim());
        if (req.active() != null) entity.setActive(req.active());
        entity = categoryRepository.save(entity);
        auditLogService.record(actor.getUserId(), actor.getEmail(), "ADMIN_CATEGORY_UPDATED", "CATEGORY",
                entity.getId().toString(), Map.of("name", entity.getName(), "active", entity.isActive()), ipAddress);
        return new CategoryResponse(entity.getId(), entity.getName(), entity.getSlug(), entity.getDescription(), entity.getIconName());
    }
}
