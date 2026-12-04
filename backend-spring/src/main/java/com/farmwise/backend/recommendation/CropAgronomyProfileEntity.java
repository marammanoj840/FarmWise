package com.farmwise.backend.recommendation;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "crop_agronomy_profiles")
public class CropAgronomyProfileEntity extends BaseAuditEntity {

    @Column(name = "crop_id")
    private UUID cropId;

    @Column(name = "crop_name", nullable = false, unique = true, length = 120)
    private String cropName;

    @Column(name = "category", nullable = false, length = 64)
    private String category;

    @Column(name = "priority_states", nullable = false, length = 255)
    private String priorityStates;

    @Column(name = "suitable_soil_types", nullable = false, length = 255)
    private String suitableSoilTypes;

    @Column(name = "ph_min", nullable = false)
    private double phMin;

    @Column(name = "ph_max", nullable = false)
    private double phMax;

    @Column(name = "nitrogen_min", nullable = false)
    private double nitrogenMin;

    @Column(name = "nitrogen_max", nullable = false)
    private double nitrogenMax;

    @Column(name = "phosphorus_min", nullable = false)
    private double phosphorusMin;

    @Column(name = "phosphorus_max", nullable = false)
    private double phosphorusMax;

    @Column(name = "potassium_min", nullable = false)
    private double potassiumMin;

    @Column(name = "potassium_max", nullable = false)
    private double potassiumMax;

    @Column(name = "temp_min_c", nullable = false)
    private double tempMinC;

    @Column(name = "temp_max_c", nullable = false)
    private double tempMaxC;

    @Column(name = "rainfall_min_mm", nullable = false)
    private double rainfallMinMm;

    @Column(name = "rainfall_max_mm", nullable = false)
    private double rainfallMaxMm;

    @Column(name = "water_requirement", nullable = false, length = 32)
    private String waterRequirement;

    @Column(name = "seasons", nullable = false, length = 120)
    private String seasons;

    @Column(name = "sowing_window", nullable = false, length = 140)
    private String sowingWindow;

    @Column(name = "duration_days_min", nullable = false)
    private int durationDaysMin;

    @Column(name = "duration_days_max", nullable = false)
    private int durationDaysMax;

    @Column(name = "cost_per_acre_min_inr", nullable = false, precision = 12, scale = 2)
    private BigDecimal costPerAcreMinInr;

    @Column(name = "cost_per_acre_max_inr", nullable = false, precision = 12, scale = 2)
    private BigDecimal costPerAcreMaxInr;

    @Column(name = "yield_per_acre_min_quintal", nullable = false)
    private double yieldPerAcreMinQuintal;

    @Column(name = "yield_per_acre_max_quintal", nullable = false)
    private double yieldPerAcreMaxQuintal;

    @Column(name = "indicative_price_per_quintal_inr", nullable = false, precision = 12, scale = 2)
    private BigDecimal indicativePricePerQuintalInr;

    @Column(name = "demand_outlook", nullable = false, length = 32)
    private String demandOutlook;

    @Column(name = "nutrient_guidance", nullable = false, columnDefinition = "TEXT")
    private String nutrientGuidance;

    @Column(name = "risk_notes", nullable = false, columnDefinition = "TEXT")
    private String riskNotes;

