package com.farmwise.backend.marketplace;

import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.common.PagedResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.AddCartItemRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.CancelOrderRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.CartResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.CategoryResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.CheckoutRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.OrderItemResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.OrderResponse;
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
import com.farmwise.backend.marketplace.MarketplaceDtos.SellerOrderResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.SupplierProfileResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.SupplierProfileUpdateRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.UpdateCartItemRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.UpdateFulfillmentStatusRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.UpdateSellerOrderStatusRequest;
import com.farmwise.backend.marketplace.MarketplaceDtos.WishlistItemResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Marketplace & Produce", description = "Unified farmer-to-buyer & agri-input catalog, cart, split orders, payments, wishlists, reviews")
public class MarketplaceController {

    private final MarketplaceService marketplaceService;
    private final ObjectMapper objectMapper;

    public MarketplaceController(MarketplaceService marketplaceService, ObjectMapper objectMapper) {
        this.marketplaceService = marketplaceService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/marketplace/categories")
    @Operation(summary = "List agricultural product and produce categories")
    public ResponseEntity<List<CategoryResponse>> categories() {
        return ResponseEntity.ok(marketplaceService.listCategories());
    }

    @GetMapping("/products")
    @Operation(summary = "Browse approved agricultural products & direct farm produce with multi-factor filters")
    public ResponseEntity<PagedResponse<ProductResponse>> listProducts(
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sellerType,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean organicOnly,
            @RequestParam(required = false) Boolean wholesaleOnly,
            @RequestParam(required = false) Double minRating,
            @RequestParam(required = false, defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(marketplaceService.listPublicProducts(
                categoryId, q, sellerType, state, district, minPrice, maxPrice,
                organicOnly, wholesaleOnly, minRating, sort, page, size));
    }

    @GetMapping("/products/compare")
    @Operation(summary = "Compare 2 to 4 approved products side by side")
    public ResponseEntity<List<ProductResponse>> compareProducts(@RequestParam List<UUID> ids) {
        return ResponseEntity.ok(marketplaceService.compareProducts(ids));
    }

    @GetMapping("/products/{id}")
    @Operation(summary = "Get product detail")
    public ResponseEntity<ProductResponse> getProduct(@PathVariable UUID id) {
        return ResponseEntity.ok(marketplaceService.getProduct(id));
    }

    @GetMapping("/products/{id}/reviews")
    @Operation(summary = "List visible reviews for a product")
    public ResponseEntity<List<ProductReviewResponse>> productReviews(@PathVariable UUID id) {
        return ResponseEntity.ok(marketplaceService.listProductReviews(id));
    }

    @PostMapping("/products/{id}/reviews")
    @Operation(summary = "Submit a buyer rating & review for a product")
    public ResponseEntity<ProductReviewResponse> addProductReview(
            @PathVariable UUID id, @Valid @RequestBody ProductReviewRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.addProductReview(id, request));
    }

    @GetMapping("/farmers/{farmerUserId}/reviews")
    @Operation(summary = "List visible reviews for a farmer storefront")
    public ResponseEntity<List<ProductReviewResponse>> farmerReviews(@PathVariable UUID farmerUserId) {
        return ResponseEntity.ok(marketplaceService.listFarmerReviews(farmerUserId));
    }

    @PostMapping("/farmers/{farmerUserId}/reviews")
    @Operation(summary = "Submit a buyer rating & review for a farmer storefront")
    public ResponseEntity<ProductReviewResponse> addFarmerReview(
            @PathVariable UUID farmerUserId, @Valid @RequestBody ProductReviewRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.addFarmerReview(farmerUserId, request));
    }

    // --- Direct Farmer Storefront Listings ---

    @GetMapping("/farmer/products")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List authenticated farmer's direct storefront products")
    public ResponseEntity<List<ProductResponse>> myFarmerProducts() {
        return ResponseEntity.ok(marketplaceService.listMyFarmerProducts());
    }

