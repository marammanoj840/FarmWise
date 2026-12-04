package com.farmwise.backend.marketplace;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "orders")
public class OrderEntity extends BaseAuditEntity {

    @Column(name = "order_number", nullable = false, unique = true, length = 40)
    private String orderNumber;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "PENDING_PAYMENT_CONFIG";

    @Column(name = "payment_status", nullable = false, length = 32)
    private String paymentStatus = "UNCONFIGURED";

    @Column(name = "payment_provider", nullable = false, length = 48)
    private String paymentProvider = "unconfigured";

    @Column(name = "total_amount_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmountInr;

    @Column(name = "currency", nullable = false, length = 8)
    private String currency = "INR";

    @Column(name = "shipping_name", nullable = false, length = 120)
    private String shippingName;

    @Column(name = "shipping_phone", nullable = false, length = 32)
    private String shippingPhone;

    @Column(name = "shipping_address", nullable = false, columnDefinition = "TEXT")
    private String shippingAddress;

    @Column(name = "shipping_city", nullable = false, length = 100)
    private String shippingCity;

    @Column(name = "shipping_state", nullable = false, length = 100)
    private String shippingState;

    @Column(name = "shipping_postal_code", nullable = false, length = 20)
    private String shippingPostalCode;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "idempotency_key", length = 120)
    private String idempotencyKey;

    @Column(name = "delivery_mode", nullable = false, length = 32)
    private String deliveryMode = "FARMWISE_PARTNER";

    @Column(name = "subtotal_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal subtotalInr = BigDecimal.ZERO;

    @Column(name = "delivery_fee_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal deliveryFeeInr = BigDecimal.ZERO;

    @Column(name = "tax_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal taxInr = BigDecimal.ZERO;

    @Column(name = "discount_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal discountInr = BigDecimal.ZERO;

    public String getOrderNumber() {
        return orderNumber;
    }

    public void setOrderNumber(String orderNumber) {
        this.orderNumber = orderNumber;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public String getPaymentProvider() {
        return paymentProvider;
    }

    public void setPaymentProvider(String paymentProvider) {
        this.paymentProvider = paymentProvider;
    }

    public BigDecimal getTotalAmountInr() {
        return totalAmountInr;
    }

    public void setTotalAmountInr(BigDecimal totalAmountInr) {
        this.totalAmountInr = totalAmountInr;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public String getShippingName() {
        return shippingName;
    }

    public void setShippingName(String shippingName) {
        this.shippingName = shippingName;
    }

    public String getShippingPhone() {
        return shippingPhone;
    }

    public void setShippingPhone(String shippingPhone) {
        this.shippingPhone = shippingPhone;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(String shippingAddress) {
        this.shippingAddress = shippingAddress;
    }

    public String getShippingCity() {
        return shippingCity;
    }

    public void setShippingCity(String shippingCity) {
        this.shippingCity = shippingCity;
    }

    public String getShippingState() {
        return shippingState;
    }

    public void setShippingState(String shippingState) {
        this.shippingState = shippingState;
    }

    public String getShippingPostalCode() {
        return shippingPostalCode;
    }

    public void setShippingPostalCode(String shippingPostalCode) {
        this.shippingPostalCode = shippingPostalCode;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public String getDeliveryMode() { return deliveryMode; }
    public void setDeliveryMode(String deliveryMode) { this.deliveryMode = deliveryMode; }
    public BigDecimal getSubtotalInr() { return subtotalInr; }
    public void setSubtotalInr(BigDecimal subtotalInr) { this.subtotalInr = subtotalInr; }
    public BigDecimal getDeliveryFeeInr() { return deliveryFeeInr; }
    public void setDeliveryFeeInr(BigDecimal deliveryFeeInr) { this.deliveryFeeInr = deliveryFeeInr; }
    public BigDecimal getTaxInr() { return taxInr; }
    public void setTaxInr(BigDecimal taxInr) { this.taxInr = taxInr; }
    public BigDecimal getDiscountInr() { return discountInr; }
    public void setDiscountInr(BigDecimal discountInr) { this.discountInr = discountInr; }
}
