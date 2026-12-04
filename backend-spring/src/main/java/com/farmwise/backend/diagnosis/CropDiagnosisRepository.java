package com.farmwise.backend.diagnosis;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CropDiagnosisRepository extends JpaRepository<CropDiagnosisEntity, UUID> {
    List<CropDiagnosisEntity> findByFarmerIdOrderByCreatedAtDesc(UUID farmerId);
}
