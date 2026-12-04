package com.farmwise.backend.wholesale;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecurringPurchaseOrderRepository extends JpaRepository<RecurringPurchaseOrderEntity, UUID> {
    List<RecurringPurchaseOrderEntity> findByBuyerUserIdOrderByNextDeliveryDateAsc(UUID buyerUserId);
    List<RecurringPurchaseOrderEntity> findByFarmerUserIdOrderByNextDeliveryDateAsc(UUID farmerUserId);
}
