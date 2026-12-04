package com.farmwise.backend.user;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "business_profiles")
public class BusinessProfileEntity extends BaseAuditEntity {

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "business_name", nullable = false, length = 180)
    private String businessName;

    @Column(name = "business_type", nullable = false, length = 60)
    private String businessType = "WHOLESALER";

    @Column(name = "gstin", length = 32)
    private String gstin;

    @Column(name = "fssai_license", length = 40)
    private String fssaiLicense;

    @Column(name = "contact_person", length = 120)
    private String contactPerson;

    @Column(name = "city", length = 120)
    private String city;

    @Column(name = "district", length = 120)
    private String district;

    @Column(name = "state", nullable = false, length = 120)
    private String state = "Telangana";

    @Column(name = "verification_status", nullable = false, length = 24)
    private String verificationStatus = "PENDING";

    @Column(name = "verified_at")
    private OffsetDateTime verifiedAt;

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getBusinessName() { return businessName; }
    public void setBusinessName(String businessName) { this.businessName = businessName; }
    public String getBusinessType() { return businessType; }
    public void setBusinessType(String businessType) { this.businessType = businessType; }
    public String getGstin() { return gstin; }
    public void setGstin(String gstin) { this.gstin = gstin; }
    public String getFssaiLicense() { return fssaiLicense; }
    public void setFssaiLicense(String fssaiLicense) { this.fssaiLicense = fssaiLicense; }
    public String getContactPerson() { return contactPerson; }
    public void setContactPerson(String contactPerson) { this.contactPerson = contactPerson; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
    public OffsetDateTime getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(OffsetDateTime verifiedAt) { this.verifiedAt = verifiedAt; }
}
