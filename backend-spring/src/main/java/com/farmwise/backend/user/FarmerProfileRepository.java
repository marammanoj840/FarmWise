package com.farmwise.backend.user;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FarmerProfileRepository extends JpaRepository<FarmerProfileEntity, UUID> {
    Optional<FarmerProfileEntity> findByUserId(UUID userId);
    Optional<FarmerProfileEntity> findByStorefrontSlug(String storefrontSlug);
    List<FarmerProfileEntity> findByVerificationStatusOrderByAvgRatingDescCreatedAtDesc(String verificationStatus);
    List<FarmerProfileEntity> findAllByOrderByCreatedAtDesc();
}
