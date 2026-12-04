package com.farmwise.backend.wholesale;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuotationRepository extends JpaRepository<QuotationEntity, UUID> {
    List<QuotationEntity> findByBuyerUserIdOrderByCreatedAtDesc(UUID buyerUserId);
    List<QuotationEntity> findByFarmerUserIdOrderByCreatedAtDesc(UUID farmerUserId);
    List<QuotationEntity> findAllByOrderByCreatedAtDesc();
}
