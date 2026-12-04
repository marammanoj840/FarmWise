package com.farmwise.backend.user;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "delivery_partner_profiles")
public class DeliveryPartnerProfileEntity extends BaseAuditEntity {

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "vehicle_type", nullable = false, length = 60)
    private String vehicleType = "MINI_TRUCK";

    @Column(name = "vehicle_number", length = 40)
    private String vehicleNumber;

    @Column(name = "service_districts", nullable = false, length = 500)
    private String serviceDistricts = "Hyderabad, Warangal, Karimnagar";

    @Column(name = "city", length = 120)
    private String city;

    @Column(name = "state", nullable = false, length = 120)
    private String state = "Telangana";

    @Column(name = "verification_status", nullable = false, length = 24)
    private String verificationStatus = "PENDING";

    @Column(name = "is_available", nullable = false)
    private boolean available = true;

    @Column(name = "completed_deliveries", nullable = false)
    private int completedDeliveries = 0;

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public String getVehicleNumber() { return vehicleNumber; }
    public void setVehicleNumber(String vehicleNumber) { this.vehicleNumber = vehicleNumber; }
    public String getServiceDistricts() { return serviceDistricts; }
    public void setServiceDistricts(String serviceDistricts) { this.serviceDistricts = serviceDistricts; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
    public int getCompletedDeliveries() { return completedDeliveries; }
    public void setCompletedDeliveries(int completedDeliveries) { this.completedDeliveries = completedDeliveries; }
}
