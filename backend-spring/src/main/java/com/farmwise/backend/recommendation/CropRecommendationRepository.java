package com.farmwise.backend.recommendation;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CropRecommendationRepository extends JpaRepository<CropRecommendationEntity, UUID> {
    List<CropRecommendationEntity> findByFarmerIdOrderByCreatedAtDesc(UUID farmerId);
}