    public UUID getCropId() { return cropId; }
    public void setCropId(UUID cropId) { this.cropId = cropId; }
    public String getCropName() { return cropName; }
    public void setCropName(String cropName) { this.cropName = cropName; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getPriorityStates() { return priorityStates; }
    public void setPriorityStates(String priorityStates) { this.priorityStates = priorityStates; }
    public String getSuitableSoilTypes() { return suitableSoilTypes; }
    public void setSuitableSoilTypes(String suitableSoilTypes) { this.suitableSoilTypes = suitableSoilTypes; }
    public double getPhMin() { return phMin; }
    public void setPhMin(double phMin) { this.phMin = phMin; }
    public double getPhMax() { return phMax; }
    public void setPhMax(double phMax) { this.phMax = phMax; }
    public double getNitrogenMin() { return nitrogenMin; }
    public void setNitrogenMin(double nitrogenMin) { this.nitrogenMin = nitrogenMin; }
    public double getNitrogenMax() { return nitrogenMax; }
    public void setNitrogenMax(double nitrogenMax) { this.nitrogenMax = nitrogenMax; }
    public double getPhosphorusMin() { return phosphorusMin; }
    public void setPhosphorusMin(double phosphorusMin) { this.phosphorusMin = phosphorusMin; }
    public double getPhosphorusMax() { return phosphorusMax; }
    public void setPhosphorusMax(double phosphorusMax) { this.phosphorusMax = phosphorusMax; }
    public double getPotassiumMin() { return potassiumMin; }
    public void setPotassiumMin(double potassiumMin) { this.potassiumMin = potassiumMin; }
    public double getPotassiumMax() { return potassiumMax; }
    public void setPotassiumMax(double potassiumMax) { this.potassiumMax = potassiumMax; }
    public double getTempMinC() { return tempMinC; }
    public void setTempMinC(double tempMinC) { this.tempMinC = tempMinC; }
    public double getTempMaxC() { return tempMaxC; }
    public void setTempMaxC(double tempMaxC) { this.tempMaxC = tempMaxC; }
    public double getRainfallMinMm() { return rainfallMinMm; }
    public void setRainfallMinMm(double rainfallMinMm) { this.rainfallMinMm = rainfallMinMm; }
    public double getRainfallMaxMm() { return rainfallMaxMm; }
    public void setRainfallMaxMm(double rainfallMaxMm) { this.rainfallMaxMm = rainfallMaxMm; }
    public String getWaterRequirement() { return waterRequirement; }
    public void setWaterRequirement(String waterRequirement) { this.waterRequirement = waterRequirement; }
    public String getSeasons() { return seasons; }
    public void setSeasons(String seasons) { this.seasons = seasons; }
    public String getSowingWindow() { return sowingWindow; }
    public void setSowingWindow(String sowingWindow) { this.sowingWindow = sowingWindow; }
    public int getDurationDaysMin() { return durationDaysMin; }
    public void setDurationDaysMin(int durationDaysMin) { this.durationDaysMin = durationDaysMin; }
    public int getDurationDaysMax() { return durationDaysMax; }
    public void setDurationDaysMax(int durationDaysMax) { this.durationDaysMax = durationDaysMax; }
    public BigDecimal getCostPerAcreMinInr() { return costPerAcreMinInr; }
    public void setCostPerAcreMinInr(BigDecimal costPerAcreMinInr) { this.costPerAcreMinInr = costPerAcreMinInr; }
    public BigDecimal getCostPerAcreMaxInr() { return costPerAcreMaxInr; }
    public void setCostPerAcreMaxInr(BigDecimal costPerAcreMaxInr) { this.costPerAcreMaxInr = costPerAcreMaxInr; }
    public double getYieldPerAcreMinQuintal() { return yieldPerAcreMinQuintal; }
    public void setYieldPerAcreMinQuintal(double yieldPerAcreMinQuintal) { this.yieldPerAcreMinQuintal = yieldPerAcreMinQuintal; }
    public double getYieldPerAcreMaxQuintal() { return yieldPerAcreMaxQuintal; }
    public void setYieldPerAcreMaxQuintal(double yieldPerAcreMaxQuintal) { this.yieldPerAcreMaxQuintal = yieldPerAcreMaxQuintal; }
    public BigDecimal getIndicativePricePerQuintalInr() { return indicativePricePerQuintalInr; }
    public void setIndicativePricePerQuintalInr(BigDecimal indicativePricePerQuintalInr) { this.indicativePricePerQuintalInr = indicativePricePerQuintalInr; }
    public String getDemandOutlook() { return demandOutlook; }
    public void setDemandOutlook(String demandOutlook) { this.demandOutlook = demandOutlook; }
    public String getNutrientGuidance() { return nutrientGuidance; }
    public void setNutrientGuidance(String nutrientGuidance) { this.nutrientGuidance = nutrientGuidance; }
    public String getRiskNotes() { return riskNotes; }
    public void setRiskNotes(String riskNotes) { this.riskNotes = riskNotes; }
}
