package com.farmwise.backend.marketplace;

import com.farmwise.backend.admin.SystemSettingRepository;
import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.common.PagedResponse;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ForbiddenOperationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.exception.UnauthorizedException;
import com.farmwise.backend.expert.ReviewEntity;
import com.farmwise.backend.expert.ReviewRepository;
import com.farmwise.backend.farm.FarmService;
import com.farmwise.backend.marketplace.MarketplaceDtos.AddCartItemRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.CancelOrderRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.CartItemResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.CartResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.CategoryResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.CheckoutRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.OrderItemResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.OrderResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.OrderStatusHistoryDto;
import com.farmwise.backend.marketplace.MarketplaceDtos.PaymentVerifyRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProduceInquiryReplyRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProduceInquiryRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProduceInquiryResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProduceListingRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProduceListingResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProductResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProductReviewRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProductReviewResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProductUpsertRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.PublicFarmerDetailResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.PublicFarmerStorefrontResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.SellerOrderResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.SupplierProfileResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.SupplierProfileUpdateRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.UpdateSellerOrderStatusRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.WishlistItemResponse;
import com.farmwise.backend.marketplace.PaymentProvider.PaymentCreationResult;
import com.farmwise.backend.notification.NotificationService;
import com.farmwise.backend.payout.PayoutService;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.user.FarmerProfileEntity;
import com.farmwise.backend.user.FarmerProfileRepository;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MarketplaceService {

    private static final Set<String> DELIVERY_MODES = Set.of("FARMER_MANAGED", "FARMWISE_PARTNER", "CUSTOMER_PICKUP");
    private static final Set<String> SELLER_ORDER_STATUSES = Set.of(
            "PAYMENT_PENDING", "AWAITING_PAYMENT", "PENDING", "CONFIRMED", "PREPARING", "PACKED",
            "READY_FOR_PICKUP", "SHIPPED", "DISPATCHED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED");

    private final ProductCategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final WishlistRepository wishlistRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderRepository orderRepository;
    private final SellerOrderRepository sellerOrderRepository;
    private final OrderItemRepository orderItemRepository;
    private final OrderStatusHistoryRepository orderStatusHistoryRepository;
    private final PaymentRepository paymentRepository;
    private final ProduceListingRepository produceListingRepository;
    private final ProduceInquiryRepository produceInquiryRepository;
    private final FarmerProfileRepository farmerProfileRepository;
    private final ReviewRepository reviewRepository;
    private final SystemSettingRepository settingRepository;
    private final UserRepository userRepository;
    private final FarmService farmService;
    private final PaymentProvider paymentProvider;
    private final PayoutService payoutService;
    private final NotificationService notificationService;
    private final Clock utcClock;

    public MarketplaceService(
            ProductCategoryRepository categoryRepository,
            SupplierRepository supplierRepository,
            ProductRepository productRepository,
            ProductImageRepository productImageRepository,
            WishlistRepository wishlistRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            OrderRepository orderRepository,
            SellerOrderRepository sellerOrderRepository,
            OrderItemRepository orderItemRepository,
            OrderStatusHistoryRepository orderStatusHistoryRepository,
            PaymentRepository paymentRepository,
            ProduceListingRepository produceListingRepository,
            ProduceInquiryRepository produceInquiryRepository,
            FarmerProfileRepository farmerProfileRepository,
            ReviewRepository reviewRepository,
            SystemSettingRepository settingRepository,
            UserRepository userRepository,
            FarmService farmService,
            PaymentProvider paymentProvider,
            PayoutService payoutService,
            NotificationService notificationService,
            Clock utcClock) {
        this.categoryRepository = categoryRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.productImageRepository = productImageRepository;
        this.wishlistRepository = wishlistRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.orderRepository = orderRepository;
        this.sellerOrderRepository = sellerOrderRepository;
        this.orderItemRepository = orderItemRepository;
        this.orderStatusHistoryRepository = orderStatusHistoryRepository;
        this.paymentRepository = paymentRepository;
        this.produceListingRepository = produceListingRepository;
        this.produceInquiryRepository = produceInquiryRepository;
        this.farmerProfileRepository = farmerProfileRepository;
        this.reviewRepository = reviewRepository;
        this.settingRepository = settingRepository;
        this.userRepository = userRepository;
        this.farmService = farmService;
        this.paymentProvider = paymentProvider;
        this.payoutService = payoutService;
        this.notificationService = notificationService;
        this.utcClock = utcClock;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listCategories() {
        return categoryRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(c -> new CategoryResponse(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.getIconName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProductResponse> listPublicProducts(
            UUID categoryId, String q, String sortBy, int page, int size) {
        return listPublicProducts(categoryId, q, null, null, null, null, null, null, null, null, sortBy, page, size);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProductResponse> listPublicProducts(
            UUID categoryId,
            String q,
            String sellerType,
            String state,
            String district,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean organicOnly,
            Boolean wholesaleOnly,
            Double minRating,
            String sortBy,
            int page,
            int size) {
        List<ProductEntity> allApproved = productRepository.findByApprovalStatusAndActiveTrueOrderByCreatedAtDesc("APPROVED");
        List<ProductEntity> filtered = allApproved.stream()
                .filter(p -> categoryId == null || categoryId.equals(p.getCategoryId()))
                .filter(p -> q == null || q.isBlank()
                        || p.getName().toLowerCase().contains(q.trim().toLowerCase())
                        || p.getDescription().toLowerCase().contains(q.trim().toLowerCase()))
                .filter(p -> sellerType == null || sellerType.isBlank()
                        || sellerType.trim().equalsIgnoreCase(p.getSellerType()))
                .filter(p -> state == null || state.isBlank()
                        || (p.getState() != null && p.getState().toLowerCase().contains(state.trim().toLowerCase())))
                .filter(p -> district == null || district.isBlank()
                        || (p.getDistrict() != null && p.getDistrict().toLowerCase().contains(district.trim().toLowerCase())))
                .filter(p -> minPrice == null || p.getPriceInr().compareTo(minPrice) >= 0)
                .filter(p -> maxPrice == null || p.getPriceInr().compareTo(maxPrice) <= 0)
                .filter(p -> !Boolean.TRUE.equals(organicOnly) || p.isOrganicVerified())
                .filter(p -> !Boolean.TRUE.equals(wholesaleOnly) || p.getWholesalePriceInr() != null)
                .filter(p -> minRating == null || p.getAvgRating() >= minRating)
                .sorted(productComparator(sortBy))
                .toList();

        int pIdx = Math.max(0, page);
        int pSize = Math.min(100, Math.max(1, size));
        int from = Math.min(filtered.size(), pIdx * pSize);
        int to = Math.min(filtered.size(), from + pSize);
        List<ProductResponse> slice = mapProductList(filtered.subList(from, to));
        Page<ProductResponse> pageResult = new PageImpl<>(slice, PageRequest.of(pIdx, pSize), filtered.size());
        return PagedResponse.from(pageResult);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> compareProducts(List<UUID> ids) {
        if (ids == null || ids.size() < 2 || ids.size() > 4) {
            throw new BusinessValidationException("Provide 2 to 4 product IDs for comparison.");
        }
        List<ProductEntity> products = productRepository.findAllById(ids).stream()
                .filter(p -> p.isActive() && "APPROVED".equalsIgnoreCase(p.getApprovalStatus()))
                .toList();
        return mapProductList(products);
    }

    @Transactional(readOnly = true)
    public ProductResponse getProduct(UUID id) {
        ProductEntity product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        return toProductResponse(product);
    }

    @Transactional
    public SupplierProfileResponse getOrCreateSupplierProfile() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        SupplierEntity s = getOrCreateSupplierEntity(userId);
        return toSupplierResponse(s);
    }

    @Transactional
    public SupplierProfileResponse updateSupplierProfile(SupplierProfileUpdateRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        SupplierEntity s = getOrCreateSupplierEntity(userId);
        s.setBusinessName(req.businessName().trim());
        s.setGstin(req.gstin());
        s.setDescription(req.description());
        s.setCity(req.city());
        s.setState(req.state());
        s.setPhone(req.phone());
        return toSupplierResponse(supplierRepository.save(s));
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> listSupplierProducts() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        SupplierEntity s = supplierRepository.findByUserId(userId).orElse(null);
        if (s == null) {
            return List.of();
        }
        return mapProductList(productRepository.findBySupplierIdOrderByCreatedAtDesc(s.getId()));
    }

    @Transactional
    public ProductResponse createSupplierProduct(ProductUpsertRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        SupplierEntity supplier = getOrCreateSupplierEntity(userId);
        categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new BusinessValidationException("Invalid product category."));

        ProductEntity p = new ProductEntity();
        p.setSupplierId(supplier.getId());
        p.setSellerType("SUPPLIER");
        p.setCategoryId(req.categoryId());
        applyCommonProductFields(p, req);
        p.setOrganicVerified(false);
        p.setDistrict(req.district() != null ? req.district().trim() : supplier.getCity());
        p.setState(req.state() != null ? req.state().trim() : supplier.getState());
        p.setApprovalStatus("APPROVED".equalsIgnoreCase(supplier.getVerificationStatus()) ? "APPROVED" : "PENDING");
        p.setActive(true);
        p = productRepository.save(p);
        syncProductImages(p.getId(), req.imageUrl(), req.imageUrls());
        return toProductResponse(p);
    }

    @Transactional
    public ProductResponse updateSupplierProduct(UUID productId, ProductUpsertRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        SupplierEntity supplier = getOrCreateSupplierEntity(userId);
        ProductEntity p = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (p.getSupplierId() == null || (!p.getSupplierId().equals(supplier.getId()) && !SecurityUtils.isAdmin())) {
            throw new ForbiddenOperationException("You do not own this product.");
        }
        categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new BusinessValidationException("Invalid product category."));
        p.setCategoryId(req.categoryId());
        applyCommonProductFields(p, req);
        p = productRepository.save(p);
        if (req.imageUrls() != null) {
            syncProductImages(p.getId(), req.imageUrl(), req.imageUrls());
        }
        return toProductResponse(p);
    }

    // --- Direct Farmer Products ---

    @Transactional(readOnly = true)
    public List<ProductResponse> listMyFarmerProducts() {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        return mapProductList(productRepository.findByFarmerIdOrderByCreatedAtDesc(farmerId));
    }

    @Transactional
    public ProductResponse createFarmerProduct(ProductUpsertRequest req) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new BusinessValidationException("Invalid product category."));
        if (req.farmId() != null) {
            farmService.requireOwnedFarm(req.farmId());
        }
        FarmerProfileEntity fp = getOrCreateFarmerProfileEntity(farmerId);

        ProductEntity p = new ProductEntity();
        p.setSellerType("FARMER");
        p.setFarmerId(farmerId);
        p.setFarmId(req.farmId());
        p.setCategoryId(req.categoryId());
        applyCommonProductFields(p, req);

        boolean verifiedOrganic = Boolean.TRUE.equals(req.organicClaim())
                && fp.isOrganicCertified()
                && "APPROVED".equalsIgnoreCase(fp.getVerificationStatus());
        p.setOrganicVerified(verifiedOrganic);
        p.setDistrict(req.district() != null && !req.district().isBlank() ? req.district().trim() : fp.getDistrict());
        p.setState(req.state() != null && !req.state().isBlank() ? req.state().trim() : fp.getState());
        p.setApprovalStatus("APPROVED".equalsIgnoreCase(fp.getVerificationStatus()) ? "APPROVED" : "PENDING");
        p.setActive(true);
        p = productRepository.save(p);
        syncProductImages(p.getId(), req.imageUrl(), req.imageUrls());
        return toProductResponse(p);
    }

    @Transactional
    public ProductResponse updateFarmerProduct(UUID productId, ProductUpsertRequest req) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        ProductEntity p = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (p.getFarmerId() == null || (!p.getFarmerId().equals(farmerId) && !SecurityUtils.isAdmin())) {
            throw new ForbiddenOperationException("You do not own this farmer product.");
        }
        categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new BusinessValidationException("Invalid product category."));
        if (req.farmId() != null) {
            farmService.requireOwnedFarm(req.farmId());
            p.setFarmId(req.farmId());
        }
        FarmerProfileEntity fp = getOrCreateFarmerProfileEntity(p.getFarmerId());
        p.setCategoryId(req.categoryId());
        applyCommonProductFields(p, req);
        boolean verifiedOrganic = Boolean.TRUE.equals(req.organicClaim())
                && fp.isOrganicCertified()
                && "APPROVED".equalsIgnoreCase(fp.getVerificationStatus());
        p.setOrganicVerified(verifiedOrganic);
        if (req.district() != null) p.setDistrict(req.district().trim());
        if (req.state() != null) p.setState(req.state().trim());
        p = productRepository.save(p);
        if (req.imageUrls() != null) {
            syncProductImages(p.getId(), req.imageUrl(), req.imageUrls());
        }
        return toProductResponse(p);
    }

    @Transactional
    public ProductResponse toggleFarmerProductActive(UUID productId, boolean active) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        ProductEntity p = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (p.getFarmerId() == null || (!p.getFarmerId().equals(farmerId) && !SecurityUtils.isAdmin())) {
            throw new ForbiddenOperationException("You do not own this farmer product.");
        }
        p.setActive(active);
        return toProductResponse(productRepository.save(p));
    }

    @Transactional
    public MessageResponse deleteFarmerProduct(UUID productId) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        ProductEntity p = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (p.getFarmerId() == null || (!p.getFarmerId().equals(farmerId) && !SecurityUtils.isAdmin())) {
            throw new ForbiddenOperationException("You do not own this farmer product.");
        }
        p.setActive(false);
        productRepository.save(p);
        return new MessageResponse("Product archived.", OffsetDateTime.now(utcClock));
    }

    // --- Wishlists ---

    @Transactional(readOnly = true)
    public List<WishlistItemResponse> listWishlist() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return wishlistRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(w -> productRepository.findById(w.getProductId())
                        .map(p -> new WishlistItemResponse(w.getId(), toProductResponse(p), w.getCreatedAt()))
                        .orElse(null))
                .filter(item -> item != null)
                .toList();
    }

    @Transactional
    public MessageResponse addToWishlist(UUID productId) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (wishlistRepository.findByUserIdAndProductId(userId, productId).isEmpty()) {
            WishlistEntity w = new WishlistEntity();
            w.setUserId(userId);
            w.setProductId(productId);
            wishlistRepository.save(w);
        }
        return new MessageResponse("Product saved to wishlist.", OffsetDateTime.now(utcClock));
    }

    @Transactional
    public MessageResponse removeFromWishlist(UUID productId) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        wishlistRepository.deleteByUserIdAndProductId(userId, productId);
        return new MessageResponse("Removed from wishlist.", OffsetDateTime.now(utcClock));
    }

    // --- Reviews (Products & Farmers) ---

    @Transactional(readOnly = true)
    public List<ProductReviewResponse> listProductReviews(UUID productId) {
        List<ReviewEntity> rows = reviewRepository.findByTargetTypeAndTargetIdAndVisibleTrueOrderByCreatedAtDesc(
                "PRODUCT", productId);
        Map<UUID, String> names = userNameMap(rows.stream().map(ReviewEntity::getReviewerUserId).toList());
        return rows.stream()
                .map(r -> new ProductReviewResponse(
                        r.getId(), r.getReviewerUserId(), names.getOrDefault(r.getReviewerUserId(), "Buyer"),
                        r.getTargetType(), r.getTargetId(), r.getRating(), r.getTitle(), r.getComment(), r.getCreatedAt()))
                .toList();
    }

    @Transactional
    public ProductReviewResponse addProductReview(UUID productId, ProductReviewRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        ProductEntity product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        ReviewEntity review = new ReviewEntity();
        review.setReviewerUserId(userId);
        review.setTargetType("PRODUCT");
        review.setTargetId(productId);
        review.setRating(req.rating());
        review.setTitle(req.title().trim());
        review.setComment(req.comment().trim());
        review.setVisible(true);
        review = reviewRepository.save(review);

        List<ReviewEntity> all = reviewRepository.findByTargetTypeAndTargetIdAndVisibleTrueOrderByCreatedAtDesc("PRODUCT", productId);
        double avg = all.stream().mapToInt(ReviewEntity::getRating).average().orElse(0.0);
        product.setAvgRating(Math.round(avg * 100.0) / 100.0);
        product.setReviewCount(all.size());
        productRepository.save(product);

        String name = userRepository.findById(userId).map(UserEntity::getFullName).orElse("Buyer");
        return new ProductReviewResponse(
                review.getId(), userId, name, "PRODUCT", productId,
                review.getRating(), review.getTitle(), review.getComment(), review.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<ProductReviewResponse> listFarmerReviews(UUID farmerUserId) {
        List<ReviewEntity> rows = reviewRepository.findByTargetTypeAndTargetIdAndVisibleTrueOrderByCreatedAtDesc(
                "FARMER", farmerUserId);
        Map<UUID, String> names = userNameMap(rows.stream().map(ReviewEntity::getReviewerUserId).toList());
        return rows.stream()
                .map(r -> new ProductReviewResponse(
                        r.getId(), r.getReviewerUserId(), names.getOrDefault(r.getReviewerUserId(), "Buyer"),
                        r.getTargetType(), r.getTargetId(), r.getRating(), r.getTitle(), r.getComment(), r.getCreatedAt()))
                .toList();
    }

    @Transactional
    public ProductReviewResponse addFarmerReview(UUID farmerUserId, ProductReviewRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        FarmerProfileEntity fp = farmerProfileRepository.findByUserId(farmerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found."));
        ReviewEntity review = new ReviewEntity();
        review.setReviewerUserId(userId);
        review.setTargetType("FARMER");
        review.setTargetId(farmerUserId);
        review.setRating(req.rating());
        review.setTitle(req.title().trim());
        review.setComment(req.comment().trim());
        review.setVisible(true);
        review = reviewRepository.save(review);

        List<ReviewEntity> all = reviewRepository.findByTargetTypeAndTargetIdAndVisibleTrueOrderByCreatedAtDesc("FARMER", farmerUserId);
        double avg = all.stream().mapToInt(ReviewEntity::getRating).average().orElse(0.0);
        fp.setAvgRating(Math.round(avg * 100.0) / 100.0);
        fp.setReviewCount(all.size());
        farmerProfileRepository.save(fp);

        String name = userRepository.findById(userId).map(UserEntity::getFullName).orElse("Buyer");
        return new ProductReviewResponse(
                review.getId(), userId, name, "FARMER", farmerUserId,
                review.getRating(), review.getTitle(), review.getComment(), review.getCreatedAt());
    }

    // --- Public Farmer Storefronts (Strictly NO PII!) ---

    @Transactional(readOnly = true)
    public List<PublicFarmerStorefrontResponse> listPublicFarmers(
            String district, String state, Boolean verifiedOnly, Boolean organicOnly) {
        List<FarmerProfileEntity> all = Boolean.TRUE.equals(verifiedOnly)
                ? farmerProfileRepository.findByVerificationStatusOrderByAvgRatingDescCreatedAtDesc("APPROVED")
                : farmerProfileRepository.findAllByOrderByCreatedAtDesc();

        Map<UUID, String> names = userNameMap(all.stream().map(FarmerProfileEntity::getUserId).toList());
        return all.stream()
                .filter(fp -> district == null || district.isBlank()
                        || (fp.getDistrict() != null && fp.getDistrict().toLowerCase().contains(district.trim().toLowerCase())))
                .filter(fp -> state == null || state.isBlank()
                        || fp.getState().toLowerCase().contains(state.trim().toLowerCase()))
                .filter(fp -> !Boolean.TRUE.equals(organicOnly) || fp.isOrganicCertified())
                .map(fp -> toStorefrontResponse(fp, names.getOrDefault(fp.getUserId(), "Verified Grower")))
                .toList();
    }

    @Transactional(readOnly = true)
    public PublicFarmerDetailResponse getPublicFarmerStorefront(String slugOrId) {
        FarmerProfileEntity fp = null;
        try {
            UUID parsed = UUID.fromString(slugOrId);
            fp = farmerProfileRepository.findByUserId(parsed)
                    .or(() -> farmerProfileRepository.findById(parsed))
                    .orElse(null);
        } catch (IllegalArgumentException ignored) {
            fp = farmerProfileRepository.findByStorefrontSlug(slugOrId).orElse(null);
        }
        if (fp == null) {
            throw new ResourceNotFoundException("Farmer storefront not found.");
        }
        String farmerName = userRepository.findById(fp.getUserId()).map(UserEntity::getFullName).orElse("Farmer");
        List<ProductResponse> products = mapProductList(
                productRepository.findByFarmerIdAndApprovalStatusAndActiveTrueOrderByCreatedAtDesc(
                        fp.getUserId(), "APPROVED"));
        List<ProductReviewResponse> reviews = listFarmerReviews(fp.getUserId());
        return new PublicFarmerDetailResponse(toStorefrontResponse(fp, farmerName), products, reviews);
    }

    // --- Cart ---

    @Transactional
    public CartResponse getCart() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        CartEntity cart = getOrCreateCart(userId);
        return buildCartResponse(cart);
    }

    @Transactional
    public CartResponse addCartItem(AddCartItemRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        ProductEntity product = productRepository.findById(req.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (!product.isActive() || !"APPROVED".equalsIgnoreCase(product.getApprovalStatus())) {
            throw new BusinessValidationException("This product is not currently available for purchase.");
        }
        CartEntity cart = getOrCreateCart(userId);
        CartItemEntity item = cartItemRepository.findByCartIdAndProductId(cart.getId(), product.getId())
                .orElseGet(() -> {
                    CartItemEntity created = new CartItemEntity();
                    created.setCartId(cart.getId());
                    created.setProductId(product.getId());
                    created.setQuantity(0);
                    return created;
                });
        int desired = item.getQuantity() + req.quantity();
        if (desired > product.getStockQuantity()) {
            throw new BusinessValidationException("Only " + product.getStockQuantity() + " units in stock.");
        }
        item.setQuantity(desired);
        cartItemRepository.save(item);
        return buildCartResponse(cart);
    }

    @Transactional
    public CartResponse updateCartItem(UUID itemId, int quantity) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        CartEntity cart = getOrCreateCart(userId);
        CartItemEntity item = cartItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found."));
        if (!item.getCartId().equals(cart.getId())) {
            throw new ForbiddenOperationException("Cart item does not belong to your cart.");
        }
        ProductEntity product = productRepository.findById(item.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (quantity > product.getStockQuantity()) {
            throw new BusinessValidationException("Only " + product.getStockQuantity() + " units in stock.");
        }
        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return buildCartResponse(cart);
    }

    @Transactional
    public CartResponse removeCartItem(UUID itemId) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        CartEntity cart = getOrCreateCart(userId);
        CartItemEntity item = cartItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found."));
        if (!item.getCartId().equals(cart.getId())) {
            throw new ForbiddenOperationException("Cart item does not belong to your cart.");
        }
        cartItemRepository.delete(item);
        return buildCartResponse(cart);
    }

    // --- Split Multi-Seller Checkout + Atomic Stock Deduction ---

    @Transactional
    public OrderResponse checkout(CheckoutRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        if (req.idempotencyKey() != null && !req.idempotencyKey().isBlank()) {
            Optional<OrderEntity> existing = orderRepository.findByIdempotencyKeyAndUserId(
                    req.idempotencyKey().trim(), userId);
            if (existing.isPresent()) {
                return buildOrderResponse(existing.get(), null);
            }
        }

        CartEntity cart = getOrCreateCart(userId);
        List<CartItemEntity> cartItems = cartItemRepository.findByCartIdOrderByCreatedAtAsc(cart.getId());
        if (cartItems.isEmpty()) {
            throw new BusinessValidationException("Your shopping cart is empty.");
        }

        String deliveryMode = req.deliveryMode() != null && !req.deliveryMode().isBlank()
                ? req.deliveryMode().trim().toUpperCase()
                : "FARMWISE_PARTNER";
        if (!DELIVERY_MODES.contains(deliveryMode)) {
            throw new BusinessValidationException("Invalid delivery mode: " + deliveryMode);
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        record PreparedLine(ProductEntity product, CartItemEntity cartItem, UUID sellerUserId, String sellerType, UUID supplierId, BigDecimal unitPrice, BigDecimal lineTotal) {}
        List<PreparedLine> lines = new ArrayList<>();

        for (CartItemEntity ci : cartItems) {
            ProductEntity product = productRepository.findById(ci.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product no longer exists."));
            if (!product.isActive() || !"APPROVED".equalsIgnoreCase(product.getApprovalStatus())) {
                throw new BusinessValidationException("Product '" + product.getName() + "' is unavailable.");
            }
            int updated = productRepository.decrementStockIfAvailable(product.getId(), ci.getQuantity());
            if (updated == 0) {
                throw new BusinessValidationException(
                        "Insufficient stock for '" + product.getName() + "' (available: " + product.getStockQuantity() + ").");
            }

            UUID sellerUserId;
            if ("FARMER".equalsIgnoreCase(product.getSellerType()) && product.getFarmerId() != null) {
                sellerUserId = product.getFarmerId();
            } else if (product.getSupplierId() != null) {
                SupplierEntity sup = supplierRepository.findById(product.getSupplierId())
                        .orElseThrow(() -> new BusinessValidationException("Supplier record missing for product."));
                sellerUserId = sup.getUserId();
            } else {
                throw new BusinessValidationException("Product '" + product.getName() + "' has no associated seller.");
            }

            BigDecimal unitPrice = effectiveUnitPrice(product, ci.getQuantity());
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(ci.getQuantity()));
            subtotal = subtotal.add(lineTotal);
            lines.add(new PreparedLine(product, ci, sellerUserId, product.getSellerType(), product.getSupplierId(), unitPrice, lineTotal));
        }

        BigDecimal commissionPct = readCommissionPct();
        BigDecimal totalAmount = subtotal;
        String orderNumber = "FW-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        PaymentCreationResult paymentResult = paymentProvider.initiateOrderPayment(orderNumber, totalAmount, "INR");

        OrderEntity order = new OrderEntity();
        order.setOrderNumber(orderNumber);
        order.setUserId(userId);
        order.setIdempotencyKey(req.idempotencyKey() != null && !req.idempotencyKey().isBlank() ? req.idempotencyKey().trim() : null);
        order.setDeliveryMode(deliveryMode);
        order.setStatus(paymentResult.orderStatus());
        order.setPaymentStatus(paymentResult.paymentStatus());
        order.setPaymentProvider(paymentResult.provider());
        order.setSubtotalInr(subtotal);
        order.setDeliveryFeeInr(BigDecimal.ZERO);
        order.setTaxInr(BigDecimal.ZERO);
        order.setDiscountInr(BigDecimal.ZERO);
        order.setTotalAmountInr(totalAmount);
        order.setCurrency("INR");
        order.setShippingName(req.shippingName().trim());
        order.setShippingPhone(req.shippingPhone().trim());
        order.setShippingAddress(req.shippingAddress().trim());
        order.setShippingCity(req.shippingCity().trim());
        order.setShippingState(req.shippingState().trim());
        order.setShippingPostalCode(req.shippingPostalCode().trim());
        order.setNotes(req.notes());
        order = orderRepository.save(order);

        // Group lines by sellerUserId to create SellerOrder splits cleanly
        Map<UUID, List<PreparedLine>> bySeller = lines.stream()
                .collect(Collectors.groupingBy(PreparedLine::sellerUserId, LinkedHashMap::new, Collectors.toList()));

        int splitIdx = 1;
        for (Map.Entry<UUID, List<PreparedLine>> entry : bySeller.entrySet()) {
            UUID sellerUserId = entry.getKey();
            List<PreparedLine> sellerLines = entry.getValue();
            BigDecimal sellerSub = sellerLines.stream().map(PreparedLine::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal commAmt = sellerSub.multiply(commissionPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            BigDecimal netSeller = sellerSub.subtract(commAmt);
            PreparedLine first = sellerLines.get(0);

            SellerOrderEntity so = new SellerOrderEntity();
            so.setOrderId(order.getId());
            so.setSellerOrderNumber(orderNumber + "-S" + splitIdx++);
            so.setSellerUserId(sellerUserId);
            so.setSellerType(first.sellerType());
            so.setSupplierId(first.supplierId());
            so.setSubtotalInr(sellerSub);
            so.setCommissionRatePct(commissionPct);
            so.setCommissionAmountInr(commAmt);
            so.setNetSellerAmountInr(netSeller);
            so.setDeliveryMode(deliveryMode);
            so.setStatus(paymentResult.orderStatus());
            so = sellerOrderRepository.save(so);

            for (PreparedLine line : sellerLines) {
                OrderItemEntity oi = new OrderItemEntity();
                oi.setOrderId(order.getId());
                oi.setSellerOrderId(so.getId());
                oi.setSellerUserId(sellerUserId);
                oi.setSellerType(line.sellerType());
                oi.setProductId(line.product().getId());
                oi.setSupplierId(line.supplierId());
                oi.setProductNameSnapshot(line.product().getName());
                oi.setUnitSnapshot(line.product().getUnit());
                oi.setUnitPriceInr(line.unitPrice());
                oi.setQuantity(line.cartItem().getQuantity());
                oi.setLineTotalInr(line.lineTotal());
                oi.setFulfillmentStatus("PENDING");
                orderItemRepository.save(oi);
            }

            notificationService.notify(
                    sellerUserId,
                    "SELLER_ORDER",
                    "New Seller Order: " + so.getSellerOrderNumber(),
                    "Incoming order of INR " + sellerSub + " (Net after " + commissionPct + "% commission: INR " + netSeller + ").",
                    "FARMER".equalsIgnoreCase(first.sellerType()) ? "/app/farmer/store" : "/app/supplier");
        }

        PaymentEntity payment = new PaymentEntity();
        payment.setOrderId(order.getId());
        payment.setIdempotencyKey(order.getIdempotencyKey());
        payment.setProvider(paymentResult.provider());
        payment.setProviderOrderId(paymentResult.providerOrderId());
        payment.setAmountInr(totalAmount);
        payment.setCurrency("INR");
        payment.setStatus(paymentResult.paymentStatus());
        payment.setSignatureVerified(false);
        payment.setStatusNote(paymentResult.notice());
        paymentRepository.save(payment);

        recordOrderHistory(order.getId(), null, null, order.getStatus(), userId, "Order created from cart checkout");
        cartItemRepository.deleteByCartId(cart.getId());

        notificationService.notify(
                userId,
                "ORDER_UPDATE",
                "Order Created: " + orderNumber,
                paymentResult.notice(),
                "/app/marketplace");

        return buildOrderResponse(order, paymentResult.notice());
    }

    @Transactional
    public OrderResponse verifyPayment(PaymentVerifyRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        OrderEntity order = orderRepository.findById(req.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        SecurityUtils.assertOwnerOrAdmin(order.getUserId(), "order payment");

        if (!paymentProvider.isConfigured()) {
            throw new BusinessValidationException("Payment gateway is not configured in this environment.");
        }
        boolean valid = paymentProvider.verifyCheckoutSignature(
                req.providerOrderId(), req.providerPaymentId(), req.signature());
        if (!valid) {
            throw new BusinessValidationException("Invalid payment signature; payment could not be verified.");
        }

        PaymentEntity payment = paymentRepository.findFirstByOrderIdOrderByCreatedAtDesc(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment intent not found for order."));
        payment.setProviderOrderId(req.providerOrderId());
        payment.setProviderPaymentId(req.providerPaymentId());
        payment.setStatus("CAPTURED");
        payment.setSignatureVerified(true);
        payment.setStatusNote("HMAC-SHA256 payment signature verified.");
        paymentRepository.save(payment);

        String prev = order.getStatus();
        order.setPaymentStatus("PAID");
        order.setStatus("CONFIRMED");
        order = orderRepository.save(order);
        recordOrderHistory(order.getId(), null, prev, "CONFIRMED", userId, "Payment verified (" + req.providerPaymentId() + ")");

        OffsetDateTime now = OffsetDateTime.now(utcClock);
        for (SellerOrderEntity so : sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(order.getId())) {
            so.setStatus("CONFIRMED");
            if (so.getAcceptedAt() == null) {
                so.setAcceptedAt(now);
            }
            so = sellerOrderRepository.save(so);
            payoutService.recordEarningsForSellerOrder(so);
        }

        return buildOrderResponse(order, "Payment verified and order confirmed.");
    }

    @Transactional
    public MessageResponse handlePaymentWebhook(
            String rawPayload, String signatureHeader, String eventId, String providerOrderId, String providerPaymentId, String status) {
        if (!paymentProvider.verifyWebhookSignature(rawPayload, signatureHeader)) {
            throw new UnauthorizedException("Invalid payment webhook signature.");
        }
        if (eventId != null && !eventId.isBlank() && paymentRepository.findByWebhookEventId(eventId).isPresent()) {
            return new MessageResponse("Duplicate webhook event already processed.", OffsetDateTime.now(utcClock));
        }
        PaymentEntity payment = paymentRepository.findByProviderOrderId(providerOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found for providerOrderId."));
        payment.setWebhookEventId(eventId);
        payment.setProviderPaymentId(providerPaymentId);
        payment.setSignatureVerified(true);

        OrderEntity order = orderRepository.findById(payment.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));

        if ("CAPTURED".equalsIgnoreCase(status) || "PAID".equalsIgnoreCase(status)) {
            payment.setStatus("CAPTURED");
            order.setPaymentStatus("PAID");
            if ("AWAITING_PAYMENT".equalsIgnoreCase(order.getStatus()) || "PAYMENT_PENDING".equalsIgnoreCase(order.getStatus())) {
                order.setStatus("CONFIRMED");
            }
            for (SellerOrderEntity so : sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(order.getId())) {
                if (!"CANCELLED".equalsIgnoreCase(so.getStatus())) {
                    so.setStatus("CONFIRMED");
                    so = sellerOrderRepository.save(so);
                    payoutService.recordEarningsForSellerOrder(so);
                }
            }
        } else if ("FAILED".equalsIgnoreCase(status)) {
            payment.setStatus("FAILED");
            order.setPaymentStatus("FAILED");
        }
        paymentRepository.save(payment);
        orderRepository.save(order);
        recordOrderHistory(order.getId(), null, null, order.getStatus(), null, "Webhook update: " + status);
        return new MessageResponse("Webhook processed.", OffsetDateTime.now(utcClock));
    }

    @Transactional
    public OrderResponse cancelOrder(UUID orderId, CancelOrderRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        SecurityUtils.assertOwnerOrAdmin(order.getUserId(), "order cancellation");

        if (List.of("SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED").contains(order.getStatus().toUpperCase())) {
            throw new BusinessValidationException("Order in status '" + order.getStatus() + "' cannot be cancelled.");
        }

        List<OrderItemEntity> items = orderItemRepository.findByOrderId(order.getId());
        for (OrderItemEntity item : items) {
            if (item.getProductId() != null) {
                productRepository.restoreStock(item.getProductId(), item.getQuantity());
            }
            item.setFulfillmentStatus("CANCELLED");
            orderItemRepository.save(item);
        }
        for (SellerOrderEntity so : sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(order.getId())) {
            so.setStatus("CANCELLED");
            so.setTrackingNote(req != null ? req.reason() : "Cancelled by buyer");
            sellerOrderRepository.save(so);
        }

        String prev = order.getStatus();
        order.setStatus("CANCELLED");
        order = orderRepository.save(order);
        recordOrderHistory(order.getId(), null, prev, "CANCELLED", userId, req != null ? req.reason() : "Cancelled by buyer");

        return buildOrderResponse(order, "Order cancelled and inventory restored.");
    }

    @Transactional(readOnly = true)
    public PagedResponse<OrderResponse> listMyOrders(int page, int size) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        Page<OrderEntity> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return PagedResponse.from(orders.map(o -> buildOrderResponse(o, null)));
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(UUID orderId) {
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        UUID current = SecurityUtils.requireCurrentUserId();
        boolean allowed = order.getUserId().equals(current) || SecurityUtils.isAdmin();
        if (!allowed) {
            allowed = sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(orderId).stream()
                    .anyMatch(so -> so.getSellerUserId().equals(current));
        }
        if (!allowed) {
            throw new ForbiddenOperationException("You do not have access to this order.");
        }
        return buildOrderResponse(order, null);
    }

    @Transactional(readOnly = true)
    public List<SellerOrderResponse> listMySellerOrders() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return sellerOrderRepository.findBySellerUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toSellerOrderResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SellerOrderResponse> listAllSellerOrdersAdmin() {
        return sellerOrderRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toSellerOrderResponse)
                .toList();
    }

    @Transactional
    public SellerOrderResponse updateSellerOrderStatus(UUID sellerOrderId, UpdateSellerOrderStatusRequest req) {
        UUID actorId = SecurityUtils.requireCurrentUserId();
        SellerOrderEntity so = sellerOrderRepository.findById(sellerOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Seller order not found."));
        if (!so.getSellerUserId().equals(actorId) && !SecurityUtils.isAdmin()) {
            throw new ForbiddenOperationException("You do not own this seller order.");
        }
        String nextStatus = req.status().trim().toUpperCase();
        if (!SELLER_ORDER_STATUSES.contains(nextStatus)) {
            throw new BusinessValidationException("Invalid seller order status: " + nextStatus);
        }
        String currentStatus = so.getStatus() != null ? so.getStatus().trim().toUpperCase() : "";
        if ("CANCELLED".equals(currentStatus) || "DELIVERED".equals(currentStatus)) {
            throw new BusinessValidationException("Completed or cancelled seller order cannot change status.");
        }
        if ("CANCELLED".equals(nextStatus)
                && Set.of("SHIPPED", "DISPATCHED", "OUT_FOR_DELIVERY", "DELIVERED").contains(currentStatus)) {
            throw new BusinessValidationException("Dispatched or delivered seller order cannot be cancelled.");
        }

        String prev = so.getStatus();
        OffsetDateTime now = OffsetDateTime.now(utcClock);
        so.setStatus(nextStatus);
        if (req.trackingNote() != null) {
            so.setTrackingNote(req.trackingNote().trim());
        }
        if ("CONFIRMED".equals(nextStatus) && so.getAcceptedAt() == null) {
            so.setAcceptedAt(now);
            payoutService.recordEarningsForSellerOrder(so);
        } else if (("SHIPPED".equals(nextStatus) || "DISPATCHED".equals(nextStatus) || "OUT_FOR_DELIVERY".equals(nextStatus))
                && so.getDispatchedAt() == null) {
            so.setDispatchedAt(now);
        } else if ("DELIVERED".equals(nextStatus)) {
            if (so.getDeliveredAt() == null) {
                so.setDeliveredAt(now);
            }
            payoutService.recordEarningsForSellerOrder(so);
        }
        so = sellerOrderRepository.save(so);

        for (OrderItemEntity oi : orderItemRepository.findBySellerOrderId(so.getId())) {
            if ("CANCELLED".equals(nextStatus) && oi.getProductId() != null) {
                productRepository.restoreStock(oi.getProductId(), oi.getQuantity());
            }
            oi.setFulfillmentStatus(nextStatus);
            orderItemRepository.save(oi);
        }

        recordOrderHistory(so.getOrderId(), so.getId(), prev, nextStatus, actorId, req.trackingNote());

        // Sync parent order status when single seller or all splits share state
        OrderEntity parent = orderRepository.findById(so.getOrderId()).orElse(null);
        if (parent != null) {
            List<SellerOrderEntity> siblings = sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(parent.getId());
            if (siblings.stream().allMatch(s -> nextStatus.equalsIgnoreCase(s.getStatus()))) {
                parent.setStatus(nextStatus);
                orderRepository.save(parent);
            }
            notificationService.notify(
                    parent.getUserId(),
                    "ORDER_UPDATE",
                    "Seller Order Update: " + so.getSellerOrderNumber(),
                    "Status updated to " + nextStatus + (req.trackingNote() != null ? " — " + req.trackingNote() : ""),
                    "/app/buyer");
        }
        return toSellerOrderResponse(so);
    }

    @Transactional(readOnly = true)
    public List<OrderItemResponse> listSupplierOrderItems() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        SupplierEntity supplier = supplierRepository.findByUserId(userId).orElse(null);
        if (supplier == null) {
            return List.of();
        }
        return orderItemRepository.findBySupplierIdOrderByCreatedAtDesc(supplier.getId()).stream()
                .map(this::toOrderItemResponse)
                .toList();
    }

    @Transactional
    public OrderItemResponse updateSupplierOrderItemStatus(UUID itemId, String status) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        SupplierEntity supplier = getOrCreateSupplierEntity(userId);
        OrderItemEntity oi = orderItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Order item not found."));
        if ((oi.getSupplierId() == null || !oi.getSupplierId().equals(supplier.getId())) && !SecurityUtils.isAdmin()) {
            throw new ForbiddenOperationException("You do not own this order line item.");
        }
        oi.setFulfillmentStatus(status.trim().toUpperCase());
        oi = orderItemRepository.save(oi);
        return toOrderItemResponse(oi);
    }

    // --- Existing Produce Listings & Inquiries (Preserved) ---

    @Transactional(readOnly = true)
    public PagedResponse<ProduceListingResponse> listPublicProduce(String q, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        Page<ProduceListingEntity> listings = (q != null && !q.isBlank())
                ? produceListingRepository.findByCropNameContainingIgnoreCaseAndListingStatusAndModerationStatusOrderByCreatedAtDesc(
                        q.trim(), "ACTIVE", "APPROVED", pageable)
                : produceListingRepository.findByListingStatusAndModerationStatusOrderByCreatedAtDesc(
                        "ACTIVE", "APPROVED", pageable);
        Map<UUID, String> userNames = userNameMap(listings.stream().map(ProduceListingEntity::getFarmerId).toList());
        return PagedResponse.from(listings.map(l -> toProduceResponse(l, userNames.getOrDefault(l.getFarmerId(), "Farmer"))));
    }

    @Transactional(readOnly = true)
    public ProduceListingResponse getProduceListing(UUID id) {
        ProduceListingEntity l = produceListingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produce listing not found."));
        String farmerName = userRepository.findById(l.getFarmerId()).map(UserEntity::getFullName).orElse("Farmer");
        return toProduceResponse(l, farmerName);
    }

    @Transactional(readOnly = true)
    public List<ProduceListingResponse> listMyProduceListings() {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        String farmerName = userRepository.findById(farmerId).map(UserEntity::getFullName).orElse("Farmer");
        return produceListingRepository.findByFarmerIdOrderByCreatedAtDesc(farmerId).stream()
                .map(l -> toProduceResponse(l, farmerName))
                .toList();
    }

    @Transactional
    public ProduceListingResponse createProduceListing(ProduceListingRequest req) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        if (req.farmId() != null) {
            farmService.requireOwnedFarm(req.farmId());
        }
        ProduceListingEntity l = new ProduceListingEntity();
        l.setFarmerId(farmerId);
        applyProduceFields(l, req);
        l.setModerationStatus("APPROVED");
        l = produceListingRepository.save(l);
        String farmerName = userRepository.findById(farmerId).map(UserEntity::getFullName).orElse("Farmer");
        return toProduceResponse(l, farmerName);
    }

    @Transactional
    public ProduceListingResponse updateProduceListing(UUID id, ProduceListingRequest req) {
        ProduceListingEntity l = produceListingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produce listing not found."));
        SecurityUtils.assertOwnerOrAdmin(l.getFarmerId(), "produce listing");
        if (req.farmId() != null) {
            farmService.requireOwnedFarm(req.farmId());
        }
        applyProduceFields(l, req);
        l = produceListingRepository.save(l);
        String farmerName = userRepository.findById(l.getFarmerId()).map(UserEntity::getFullName).orElse("Farmer");
        return toProduceResponse(l, farmerName);
    }

    @Transactional
    public MessageResponse deleteProduceListing(UUID id) {
        ProduceListingEntity l = produceListingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produce listing not found."));
        SecurityUtils.assertOwnerOrAdmin(l.getFarmerId(), "produce listing");
        produceListingRepository.delete(l);
        return new MessageResponse("Produce listing deleted.", OffsetDateTime.now(utcClock));
    }

    @Transactional
    public ProduceInquiryResponse submitProduceInquiry(UUID listingId, ProduceInquiryRequest req) {
        UUID buyerId = SecurityUtils.requireCurrentUserId();
        ProduceListingEntity listing = produceListingRepository.findById(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Produce listing not found."));
        ProduceInquiryEntity inquiry = new ProduceInquiryEntity();
        inquiry.setProduceListingId(listing.getId());
        inquiry.setBuyerUserId(buyerId);
        inquiry.setOfferedPriceInr(req.offeredPriceInr());
        inquiry.setRequestedQuantity(req.requestedQuantity());
        inquiry.setMessage(req.message().trim());
        inquiry.setStatus("OPEN");
        inquiry = produceInquiryRepository.save(inquiry);

        notificationService.notify(
                listing.getFarmerId(),
                "PRODUCE_INQUIRY",
                "New Buyer Inquiry: " + listing.getCropName(),
                "A buyer inquired for " + req.requestedQuantity() + " " + listing.getUnit() + " of " + listing.getCropName(),
                "/app/produce");

        String buyerName = userRepository.findById(buyerId).map(UserEntity::getFullName).orElse("Buyer");
        return new ProduceInquiryResponse(
                inquiry.getId(), listing.getId(), listing.getCropName(), buyerId, buyerName,
                inquiry.getOfferedPriceInr(), inquiry.getRequestedQuantity(), inquiry.getMessage(),
                inquiry.getStatus(), inquiry.getFarmerReply(), inquiry.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<ProduceInquiryResponse> listInquiriesForListing(UUID listingId) {
        ProduceListingEntity listing = produceListingRepository.findById(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Produce listing not found."));
        SecurityUtils.assertOwnerOrAdmin(listing.getFarmerId(), "produce listing inquiries");
        List<ProduceInquiryEntity> list = produceInquiryRepository.findByProduceListingIdOrderByCreatedAtDesc(listingId);
        Map<UUID, String> buyers = userNameMap(list.stream().map(ProduceInquiryEntity::getBuyerUserId).toList());
        return list.stream()
                .map(inq -> new ProduceInquiryResponse(
                        inq.getId(), listingId, listing.getCropName(), inq.getBuyerUserId(),
                        buyers.getOrDefault(inq.getBuyerUserId(), "Buyer"), inq.getOfferedPriceInr(),
                        inq.getRequestedQuantity(), inq.getMessage(), inq.getStatus(),
                        inq.getFarmerReply(), inq.getCreatedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProduceInquiryResponse> listMySubmittedInquiries() {
        UUID buyerId = SecurityUtils.requireCurrentUserId();
        List<ProduceInquiryEntity> list = produceInquiryRepository.findByBuyerUserIdOrderByCreatedAtDesc(buyerId);
        String buyerName = userRepository.findById(buyerId).map(UserEntity::getFullName).orElse("Buyer");
        return list.stream().map(inq -> {
            String cropName = produceListingRepository.findById(inq.getProduceListingId())
                    .map(ProduceListingEntity::getCropName)
                    .orElse("Produce");
            return new ProduceInquiryResponse(
                    inq.getId(), inq.getProduceListingId(), cropName, buyerId, buyerName,
                    inq.getOfferedPriceInr(), inq.getRequestedQuantity(), inq.getMessage(),
                    inq.getStatus(), inq.getFarmerReply(), inq.getCreatedAt());
        }).toList();
    }

    @Transactional
    public ProduceInquiryResponse replyToInquiry(UUID inquiryId, ProduceInquiryReplyRequest req) {
        ProduceInquiryEntity inquiry = produceInquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Produce inquiry not found."));
        ProduceListingEntity listing = produceListingRepository.findById(inquiry.getProduceListingId())
                .orElseThrow(() -> new ResourceNotFoundException("Produce listing not found."));
        SecurityUtils.assertOwnerOrAdmin(listing.getFarmerId(), "produce inquiry");
        inquiry.setStatus(req.status().trim().toUpperCase());
        inquiry.setFarmerReply(req.farmerReply().trim());
        inquiry = produceInquiryRepository.save(inquiry);

        notificationService.notify(
                inquiry.getBuyerUserId(),
                "PRODUCE_INQUIRY",
                "Farmer Replied on " + listing.getCropName(),
                req.farmerReply().trim(),
                "/app/buyer");

        String buyerName = userRepository.findById(inquiry.getBuyerUserId()).map(UserEntity::getFullName).orElse("Buyer");
        return new ProduceInquiryResponse(
                inquiry.getId(), listing.getId(), listing.getCropName(), inquiry.getBuyerUserId(),
                buyerName, inquiry.getOfferedPriceInr(), inquiry.getRequestedQuantity(),
                inquiry.getMessage(), inquiry.getStatus(), inquiry.getFarmerReply(), inquiry.getCreatedAt());
    }

    // --- Helpers ---

    private void applyCommonProductFields(ProductEntity p, ProductUpsertRequest req) {
        p.setName(req.name().trim());
        if (p.getSlug() == null || p.getSlug().isBlank()) {
            p.setSlug(generateUniqueSlug(req.name()));
        }
        p.setDescription(req.description().trim());
        p.setUnit(req.unit().trim());
        p.setPriceInr(req.priceInr());
        p.setWholesalePriceInr(req.wholesalePriceInr());
        p.setMinOrderQty(req.minOrderQty() != null && req.minOrderQty() > 0 ? req.minOrderQty() : 1);
        p.setStockQuantity(req.stockQuantity());
        p.setBrand(req.brand());
        String primaryImg = req.imageUrl();
        if ((primaryImg == null || primaryImg.isBlank()) && req.imageUrls() != null && !req.imageUrls().isEmpty()) {
            primaryImg = req.imageUrls().get(0);
        }
        p.setImageUrl(primaryImg);
        p.setHarvestDate(req.harvestDate());
        p.setExpectedAvailabilityDate(req.expectedAvailabilityDate());
        if (req.deliveryOptions() != null && !req.deliveryOptions().isBlank()) {
            p.setDeliveryOptions(req.deliveryOptions().trim().toUpperCase());
        }
        p.setQualityGrade(req.qualityGrade());
    }

    private void syncProductImages(UUID productId, String primaryUrl, List<String> urls) {
        productImageRepository.deleteByProductId(productId);
        List<String> all = new ArrayList<>();
        if (primaryUrl != null && !primaryUrl.isBlank()) {
            all.add(primaryUrl.trim());
        }
        if (urls != null) {
            for (String u : urls) {
                if (u != null && !u.isBlank() && !all.contains(u.trim())) {
                    all.add(u.trim());
                }
            }
        }
        for (int i = 0; i < all.size(); i++) {
            ProductImageEntity img = new ProductImageEntity();
            img.setProductId(productId);
            img.setImageUrl(all.get(i));
            img.setSortOrder(i);
            img.setPrimary(i == 0);
            productImageRepository.save(img);
        }
    }

    private BigDecimal readCommissionPct() {
        return settingRepository.findBySettingKey("platform_commission_pct")
                .map(s -> {
                    try {
                        return new BigDecimal(s.getSettingValue().trim());
                    } catch (Exception ex) {
                        return new BigDecimal("5.00");
                    }
                })
                .orElse(new BigDecimal("5.00"));
    }

    private void recordOrderHistory(
            UUID orderId, UUID sellerOrderId, String fromStatus, String toStatus, UUID actorId, String reason) {
        OrderStatusHistoryEntity h = new OrderStatusHistoryEntity();
        h.setOrderId(orderId);
        h.setSellerOrderId(sellerOrderId);
        h.setFromStatus(fromStatus);
        h.setToStatus(toStatus);
        h.setChangedByUserId(actorId);
        h.setReason(reason);
        orderStatusHistoryRepository.save(h);
    }

    private SupplierEntity getOrCreateSupplierEntity(UUID userId) {
        return supplierRepository.findByUserId(userId).orElseGet(() -> {
            UserEntity user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found."));
            SupplierEntity s = new SupplierEntity();
            s.setUserId(userId);
            s.setBusinessName(user.getFullName() + " Agri Store");
            s.setPhone(user.getPhone());
            s.setVerificationStatus("PENDING");
            return supplierRepository.save(s);
        });
    }

    private FarmerProfileEntity getOrCreateFarmerProfileEntity(UUID userId) {
        return farmerProfileRepository.findByUserId(userId).orElseGet(() -> {
            UserEntity user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found."));
            FarmerProfileEntity fp = new FarmerProfileEntity();
            fp.setUserId(userId);
            fp.setFarmBrandName(user.getFullName() + " Farms");
            fp.setStorefrontSlug(generateUniqueSlug(user.getFullName() + "-farms"));
            fp.setState("Telangana");
            fp.setVerificationStatus("PENDING");
            return farmerProfileRepository.save(fp);
        });
    }

    private CartEntity getOrCreateCart(UUID userId) {
        return cartRepository.findByUserId(userId).orElseGet(() -> {
            CartEntity c = new CartEntity();
            c.setUserId(userId);
            return cartRepository.save(c);
        });
    }

    private CartResponse buildCartResponse(CartEntity cart) {
        List<CartItemEntity> items = cartItemRepository.findByCartIdOrderByCreatedAtAsc(cart.getId());
        List<CartItemResponse> dtos = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        int totalQty = 0;

        for (CartItemEntity ci : items) {
            ProductEntity p = productRepository.findById(ci.getProductId()).orElse(null);
            if (p == null) {
                continue;
            }
            ProductResponse full = toProductResponse(p);
            String sellerName = "FARMER".equalsIgnoreCase(p.getSellerType())
                    ? (full.farmerName() != null ? full.farmerName() : "Direct Farmer")
                    : full.supplierName();
            boolean wholesaleApplied = qualifiesForWholesale(p, ci.getQuantity());
            BigDecimal effectivePrice = effectiveUnitPrice(p, ci.getQuantity());
            BigDecimal lineTotal = effectivePrice.multiply(BigDecimal.valueOf(ci.getQuantity()));
            subtotal = subtotal.add(lineTotal);
            totalQty += ci.getQuantity();
            dtos.add(new CartItemResponse(
                    ci.getId(), p.getId(), p.getName(), p.getUnit(), effectivePrice,
                    ci.getQuantity(), lineTotal, p.getStockQuantity(), p.getImageUrl(),
                    p.getSellerType(), sellerName, p.getWholesalePriceInr(), p.getMinOrderQty(), wholesaleApplied));
        }

        return new CartResponse(
                cart.getId(), dtos, subtotal, totalQty,
                paymentProvider.isConfigured(), paymentProvider.providerName());
    }

    private List<ProductResponse> mapProductList(List<ProductEntity> products) {
        Map<UUID, SupplierEntity> suppliers = supplierRepository.findAll().stream()
                .collect(Collectors.toMap(SupplierEntity::getId, s -> s));
        Map<UUID, FarmerProfileEntity> farmers = farmerProfileRepository.findAll().stream()
                .collect(Collectors.toMap(FarmerProfileEntity::getUserId, f -> f, (a, b) -> a));
        Map<UUID, String> categories = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(ProductCategoryEntity::getId, ProductCategoryEntity::getName));
        return products.stream()
                .map(p -> toProductResponse(
                        p,
                        p.getSupplierId() != null ? suppliers.get(p.getSupplierId()) : null,
                        p.getFarmerId() != null ? farmers.get(p.getFarmerId()) : null,
                        categories.getOrDefault(p.getCategoryId(), "Agricultural Marketplace")))
                .toList();
    }

    public ProductResponse toProductResponse(ProductEntity p) {
        SupplierEntity s = p.getSupplierId() != null ? supplierRepository.findById(p.getSupplierId()).orElse(null) : null;
        FarmerProfileEntity fp = p.getFarmerId() != null ? farmerProfileRepository.findByUserId(p.getFarmerId()).orElse(null) : null;
        String catName = categoryRepository.findById(p.getCategoryId())
                .map(ProductCategoryEntity::getName)
                .orElse("Agricultural Marketplace");
        return toProductResponse(p, s, fp, catName);
    }

    private ProductResponse toProductResponse(
            ProductEntity p, SupplierEntity s, FarmerProfileEntity fp, String categoryName) {
        boolean verified = "FARMER".equalsIgnoreCase(p.getSellerType())
                ? (fp != null && "APPROVED".equalsIgnoreCase(fp.getVerificationStatus()))
                : (s != null && "APPROVED".equalsIgnoreCase(s.getVerificationStatus()));
        String sellerName = "FARMER".equalsIgnoreCase(p.getSellerType())
                ? (fp != null ? fp.getFarmBrandName() : "Verified Grower")
                : (s != null ? s.getBusinessName() : "Agri Supplier");

        List<String> images = productImageRepository.findByProductIdOrderBySortOrderAscCreatedAtAsc(p.getId()).stream()
                .map(ProductImageEntity::getImageUrl)
                .toList();
        if (images.isEmpty() && p.getImageUrl() != null && !p.getImageUrl().isBlank()) {
            images = List.of(p.getImageUrl());
        }

        return new ProductResponse(
                p.getId(),
                p.getSupplierId(),
                sellerName,
                verified,
                p.getSellerType(),
                p.getFarmerId(),
                fp != null ? fp.getFarmBrandName() : null,
                fp != null ? fp.getStorefrontSlug() : null,
                p.getFarmId(),
                p.getCategoryId(),
                categoryName,
                p.getName(),
                p.getSlug(),
                p.getDescription(),
                p.getUnit(),
                p.getPriceInr(),
                p.getWholesalePriceInr(),
                p.getMinOrderQty(),
                p.getStockQuantity(),
                p.getBrand(),
                p.getImageUrl(),
                images,
                p.getHarvestDate(),
                p.getExpectedAvailabilityDate(),
                p.getDeliveryOptions(),
                p.isOrganicVerified(),
                p.getQualityGrade(),
                p.getDistrict(),
                p.getState(),
                p.getAvgRating(),
                p.getReviewCount(),
                p.getApprovalStatus(),
                p.isActive(),
                p.getCreatedAt());
    }

    private PublicFarmerStorefrontResponse toStorefrontResponse(FarmerProfileEntity fp, String farmerName) {
        int activeCount = productRepository
                .findByFarmerIdAndApprovalStatusAndActiveTrueOrderByCreatedAtDesc(fp.getUserId(), "APPROVED")
                .size();
        return new PublicFarmerStorefrontResponse(
                fp.getId(),
                fp.getUserId(),
                farmerName,
                fp.getFarmBrandName(),
                fp.getStorefrontSlug(),
                fp.getTagline(),
                fp.getBio(),
                fp.getVillage(),
                fp.getMandal(),
                fp.getDistrict(),
                fp.getState(),
                fp.getFarmingPractices(),
                fp.getBannerImageUrl(),
                "APPROVED".equalsIgnoreCase(fp.getVerificationStatus()),
                fp.isOrganicCertified(),
                fp.isSupportsFarmerDelivery(),
                fp.isSupportsFarmgatePickup(),
                fp.getAvgRating(),
                fp.getReviewCount(),
                activeCount);
    }

    private SupplierProfileResponse toSupplierResponse(SupplierEntity s) {
        return new SupplierProfileResponse(
                s.getId(), s.getUserId(), s.getBusinessName(), s.getGstin(),
                s.getDescription(), s.getCity(), s.getState(), s.getPhone(), s.getVerificationStatus());
    }

    private OrderItemResponse toOrderItemResponse(OrderItemEntity oi) {
        return new OrderItemResponse(
                oi.getId(), oi.getOrderId(), oi.getSellerOrderId(), oi.getProductId(),
                oi.getSupplierId(), oi.getSellerUserId(), oi.getSellerType(),
                oi.getProductNameSnapshot(), oi.getUnitSnapshot(), oi.getUnitPriceInr(),
                oi.getQuantity(), oi.getLineTotalInr(), oi.getFulfillmentStatus());
    }

    private SellerOrderResponse toSellerOrderResponse(SellerOrderEntity so) {
        String sellerName = "FARMER".equalsIgnoreCase(so.getSellerType())
                ? farmerProfileRepository.findByUserId(so.getSellerUserId())
                        .map(FarmerProfileEntity::getFarmBrandName)
                        .orElseGet(() -> userRepository.findById(so.getSellerUserId()).map(UserEntity::getFullName).orElse("Farmer"))
                : (so.getSupplierId() != null
                        ? supplierRepository.findById(so.getSupplierId()).map(SupplierEntity::getBusinessName).orElse("Supplier")
                        : "Supplier");
        List<OrderItemResponse> items = orderItemRepository.findBySellerOrderId(so.getId()).stream()
                .map(this::toOrderItemResponse)
                .toList();
        OrderEntity parent = orderRepository.findById(so.getOrderId()).orElse(null);
        return new SellerOrderResponse(
                so.getId(), so.getOrderId(), so.getSellerOrderNumber(), so.getSellerUserId(),
                sellerName, so.getSellerType(), so.getSupplierId(), so.getSubtotalInr(),
                so.getCommissionRatePct(), so.getCommissionAmountInr(), so.getNetSellerAmountInr(),
                so.getDeliveryMode(), so.getStatus(), so.getTrackingNote(), items,
                so.getAcceptedAt(), so.getDispatchedAt(), so.getDeliveredAt(), so.getCreatedAt(),
                parent != null ? parent.getOrderNumber() : null,
                parent != null ? parent.getPaymentStatus() : null,
                parent != null ? parent.getShippingName() : null,
                parent != null ? parent.getShippingCity() : null,
                parent != null ? parent.getShippingState() : null,
                parent != null ? parent.getShippingAddress() : null,
                parent != null ? parent.getShippingPostalCode() : null);
    }

    private static boolean qualifiesForWholesale(ProductEntity p, int quantity) {
        return p.getWholesalePriceInr() != null
                && p.getMinOrderQty() > 1
                && quantity >= p.getMinOrderQty();
    }

    private static BigDecimal effectiveUnitPrice(ProductEntity p, int quantity) {
        return qualifiesForWholesale(p, quantity) ? p.getWholesalePriceInr() : p.getPriceInr();
    }

    public OrderResponse buildOrderResponse(OrderEntity o, String notice) {
        List<OrderItemEntity> items = orderItemRepository.findByOrderId(o.getId());
        List<SellerOrderResponse> splits = sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(o.getId()).stream()
                .map(this::toSellerOrderResponse)
                .toList();
        List<OrderStatusHistoryDto> history = orderStatusHistoryRepository.findByOrderIdOrderByCreatedAtAsc(o.getId()).stream()
                .map(h -> new OrderStatusHistoryDto(h.getId(), h.getSellerOrderId(), h.getFromStatus(), h.getToStatus(), h.getReason(), h.getCreatedAt()))
                .toList();
        String effectiveNotice = notice != null ? notice : ("UNCONFIGURED".equals(o.getPaymentStatus())
                ? "Payment gateway unconfigured at checkout; awaiting invoice/offline confirmation."
                : "Order payment status: " + o.getPaymentStatus());
        return new OrderResponse(
                o.getId(), o.getOrderNumber(), o.getStatus(), o.getPaymentStatus(), o.getPaymentProvider(),
                effectiveNotice, o.getSubtotalInr(), o.getDeliveryFeeInr(), o.getTaxInr(), o.getDiscountInr(),
                o.getTotalAmountInr(), o.getCurrency(), o.getDeliveryMode(), o.getShippingName(),
                o.getShippingPhone(), o.getShippingAddress(), o.getShippingCity(), o.getShippingState(),
                o.getShippingPostalCode(), o.getNotes(), items.stream().map(this::toOrderItemResponse).toList(),
                splits, history, o.getCreatedAt());
    }

    private void applyProduceFields(ProduceListingEntity l, ProduceListingRequest req) {
        l.setFarmId(req.farmId());
        l.setCropName(req.cropName().trim());
        l.setVariety(req.variety());
        l.setQuantity(req.quantity());
        l.setUnit(req.unit().trim().toUpperCase());
        l.setExpectedPriceInr(req.expectedPriceInr());
        l.setLocation(req.location().trim());
        l.setQualityGrade(req.qualityGrade().trim());
        l.setQualityNotes(req.qualityNotes());
        l.setAvailableFrom(req.availableFrom());
        l.setHarvestDate(req.harvestDate());
        if (req.listingStatus() != null && !req.listingStatus().isBlank()) {
            l.setListingStatus(req.listingStatus().trim().toUpperCase());
        }
    }

    public ProduceListingResponse toProduceResponse(ProduceListingEntity l, String farmerName) {
        return new ProduceListingResponse(
                l.getId(), l.getFarmerId(), farmerName, l.getFarmId(), l.getCropName(),
                l.getVariety(), l.getQuantity(), l.getUnit(), l.getExpectedPriceInr(),
                l.getLocation(), l.getQualityGrade(), l.getQualityNotes(),
                l.getAvailableFrom(), l.getHarvestDate(), l.getListingStatus(),
                l.getModerationStatus(), l.getCreatedAt());
    }

    private Comparator<ProductEntity> productComparator(String sortBy) {
        return switch (sortBy == null ? "" : sortBy.toLowerCase()) {
            case "price_asc" -> Comparator.comparing(ProductEntity::getPriceInr);
            case "price_desc" -> Comparator.comparing(ProductEntity::getPriceInr).reversed();
            case "rating" -> Comparator.comparingDouble(ProductEntity::getAvgRating).reversed()
                    .thenComparingInt(ProductEntity::getReviewCount).reversed();
            case "name" -> Comparator.comparing(ProductEntity::getName, String.CASE_INSENSITIVE_ORDER);
            default -> Comparator.comparing(ProductEntity::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
        };
    }

    private Map<UUID, String> userNameMap(List<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return userRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(UserEntity::getId, UserEntity::getFullName, (a, b) -> a));
    }

    private static String generateUniqueSlug(String name) {
        String base = name.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        if (base.isBlank()) {
            base = "product";
        }
        return base + "-" + UUID.randomUUID().toString().substring(0, 6);
    }
}
