package com.farmwise.backend.logistics;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "delivery_zones")
public class DeliveryZoneEntity extends BaseAuditEntity {

    @Column(name = "zone_name", nullable = false, length = 120)
    private String zoneName;

    @Column(name = "district", nullable = false, length = 120)
    private String district;

    @Column(name = "state", nullable = false, length = 120)
    private String state = "Telangana";

    @Column(name = "base_fee_inr", nullable = false, precision = 12, scale = 2)
    private BigDecimal baseFeeInr = new BigDecimal("49.00");

    @Column(name = "estimated_hours", nullable = false)
    private int estimatedHours = 24;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    public String getZoneName() { return zoneName; }
    public void setZoneName(String zoneName) { this.zoneName = zoneName; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public BigDecimal getBaseFeeInr() { return baseFeeInr; }
    public void setBaseFeeInr(BigDecimal baseFeeInr) { this.baseFeeInr = baseFeeInr; }
    public int getEstimatedHours() { return estimatedHours; }
    public void setEstimatedHours(int estimatedHours) { this.estimatedHours = estimatedHours; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
