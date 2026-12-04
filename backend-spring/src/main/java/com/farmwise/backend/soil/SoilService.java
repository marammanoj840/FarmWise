package com.farmwise.backend.soil;

import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.common.PagedResponse;
import com.farmwise.backend.crop.CropEntity;
import com.farmwise.backend.crop.CropRepository;
import com.farmwise.backend.crop.CropService;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.farm.FarmEntity;
import com.farmwise.backend.farm.FarmRepository;
import com.farmwise.backend.farm.FarmService;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.soil.SoilDtos.CropObservationRequest;
import com.farmwise.backend.soil.SoilDtos.CropObservationResponse;
import com.farmwise.backend.soil.SoilDtos.SoilHealthAssessment;
import com.farmwise.backend.soil.SoilDtos.SoilRecordRequest;
import com.farmwise.backend.soil.SoilDtos.SoilRecordResponse;
import com.farmwise.backend.soil.SoilDtos.SuitabilityCandidate;
import com.farmwise.backend.soil.SoilDtos.SuitabilityReport;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SoilService {

    public static final String OBSERVATION_DISCLAIMER =
            "Field observations and automated soil/crop insights are advisory only and NOT a certified laboratory or agronomic diagnosis. "
                    + "Consult a verified agricultural expert before applying chemical treatments.";

    private final SoilRecordRepository soilRecordRepository;
    private final CropObservationRepository observationRepository;
    private final CropKnowledgeBaseRepository knowledgeRepository;
    private final CropRepository cropRepository;
    private final FarmRepository farmRepository;
    private final FarmService farmService;
    private final CropService cropService;
    private final Clock utcClock;

    public SoilService(
            SoilRecordRepository soilRecordRepository,
            CropObservationRepository observationRepository,
            CropKnowledgeBaseRepository knowledgeRepository,
            CropRepository cropRepository,
            FarmRepository farmRepository,
            FarmService farmService,
            CropService cropService,
            Clock utcClock) {
        this.soilRecordRepository = soilRecordRepository;
        this.observationRepository = observationRepository;
        this.knowledgeRepository = knowledgeRepository;
        this.cropRepository = cropRepository;
        this.farmRepository = farmRepository;
        this.farmService = farmService;
        this.cropService = cropService;
        this.utcClock = utcClock;
    }

    @Transactional(readOnly = true)
    public PagedResponse<SoilRecordResponse> listSoilRecords(int page, int size) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        Page<SoilRecordEntity> records = soilRecordRepository.findByFarmerIdOrderByTestDateDesc(farmerId, pageable);
        Map<UUID, String> farms = farmRepository.findByFarmerId(farmerId).stream()
                .collect(Collectors.toMap(FarmEntity::getId, FarmEntity::getName));
        return PagedResponse.from(records.map(r -> toSoilResponse(r, farms.getOrDefault(r.getFarmId(), "Farm"))));
    }

    @Transactional
    public SoilRecordResponse createSoilRecord(SoilRecordRequest req) {
        FarmEntity farm = farmService.requireOwnedFarm(req.farmId());
        SoilRecordEntity entity = new SoilRecordEntity();
        entity.setFarmId(farm.getId());
        entity.setFarmerId(farm.getFarmerId());
        entity.setSoilType(req.soilType().trim());
        entity.setPh(req.ph());
        entity.setNitrogen(req.nitrogen());
        entity.setPhosphorus(req.phosphorus());
        entity.setPotassium(req.potassium());
        entity.setOrganicCarbonPct(req.organicCarbonPct());
        entity.setMoisturePct(req.moisturePct());
        entity.setEcDsM(req.ecDsM());
        entity.setFertilityRating(req.fertilityRating());
        entity.setTestDate(req.testDate());
        entity.setObservations(req.observations());
        entity = soilRecordRepository.save(entity);
        return toSoilResponse(entity, farm.getName());
    }

    @Transactional(readOnly = true)
    public SoilHealthAssessment analyzeSoilRecord(UUID recordId) {
        SoilRecordEntity record = soilRecordRepository.findById(recordId)
                .orElseThrow(() -> new ResourceNotFoundException("Soil record not found."));
        SecurityUtils.assertOwnerOrAdmin(record.getFarmerId(), "soil record");
        String farmName = farmRepository.findById(record.getFarmId()).map(FarmEntity::getName).orElse("Farm");

        double ph = record.getPh();
        String phCat = ph < 5.5 ? "Strongly Acidic"
                : (ph < 6.2 ? "Slightly Acidic"
                : (ph <= 7.5 ? "Neutral / Optimal"
                : (ph <= 8.2 ? "Slightly Alkaline" : "Strongly Alkaline")));

        String nStatus = classifyNutrient(record.getNitrogen(), 140.0, 280.0);
        String pStatus = classifyNutrient(record.getPhosphorus(), 12.0, 25.0);
        String kStatus = classifyNutrient(record.getPotassium(), 120.0, 280.0);
        String ocStatus = record.getOrganicCarbonPct() == null ? "NOT_RECORDED"
                : (record.getOrganicCarbonPct() < 0.50 ? "LOW"
                : (record.getOrganicCarbonPct() <= 0.75 ? "MEDIUM" : "HIGH"));
        String ecStatus = record.getEcDsM() == null ? "NOT_RECORDED"
                : (record.getEcDsM() < 1.0 ? "NORMAL" : (record.getEcDsM() <= 2.0 ? "SLIGHTLY_SALINE" : "SALINE_RISK"));

        List<String> guidance = new ArrayList<>();
        List<String> improvements = new ArrayList<>();

        if (ph < 6.0) {
            guidance.add("Apply agricultural lime as guided by buffer-pH test before monsoon sowing to improve Phosphorus uptake.");
        } else if (ph > 7.8) {
            guidance.add("Soil pH is alkaline; apply Gypsum and organic compost, and monitor Zinc & Iron micronutrients.");
        } else {
            guidance.add("pH (" + ph + ") is balanced for most Telangana Kharif & Rabi crops.");
        }

        if ("LOW".equals(nStatus)) {
            guidance.add("Nitrogen is low: split nitrogen applications across basal and top-dressing stages rather than single dumping.");
        } else if ("NOT_RECORDED".equals(nStatus)) {
            guidance.add("Nitrogen value missing: submit a Soil Health Card test before heavy Urea scheduling.");
        }
        if ("LOW".equals(pStatus)) {
            guidance.add("Phosphorus is low: place SSP or DAP near the root zone at sowing with PSB bio-fertilizer.");
        }
        if ("LOW".equals(kStatus)) {
            guidance.add("Potassium is low: add MOP or organic potash residues for drought tolerance and grain filling.");
        }

        if ("LOW".equals(ocStatus) || "NOT_RECORDED".equals(ocStatus)) {
            improvements.add("Incorporate 4-5 tonnes/acre FYM, vermicompost, or sunhemp green manure to raise organic carbon.");
        }
        if ("SALINE_RISK".equals(ecStatus)) {
            improvements.add("High electrical conductivity detected: improve surface drainage and leach salts with good-quality irrigation.");
        }
        improvements.add("Rotate cereals with pulses (Red Gram, Bengal Gram, Green Gram) to rebuild biological soil structure.");

        String summary = String.format(
                "%s soil at %s shows %s pH (%.1f). Nutrient status — N: %s, P: %s, K: %s, Organic Carbon: %s.",
                record.getSoilType(), farmName, phCat.toLowerCase(), ph, nStatus, pStatus, kStatus, ocStatus);

        List<String> examples = evaluateSuitability(record.getSoilType(), ph).candidates().stream()
                .map(SuitabilityCandidate::cropName)
                .limit(5)
                .toList();

        return new SoilHealthAssessment(
                record.getId(), record.getFarmId(), farmName, phCat, nStatus, pStatus, kStatus, ocStatus, ecStatus,
                summary, guidance, improvements, examples, OBSERVATION_DISCLAIMER);
    }

    @Transactional
    public MessageResponse deleteSoilRecord(UUID id) {
        SoilRecordEntity entity = soilRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Soil record not found."));
        SecurityUtils.assertOwnerOrAdmin(entity.getFarmerId(), "soil record");
        soilRecordRepository.delete(entity);
        return new MessageResponse("Soil record deleted.", OffsetDateTime.now(utcClock));
    }

    @Transactional(readOnly = true)
    public PagedResponse<CropObservationResponse> listObservations(int page, int size) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        return PagedResponse.from(
                observationRepository.findByFarmerIdOrderByObservedAtDesc(farmerId, pageable)
                        .map(this::toObservationResponse));
    }

    @Transactional
    public CropObservationResponse createObservation(CropObservationRequest req) {
        FarmEntity farm = farmService.requireOwnedFarm(req.farmId());
        if (req.farmCropId() != null) {
            cropService.requireOwnedFarmCrop(req.farmCropId());
        }
        CropObservationEntity entity = new CropObservationEntity();
        entity.setFarmId(farm.getId());
        entity.setFarmCropId(req.farmCropId());
        entity.setFarmerId(farm.getFarmerId());
        entity.setObservationType(req.observationType().trim().toUpperCase());
        entity.setSeverity(req.severity() != null && !req.severity().isBlank()
                ? req.severity().trim().toUpperCase()
                : "LOW");
        entity.setTitle(req.title().trim());
        entity.setSymptoms(req.symptoms().trim());
        entity.setAffectedAreaPct(req.affectedAreaPct());
        entity.setRecommendedAction(req.recommendedAction());
        entity.setExpertVerified(false);
        entity.setObservedAt(req.observedAt());
        return toObservationResponse(observationRepository.save(entity));
    }

    @Transactional(readOnly = true)
    public List<CropKnowledgeBaseEntity> listKnowledgeBase(String q) {
        if (q == null || q.isBlank()) {
            return knowledgeRepository.findAllByOrderByCropNameAsc();
        }
        String term = q.trim();
        return knowledgeRepository.findByCropNameContainingIgnoreCaseOrSuitableSoilTypesContainingIgnoreCase(
                term, term);
    }

    @Transactional(readOnly = true)
    public SuitabilityReport evaluateSuitability(String soilType, double ph) {
        List<CropEntity> allCrops = cropRepository.findAllByOrderByNameAsc();
        List<SuitabilityCandidate> candidates = allCrops.stream()
                .filter(c -> c.getOptimalPhMin() == null || c.getOptimalPhMax() == null
                        || (ph >= c.getOptimalPhMin() - 0.5 && ph <= c.getOptimalPhMax() + 0.5))
                .map(c -> {
                    boolean exactPh = c.getOptimalPhMin() != null && c.getOptimalPhMax() != null
                            && ph >= c.getOptimalPhMin() && ph <= c.getOptimalPhMax();
                    String note = exactPh
                            ? "pH falls within reference range; validate local climate & soil NPK before sowing."
                            : "Near boundary pH tolerance; soil amendment or local expert verification recommended.";
                    String range = (c.getOptimalPhMin() != null && c.getOptimalPhMax() != null)
                            ? c.getOptimalPhMin() + " - " + c.getOptimalPhMax()
                            : "6.0 - 7.5";
                    return new SuitabilityCandidate(
                            c.getName(),
                            c.getCategory(),
                            note,
                            c.getSeasonSuitability(),
                            range,
                            c.getWaterRequirement());
                })
                .toList();

        return new SuitabilityReport(
                soilType,
                ph,
                false,
                OBSERVATION_DISCLAIMER,
                candidates);
    }

    private SoilRecordResponse toSoilResponse(SoilRecordEntity r, String farmName) {
        return new SoilRecordResponse(
                r.getId(),
                r.getFarmId(),
                farmName,
                r.getSoilType(),
                r.getPh(),
                r.getNitrogen(),
                r.getPhosphorus(),
                r.getPotassium(),
                r.getOrganicCarbonPct(),
                r.getMoisturePct(),
                r.getEcDsM(),
                r.getFertilityRating(),
                r.getTestDate(),
                r.getObservations(),
                r.getCreatedAt());
    }

    private CropObservationResponse toObservationResponse(CropObservationEntity o) {
        return new CropObservationResponse(
                o.getId(),
                o.getFarmId(),
                o.getFarmCropId(),
                o.getObservationType(),
                o.getSeverity(),
                o.getTitle(),
                o.getSymptoms(),
                o.getAffectedAreaPct(),
                o.getRecommendedAction(),
                o.isExpertVerified(),
                o.getObservedAt(),
                OBSERVATION_DISCLAIMER);
    }

    private static String classifyNutrient(Double value, double lowMax, double medMax) {
        if (value == null) {
            return "NOT_RECORDED";
        }
        if (value < lowMax) {
            return "LOW";
        }
        if (value <= medMax) {
            return "MEDIUM";
        }
        return "HIGH";
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
