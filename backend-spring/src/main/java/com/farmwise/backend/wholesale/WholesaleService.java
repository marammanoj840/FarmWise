package com.farmwise.backend.wholesale;

import com.farmwise.backend.admin.SystemSettingRepository;
import com.farmwise.backend.common.ExportUtils;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ForbiddenOperationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.marketplace.MarketplaceDtos.OrderResponse;
import com.farmwise.backend.marketplace.MarketplaceService;
import com.farmwise.backend.marketplace.OrderEntity;
import com.farmwise.backend.marketplace.OrderItemEntity;
import com.farmwise.backend.marketplace.OrderItemRepository;
import com.farmwise.backend.marketplace.OrderRepository;
import com.farmwise.backend.marketplace.OrderStatusHistoryEntity;
import com.farmwise.backend.marketplace.OrderStatusHistoryRepository;
import com.farmwise.backend.marketplace.PaymentEntity;
import com.farmwise.backend.marketplace.PaymentProvider;
import com.farmwise.backend.marketplace.PaymentProvider.PaymentCreationResult;
import com.farmwise.backend.marketplace.PaymentRepository;
import com.farmwise.backend.marketplace.ProductEntity;
import com.farmwise.backend.marketplace.ProductRepository;
import com.farmwise.backend.marketplace.SellerOrderEntity;
import com.farmwise.backend.marketplace.SellerOrderRepository;
import com.farmwise.backend.notification.NotificationService;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.user.BusinessProfileEntity;
import com.farmwise.backend.user.BusinessProfileRepository;
import com.farmwise.backend.user.FarmerProfileEntity;
import com.farmwise.backend.user.FarmerProfileRepository;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import com.farmwise.backend.wholesale.WholesaleDtos.AcceptQuotationRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.CreateQuotationRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.FarmerQuoteItemUpdate;
import com.farmwise.backend.wholesale.WholesaleDtos.FarmerQuoteRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.QuotationItemDto;
import com.farmwise.backend.wholesale.WholesaleDtos.QuotationItemInput;
import com.farmwise.backend.wholesale.WholesaleDtos.QuotationMessageDto;
import com.farmwise.backend.wholesale.WholesaleDtos.QuotationMessageRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.QuotationResponse;
import com.farmwise.backend.wholesale.WholesaleDtos.RecurringOrderRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.RecurringOrderResponse;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WholesaleService {

    private final QuotationRepository quotationRepository;
    private final QuotationItemRepository itemRepository;
    private final QuotationMessageRepository messageRepository;
    private final RecurringPurchaseOrderRepository recurringRepository;
    private final ProductRepository productRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final FarmerProfileRepository farmerProfileRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final SellerOrderRepository sellerOrderRepository;
    private final OrderItemRepository orderItemRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentProvider paymentProvider;
    private final SystemSettingRepository settingRepository;
    private final MarketplaceService marketplaceService;
    private final NotificationService notificationService;
    private final Clock utcClock;

    public WholesaleService(
            QuotationRepository quotationRepository,
            QuotationItemRepository itemRepository,
            QuotationMessageRepository messageRepository,
            RecurringPurchaseOrderRepository recurringRepository,
            ProductRepository productRepository,
            BusinessProfileRepository businessProfileRepository,
            FarmerProfileRepository farmerProfileRepository,
            UserRepository userRepository,
            OrderRepository orderRepository,
            SellerOrderRepository sellerOrderRepository,
            OrderItemRepository orderItemRepository,
            OrderStatusHistoryRepository historyRepository,
            PaymentRepository paymentRepository,
            PaymentProvider paymentProvider,
            SystemSettingRepository settingRepository,
            MarketplaceService marketplaceService,
            NotificationService notificationService,
            Clock utcClock) {
        this.quotationRepository = quotationRepository;
        this.itemRepository = itemRepository;
        this.messageRepository = messageRepository;
        this.recurringRepository = recurringRepository;
        this.productRepository = productRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.farmerProfileRepository = farmerProfileRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.sellerOrderRepository = sellerOrderRepository;
        this.orderItemRepository = orderItemRepository;
        this.historyRepository = historyRepository;
        this.paymentRepository = paymentRepository;
        this.paymentProvider = paymentProvider;
        this.settingRepository = settingRepository;
        this.marketplaceService = marketplaceService;
        this.notificationService = notificationService;
        this.utcClock = utcClock;
    }

    @Transactional
    public QuotationResponse createQuotation(CreateQuotationRequest req) {
        UUID buyerId = SecurityUtils.requireCurrentUserId();
        BusinessProfileEntity biz = businessProfileRepository.findByUserId(buyerId).orElse(null);
        UserEntity buyerUser = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Buyer user not found."));
        String bizName = biz != null ? biz.getBusinessName() : buyerUser.getFullName();

        UUID targetFarmerId = null;
        BigDecimal totalProposed = BigDecimal.ZERO;
        List<QuotationItemEntity> draftItems = new ArrayList<>();

        for (QuotationItemInput itemInput : req.items()) {
            ProductEntity product = productRepository.findById(itemInput.productId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
            if (!"FARMER".equalsIgnoreCase(product.getSellerType()) || product.getFarmerId() == null) {
                throw new BusinessValidationException("Wholesale RFQs target direct farmer produce products.");
            }
            if (targetFarmerId == null) {
                targetFarmerId = product.getFarmerId();
            } else if (!targetFarmerId.equals(product.getFarmerId())) {
                throw new BusinessValidationException("All items in a single RFQ must belong to the same farmer storefront.");
            }
            BigDecimal line = itemInput.proposedUnitPriceInr().multiply(BigDecimal.valueOf(itemInput.requestedQuantity()));
            totalProposed = totalProposed.add(line);

            QuotationItemEntity qi = new QuotationItemEntity();
            qi.setProductId(product.getId());
            qi.setProductNameSnapshot(product.getName());
            qi.setUnitSnapshot(product.getUnit());
            qi.setRequestedQuantity(itemInput.requestedQuantity());
            qi.setProposedUnitPriceInr(itemInput.proposedUnitPriceInr());
            qi.setLineTotalInr(line);
            draftItems.add(qi);
        }

        QuotationEntity q = new QuotationEntity();
        q.setQuotationNumber("FW-RFQ-" + System.currentTimeMillis());
        q.setBuyerUserId(buyerId);
        q.setFarmerUserId(targetFarmerId);
        q.setBusinessName(bizName);
        q.setStatus("OPEN");
        q.setCurrency("INR");
        q.setTotalProposedInr(totalProposed);
        q.setDeliveryMode(req.deliveryMode() != null && !req.deliveryMode().isBlank()
                ? req.deliveryMode().trim().toUpperCase()
                : "FARMWISE_PARTNER");
        q.setDeliveryAddress(req.deliveryAddress().trim());
        q.setValidUntil(req.validUntil() != null ? req.validUntil() : LocalDate.now(utcClock).plusDays(7));
        q.setNotes(req.notes());
        q = quotationRepository.save(q);

        for (QuotationItemEntity qi : draftItems) {
            qi.setQuotationId(q.getId());
        }
        itemRepository.saveAll(draftItems);

        QuotationMessageEntity msg = new QuotationMessageEntity();
        msg.setQuotationId(q.getId());
        msg.setSenderUserId(buyerId);
        msg.setSenderRole(buyerUser.getPrimaryRole());
        msg.setOfferedTotalInr(totalProposed);
        msg.setMessage(req.notes() != null && !req.notes().isBlank()
                ? req.notes().trim()
                : "Submitted wholesale RFQ for INR " + totalProposed);
        messageRepository.save(msg);

        notificationService.notify(
                targetFarmerId,
                "WHOLESALE_RFQ",
                "New Wholesale RFQ: " + q.getQuotationNumber(),
                bizName + " requested bulk quote worth INR " + totalProposed,
                "/app/wholesale");

        return toResponse(q);
    }

    @Transactional(readOnly = true)
    public List<QuotationResponse> listMyQuotations() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        List<QuotationEntity> list;
        if (SecurityUtils.isAdmin()) {
            list = quotationRepository.findAllByOrderByCreatedAtDesc();
        } else if (SecurityUtils.hasRole("FARMER")) {
            list = quotationRepository.findByFarmerUserIdOrderByCreatedAtDesc(userId);
        } else {
            list = quotationRepository.findByBuyerUserIdOrderByCreatedAtDesc(userId);
        }
        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public QuotationResponse getQuotation(UUID id) {
        QuotationEntity q = requireAccessibleQuotation(id);
        return toResponse(q);
    }

    @Transactional
    public QuotationResponse addMessage(UUID quotationId, QuotationMessageRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        QuotationEntity q = requireAccessibleQuotation(quotationId);
        UserEntity sender = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        QuotationMessageEntity m = new QuotationMessageEntity();
        m.setQuotationId(q.getId());
        m.setSenderUserId(userId);
        m.setSenderRole(sender.getPrimaryRole());
        m.setOfferedTotalInr(req.offeredTotalInr());
        m.setMessage(req.message().trim());
        messageRepository.save(m);

        UUID notifyTarget = userId.equals(q.getBuyerUserId()) ? q.getFarmerUserId() : q.getBuyerUserId();
        notificationService.notify(
                notifyTarget,
                "WHOLESALE_RFQ",
                "Message on " + q.getQuotationNumber(),
                req.message().trim(),
                "/app/wholesale");

        return toResponse(q);
    }

    @Transactional
    public QuotationResponse farmerSendQuote(UUID quotationId, FarmerQuoteRequest req) {
        UUID actorId = SecurityUtils.requireCurrentUserId();
        QuotationEntity q = requireAccessibleQuotation(quotationId);
        if (!q.getFarmerUserId().equals(actorId) && !SecurityUtils.isAdmin()) {
            throw new ForbiddenOperationException("Only the target farmer can submit quote pricing.");
        }
        if ("CONVERTED".equalsIgnoreCase(q.getStatus())) {
            throw new BusinessValidationException("Converted quotation cannot be modified.");
        }

        Map<UUID, QuotationItemEntity> itemsById = itemRepository.findByQuotationIdOrderByCreatedAtAsc(q.getId())
                .stream().collect(Collectors.toMap(QuotationItemEntity::getId, i -> i));

        for (FarmerQuoteItemUpdate upd : req.itemQuotes()) {
            QuotationItemEntity qi = itemsById.get(upd.quotationItemId());
            if (qi == null) {
                throw new BusinessValidationException("Quotation item not found: " + upd.quotationItemId());
            }
            qi.setQuotedUnitPriceInr(upd.quotedUnitPriceInr());
            qi.setLineTotalInr(upd.quotedUnitPriceInr().multiply(BigDecimal.valueOf(qi.getRequestedQuantity())));
            itemRepository.save(qi);
        }

        BigDecimal agreedTotal = itemRepository.findByQuotationIdOrderByCreatedAtAsc(q.getId()).stream()
                .map(QuotationItemEntity::getLineTotalInr)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        q.setTotalAgreedInr(agreedTotal);
        q.setStatus("QUOTED");
        q = quotationRepository.save(q);

        QuotationMessageEntity msg = new QuotationMessageEntity();
        msg.setQuotationId(q.getId());
        msg.setSenderUserId(actorId);
        msg.setSenderRole("FARMER");
        msg.setOfferedTotalInr(agreedTotal);
        msg.setMessage(req.message() != null && !req.message().isBlank()
                ? req.message().trim()
                : "Quoted total INR " + agreedTotal + " — ready for PO confirmation.");
        messageRepository.save(msg);

        notificationService.notify(
                q.getBuyerUserId(),
                "WHOLESALE_RFQ",
                "Farmer Quoted on " + q.getQuotationNumber(),
                "Agreed quote amount: INR " + agreedTotal,
                "/app/wholesale");

        return toResponse(q);
    }

    @Transactional
    public OrderResponse acceptAndConvertToOrder(UUID quotationId, AcceptQuotationRequest req) {
        UUID buyerId = SecurityUtils.requireCurrentUserId();
        QuotationEntity q = requireAccessibleQuotation(quotationId);
        if (!q.getBuyerUserId().equals(buyerId) && !SecurityUtils.isAdmin()) {
            throw new ForbiddenOperationException("Only the quotation buyer can convert this quotation into an order.");
        }
        if ("CONVERTED".equalsIgnoreCase(q.getStatus()) && q.getConvertedOrderId() != null) {
            return marketplaceService.getOrder(q.getConvertedOrderId());
        }

        List<QuotationItemEntity> qItems = itemRepository.findByQuotationIdOrderByCreatedAtAsc(q.getId());
        BigDecimal total = BigDecimal.ZERO;

        for (QuotationItemEntity qi : qItems) {
            int updated = productRepository.decrementStockIfAvailable(qi.getProductId(), qi.getRequestedQuantity());
            if (updated == 0) {
                throw new BusinessValidationException("Insufficient stock to fulfill quotation item: " + qi.getProductNameSnapshot());
            }
            BigDecimal effectiveUnit = qi.getQuotedUnitPriceInr() != null ? qi.getQuotedUnitPriceInr() : qi.getProposedUnitPriceInr();
            BigDecimal line = effectiveUnit.multiply(BigDecimal.valueOf(qi.getRequestedQuantity()));
            qi.setLineTotalInr(line);
            itemRepository.save(qi);
            total = total.add(line);
        }

        String deliveryMode = req.deliveryMode() != null && !req.deliveryMode().isBlank()
                ? req.deliveryMode().trim().toUpperCase()
                : q.getDeliveryMode();
        String orderNumber = "FW-PO-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        PaymentCreationResult payRes = paymentProvider.initiateOrderPayment(orderNumber, total, "INR");

        OrderEntity order = new OrderEntity();
        order.setOrderNumber(orderNumber);
        order.setUserId(q.getBuyerUserId());
        order.setDeliveryMode(deliveryMode);
        order.setStatus(payRes.orderStatus());
        order.setPaymentStatus(payRes.paymentStatus());
        order.setPaymentProvider(payRes.provider());
        order.setSubtotalInr(total);
        order.setDeliveryFeeInr(BigDecimal.ZERO);
        order.setTaxInr(BigDecimal.ZERO);
        order.setDiscountInr(BigDecimal.ZERO);
        order.setTotalAmountInr(total);
        order.setCurrency("INR");
        order.setShippingName(req.shippingName().trim());
        order.setShippingPhone(req.shippingPhone().trim());
        order.setShippingAddress(req.shippingAddress().trim());
        order.setShippingCity(req.shippingCity().trim());
        order.setShippingState(req.shippingState().trim());
        order.setShippingPostalCode(req.shippingPostalCode().trim());
        order.setNotes("Converted from wholesale RFQ " + q.getQuotationNumber());
        order = orderRepository.save(order);

        BigDecimal commPct = settingRepository.findBySettingKey("platform_commission_pct")
                .map(s -> new BigDecimal(s.getSettingValue().trim()))
                .orElse(new BigDecimal("5.00"));
        BigDecimal commAmt = total.multiply(commPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        SellerOrderEntity so = new SellerOrderEntity();
        so.setOrderId(order.getId());
        so.setSellerOrderNumber(orderNumber + "-S1");
        so.setSellerUserId(q.getFarmerUserId());
        so.setSellerType("FARMER");
        so.setSubtotalInr(total);
        so.setCommissionRatePct(commPct);
        so.setCommissionAmountInr(commAmt);
        so.setNetSellerAmountInr(total.subtract(commAmt));
        so.setDeliveryMode(deliveryMode);
        so.setStatus(payRes.orderStatus());
        so = sellerOrderRepository.save(so);

        for (QuotationItemEntity qi : qItems) {
            BigDecimal effectiveUnit = qi.getQuotedUnitPriceInr() != null ? qi.getQuotedUnitPriceInr() : qi.getProposedUnitPriceInr();
            OrderItemEntity oi = new OrderItemEntity();
            oi.setOrderId(order.getId());
            oi.setSellerOrderId(so.getId());
            oi.setSellerUserId(q.getFarmerUserId());
            oi.setSellerType("FARMER");
            oi.setProductId(qi.getProductId());
            oi.setProductNameSnapshot(qi.getProductNameSnapshot());
            oi.setUnitSnapshot(qi.getUnitSnapshot());
            oi.setUnitPriceInr(effectiveUnit);
            oi.setQuantity(qi.getRequestedQuantity());
            oi.setLineTotalInr(qi.getLineTotalInr());
            oi.setFulfillmentStatus("PENDING");
            orderItemRepository.save(oi);
        }

        PaymentEntity payment = new PaymentEntity();
        payment.setOrderId(order.getId());
        payment.setProvider(payRes.provider());
        payment.setProviderOrderId(payRes.providerOrderId());
        payment.setAmountInr(total);
        payment.setCurrency("INR");
        payment.setStatus(payRes.paymentStatus());
        payment.setStatusNote(payRes.notice());
        paymentRepository.save(payment);

        OrderStatusHistoryEntity h = new OrderStatusHistoryEntity();
        h.setOrderId(order.getId());
        h.setSellerOrderId(so.getId());
        h.setToStatus(order.getStatus());
        h.setChangedByUserId(buyerId);
        h.setReason("Converted from quotation " + q.getQuotationNumber());
        historyRepository.save(h);

        q.setTotalAgreedInr(total);
        q.setStatus("CONVERTED");
        q.setConvertedOrderId(order.getId());
        quotationRepository.save(q);

        notificationService.notify(
                q.getFarmerUserId(),
                "WHOLESALE_PO",
                "Wholesale PO Confirmed: " + orderNumber,
                "Quotation " + q.getQuotationNumber() + " converted into purchase order for INR " + total,
                "/app/farmer/store");

        return marketplaceService.buildOrderResponse(order, payRes.notice());
    }

    @Transactional(readOnly = true)
    public byte[] generateInvoicePdf(UUID quotationId) {
        QuotationResponse q = getQuotation(quotationId);
        List<String> headers = List.of("Product", "Qty", "Unit", "Unit Price (INR)", "Line Total (INR)");
        List<List<String>> rows = q.items().stream()
                .map(i -> {
                    BigDecimal unit = i.quotedUnitPriceInr() != null ? i.quotedUnitPriceInr() : i.proposedUnitPriceInr();
                    return List.of(
                            i.productName(),
                            String.valueOf(i.requestedQuantity()),
                            i.unit(),
                            String.format(Locale.ROOT, "%.2f", unit.doubleValue()),
                            String.format(Locale.ROOT, "%.2f", i.lineTotalInr().doubleValue()));
                })
                .toList();
        String subtitle = String.format(Locale.ROOT, "Invoice / Quotation #%s | Buyer: %s | Grower: %s | Status: %s",
                q.quotationNumber(),
                q.businessName() != null ? q.businessName() : q.buyerName(),
                q.farmerName(),
                q.status());
        return ExportUtils.toPdfBytes("Wholesale Business Invoice", subtitle, headers, rows,
                "Generated by FarmWise B2B Wholesale Marketplace. Agricultural primary produce is GST-exempt unless processed/branded per applicable Indian GST norms.");
    }

    // --- Recurring Orders ---

    @Transactional(readOnly = true)
    public List<RecurringOrderResponse> listRecurring() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        List<RecurringPurchaseOrderEntity> rows = SecurityUtils.hasRole("FARMER")
                ? recurringRepository.findByFarmerUserIdOrderByNextDeliveryDateAsc(userId)
                : recurringRepository.findByBuyerUserIdOrderByNextDeliveryDateAsc(userId);
        return rows.stream().map(this::toRecurringResponse).toList();
    }

    @Transactional
    public RecurringOrderResponse createRecurring(RecurringOrderRequest req) {
        UUID buyerId = SecurityUtils.requireCurrentUserId();
        ProductEntity product = productRepository.findById(req.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (product.getFarmerId() == null) {
            throw new BusinessValidationException("Recurring purchase schedules require a direct farmer produce listing.");
        }
        RecurringPurchaseOrderEntity e = new RecurringPurchaseOrderEntity();
        e.setBuyerUserId(buyerId);
        e.setFarmerUserId(product.getFarmerId());
        e.setProductId(product.getId());
        e.setProductName(product.getName());
        e.setQuantity(req.quantity());
        e.setUnit(product.getUnit());
        e.setFrequency(req.frequency().trim().toUpperCase());
        e.setNextDeliveryDate(req.nextDeliveryDate());
        e.setAgreedUnitPriceInr(req.agreedUnitPriceInr());
        e.setStatus("ACTIVE");
        e.setNotes(req.notes());
        return toRecurringResponse(recurringRepository.save(e));
    }

    @Transactional
    public RecurringOrderResponse updateRecurringStatus(UUID id, String status) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        RecurringPurchaseOrderEntity e = recurringRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recurring order not found."));
        if (!e.getBuyerUserId().equals(userId) && !e.getFarmerUserId().equals(userId) && !SecurityUtils.isAdmin()) {
            throw new ForbiddenOperationException("Not authorized to update this recurring schedule.");
        }
        e.setStatus(status.trim().toUpperCase());
        return toRecurringResponse(recurringRepository.save(e));
    }

    private QuotationEntity requireAccessibleQuotation(UUID id) {
        QuotationEntity q = quotationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        UUID current = SecurityUtils.requireCurrentUserId();
        if (!q.getBuyerUserId().equals(current) && !q.getFarmerUserId().equals(current) && !SecurityUtils.isAdmin()) {
            throw new ForbiddenOperationException("You do not have access to this quotation.");
        }
        return q;
    }

    private QuotationResponse toResponse(QuotationEntity q) {
        String buyerName = userRepository.findById(q.getBuyerUserId()).map(UserEntity::getFullName).orElse("Buyer");
        String farmerName = farmerProfileRepository.findByUserId(q.getFarmerUserId())
                .map(FarmerProfileEntity::getFarmBrandName)
                .orElseGet(() -> userRepository.findById(q.getFarmerUserId()).map(UserEntity::getFullName).orElse("Farmer"));

        List<QuotationItemDto> items = itemRepository.findByQuotationIdOrderByCreatedAtAsc(q.getId()).stream()
                .map(i -> new QuotationItemDto(
                        i.getId(), i.getProductId(), i.getProductNameSnapshot(), i.getUnitSnapshot(),
                        i.getRequestedQuantity(), i.getProposedUnitPriceInr(), i.getQuotedUnitPriceInr(), i.getLineTotalInr()))
                .toList();

        List<QuotationMessageDto> messages = messageRepository.findByQuotationIdOrderByCreatedAtAsc(q.getId()).stream()
                .map(m -> new QuotationMessageDto(
                        m.getId(), m.getSenderUserId(),
                        userRepository.findById(m.getSenderUserId()).map(UserEntity::getFullName).orElse("User"),
                        m.getSenderRole(), m.getOfferedTotalInr(), m.getMessage(), m.getCreatedAt()))
                .toList();

        return new QuotationResponse(
                q.getId(), q.getQuotationNumber(), q.getBuyerUserId(), buyerName, q.getBusinessName(),
                q.getFarmerUserId(), farmerName, q.getStatus(), q.getCurrency(),
                q.getTotalProposedInr(), q.getTotalAgreedInr(), q.getDeliveryMode(), q.getDeliveryAddress(),
                q.getValidUntil(), q.getConvertedOrderId(), q.getNotes(), items, messages, q.getCreatedAt());
    }

    private RecurringOrderResponse toRecurringResponse(RecurringPurchaseOrderEntity e) {
        String buyerName = userRepository.findById(e.getBuyerUserId()).map(UserEntity::getFullName).orElse("Buyer");
        String farmerName = userRepository.findById(e.getFarmerUserId()).map(UserEntity::getFullName).orElse("Farmer");
        return new RecurringOrderResponse(
                e.getId(), e.getBuyerUserId(), buyerName, e.getFarmerUserId(), farmerName,
                e.getProductId(), e.getProductName(), e.getQuantity(), e.getUnit(), e.getFrequency(),
                e.getNextDeliveryDate(), e.getAgreedUnitPriceInr(), e.getStatus(), e.getNotes(), e.getCreatedAt());
    }
}
