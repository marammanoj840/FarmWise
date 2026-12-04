package com.farmwise.backend.recommendation;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "crop_recommendations")
public class CropRecommendationEntity extends BaseAuditEntity {

    @Column(name = "farmer_id", nullable = false)
    private UUID farmerId;

    @Column(name = "farm_id")
    private UUID farmId;

    @Column(name = "state", nullable = false, length = 120)
    private String state;

    @Column(name = "district", nullable = false, length = 120)
    private String district;

    @Column(name = "mandal", length = 120)
    private String mandal;

    @Column(name = "village", length = 120)
    private String village;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "farm_size", nullable = false)
    private double farmSize;

    @Column(name = "area_unit", nullable = false, length = 24)
    private String areaUnit = "ACRES";

    @Column(name = "soil_type", nullable = false, length = 80)
    private String soilType;

    @Column(name = "soil_ph")
    private Double soilPh;

    @Column(name = "nitrogen")
    private Double nitrogen;

    @Column(name = "phosphorus")
    private Double phosphorus;

    @Column(name = "potassium")
    private Double potassium;

    @Column(name = "ec_ds_m")
    private Double ecDsM;

    @Column(name = "organic_carbon_pct")
    private Double organicCarbonPct;

    @Column(name = "previous_crop", length = 120)
    private String previousCrop;

    @Column(name = "current_crop", length = 120)
    private String currentCrop;

    @Column(name = "irrigation_available", nullable = false)
    private boolean irrigationAvailable = true;

    @Column(name = "water_source", length = 80)
    private String waterSource;

    @Column(name = "water_availability", length = 40)
    private String waterAvailability;

    @Column(name = "irrigation_method", length = 80)
    private String irrigationMethod;

    @Column(name = "season", nullable = false, length = 40)
    private String season;

    @Column(name = "planned_sowing_date")
    private LocalDate plannedSowingDate;

    @Column(name = "budget_inr", precision = 14, scale = 2)
    private BigDecimal budgetInr;

    @Column(name = "investment_preference", nullable = false, length = 40)
    private String investmentPreference = "BALANCED";

    @Column(name = "risk_preference", nullable = false, length = 40)
    private String riskPreference = "MODERATE";

    @Column(name = "labor_availability", nullable = false, length = 40)
    private String laborAvailability = "MODERATE";

    @Column(name = "weather_summary", length = 500)
    private String weatherSummary;

    @Column(name = "weather_provider", length = 80)
    private String weatherProvider;

    @Column(name = "missing_data_notes", columnDefinition = "TEXT")
    private String missingDataNotes;

    @Column(name = "assumptions_json", nullable = false, columnDefinition = "TEXT")
    private String assumptionsJson = "[]";

    @Column(name = "data_sources_json", nullable = false, columnDefinition = "TEXT")
    private String dataSourcesJson = "[]";

    @Column(name = "disclaimer", nullable = false, columnDefinition = "TEXT")
    private String disclaimer;

    public UUID getFarmerId() { return farmerId; }
    public void setFarmerId(UUID farmerId) { this.farmerId = farmerId; }
    public UUID getFarmId() { return farmId; }
    public void setFarmId(UUID farmId) { this.farmId = farmId; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getMandal() { return mandal; }
    public void setMandal(String mandal) { this.mandal = mandal; }
    public String getVillage() { return village; }
    public void setVillage(String village) { this.village = village; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public double getFarmSize() { return farmSize; }
    public void setFarmSize(double farmSize) { this.farmSize = farmSize; }
    public String getAreaUnit() { return areaUnit; }
    public void setAreaUnit(String areaUnit) { this.areaUnit = areaUnit; }
    public String getSoilType() { return soilType; }
    public void setSoilType(String soilType) { this.soilType = soilType; }
    public Double getSoilPh() { return soilPh; }
    public void setSoilPh(Double soilPh) { this.soilPh = soilPh; }
    public Double getNitrogen() { return nitrogen; }
    public void setNitrogen(Double nitrogen) { this.nitrogen = nitrogen; }
    public Double getPhosphorus() { return phosphorus; }
    public void setPhosphorus(Double phosphorus) { this.phosphorus = phosphorus; }
    public Double getPotassium() { return potassium; }
    public void setPotassium(Double potassium) { this.potassium = potassium; }
    public Double getEcDsM() { return ecDsM; }
    public void setEcDsM(Double ecDsM) { this.ecDsM = ecDsM; }
    public Double getOrganicCarbonPct() { return organicCarbonPct; }
    public void setOrganicCarbonPct(Double organicCarbonPct) { this.organicCarbonPct = organicCarbonPct; }
    public String getPreviousCrop() { return previousCrop; }
    public void setPreviousCrop(String previousCrop) { this.previousCrop = previousCrop; }
    public String getCurrentCrop() { return currentCrop; }
    public void setCurrentCrop(String currentCrop) { this.currentCrop = currentCrop; }
    public boolean isIrrigationAvailable() { return irrigationAvailable; }
    public void setIrrigationAvailable(boolean irrigationAvailable) { this.irrigationAvailable = irrigationAvailable; }
    public String getWaterSource() { return waterSource; }
    public void setWaterSource(String waterSource) { this.waterSource = waterSource; }
    public String getWaterAvailability() { return waterAvailability; }
    public void setWaterAvailability(String waterAvailability) { this.waterAvailability = waterAvailability; }
    public String getIrrigationMethod() { return irrigationMethod; }
    public void setIrrigationMethod(String irrigationMethod) { this.irrigationMethod = irrigationMethod; }
    public String getSeason() { return season; }
    public void setSeason(String season) { this.season = season; }
    public LocalDate getPlannedSowingDate() { return plannedSowingDate; }
    public void setPlannedSowingDate(LocalDate plannedSowingDate) { this.plannedSowingDate = plannedSowingDate; }
    public BigDecimal getBudgetInr() { return budgetInr; }
    public void setBudgetInr(BigDecimal budgetInr) { this.budgetInr = budgetInr; }
    public String getInvestmentPreference() { return investmentPreference; }
    public void setInvestmentPreference(String investmentPreference) { this.investmentPreference = investmentPreference; }
    public String getRiskPreference() { return riskPreference; }
    public void setRiskPreference(String riskPreference) { this.riskPreference = riskPreference; }
    public String getLaborAvailability() { return laborAvailability; }
    public void setLaborAvailability(String laborAvailability) { this.laborAvailability = laborAvailability; }
    public String getWeatherSummary() { return weatherSummary; }
    public void setWeatherSummary(String weatherSummary) { this.weatherSummary = weatherSummary; }
    public String getWeatherProvider() { return weatherProvider; }
    public void setWeatherProvider(String weatherProvider) { this.weatherProvider = weatherProvider; }
    public String getMissingDataNotes() { return missingDataNotes; }
    public void setMissingDataNotes(String missingDataNotes) { this.missingDataNotes = missingDataNotes; }
    public String getAssumptionsJson() { return assumptionsJson; }
    public void setAssumptionsJson(String assumptionsJson) { this.assumptionsJson = assumptionsJson; }
    public String getDataSourcesJson() { return dataSourcesJson; }
    public void setDataSourcesJson(String dataSourcesJson) { this.dataSourcesJson = dataSourcesJson; }
    public String getDisclaimer() { return disclaimer; }
    public void setDisclaimer(String disclaimer) { this.disclaimer = disclaimer; }
}
