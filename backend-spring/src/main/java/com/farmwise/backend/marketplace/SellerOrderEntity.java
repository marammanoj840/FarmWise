package com.farmwise.backend.marketplace;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "seller_orders")
public class SellerOrderEntity extends BaseAuditEntity {

    @Column(name = "order_id", nullable = false)
    private UUID orderId;

    @Column(name = "seller_order_number", nullable = false, unique = true, length = 48)
    private String sellerOrderNumber;

    @Column(name = "seller_user_id", nullable = false)
    private UUID sellerUserId;

    @Column(name = "seller_type", nullable = false, length = 24)
    private String sellerType;

    @Column(name = "supplier_id")
    private UUID supplierId;

    @Column(name = "subtotal_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal subtotalInr;

    @Column(name = "commission_rate_pct", nullable = false, precision = 6, scale = 2)
    private BigDecimal commissionRatePct = new BigDecimal("5.00");

    @Column(name = "commission_amount_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal commissionAmountInr = BigDecimal.ZERO;

    @Column(name = "net_seller_amount_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal netSellerAmountInr;

    @Column(name = "delivery_mode", nullable = false, length = 32)
    private String deliveryMode = "FARMWISE_PARTNER";

    @Column(name = "status", nullable = false, length = 32)
    private String status = "PAYMENT_PENDING";

    @Column(name = "tracking_note", length = 500)
    private String trackingNote;

    @Column(name = "accepted_at")
    private OffsetDateTime acceptedAt;

    @Column(name = "dispatched_at")
    private OffsetDateTime dispatchedAt;

    @Column(name = "delivered_at")
    private OffsetDateTime deliveredAt;

    public UUID getOrderId() { return orderId; }
    public void setOrderId(UUID orderId) { this.orderId = orderId; }
    public String getSellerOrderNumber() { return sellerOrderNumber; }
    public void setSellerOrderNumber(String sellerOrderNumber) { this.sellerOrderNumber = sellerOrderNumber; }
    public UUID getSellerUserId() { return sellerUserId; }
    public void setSellerUserId(UUID sellerUserId) { this.sellerUserId = sellerUserId; }
    public String getSellerType() { return sellerType; }
    public void setSellerType(String sellerType) { this.sellerType = sellerType; }
    public UUID getSupplierId() { return supplierId; }
    public void setSupplierId(UUID supplierId) { this.supplierId = supplierId; }
    public BigDecimal getSubtotalInr() { return subtotalInr; }
    public void setSubtotalInr(BigDecimal subtotalInr) { this.subtotalInr = subtotalInr; }
    public BigDecimal getCommissionRatePct() { return commissionRatePct; }
    public void setCommissionRatePct(BigDecimal commissionRatePct) { this.commissionRatePct = commissionRatePct; }
    public BigDecimal getCommissionAmountInr() { return commissionAmountInr; }
    public void setCommissionAmountInr(BigDecimal commissionAmountInr) { this.commissionAmountInr = commissionAmountInr; }
    public BigDecimal getNetSellerAmountInr() { return netSellerAmountInr; }
    public void setNetSellerAmountInr(BigDecimal netSellerAmountInr) { this.netSellerAmountInr = netSellerAmountInr; }
    public String getDeliveryMode() { return deliveryMode; }
    public void setDeliveryMode(String deliveryMode) { this.deliveryMode = deliveryMode; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getTrackingNote() { return trackingNote; }
    public void setTrackingNote(String trackingNote) { this.trackingNote = trackingNote; }
    public OffsetDateTime getAcceptedAt() { return acceptedAt; }
    public void setAcceptedAt(OffsetDateTime acceptedAt) { this.acceptedAt = acceptedAt; }
    public OffsetDateTime getDispatchedAt() { return dispatchedAt; }
    public void setDispatchedAt(OffsetDateTime dispatchedAt) { this.dispatchedAt = dispatchedAt; }
    public OffsetDateTime getDeliveredAt() { return deliveredAt; }
    public void setDeliveredAt(OffsetDateTime deliveredAt) { this.deliveredAt = deliveredAt; }
}
