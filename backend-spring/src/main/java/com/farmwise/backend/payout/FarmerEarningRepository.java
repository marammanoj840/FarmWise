package com.farmwise.backend.payout;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FarmerEarningRepository extends JpaRepository<FarmerEarningEntity, UUID> {
    List<FarmerEarningEntity> findBySellerUserIdOrderByCreatedAtDesc(UUID sellerUserId);
    List<FarmerEarningEntity> findBySellerUserIdAndSettlementStatus(UUID sellerUserId, String settlementStatus);
    Optional<FarmerEarningEntity> findBySellerOrderId(UUID sellerOrderId);
    List<FarmerEarningEntity> findAllByOrderByCreatedAtDesc();
}
