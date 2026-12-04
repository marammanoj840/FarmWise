package com.farmwise.backend.diagnosis;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.UUID;

public final class DiagnosisDtos {

    private DiagnosisDtos() {
    }

    public record DiagnosisUrlRequest(
            UUID farmId,
            UUID farmCropId,
            @NotBlank @Size(max = 120) String cropName,
            UUID imageFileId,
            @NotBlank @Size(max = 1000) String imageUrl,
            @Size(max = 2000) String symptomsNote) {
    }

    public record DiagnosisResponse(
            UUID id,
            UUID farmId,
            UUID farmCropId,
            String cropName,
            UUID imageFileId,
            String imageUrl,
            String symptomsNote,
            String providerName,
            boolean aiConfigured,
            String diagnosisStatus,
            String predictedIssue,
            double confidenceScore,
            String severity,
            String explanation,
            String safeGuidance,
            String recommendedNextSteps,
            String disclaimer,
            OffsetDateTime createdAt) {
    }
}
