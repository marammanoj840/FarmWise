package com.farmwise.backend.cultivation;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "farm_labor_records")
public class FarmLaborRecordEntity extends BaseAuditEntity {

    @Column(name = "farmer_id", nullable = false)
    private UUID farmerId;

    @Column(name = "farm_id", nullable = false)
    private UUID farmId;

    @Column(name = "farm_crop_id")
    private UUID farmCropId;

    @Column(name = "work_date", nullable = false)
    private LocalDate workDate;

    @Column(name = "task_type", nullable = false, length = 80)
    private String taskType;

    @Column(name = "worker_count", nullable = false)
    private int workerCount;

    @Column(name = "hours_worked", nullable = false)
    private double hoursWorked;

    @Column(name = "wage_total_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal wageTotalInr;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    public UUID getFarmerId() { return farmerId; }
    public void setFarmerId(UUID farmerId) { this.farmerId = farmerId; }
    public UUID getFarmId() { return farmId; }
    public void setFarmId(UUID farmId) { this.farmId = farmId; }
    public UUID getFarmCropId() { return farmCropId; }
    public void setFarmCropId(UUID farmCropId) { this.farmCropId = farmCropId; }
    public LocalDate getWorkDate() { return workDate; }
    public void setWorkDate(LocalDate workDate) { this.workDate = workDate; }
    public String getTaskType() { return taskType; }
    public void setTaskType(String taskType) { this.taskType = taskType; }
    public int getWorkerCount() { return workerCount; }
    public void setWorkerCount(int workerCount) { this.workerCount = workerCount; }
    public double getHoursWorked() { return hoursWorked; }
    public void setHoursWorked(double hoursWorked) { this.hoursWorked = hoursWorked; }
    public BigDecimal getWageTotalInr() { return wageTotalInr; }
    public void setWageTotalInr(BigDecimal wageTotalInr) { this.wageTotalInr = wageTotalInr; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
