package com.farmwise.backend.wholesale;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "recurring_purchase_orders")
public class RecurringPurchaseOrderEntity extends BaseAuditEntity {

    @Column(name = "buyer_user_id", nullable = false)
    private UUID buyerUserId;

    @Column(name = "farmer_user_id", nullable = false)
    private UUID farmerUserId;

    @Column(name = "product_id", nullable = false)
    private UUID productId;

    @Column(name = "product_name", nullable = false, length = 180)
    private String productName;

    @Column(name = "quantity", nullable = false)
    private int quantity;

    @Column(name = "unit", nullable = false, length = 32)
    private String unit;

    @Column(name = "frequency", nullable = false, length = 32)
    private String frequency = "MONTHLY";

    @Column(name = "next_delivery_date", nullable = false)
    private LocalDate nextDeliveryDate;

    @Column(name = "agreed_unit_price_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal agreedUnitPriceInr;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "ACTIVE";

    @Column(name = "notes", length = 500)
    private String notes;

    public UUID getBuyerUserId() { return buyerUserId; }
    public void setBuyerUserId(UUID buyerUserId) { this.buyerUserId = buyerUserId; }
    public UUID getFarmerUserId() { return farmerUserId; }
    public void setFarmerUserId(UUID farmerUserId) { this.farmerUserId = farmerUserId; }
    public UUID getProductId() { return productId; }
    public void setProductId(UUID productId) { this.productId = productId; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }
    public LocalDate getNextDeliveryDate() { return nextDeliveryDate; }
    public void setNextDeliveryDate(LocalDate nextDeliveryDate) { this.nextDeliveryDate = nextDeliveryDate; }
    public BigDecimal getAgreedUnitPriceInr() { return agreedUnitPriceInr; }
    public void setAgreedUnitPriceInr(BigDecimal agreedUnitPriceInr) { this.agreedUnitPriceInr = agreedUnitPriceInr; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
