package com.farmwise.backend.user;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "farmer_profiles")
public class FarmerProfileEntity extends BaseAuditEntity {

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "farm_brand_name", nullable = false, length = 160)
    private String farmBrandName;

    @Column(name = "storefront_slug", nullable = false, unique = true, length = 180)
    private String storefrontSlug;

    @Column(name = "tagline", length = 240)
    private String tagline;

    @Column(name = "bio", columnDefinition = "TEXT")
    private String bio;

    @Column(name = "village", length = 120)
    private String village;

    @Column(name = "mandal", length = 120)
    private String mandal;

    @Column(name = "district", length = 120)
    private String district;

    @Column(name = "state", nullable = false, length = 120)
    private String state = "Telangana";

    @Column(name = "farming_practices", length = 255)
    private String farmingPractices;

    @Column(name = "banner_image_url", length = 500)
    private String bannerImageUrl;

    @Column(name = "verification_status", nullable = false, length = 24)
    private String verificationStatus = "PENDING";

    @Column(name = "verified_by")
    private UUID verifiedBy;

    @Column(name = "verified_at")
    private OffsetDateTime verifiedAt;

    @Column(name = "verification_notes", length = 500)
    private String verificationNotes;

    @Column(name = "verification_document_url", length = 500)
    private String verificationDocumentUrl;

    @Column(name = "organic_certified", nullable = false)
    private boolean organicCertified = false;

    @Column(name = "supports_farmer_delivery", nullable = false)
    private boolean supportsFarmerDelivery = true;

    @Column(name = "supports_farmgate_pickup", nullable = false)
    private boolean supportsFarmgatePickup = true;

    @Column(name = "avg_rating", nullable = false)
    private double avgRating = 0.0;

    @Column(name = "review_count", nullable = false)
    private int reviewCount = 0;

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getFarmBrandName() { return farmBrandName; }
    public void setFarmBrandName(String farmBrandName) { this.farmBrandName = farmBrandName; }
    public String getStorefrontSlug() { return storefrontSlug; }
    public void setStorefrontSlug(String storefrontSlug) { this.storefrontSlug = storefrontSlug; }
    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getVillage() { return village; }
    public void setVillage(String village) { this.village = village; }
    public String getMandal() { return mandal; }
    public void setMandal(String mandal) { this.mandal = mandal; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getFarmingPractices() { return farmingPractices; }
    public void setFarmingPractices(String farmingPractices) { this.farmingPractices = farmingPractices; }
    public String getBannerImageUrl() { return bannerImageUrl; }
    public void setBannerImageUrl(String bannerImageUrl) { this.bannerImageUrl = bannerImageUrl; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
    public UUID getVerifiedBy() { return verifiedBy; }
    public void setVerifiedBy(UUID verifiedBy) { this.verifiedBy = verifiedBy; }
    public OffsetDateTime getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(OffsetDateTime verifiedAt) { this.verifiedAt = verifiedAt; }
    public String getVerificationNotes() { return verificationNotes; }
    public void setVerificationNotes(String verificationNotes) { this.verificationNotes = verificationNotes; }
    public String getVerificationDocumentUrl() { return verificationDocumentUrl; }
    public void setVerificationDocumentUrl(String verificationDocumentUrl) { this.verificationDocumentUrl = verificationDocumentUrl; }
    public boolean isOrganicCertified() { return organicCertified; }
    public void setOrganicCertified(boolean organicCertified) { this.organicCertified = organicCertified; }
    public boolean isSupportsFarmerDelivery() { return supportsFarmerDelivery; }
    public void setSupportsFarmerDelivery(boolean supportsFarmerDelivery) { this.supportsFarmerDelivery = supportsFarmerDelivery; }
    public boolean isSupportsFarmgatePickup() { return supportsFarmgatePickup; }
    public void setSupportsFarmgatePickup(boolean supportsFarmgatePickup) { this.supportsFarmgatePickup = supportsFarmgatePickup; }
    public double getAvgRating() { return avgRating; }
    public void setAvgRating(double avgRating) { this.avgRating = avgRating; }
    public int getReviewCount() { return reviewCount; }
    public void setReviewCount(int reviewCount) { this.reviewCount = reviewCount; }
}
