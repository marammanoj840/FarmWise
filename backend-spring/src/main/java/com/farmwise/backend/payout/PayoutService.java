package com.farmwise.backend.payout;

import com.farmwise.backend.admin.AuditLogService;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.marketplace.OrderEntity;
import com.farmwise.backend.marketplace.OrderRepository;
import com.farmwise.backend.marketplace.PaymentEntity;
import com.farmwise.backend.marketplace.PaymentRepository;
import com.farmwise.backend.marketplace.RefundEntity;
import com.farmwise.backend.marketplace.RefundRepository;
import com.farmwise.backend.marketplace.SellerOrderEntity;
import com.farmwise.backend.notification.NotificationService;
import com.farmwise.backend.payout.PayoutDtos.CreatePayoutRequest;
import com.farmwise.backend.payout.PayoutDtos.CreateRefundRequest;
import com.farmwise.backend.payout.PayoutDtos.EarningItemDto;
import com.farmwise.backend.payout.PayoutDtos.FarmerEarningsSummaryResponse;
import com.farmwise.backend.payout.PayoutDtos.PaymentTransactionResponse;
import com.farmwise.backend.payout.PayoutDtos.PayoutResponse;
import com.farmwise.backend.payout.PayoutDtos.RefundResponse;
import com.farmwise.backend.security.FarmWiseUserPrincipal;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PayoutService {

    private final FarmerEarningRepository earningRepository;
    private final FarmerPayoutRepository payoutRepository;
    private final CommissionRepository commissionRepository;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;
    private final Clock utcClock;

    public PayoutService(
            FarmerEarningRepository earningRepository,
            FarmerPayoutRepository payoutRepository,
            CommissionRepository commissionRepository,
            OrderRepository orderRepository,
            PaymentRepository paymentRepository,
            RefundRepository refundRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            AuditLogService auditLogService,
            Clock utcClock) {
        this.earningRepository = earningRepository;
        this.payoutRepository = payoutRepository;
        this.commissionRepository = commissionRepository;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
        this.utcClock = utcClock;
    }

    @Transactional
    public void recordEarningsForSellerOrder(SellerOrderEntity sellerOrder) {
        if (earningRepository.findBySellerOrderId(sellerOrder.getId()).isPresent()) {
            return;
        }
        FarmerEarningEntity earning = new FarmerEarningEntity();
        earning.setSellerUserId(sellerOrder.getSellerUserId());
        earning.setSellerOrderId(sellerOrder.getId());
        earning.setGrossAmountInr(sellerOrder.getSubtotalInr());
        earning.setCommissionRatePct(sellerOrder.getCommissionRatePct());
        earning.setCommissionAmountInr(sellerOrder.getCommissionAmountInr());
        earning.setRefundAdjustmentInr(BigDecimal.ZERO);
        earning.setNetPayableInr(sellerOrder.getNetSellerAmountInr());
        earning.setSettlementStatus("PENDING_SETTLEMENT");
        earningRepository.save(earning);

        if (commissionRepository.findBySellerOrderId(sellerOrder.getId()).isEmpty()) {
            CommissionEntity comm = new CommissionEntity();
            comm.setSellerOrderId(sellerOrder.getId());
            comm.setGrossAmountInr(sellerOrder.getSubtotalInr());
            comm.setCommissionRatePct(sellerOrder.getCommissionRatePct());
            comm.setCommissionAmountInr(sellerOrder.getCommissionAmountInr());
            comm.setStatus("RECORDED");
            commissionRepository.save(comm);
        }
    }

    @Transactional(readOnly = true)
    public FarmerEarningsSummaryResponse getMyEarnings() {
        UUID sellerId = SecurityUtils.requireCurrentUserId();
        List<FarmerEarningEntity> list = earningRepository.findBySellerUserIdOrderByCreatedAtDesc(sellerId);
        BigDecimal gross = list.stream().map(FarmerEarningEntity::getGrossAmountInr).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal comm = list.stream().map(FarmerEarningEntity::getCommissionAmountInr).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pending = list.stream()
                .filter(e -> "PENDING_SETTLEMENT".equalsIgnoreCase(e.getSettlementStatus()))
                .map(FarmerEarningEntity::getNetPayableInr)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal settled = list.stream()
                .filter(e -> "SETTLED".equalsIgnoreCase(e.getSettlementStatus()))
                .map(FarmerEarningEntity::getNetPayableInr)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new FarmerEarningsSummaryResponse(
                gross, comm, pending, settled,
                list.stream().map(this::toEarningDto).toList());
    }

    @Transactional(readOnly = true)
    public List<PayoutResponse> getMyPayouts() {
        UUID sellerId = SecurityUtils.requireCurrentUserId();
        String name = userRepository.findById(sellerId).map(UserEntity::getFullName).orElse("Seller");
        return payoutRepository.findBySellerUserIdOrderByCreatedAtDesc(sellerId).stream()
                .map(p -> toPayoutResponse(p, name))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PayoutResponse> listAllPayouts() {
        return payoutRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(p -> toPayoutResponse(p,
                        userRepository.findById(p.getSellerUserId()).map(UserEntity::getFullName).orElse("Seller")))
                .toList();
    }

    @Transactional
    public PayoutResponse settleSellerPayout(CreatePayoutRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        List<FarmerEarningEntity> pending = earningRepository.findBySellerUserIdAndSettlementStatus(
                req.sellerUserId(), "PENDING_SETTLEMENT");
        if (pending.isEmpty()) {
            throw new BusinessValidationException("No pending settlement earnings found for this seller.");
        }
        BigDecimal total = pending.stream()
                .map(FarmerEarningEntity::getNetPayableInr)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (total.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessValidationException("Pending settlement amount must exceed zero.");
        }

        OffsetDateTime now = OffsetDateTime.now(utcClock);
        FarmerPayoutEntity payout = new FarmerPayoutEntity();
        payout.setSellerUserId(req.sellerUserId());
        payout.setPayoutReference("FW-PAYOUT-" + System.currentTimeMillis());
        payout.setAmountInr(total);
        payout.setPayoutMethod(req.payoutMethod() != null && !req.payoutMethod().isBlank()
                ? req.payoutMethod().trim().toUpperCase()
                : "BANK_TRANSFER");
        payout.setStatus("SETTLED");
        payout.setProcessedBy(actor.getUserId());
        payout.setProcessedAt(now);
        payout.setNotes(req.notes());
        payout = payoutRepository.save(payout);

        for (FarmerEarningEntity e : pending) {
            e.setSettlementStatus("SETTLED");
            e.setPayoutId(payout.getId());
        }
        earningRepository.saveAll(pending);

        notificationService.notify(
                req.sellerUserId(),
                "PAYOUT",
                "Settlement Dispatched: " + payout.getPayoutReference(),
                "INR " + total + " settled across " + pending.size() + " seller order(s).",
                "/app/farmer/store");

        auditLogService.record(
                actor.getUserId(), actor.getEmail(), "ADMIN_PAYOUT_SETTLED", "FARMER_PAYOUT",
                payout.getId().toString(), Map.of("sellerUserId", req.sellerUserId().toString(), "amountInr", total), ipAddress);

        String name = userRepository.findById(req.sellerUserId()).map(UserEntity::getFullName).orElse("Seller");
        return toPayoutResponse(payout, name);
    }

    @Transactional
    public RefundResponse issueRefund(CreateRefundRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        OrderEntity order = orderRepository.findById(req.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        if (req.amountInr().compareTo(order.getTotalAmountInr()) > 0) {
            throw new BusinessValidationException("Refund amount cannot exceed total order amount.");
        }
        PaymentEntity payment = paymentRepository.findFirstByOrderIdOrderByCreatedAtDesc(order.getId()).orElse(null);

        OffsetDateTime now = OffsetDateTime.now(utcClock);
        RefundEntity refund = new RefundEntity();
        refund.setPaymentId(payment != null ? payment.getId() : null);
        refund.setOrderId(order.getId());
        refund.setSellerOrderId(req.sellerOrderId());
        refund.setAmountInr(req.amountInr());
        refund.setReason(req.reason().trim());
        refund.setStatus("PROCESSED");
        refund.setProviderRefundId("rfnd_fw_" + System.currentTimeMillis());
        refund.setProcessedBy(actor.getUserId());
        refund.setProcessedAt(now);
        refund = refundRepository.save(refund);

        if (req.sellerOrderId() != null) {
            earningRepository.findBySellerOrderId(req.sellerOrderId()).ifPresent(earning -> {
                earning.setRefundAdjustmentInr(earning.getRefundAdjustmentInr().add(req.amountInr()));
                BigDecimal adjusted = earning.getNetPayableInr().subtract(req.amountInr()).max(BigDecimal.ZERO);
                earning.setNetPayableInr(adjusted);
                earningRepository.save(earning);
            });
        }

        order.setPaymentStatus("REFUNDED");
        orderRepository.save(order);

        notificationService.notify(
                order.getUserId(),
                "ORDER_UPDATE",
                "Refund Issued for " + order.getOrderNumber(),
                "Refund of INR " + req.amountInr() + " recorded: " + req.reason(),
                "/app/buyer");

        auditLogService.record(
                actor.getUserId(), actor.getEmail(), "ADMIN_REFUND_ISSUED", "REFUND",
                refund.getId().toString(), Map.of("orderId", order.getId().toString(), "amountInr", req.amountInr()), ipAddress);

        return toRefundResponse(refund);
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> listRefunds() {
        return refundRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toRefundResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentTransactionResponse> listPayments() {
        List<PaymentEntity> payments = paymentRepository.findAllByOrderByCreatedAtDesc();
        Map<UUID, OrderEntity> ordersById = orderRepository.findAllById(
                payments.stream().map(PaymentEntity::getOrderId).collect(Collectors.toSet()))
                .stream()
                .collect(Collectors.toMap(OrderEntity::getId, Function.identity()));
        return payments.stream()
                .map(p -> {
                    OrderEntity o = ordersById.get(p.getOrderId());
                    return new PaymentTransactionResponse(
                            p.getId(),
                            p.getOrderId(),
                            o != null ? o.getOrderNumber() : p.getOrderId().toString(),
                            p.getProvider(),
                            p.getProviderOrderId(),
                            p.getProviderPaymentId(),
                            p.getAmountInr(),
                            p.getCurrency(),
                            p.getStatus(),
                            p.isSignatureVerified(),
                            p.getStatusNote(),
                            p.getCreatedAt());
                })
                .toList();
    }

    private EarningItemDto toEarningDto(FarmerEarningEntity e) {
        return new EarningItemDto(
                e.getId(), e.getSellerOrderId(), e.getGrossAmountInr(),
                e.getCommissionRatePct(), e.getCommissionAmountInr(), e.getRefundAdjustmentInr(),
                e.getNetPayableInr(), e.getSettlementStatus(), e.getPayoutId(), e.getCreatedAt());
    }

    private PayoutResponse toPayoutResponse(FarmerPayoutEntity p, String name) {
        return new PayoutResponse(
                p.getId(), p.getSellerUserId(), name, p.getPayoutReference(),
                p.getAmountInr(), p.getPayoutMethod(), p.getStatus(),
                p.getProcessedAt(), p.getNotes(), p.getCreatedAt());
    }

    private RefundResponse toRefundResponse(RefundEntity r) {
        return new RefundResponse(
                r.getId(), r.getOrderId(), r.getSellerOrderId(), r.getAmountInr(),
                r.getReason(), r.getStatus(), r.getProviderRefundId(),
                r.getProcessedAt(), r.getCreatedAt());
    }
}
