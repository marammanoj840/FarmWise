package com.farmwise.backend.recommendation;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "recommendation_items")
public class RecommendationItemEntity extends BaseAuditEntity {

    @Column(name = "recommendation_id", nullable = false)
    private UUID recommendationId;

    @Column(name = "rank_order", nullable = false)
    private int rankOrder;

    @Column(name = "crop_name", nullable = false, length = 120)
    private String cropName;

    @Column(name = "category", nullable = false, length = 64)
    private String category;

    @Column(name = "suitability_score", nullable = false)
    private int suitabilityScore;

    @Column(name = "soil_compatibility", nullable = false, length = 40)
    private String soilCompatibility;

    @Column(name = "climate_compatibility", nullable = false, length = 40)
    private String climateCompatibility;

    @Column(name = "water_compatibility", nullable = false, length = 40)
    private String waterCompatibility;

    @Column(name = "explanation", nullable = false, columnDefinition = "TEXT")
    private String explanation;

    @Column(name = "sowing_window", nullable = false, length = 140)
    private String sowingWindow;

    @Column(name = "crop_duration", nullable = false, length = 60)
    private String cropDuration;

    @Column(name = "water_requirement", nullable = false, length = 40)
    private String waterRequirement;

    @Column(name = "nutrient_requirements", nullable = false, columnDefinition = "TEXT")
    private String nutrientRequirements;

    @Column(name = "est_yield_range", nullable = false, length = 100)
    private String estYieldRange;

    @Column(name = "cultivation_cost_range", nullable = false, length = 100)
    private String cultivationCostRange;

    @Column(name = "indicative_selling_price", nullable = false, length = 100)
    private String indicativeSellingPrice;

    @Column(name = "indicative_revenue_range", nullable = false, length = 100)
    private String indicativeRevenueRange;

    @Column(name = "est_profit_range", nullable = false, length = 100)
    private String estProfitRange;

    @Column(name = "major_risks", nullable = false, columnDefinition = "TEXT")
    private String majorRisks;

    @Column(name = "limitations", nullable = false, columnDefinition = "TEXT")
    private String limitations;

    public UUID getRecommendationId() { return recommendationId; }
    public void setRecommendationId(UUID recommendationId) { this.recommendationId = recommendationId; }
    public int getRankOrder() { return rankOrder; }
    public void setRankOrder(int rankOrder) { this.rankOrder = rankOrder; }
    public String getCropName() { return cropName; }
    public void setCropName(String cropName) { this.cropName = cropName; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public int getSuitabilityScore() { return suitabilityScore; }
    public void setSuitabilityScore(int suitabilityScore) { this.suitabilityScore = suitabilityScore; }
    public String getSoilCompatibility() { return soilCompatibility; }
    public void setSoilCompatibility(String soilCompatibility) { this.soilCompatibility = soilCompatibility; }
    public String getClimateCompatibility() { return climateCompatibility; }
    public void setClimateCompatibility(String climateCompatibility) { this.climateCompatibility = climateCompatibility; }
    public String getWaterCompatibility() { return waterCompatibility; }
    public void setWaterCompatibility(String waterCompatibility) { this.waterCompatibility = waterCompatibility; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public String getSowingWindow() { return sowingWindow; }
    public void setSowingWindow(String sowingWindow) { this.sowingWindow = sowingWindow; }
    public String getCropDuration() { return cropDuration; }
    public void setCropDuration(String cropDuration) { this.cropDuration = cropDuration; }
    public String getWaterRequirement() { return waterRequirement; }
    public void setWaterRequirement(String waterRequirement) { this.waterRequirement = waterRequirement; }
    public String getNutrientRequirements() { return nutrientRequirements; }
    public void setNutrientRequirements(String nutrientRequirements) { this.nutrientRequirements = nutrientRequirements; }
    public String getEstYieldRange() { return estYieldRange; }
    public void setEstYieldRange(String estYieldRange) { this.estYieldRange = estYieldRange; }
    public String getCultivationCostRange() { return cultivationCostRange; }
    public void setCultivationCostRange(String cultivationCostRange) { this.cultivationCostRange = cultivationCostRange; }
    public String getIndicativeSellingPrice() { return indicativeSellingPrice; }
    public void setIndicativeSellingPrice(String indicativeSellingPrice) { this.indicativeSellingPrice = indicativeSellingPrice; }
    public String getIndicativeRevenueRange() { return indicativeRevenueRange; }
    public void setIndicativeRevenueRange(String indicativeRevenueRange) { this.indicativeRevenueRange = indicativeRevenueRange; }
    public String getEstProfitRange() { return estProfitRange; }
    public void setEstProfitRange(String estProfitRange) { this.estProfitRange = estProfitRange; }
    public String getMajorRisks() { return majorRisks; }
    public void setMajorRisks(String majorRisks) { this.majorRisks = majorRisks; }
    public String getLimitations() { return limitations; }
    public void setLimitations(String limitations) { this.limitations = limitations; }
}
