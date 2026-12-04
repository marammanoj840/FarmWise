package com.farmwise.backend.diagnosis;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "crop_diagnoses")
public class CropDiagnosisEntity extends BaseAuditEntity {

    @Column(name = "farmer_id", nullable = false)
    private UUID farmerId;

    @Column(name = "farm_id")
    private UUID farmId;

    @Column(name = "farm_crop_id")
    private UUID farmCropId;

    @Column(name = "crop_name", nullable = false, length = 120)
    private String cropName;

    @Column(name = "image_file_id")
    private UUID imageFileId;

    @Column(name = "image_url", nullable = false, length = 1000)
    private String imageUrl;

    @Column(name = "symptoms_note", columnDefinition = "TEXT")
    private String symptomsNote;

    @Column(name = "provider_name", nullable = false, length = 80)
    private String providerName;

    @Column(name = "ai_configured", nullable = false)
    private boolean aiConfigured = false;

    @Column(name = "diagnosis_status", nullable = false, length = 40)
    private String diagnosisStatus;

    @Column(name = "predicted_issue", nullable = false, length = 160)
    private String predictedIssue;

    @Column(name = "confidence_score", nullable = false)
    private double confidenceScore;

    @Column(name = "severity", nullable = false, length = 32)
    private String severity;

    @Column(name = "explanation", nullable = false, columnDefinition = "TEXT")
    private String explanation;

    @Column(name = "safe_guidance", nullable = false, columnDefinition = "TEXT")
    private String safeGuidance;

    @Column(name = "recommended_next_steps", nullable = false, columnDefinition = "TEXT")
    private String recommendedNextSteps;

    @Column(name = "disclaimer", nullable = false, columnDefinition = "TEXT")
    private String disclaimer;

    public UUID getFarmerId() { return farmerId; }
    public void setFarmerId(UUID farmerId) { this.farmerId = farmerId; }
    public UUID getFarmId() { return farmId; }
    public void setFarmId(UUID farmId) { this.farmId = farmId; }
    public UUID getFarmCropId() { return farmCropId; }
    public void setFarmCropId(UUID farmCropId) { this.farmCropId = farmCropId; }
    public String getCropName() { return cropName; }
    public void setCropName(String cropName) { this.cropName = cropName; }
    public UUID getImageFileId() { return imageFileId; }
    public void setImageFileId(UUID imageFileId) { this.imageFileId = imageFileId; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getSymptomsNote() { return symptomsNote; }
    public void setSymptomsNote(String symptomsNote) { this.symptomsNote = symptomsNote; }
    public String getProviderName() { return providerName; }
    public void setProviderName(String providerName) { this.providerName = providerName; }
    public boolean isAiConfigured() { return aiConfigured; }
    public void setAiConfigured(boolean aiConfigured) { this.aiConfigured = aiConfigured; }
    public String getDiagnosisStatus() { return diagnosisStatus; }
    public void setDiagnosisStatus(String diagnosisStatus) { this.diagnosisStatus = diagnosisStatus; }
    public String getPredictedIssue() { return predictedIssue; }
    public void setPredictedIssue(String predictedIssue) { this.predictedIssue = predictedIssue; }
    public double getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(double confidenceScore) { this.confidenceScore = confidenceScore; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public String getSafeGuidance() { return safeGuidance; }
    public void setSafeGuidance(String safeGuidance) { this.safeGuidance = safeGuidance; }
    public String getRecommendedNextSteps() { return recommendedNextSteps; }
    public void setRecommendedNextSteps(String recommendedNextSteps) { this.recommendedNextSteps = recommendedNextSteps; }
    public String getDisclaimer() { return disclaimer; }
    public void setDisclaimer(String disclaimer) { this.disclaimer = disclaimer; }
}
