package com.farmwise.backend.recommendation;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecommendationItemRepository extends JpaRepository<RecommendationItemEntity, UUID> {
    List<RecommendationItemEntity> findByRecommendationIdOrderByRankOrderAsc(UUID recommendationId);
}
