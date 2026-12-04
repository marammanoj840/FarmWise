package com.farmwise.backend.marketplace;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "products")
public class ProductEntity extends BaseAuditEntity {

    @Column(name = "supplier_id")
    private UUID supplierId;

    @Column(name = "seller_type", nullable = false, length = 24)
    private String sellerType = "SUPPLIER";

    @Column(name = "farmer_id")
    private UUID farmerId;

    @Column(name = "farm_id")
    private UUID farmId;

    @Column(name = "category_id", nullable = false)
    private UUID categoryId;

    @Column(name = "name", nullable = false, length = 180)
    private String name;

    @Column(name = "slug", nullable = false, unique = true, length = 200)
    private String slug;

    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "unit", nullable = false, length = 32)
    private String unit;

    @Column(name = "price_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal priceInr;

    @Column(name = "wholesale_price_inr", precision = 14, scale = 2)
    private BigDecimal wholesalePriceInr;

    @Column(name = "min_order_qty", nullable = false)
    private int minOrderQty = 1;

    @Column(name = "stock_quantity", nullable = false)
    private int stockQuantity;

    @Column(name = "brand", length = 100)
    private String brand;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "harvest_date")
    private LocalDate harvestDate;

    @Column(name = "expected_availability_date")
    private LocalDate expectedAvailabilityDate;

    @Column(name = "delivery_options", nullable = false, length = 160)
    private String deliveryOptions = "FARMER_MANAGED,FARMWISE_PARTNER,CUSTOMER_PICKUP";

    @Column(name = "is_organic_verified", nullable = false)
    private boolean organicVerified = false;

    @Column(name = "quality_grade", length = 64)
    private String qualityGrade;

    @Column(name = "district", length = 120)
    private String district;

    @Column(name = "state", length = 120)
    private String state;

    @Column(name = "avg_rating", nullable = false)
    private double avgRating = 0.0;

    @Column(name = "review_count", nullable = false)
    private int reviewCount = 0;

    @Column(name = "approval_status", nullable = false, length = 24)
    private String approvalStatus = "PENDING";

    @Column(name = "moderation_note", length = 500)
    private String moderationNote;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    public UUID getSupplierId() { return supplierId; }
    public void setSupplierId(UUID supplierId) { this.supplierId = supplierId; }
    public String getSellerType() { return sellerType; }
    public void setSellerType(String sellerType) { this.sellerType = sellerType; }
    public UUID getFarmerId() { return farmerId; }
    public void setFarmerId(UUID farmerId) { this.farmerId = farmerId; }
    public UUID getFarmId() { return farmId; }
    public void setFarmId(UUID farmId) { this.farmId = farmId; }
    public UUID getCategoryId() { return categoryId; }
    public void setCategoryId(UUID categoryId) { this.categoryId = categoryId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public BigDecimal getPriceInr() { return priceInr; }
    public void setPriceInr(BigDecimal priceInr) { this.priceInr = priceInr; }
    public BigDecimal getWholesalePriceInr() { return wholesalePriceInr; }
    public void setWholesalePriceInr(BigDecimal wholesalePriceInr) { this.wholesalePriceInr = wholesalePriceInr; }
    public int getMinOrderQty() { return minOrderQty; }
    public void setMinOrderQty(int minOrderQty) { this.minOrderQty = minOrderQty; }
    public int getStockQuantity() { return stockQuantity; }
    public void setStockQuantity(int stockQuantity) { this.stockQuantity = stockQuantity; }
    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public LocalDate getHarvestDate() { return harvestDate; }
    public void setHarvestDate(LocalDate harvestDate) { this.harvestDate = harvestDate; }
    public LocalDate getExpectedAvailabilityDate() { return expectedAvailabilityDate; }
    public void setExpectedAvailabilityDate(LocalDate expectedAvailabilityDate) { this.expectedAvailabilityDate = expectedAvailabilityDate; }
    public String getDeliveryOptions() { return deliveryOptions; }
    public void setDeliveryOptions(String deliveryOptions) { this.deliveryOptions = deliveryOptions; }
    public boolean isOrganicVerified() { return organicVerified; }
    public void setOrganicVerified(boolean organicVerified) { this.organicVerified = organicVerified; }
    public String getQualityGrade() { return qualityGrade; }
    public void setQualityGrade(String qualityGrade) { this.qualityGrade = qualityGrade; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public double getAvgRating() { return avgRating; }
    public void setAvgRating(double avgRating) { this.avgRating = avgRating; }
    public int getReviewCount() { return reviewCount; }
    public void setReviewCount(int reviewCount) { this.reviewCount = reviewCount; }
    public String getApprovalStatus() { return approvalStatus; }
    public void setApprovalStatus(String approvalStatus) { this.approvalStatus = approvalStatus; }
    public String getModerationNote() { return moderationNote; }
    public void setModerationNote(String moderationNote) { this.moderationNote = moderationNote; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