    @PostMapping("/farmer/products")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Create a direct farmer storefront product listing")
    public ResponseEntity<ProductResponse> createFarmerProduct(@Valid @RequestBody ProductUpsertRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.createFarmerProduct(request));
    }

    @PutMapping("/farmer/products/{id}")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Update a direct farmer storefront product")
    public ResponseEntity<ProductResponse> updateFarmerProduct(
            @PathVariable UUID id, @Valid @RequestBody ProductUpsertRequest request) {
        return ResponseEntity.ok(marketplaceService.updateFarmerProduct(id, request));
    }

    @PatchMapping("/farmer/products/{id}/active")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Pause or activate a farmer direct product")
    public ResponseEntity<ProductResponse> toggleFarmerProductActive(
            @PathVariable UUID id, @RequestBody Map<String, Boolean> body) {
        return ResponseEntity.ok(marketplaceService.toggleFarmerProductActive(
                id, Boolean.TRUE.equals(body.get("active"))));
    }

    @DeleteMapping("/farmer/products/{id}")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Archive a direct farmer product")
    public ResponseEntity<MessageResponse> deleteFarmerProduct(@PathVariable UUID id) {
        return ResponseEntity.ok(marketplaceService.deleteFarmerProduct(id));
    }

    @GetMapping("/farmer/orders")
    @PreAuthorize("hasAnyRole('FARMER','SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List incoming split seller orders for authenticated farmer or supplier")
    public ResponseEntity<List<SellerOrderResponse>> mySellerOrders() {
        return ResponseEntity.ok(marketplaceService.listMySellerOrders());
    }

    @PatchMapping("/farmer/seller-orders/{sellerOrderId}/status")
    @PreAuthorize("hasAnyRole('FARMER','SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Advance seller order lifecycle status (CONFIRMED, PACKED, SHIPPED, OUT_FOR_DELIVERY, DELIVERED)")
    public ResponseEntity<SellerOrderResponse> updateSellerOrderStatus(
            @PathVariable UUID sellerOrderId, @Valid @RequestBody UpdateSellerOrderStatusRequest request) {
        return ResponseEntity.ok(marketplaceService.updateSellerOrderStatus(sellerOrderId, request));
    }

    @GetMapping("/admin/seller-orders")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all seller order splits across platform")
    public ResponseEntity<List<SellerOrderResponse>> allSellerOrdersAdmin() {
        return ResponseEntity.ok(marketplaceService.listAllSellerOrdersAdmin());
    }

    // --- Supplier Endpoints (Preserved) ---

    @PostMapping("/products")
    @PreAuthorize("hasAnyRole('SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Create a supplier product listing")
    public ResponseEntity<ProductResponse> createProduct(@Valid @RequestBody ProductUpsertRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.createSupplierProduct(request));
    }

    @PutMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Update a supplier product listing")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable UUID id, @Valid @RequestBody ProductUpsertRequest request) {
        return ResponseEntity.ok(marketplaceService.updateSupplierProduct(id, request));
    }

    @GetMapping("/marketplace/supplier/profile")
    @PreAuthorize("hasAnyRole('SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Get supplier profile")
    public ResponseEntity<SupplierProfileResponse> supplierProfile() {
        return ResponseEntity.ok(marketplaceService.getOrCreateSupplierProfile());
    }

    @PutMapping("/marketplace/supplier/profile")
    @PreAuthorize("hasAnyRole('SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Update supplier profile")
    public ResponseEntity<SupplierProfileResponse> updateSupplierProfile(
            @Valid @RequestBody SupplierProfileUpdateRequest request) {
        return ResponseEntity.ok(marketplaceService.updateSupplierProfile(request));
    }

    @GetMapping("/marketplace/supplier/products")
    @PreAuthorize("hasAnyRole('SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List authenticated supplier's products")
    public ResponseEntity<List<ProductResponse>> supplierProducts() {
        return ResponseEntity.ok(marketplaceService.listSupplierProducts());
    }

    @GetMapping("/marketplace/supplier/orders")
    @PreAuthorize("hasAnyRole('SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List incoming order items for authenticated supplier")
    public ResponseEntity<List<OrderItemResponse>> supplierOrders() {
        return ResponseEntity.ok(marketplaceService.listSupplierOrderItems());
    }

    @PatchMapping("/marketplace/supplier/orders/items/{itemId}/status")
    @PreAuthorize("hasAnyRole('SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Update fulfillment status for a supplier order item")
    public ResponseEntity<OrderItemResponse> updateOrderItemStatus(
            @PathVariable UUID itemId, @Valid @RequestBody UpdateFulfillmentStatusRequest request) {
        return ResponseEntity.ok(marketplaceService.updateSupplierOrderItemStatus(itemId, request.fulfillmentStatus()));
    }

    // --- Wishlists ---

    @GetMapping("/wishlists")
    @Operation(summary = "List saved wishlist products")
    public ResponseEntity<List<WishlistItemResponse>> wishlist() {
        return ResponseEntity.ok(marketplaceService.listWishlist());
    }

    @PostMapping("/wishlists/{productId}")
    @Operation(summary = "Save product to wishlist")
    public ResponseEntity<MessageResponse> addToWishlist(@PathVariable UUID productId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.addToWishlist(productId));
    }

    @DeleteMapping("/wishlists/{productId}")
    @Operation(summary = "Remove product from wishlist")
    public ResponseEntity<MessageResponse> removeFromWishlist(@PathVariable UUID productId) {
        return ResponseEntity.ok(marketplaceService.removeFromWishlist(productId));
    }

    // --- Cart, Orders & Payments ---

    @GetMapping("/marketplace/cart")
    @Operation(summary = "Get user's shopping cart")
    public ResponseEntity<CartResponse> getCart() {
        return ResponseEntity.ok(marketplaceService.getCart());
    }

    @PostMapping("/marketplace/cart/items")
    @Operation(summary = "Add product to shopping cart")
    public ResponseEntity<CartResponse> addCartItem(@Valid @RequestBody AddCartItemRequest request) {
        return ResponseEntity.ok(marketplaceService.addCartItem(request));
    }

    @PatchMapping("/marketplace/cart/items/{itemId}")
    @Operation(summary = "Update cart item quantity")
    public ResponseEntity<CartResponse> updateCartItem(
            @PathVariable UUID itemId, @Valid @RequestBody UpdateCartItemRequest request) {
        return ResponseEntity.ok(marketplaceService.updateCartItem(itemId, request.quantity()));
    }

    @DeleteMapping("/marketplace/cart/items/{itemId}")
    @Operation(summary = "Remove cart item")
    public ResponseEntity<CartResponse> removeCartItem(@PathVariable UUID itemId) {
        return ResponseEntity.ok(marketplaceService.removeCartItem(itemId));
    }

    @PostMapping("/orders")
    @Operation(summary = "Create multi-seller split order from shopping cart with atomic stock deduction")
    public ResponseEntity<OrderResponse> checkout(@Valid @RequestBody CheckoutRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.checkout(request));
    }

    @GetMapping("/orders")
    @Operation(summary = "List user's order history")
    public ResponseEntity<PagedResponse<OrderResponse>> myOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(marketplaceService.listMyOrders(page, size));
    }

    @GetMapping("/orders/{id}")
    @Operation(summary = "Get full order details including split seller orders and status timeline")
    public ResponseEntity<OrderResponse> getOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(marketplaceService.getOrder(id));
    }

    @PostMapping("/orders/{id}/cancel")
    @Operation(summary = "Cancel an order before dispatch and restore stock")
    public ResponseEntity<OrderResponse> cancelOrder(
            @PathVariable UUID id, @RequestBody(required = false) CancelOrderRequest request) {
        return ResponseEntity.ok(marketplaceService.cancelOrder(id, request));
    }

    @PostMapping("/payments/verify")
    @Operation(summary = "Verify signed payment gateway checkout callback (HMAC-SHA256)")
    public ResponseEntity<OrderResponse> verifyPayment(@Valid @RequestBody PaymentVerifyRequest request) {
        return ResponseEntity.ok(marketplaceService.verifyPayment(request));
    }

    @PostMapping("/payments/webhook")
    @Operation(summary = "Payment gateway webhook receiver with HMAC-SHA256 signature verification & idempotency")
    public ResponseEntity<MessageResponse> paymentWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String razorpaySignature,
            @RequestHeader(value = "X-FarmWise-Signature", required = false) String farmwiseSignature,
            @RequestHeader(value = "X-Webhook-Event-Id", required = false) String eventIdHeader) {
        String sig = razorpaySignature != null ? razorpaySignature : farmwiseSignature;
        Map<String, Object> payload;
        try {
            payload = objectMapper.readValue(rawPayload, new TypeReference<>() {});
        } catch (Exception ex) {
            payload = Map.of();
        }
        String eventId = eventIdHeader != null ? eventIdHeader : String.valueOf(payload.getOrDefault("eventId", ""));
        String providerOrderId = String.valueOf(payload.getOrDefault("providerOrderId", ""));
        String providerPaymentId = String.valueOf(payload.getOrDefault("providerPaymentId", ""));
        String status = String.valueOf(payload.getOrDefault("status", "CAPTURED"));
        return ResponseEntity.ok(marketplaceService.handlePaymentWebhook(
                rawPayload, sig, eventId, providerOrderId, providerPaymentId, status));
    }

    // --- Existing Produce Endpoints (Preserved) ---

    @GetMapping("/produce")
    @Operation(summary = "Browse active farmer produce listings")
    public ResponseEntity<PagedResponse<ProduceListingResponse>> listProduce(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(marketplaceService.listPublicProduce(q, page, size));
    }

    @GetMapping("/produce/{id}")
    @Operation(summary = "Get produce listing detail")
    public ResponseEntity<ProduceListingResponse> getProduce(@PathVariable UUID id) {
        return ResponseEntity.ok(marketplaceService.getProduceListing(id));
    }

    @GetMapping("/marketplace/farmer/produce")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List authenticated farmer's produce listings")
    public ResponseEntity<List<ProduceListingResponse>> myProduce() {
        return ResponseEntity.ok(marketplaceService.listMyProduceListings());
    }

    @PostMapping("/produce")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Create a farmer produce listing")
    public ResponseEntity<ProduceListingResponse> createProduce(@Valid @RequestBody ProduceListingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.createProduceListing(request));
    }

    @PutMapping("/produce/{id}")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Update a farmer produce listing")
    public ResponseEntity<ProduceListingResponse> updateProduce(
            @PathVariable UUID id, @Valid @RequestBody ProduceListingRequest request) {
        return ResponseEntity.ok(marketplaceService.updateProduceListing(id, request));
    }

    @DeleteMapping("/produce/{id}")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Delete a farmer produce listing")
    public ResponseEntity<MessageResponse> deleteProduce(@PathVariable UUID id) {
        return ResponseEntity.ok(marketplaceService.deleteProduceListing(id));
    }

    @PostMapping("/produce/{id}/inquiries")
    @Operation(summary = "Submit a buyer inquiry on a produce listing")
    public ResponseEntity<ProduceInquiryResponse> submitInquiry(
            @PathVariable UUID id, @Valid @RequestBody ProduceInquiryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.submitProduceInquiry(id, request));
    }

    @GetMapping("/produce/{id}/inquiries")
    @Operation(summary = "List buyer inquiries for an owned produce listing")
    public ResponseEntity<List<ProduceInquiryResponse>> listingInquiries(@PathVariable UUID id) {
        return ResponseEntity.ok(marketplaceService.listInquiriesForListing(id));
    }

    @GetMapping("/marketplace/buyer/inquiries")
    @Operation(summary = "List inquiries submitted by current user")
    public ResponseEntity<List<ProduceInquiryResponse>> myInquiries() {
        return ResponseEntity.ok(marketplaceService.listMySubmittedInquiries());
    }

    @PatchMapping("/produce/inquiries/{inquiryId}/reply")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Farmer reply to a buyer produce inquiry")
    public ResponseEntity<ProduceInquiryResponse> replyInquiry(
            @PathVariable UUID inquiryId, @Valid @RequestBody ProduceInquiryReplyRequest request) {
        return ResponseEntity.ok(marketplaceService.replyToInquiry(inquiryId, request));
    }
}
