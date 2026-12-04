package com.farmwise.backend.calendar;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "crop_calendars")
public class CropCalendarEntity extends BaseAuditEntity {

    @Column(name = "farmer_id", nullable = false)
    private UUID farmerId;

    @Column(name = "farm_id")
    private UUID farmId;

    @Column(name = "crop_name", nullable = false, length = 120)
    private String cropName;

    @Column(name = "season", nullable = false, length = 40)
    private String season;

    @Column(name = "sowing_start", nullable = false)
    private LocalDate sowingStart;

    @Column(name = "sowing_end", nullable = false)
    private LocalDate sowingEnd;

    @Column(name = "expected_harvest_start", nullable = false)
    private LocalDate expectedHarvestStart;

    @Column(name = "expected_harvest_end", nullable = false)
    private LocalDate expectedHarvestEnd;

    @Column(name = "milestones_json", nullable = false, columnDefinition = "TEXT")
    private String milestonesJson = "[]";

    @Column(name = "status", nullable = false, length = 32)
    private String status = "PLANNED";

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    public UUID getFarmerId() { return farmerId; }
    public void setFarmerId(UUID farmerId) { this.farmerId = farmerId; }
    public UUID getFarmId() { return farmId; }
    public void setFarmId(UUID farmId) { this.farmId = farmId; }
    public String getCropName() { return cropName; }
    public void setCropName(String cropName) { this.cropName = cropName; }
    public String getSeason() { return season; }
    public void setSeason(String season) { this.season = season; }
    public LocalDate getSowingStart() { return sowingStart; }
    public void setSowingStart(LocalDate sowingStart) { this.sowingStart = sowingStart; }
    public LocalDate getSowingEnd() { return sowingEnd; }
    public void setSowingEnd(LocalDate sowingEnd) { this.sowingEnd = sowingEnd; }
    public LocalDate getExpectedHarvestStart() { return expectedHarvestStart; }
    public void setExpectedHarvestStart(LocalDate expectedHarvestStart) { this.expectedHarvestStart = expectedHarvestStart; }
    public LocalDate getExpectedHarvestEnd() { return expectedHarvestEnd; }
    public void setExpectedHarvestEnd(LocalDate expectedHarvestEnd) { this.expectedHarvestEnd = expectedHarvestEnd; }
    public String getMilestonesJson() { return milestonesJson; }
    public void setMilestonesJson(String milestonesJson) { this.milestonesJson = milestonesJson; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
