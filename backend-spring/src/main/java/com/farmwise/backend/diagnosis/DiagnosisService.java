package com.farmwise.backend.diagnosis;

import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.crop.CropService;
import com.farmwise.backend.diagnosis.DiagnosisDtos.DiagnosisResponse;
import com.farmwise.backend.diagnosis.DiagnosisDtos.DiagnosisUrlRequest;
import com.farmwise.backend.diagnosis.DiseaseDetectionProvider.DiagnosisPrediction;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.farm.FarmService;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.storage.FileObjectDto;
import com.farmwise.backend.storage.StorageService;
import java.io.IOException;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class DiagnosisService {

    private static final Set<String> ALLOWED_IMAGE_MIME = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/gif");

    private final CropDiagnosisRepository diagnosisRepository;
    private final DiseaseDetectionProvider detectionProvider;
    private final StorageService storageService;
    private final FarmService farmService;
    private final CropService cropService;
    private final Clock utcClock;

    public DiagnosisService(
            CropDiagnosisRepository diagnosisRepository,
            DiseaseDetectionProvider detectionProvider,
            StorageService storageService,
            FarmService farmService,
            CropService cropService,
            Clock utcClock) {
        this.diagnosisRepository = diagnosisRepository;
        this.detectionProvider = detectionProvider;
        this.storageService = storageService;
        this.farmService = farmService;
        this.cropService = cropService;
        this.utcClock = utcClock;
    }

    @Transactional
    public DiagnosisResponse diagnoseUpload(
            String cropName,
            UUID farmId,
            UUID farmCropId,
            String symptomsNote,
            MultipartFile file) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        if (cropName == null || cropName.isBlank()) {
            throw new BusinessValidationException("Crop name is required for disease diagnosis.");
        }
        if (file == null || file.isEmpty()) {
            throw new BusinessValidationException("A leaf or crop photograph is required.");
        }
        String ct = file.getContentType();
        if (ct == null || !ALLOWED_IMAGE_MIME.contains(ct.toLowerCase())) {
            throw new BusinessValidationException("Only JPG, PNG, WEBP, or GIF crop images are accepted.");
        }
        validateOwnership(farmId, farmCropId);

        FileObjectDto stored = storageService.upload(file, "DISEASE_IMAGE", farmCropId != null ? farmCropId : farmId);
        String resolvedUrl = stored.publicUrl() != null && !stored.publicUrl().isBlank()
                ? stored.publicUrl()
                : "/api/v1/storage/files/" + stored.id();

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BusinessValidationException("Could not read uploaded image bytes.");
        }

        DiagnosisPrediction prediction = detectionProvider.analyze(
                cropName.trim(), symptomsNote, ct, bytes, resolvedUrl);
        return saveDiagnosis(farmerId, farmId, farmCropId, cropName.trim(), stored.id(), resolvedUrl, symptomsNote, prediction);
    }

    @Transactional
    public DiagnosisResponse diagnoseByUrl(DiagnosisUrlRequest req) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        validateOwnership(req.farmId(), req.farmCropId());
        DiagnosisPrediction prediction = detectionProvider.analyze(
                req.cropName().trim(), req.symptomsNote(), "image/jpeg", null, req.imageUrl().trim());
        return saveDiagnosis(
                farmerId, req.farmId(), req.farmCropId(), req.cropName().trim(),
                req.imageFileId(), req.imageUrl().trim(), req.symptomsNote(), prediction);
    }

    @Transactional(readOnly = true)
    public List<DiagnosisResponse> listMine() {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        return diagnosisRepository.findByFarmerIdOrderByCreatedAtDesc(farmerId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DiagnosisResponse getOne(UUID id) {
        CropDiagnosisEntity entity = diagnosisRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop diagnosis record not found."));
        SecurityUtils.assertOwnerOrAdmin(entity.getFarmerId(), "crop diagnosis");
        return toResponse(entity);
    }

    @Transactional
    public MessageResponse delete(UUID id) {
        CropDiagnosisEntity entity = diagnosisRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop diagnosis record not found."));
        SecurityUtils.assertOwnerOrAdmin(entity.getFarmerId(), "crop diagnosis");
        diagnosisRepository.delete(entity);
        return new MessageResponse("Crop diagnosis record deleted.", OffsetDateTime.now(utcClock));
    }

    private void validateOwnership(UUID farmId, UUID farmCropId) {
        if (farmId != null) {
            farmService.requireOwnedFarm(farmId);
        }
        if (farmCropId != null) {
            cropService.requireOwnedFarmCrop(farmCropId);
        }
    }

    private DiagnosisResponse saveDiagnosis(
            UUID farmerId,
            UUID farmId,
            UUID farmCropId,
            String cropName,
            UUID imageFileId,
            String imageUrl,
            String symptomsNote,
            DiagnosisPrediction prediction) {
        CropDiagnosisEntity entity = new CropDiagnosisEntity();
        entity.setFarmerId(farmerId);
        entity.setFarmId(farmId);
        entity.setFarmCropId(farmCropId);
        entity.setCropName(cropName);
        entity.setImageFileId(imageFileId);
        entity.setImageUrl(imageUrl);
        entity.setSymptomsNote(symptomsNote);
        entity.setProviderName(prediction.providerName());
        entity.setAiConfigured(prediction.aiConfigured());
        entity.setDiagnosisStatus(prediction.diagnosisStatus());
        entity.setPredictedIssue(prediction.predictedIssue());
        entity.setConfidenceScore(prediction.confidenceScore());
        entity.setSeverity(prediction.severity());
        entity.setExplanation(prediction.explanation());
        entity.setSafeGuidance(prediction.safeGuidance());
        entity.setRecommendedNextSteps(prediction.recommendedNextSteps());
        entity.setDisclaimer(prediction.disclaimer());
        return toResponse(diagnosisRepository.save(entity));
    }

    private DiagnosisResponse toResponse(CropDiagnosisEntity e) {
        return new DiagnosisResponse(
                e.getId(), e.getFarmId(), e.getFarmCropId(), e.getCropName(),
                e.getImageFileId(), e.getImageUrl(), e.getSymptomsNote(),
                e.getProviderName(), e.isAiConfigured(), e.getDiagnosisStatus(),
                e.getPredictedIssue(), e.getConfidenceScore(), e.getSeverity(),
                e.getExplanation(), e.getSafeGuidance(), e.getRecommendedNextSteps(),
                e.getDisclaimer(), e.getCreatedAt());
    }
}
