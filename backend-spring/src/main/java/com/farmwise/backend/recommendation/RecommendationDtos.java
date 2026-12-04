package com.farmwise.backend.recommendation;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class RecommendationDtos {

    private RecommendationDtos() {
    }

    public record RecommendationRequest(
            UUID farmId,
            @NotBlank @Size(max = 120) String state,
            @NotBlank @Size(max = 120) String district,
            @Size(max = 120) String mandal,
            @Size(max = 120) String village,
            Double latitude,
            Double longitude,
            @NotNull @DecimalMin("0.1") Double farmSize,
            @Size(max = 24) String areaUnit,
            @NotBlank @Size(max = 80) String soilType,
            Double soilPh,
            Double nitrogen,
            Double phosphorus,
            Double potassium,
            Double ecDsM,
            Double organicCarbonPct,
            @Size(max = 120) String previousCrop,
            @Size(max = 120) String currentCrop,
            Boolean irrigationAvailable,
            @Size(max = 80) String waterSource,
            @Size(max = 40) String waterAvailability,
            @Size(max = 80) String irrigationMethod,
            @NotBlank @Size(max = 40) String season,
            LocalDate plannedSowingDate,
            @DecimalMin("0.00") BigDecimal budgetInr,
            @Size(max = 40) String investmentPreference,
            @Size(max = 40) String riskPreference,
            @Size(max = 40) String laborAvailability) {
    }

    public record RecommendationItemDto(
            UUID id,
            int rankOrder,
            String cropName,
            String category,
            int suitabilityScore,
            String soilCompatibility,
            String climateCompatibility,
            String waterCompatibility,
            String explanation,
            String sowingWindow,
            String cropDuration,
            String waterRequirement,
            String nutrientRequirements,
            String estYieldRange,
            String cultivationCostRange,
            String indicativeSellingPrice,
            String indicativeRevenueRange,
            String estProfitRange,
            String majorRisks,
            String limitations) {
    }

    public record RecommendationResponse(
            UUID id,
            UUID farmId,
            String state,
            String district,
            String mandal,
            String village,
            Double latitude,
            Double longitude,
            double farmSize,
            String areaUnit,
            String soilType,
            Double soilPh,
            Double nitrogen,
            Double phosphorus,
            Double potassium,
            Double ecDsM,
            Double organicCarbonPct,
            String previousCrop,
            String currentCrop,
            boolean irrigationAvailable,
            String waterSource,
            String waterAvailability,
            String irrigationMethod,
            String season,
            LocalDate plannedSowingDate,
            BigDecimal budgetInr,
            String investmentPreference,
            String riskPreference,
            String laborAvailability,
            String weatherSummary,
            String weatherProvider,
            String missingDataNotes,
            List<String> assumptions,
            List<String> dataSources,
            String disclaimer,
            List<RecommendationItemDto> recommendations,
            OffsetDateTime createdAt) {
    }

    public record RecommendationCompareResponse(
            List<RecommendationResponse> reports,
            String comparisonNote) {
    }

    public record AgronomyProfileSummary(
            UUID id,
            String cropName,
            String category,
            String priorityStates,
            String suitableSoilTypes,
            String waterRequirement,
            String seasons,
            String sowingWindow,
            int durationDaysMin,
            int durationDaysMax) {
    }

    public record WeatherRefreshResponse(
            boolean weatherChanged,
            String statusMessage,
            RecommendationResponse updatedRecommendation) {
    }
}
