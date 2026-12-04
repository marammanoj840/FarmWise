package com.farmwise.backend.logistics;

import com.farmwise.backend.admin.AuditLogService;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ForbiddenOperationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.logistics.LogisticsDtos.AssignDeliveryRequest;
import com.farmwise.backend.logistics.LogisticsDtos.DeliveryAssignmentResponse;
import com.farmwise.backend.logistics.LogisticsDtos.DeliveryHistoryItem;
import com.farmwise.backend.logistics.LogisticsDtos.DeliveryProofDto;
import com.farmwise.backend.logistics.LogisticsDtos.DeliveryProofRequest;
import com.farmwise.backend.logistics.LogisticsDtos.DeliveryZoneResponse;
import com.farmwise.backend.logistics.LogisticsDtos.UpdateDeliveryStatusRequest;
import com.farmwise.backend.marketplace.OrderEntity;
import com.farmwise.backend.marketplace.OrderRepository;
import com.farmwise.backend.marketplace.OrderStatusHistoryEntity;
import com.farmwise.backend.marketplace.OrderStatusHistoryRepository;
import com.farmwise.backend.marketplace.SellerOrderEntity;
import com.farmwise.backend.marketplace.SellerOrderRepository;
import com.farmwise.backend.notification.NotificationService;
import com.farmwise.backend.payout.PayoutService;
import com.farmwise.backend.security.FarmWiseUserPrincipal;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.storage.FileObjectDto;
import com.farmwise.backend.storage.StorageService;
import com.farmwise.backend.user.DeliveryPartnerProfileRepository;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class LogisticsService {

    private static final Set<String> VALID_DELIVERY_STATUSES = Set.of(
            "ASSIGNED", "PICKUP_SCHEDULED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED");

    private final DeliveryZoneRepository zoneRepository;
    private final DeliveryAssignmentRepository assignmentRepository;
    private final DeliveryStatusHistoryRepository historyRepository;
    private final DeliveryProofRepository proofRepository;
    private final SellerOrderRepository sellerOrderRepository;
    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository orderStatusHistoryRepository;
    private final DeliveryPartnerProfileRepository partnerProfileRepository;
    private final UserRepository userRepository;
    private final StorageService storageService;
    private final PayoutService payoutService;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;
    private final Clock utcClock;

    public LogisticsService(
            DeliveryZoneRepository zoneRepository,
            DeliveryAssignmentRepository assignmentRepository,
            DeliveryStatusHistoryRepository historyRepository,
            DeliveryProofRepository proofRepository,
            SellerOrderRepository sellerOrderRepository,
            OrderRepository orderRepository,
            OrderStatusHistoryRepository orderStatusHistoryRepository,
            DeliveryPartnerProfileRepository partnerProfileRepository,
            UserRepository userRepository,
            StorageService storageService,
            PayoutService payoutService,
            NotificationService notificationService,
            AuditLogService auditLogService,
            Clock utcClock) {
        this.zoneRepository = zoneRepository;
        this.assignmentRepository = assignmentRepository;
        this.historyRepository = historyRepository;
        this.proofRepository = proofRepository;
        this.sellerOrderRepository = sellerOrderRepository;
        this.orderRepository = orderRepository;
        this.orderStatusHistoryRepository = orderStatusHistoryRepository;
        this.partnerProfileRepository = partnerProfileRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.payoutService = payoutService;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
        this.utcClock = utcClock;
    }

    @Transactional(readOnly = true)
    public List<DeliveryZoneResponse> listZones() {
        return zoneRepository.findByActiveTrueOrderByStateAscDistrictAsc().stream()
                .map(z -> new DeliveryZoneResponse(
                        z.getId(), z.getZoneName(), z.getDistrict(), z.getState(),
                        z.getBaseFeeInr(), z.getEstimatedHours(), z.isActive()))
                .toList();
    }

    @Transactional
    public DeliveryAssignmentResponse assignDelivery(AssignDeliveryRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        SellerOrderEntity so = sellerOrderRepository.findById(req.sellerOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Seller order not found."));
        OrderEntity order = orderRepository.findById(so.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Parent order not found."));

        if (req.deliveryPartnerUserId() != null) {
            userRepository.findById(req.deliveryPartnerUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("Delivery partner user not found."));
        }

        String dropAddress = (req.dropAddress() != null && !req.dropAddress().isBlank())
                ? req.dropAddress().trim()
                : order.getShippingAddress() + ", " + order.getShippingCity() + ", " + order.getShippingState();

        DeliveryAssignmentEntity a = new DeliveryAssignmentEntity();
        a.setSellerOrderId(so.getId());
        a.setOrderId(order.getId());
        a.setDeliveryPartnerUserId(req.deliveryPartnerUserId());
        a.setDeliveryMode(req.deliveryMode() != null && !req.deliveryMode().isBlank()
                ? req.deliveryMode().trim().toUpperCase()
                : so.getDeliveryMode());
        a.setPickupAddress(req.pickupAddress().trim());
        a.setDropAddress(dropAddress);
        a.setDistrict(order.getShippingCity());
        a.setState(order.getShippingState());
        a.setStatus("ASSIGNED");
        a.setScheduledPickupAt(req.scheduledPickupAt());
        a.setNotes(req.notes());
        a = assignmentRepository.save(a);

        recordHistory(a.getId(), "ASSIGNED", actor.getUserId(),
                req.notes() != null ? req.notes() : "Delivery assignment created");

        if (req.deliveryPartnerUserId() != null) {
            notificationService.notify(
                    req.deliveryPartnerUserId(),
                    "DELIVERY_ASSIGNMENT",
                    "New Delivery Assigned: " + so.getSellerOrderNumber(),
                    "Pickup from " + a.getPickupAddress() + " to " + a.getDropAddress(),
                    "/app/delivery");
        }

        auditLogService.record(
                actor.getUserId(), actor.getEmail(), "ADMIN_DELIVERY_ASSIGNED", "DELIVERY_ASSIGNMENT",
                a.getId().toString(), Map.of("sellerOrderId", so.getId().toString()), ipAddress);

        return toResponse(a);
    }

    @Transactional(readOnly = true)
    public List<DeliveryAssignmentResponse> listMyAssignments() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return assignmentRepository.findByDeliveryPartnerUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DeliveryAssignmentResponse> listAllAssignments() {
        return assignmentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DeliveryAssignmentResponse> listByOrder(UUID orderId) {
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        UUID currentUser = SecurityUtils.requireCurrentUserId();
        boolean allowed = order.getUserId().equals(currentUser) || SecurityUtils.isAdmin();
        if (!allowed) {
            List<SellerOrderEntity> sos = sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(orderId);
            allowed = sos.stream().anyMatch(so -> so.getSellerUserId().equals(currentUser));
        }
        if (!allowed) {
            throw new ForbiddenOperationException("You do not have access to this order's delivery tracking.");
        }
        return assignmentRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public DeliveryAssignmentResponse updateStatus(UUID assignmentId, UpdateDeliveryStatusRequest req) {
        UUID actorId = SecurityUtils.requireCurrentUserId();
        DeliveryAssignmentEntity a = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery assignment not found."));
        SellerOrderEntity so = sellerOrderRepository.findById(a.getSellerOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Seller order not found."));

        boolean isAssignedPartner = a.getDeliveryPartnerUserId() != null && a.getDeliveryPartnerUserId().equals(actorId);
        boolean isSeller = so.getSellerUserId().equals(actorId);
        if (!isAssignedPartner && !isSeller && !SecurityUtils.isAdmin()) {
            throw new ForbiddenOperationException("You are not authorized to update this delivery.");
        }

        String status = req.status().trim().toUpperCase();
        if (!VALID_DELIVERY_STATUSES.contains(status)) {
            throw new BusinessValidationException("Invalid delivery status: " + status);
        }

        OffsetDateTime now = OffsetDateTime.now(utcClock);
        a.setStatus(status);
        if (req.notes() != null && !req.notes().isBlank()) {
            a.setNotes(req.notes().trim());
        }
        if ("PICKED_UP".equals(status) && a.getPickedUpAt() == null) {
            a.setPickedUpAt(now);
            so.setStatus("SHIPPED");
            so.setDispatchedAt(now);
        } else if ("IN_TRANSIT".equals(status) || "OUT_FOR_DELIVERY".equals(status)) {
            so.setStatus(status);
        } else if ("DELIVERED".equals(status)) {
            a.setDeliveredAt(now);
            if (req.recipientConfirmationCode() != null) {
                a.setRecipientConfirmationCode(req.recipientConfirmationCode().trim());
            }
            so.setStatus("DELIVERED");
            so.setDeliveredAt(now);
            if (a.getDeliveryPartnerUserId() != null) {
                partnerProfileRepository.findByUserId(a.getDeliveryPartnerUserId()).ifPresent(dp -> {
                    dp.setCompletedDeliveries(dp.getCompletedDeliveries() + 1);
                    partnerProfileRepository.save(dp);
                });
            }
            payoutService.recordEarningsForSellerOrder(so);
        }

        a = assignmentRepository.save(a);
        sellerOrderRepository.save(so);
        recordHistory(a.getId(), status, actorId, req.notes());

        OrderStatusHistoryEntity osh = new OrderStatusHistoryEntity();
        osh.setOrderId(so.getOrderId());
        osh.setSellerOrderId(so.getId());
        osh.setFromStatus(null);
        osh.setToStatus("DELIVERY_" + status);
        osh.setChangedByUserId(actorId);
        osh.setReason(req.notes());
        orderStatusHistoryRepository.save(osh);

        syncParentOrderDeliveryState(so.getOrderId());

        OrderEntity order = orderRepository.findById(so.getOrderId()).orElse(null);
        if (order != null) {
            notificationService.notify(
                    order.getUserId(),
                    "ORDER_UPDATE",
                    "Delivery " + status + " (" + so.getSellerOrderNumber() + ")",
                    req.notes() != null ? req.notes() : "Shipment status updated to " + status,
                    "/app/buyer");
        }
        return toResponse(a);
    }

    @Transactional
    public DeliveryAssignmentResponse addProof(UUID assignmentId, DeliveryProofRequest req) {
        UUID actorId = SecurityUtils.requireCurrentUserId();
        DeliveryAssignmentEntity a = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery assignment not found."));
        SellerOrderEntity so = sellerOrderRepository.findById(a.getSellerOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Seller order not found."));
        boolean allowed = (a.getDeliveryPartnerUserId() != null && a.getDeliveryPartnerUserId().equals(actorId))
                || so.getSellerUserId().equals(actorId)
                || SecurityUtils.isAdmin();
        if (!allowed) {
            throw new ForbiddenOperationException("Not authorized to upload delivery proof.");
        }

        DeliveryProofEntity proof = new DeliveryProofEntity();
        proof.setAssignmentId(assignmentId);
        proof.setUploadedByUserId(actorId);
        proof.setFileId(req.fileId());
        proof.setImageUrl(req.imageUrl().trim());
        proof.setReceiverName(req.receiverName());
        proof.setNotes(req.notes());
        proofRepository.save(proof);

        if (!"DELIVERED".equalsIgnoreCase(a.getStatus())) {
            return updateStatus(assignmentId, new UpdateDeliveryStatusRequest(
                    "DELIVERED",
                    req.notes() != null ? req.notes() : "Delivery proof uploaded",
                    null));
        }
        return toResponse(a);
    }

    @Transactional
    public DeliveryAssignmentResponse uploadProofFile(
            UUID assignmentId, String receiverName, String notes, MultipartFile file) {
        FileObjectDto uploaded = storageService.upload(file, "DELIVERY_PROOF", assignmentId);
        String url = uploaded.publicUrl() != null && !uploaded.publicUrl().isBlank()
                ? uploaded.publicUrl()
                : "/api/v1/storage/files/" + uploaded.id();
        return addProof(assignmentId, new DeliveryProofRequest(uploaded.id(), url, receiverName, notes));
    }

    private void syncParentOrderDeliveryState(UUID orderId) {
        List<SellerOrderEntity> all = sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(orderId);
        if (all.isEmpty()) {
            return;
        }
        boolean allDelivered = all.stream().allMatch(so -> "DELIVERED".equalsIgnoreCase(so.getStatus()));
        if (allDelivered) {
            orderRepository.findById(orderId).ifPresent(order -> {
                order.setStatus("DELIVERED");
                orderRepository.save(order);
            });
        }
    }

    private void recordHistory(UUID assignmentId, String status, UUID actorId, String notes) {
        DeliveryStatusHistoryEntity h = new DeliveryStatusHistoryEntity();
        h.setAssignmentId(assignmentId);
        h.setStatus(status);
        h.setUpdatedByUserId(actorId);
        h.setNotes(notes);
        historyRepository.save(h);
    }

    private DeliveryAssignmentResponse toResponse(DeliveryAssignmentEntity a) {
        String partnerName = a.getDeliveryPartnerUserId() != null
                ? userRepository.findById(a.getDeliveryPartnerUserId()).map(UserEntity::getFullName).orElse("Delivery Partner")
                : "Farmer / Hub Managed";
        List<DeliveryHistoryItem> history = historyRepository.findByAssignmentIdOrderByCreatedAtAsc(a.getId()).stream()
                .map(h -> new DeliveryHistoryItem(h.getId(), h.getStatus(), h.getUpdatedByUserId(), h.getNotes(), h.getCreatedAt()))
                .toList();
        List<DeliveryProofDto> proofs = proofRepository.findByAssignmentIdOrderByCreatedAtDesc(a.getId()).stream()
                .map(p -> new DeliveryProofDto(p.getId(), p.getFileId(), p.getImageUrl(), p.getReceiverName(), p.getNotes(), p.getCreatedAt()))
                .toList();
        return new DeliveryAssignmentResponse(
                a.getId(), a.getSellerOrderId(), a.getOrderId(), a.getDeliveryPartnerUserId(), partnerName,
                a.getDeliveryMode(), a.getPickupAddress(), a.getDropAddress(), a.getDistrict(), a.getState(),
                a.getStatus(), a.getScheduledPickupAt(), a.getPickedUpAt(), a.getDeliveredAt(), a.getNotes(),
                history, proofs, a.getCreatedAt());
    }
}
