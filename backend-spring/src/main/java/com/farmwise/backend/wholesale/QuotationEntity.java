package com.farmwise.backend.wholesale;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "quotations")
public class QuotationEntity extends BaseAuditEntity {

    @Column(name = "quotation_number", nullable = false, unique = true, length = 48)
    private String quotationNumber;

    @Column(name = "buyer_user_id", nullable = false)
    private UUID buyerUserId;

    @Column(name = "farmer_user_id", nullable = false)
    private UUID farmerUserId;

    @Column(name = "business_name", length = 180)
    private String businessName;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "OPEN";

    @Column(name = "currency", nullable = false, length = 8)
    private String currency = "INR";

    @Column(name = "total_proposed_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalProposedInr = BigDecimal.ZERO;

    @Column(name = "total_agreed_inr", precision = 14, scale = 2)
    private BigDecimal totalAgreedInr;

    @Column(name = "delivery_mode", nullable = false, length = 32)
    private String deliveryMode = "FARMWISE_PARTNER";

    @Column(name = "delivery_address", length = 500)
    private String deliveryAddress;

    @Column(name = "valid_until")
    private LocalDate validUntil;

    @Column(name = "converted_order_id")
    private UUID convertedOrderId;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    public String getQuotationNumber() { return quotationNumber; }
    public void setQuotationNumber(String quotationNumber) { this.quotationNumber = quotationNumber; }
    public UUID getBuyerUserId() { return buyerUserId; }
    public void setBuyerUserId(UUID buyerUserId) { this.buyerUserId = buyerUserId; }
    public UUID getFarmerUserId() { return farmerUserId; }
    public void setFarmerUserId(UUID farmerUserId) { this.farmerUserId = farmerUserId; }
    public String getBusinessName() { return businessName; }
    public void setBusinessName(String businessName) { this.businessName = businessName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public BigDecimal getTotalProposedInr() { return totalProposedInr; }
    public void setTotalProposedInr(BigDecimal totalProposedInr) { this.totalProposedInr = totalProposedInr; }
    public BigDecimal getTotalAgreedInr() { return totalAgreedInr; }
    public void setTotalAgreedInr(BigDecimal totalAgreedInr) { this.totalAgreedInr = totalAgreedInr; }
    public String getDeliveryMode() { return deliveryMode; }
    public void setDeliveryMode(String deliveryMode) { this.deliveryMode = deliveryMode; }
    public String getDeliveryAddress() { return deliveryAddress; }
    public void setDeliveryAddress(String deliveryAddress) { this.deliveryAddress = deliveryAddress; }
    public LocalDate getValidUntil() { return validUntil; }
    public void setValidUntil(LocalDate validUntil) { this.validUntil = validUntil; }
    public UUID getConvertedOrderId() { return convertedOrderId; }
    public void setConvertedOrderId(UUID convertedOrderId) { this.convertedOrderId = convertedOrderId; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
