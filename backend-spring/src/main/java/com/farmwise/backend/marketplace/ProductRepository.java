package com.farmwise.backend.marketplace;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<ProductEntity, UUID> {
    Page<ProductEntity> findByApprovalStatusAndActiveTrue(String approvalStatus, Pageable pageable);

    Page<ProductEntity> findByCategoryIdAndApprovalStatusAndActiveTrue(
            UUID categoryId, String approvalStatus, Pageable pageable);

    Page<ProductEntity> findByNameContainingIgnoreCaseAndApprovalStatusAndActiveTrue(
            String name, String approvalStatus, Pageable pageable);

    List<ProductEntity> findBySupplierIdOrderByCreatedAtDesc(UUID supplierId);

    List<ProductEntity> findByFarmerIdOrderByCreatedAtDesc(UUID farmerId);

    List<ProductEntity> findByFarmerIdAndApprovalStatusAndActiveTrueOrderByCreatedAtDesc(
            UUID farmerId, String approvalStatus);

    List<ProductEntity> findByApprovalStatusAndActiveTrueOrderByCreatedAtDesc(String approvalStatus);

    Page<ProductEntity> findByApprovalStatusOrderByCreatedAtDesc(String approvalStatus, Pageable pageable);

    long countByApprovalStatus(String approvalStatus);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE ProductEntity p SET p.stockQuantity = p.stockQuantity - :qty WHERE p.id = :id AND p.stockQuantity >= :qty")
    int decrementStockIfAvailable(@Param("id") UUID id, @Param("qty") int qty);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE ProductEntity p SET p.stockQuantity = p.stockQuantity + :qty WHERE p.id = :id")
    int restoreStock(@Param("id") UUID id, @Param("qty") int qty);
}
