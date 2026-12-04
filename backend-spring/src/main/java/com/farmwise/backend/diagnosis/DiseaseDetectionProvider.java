package com.farmwise.backend.diagnosis;

public interface DiseaseDetectionProvider {

    record DiagnosisPrediction(
            String providerName,
            boolean aiConfigured,
            String diagnosisStatus,
            String predictedIssue,
            double confidenceScore,
            String severity,
            String explanation,
            String safeGuidance,
            String recommendedNextSteps,
            String disclaimer) {
    }

    DiagnosisPrediction analyze(String cropName, String symptomsNote, String contentType, byte[] imageBytes, String imageUrl);
}
