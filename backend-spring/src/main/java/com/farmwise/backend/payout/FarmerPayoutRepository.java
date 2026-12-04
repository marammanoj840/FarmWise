package com.farmwise.backend.payout;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FarmerPayoutRepository extends JpaRepository<FarmerPayoutEntity, UUID> {
    List<FarmerPayoutEntity> findBySellerUserIdOrderByCreatedAtDesc(UUID sellerUserId);
    List<FarmerPayoutEntity> findAllByOrderByCreatedAtDesc();
}
