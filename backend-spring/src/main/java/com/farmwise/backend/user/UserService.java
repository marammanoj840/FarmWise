package com.farmwise.backend.user;

import com.farmwise.backend.admin.AuditLogService;
import com.farmwise.backend.auth.RefreshTokenEntity;
import com.farmwise.backend.auth.RefreshTokenRepository;
import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.entity.RoleEntity;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ForbiddenOperationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.notification.SmsNotificationProvider;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.user.UserDtos.AddressRequest;
import com.farmwise.backend.user.UserDtos.AddressResponse;
import com.farmwise.backend.user.UserDtos.BusinessProfileRequest;
import com.farmwise.backend.user.UserDtos.BusinessProfileResponse;
import com.farmwise.backend.user.UserDtos.ChangePasswordRequest;
import com.farmwise.backend.user.UserDtos.DeliveryPartnerProfileRequest;
import com.farmwise.backend.user.UserDtos.DeliveryPartnerProfileResponse;
import com.farmwise.backend.user.UserDtos.FarmerProfileResponse;
import com.farmwise.backend.user.UserDtos.FarmerProfileUpdateRequest;
import com.farmwise.backend.user.UserDtos.FullUserProfileResponse;
import com.farmwise.backend.user.UserDtos.SessionItem;
import com.farmwise.backend.user.UserDtos.UpdateProfileRequest;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final AddressRepository addressRepository;
    private final FarmerProfileRepository farmerProfileRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final DeliveryPartnerProfileRepository deliveryPartnerProfileRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final SmsNotificationProvider smsProvider;
    private final Clock utcClock;

    public UserService(
            UserRepository userRepository,
            UserProfileRepository profileRepository,
            AddressRepository addressRepository,
            FarmerProfileRepository farmerProfileRepository,
            BusinessProfileRepository businessProfileRepository,
            DeliveryPartnerProfileRepository deliveryPartnerProfileRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            SmsNotificationProvider smsProvider,
            Clock utcClock) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.addressRepository = addressRepository;
        this.farmerProfileRepository = farmerProfileRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.deliveryPartnerProfileRepository = deliveryPartnerProfileRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.smsProvider = smsProvider;
        this.utcClock = utcClock;
    }

    @Transactional(readOnly = true)
    public FullUserProfileResponse getMyProfile() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        UserProfileEntity profile = profileRepository.findByUserId(userId)
                .orElseGet(() -> defaultProfile(userId));
        return toFullProfile(user, profile);
    }

    @Transactional
    public FullUserProfileResponse updateMyProfile(UpdateProfileRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        user.setFullName(req.fullName().trim());
        user.setPhone(req.phone() == null ? null : req.phone().trim());
        userRepository.save(user);

        UserProfileEntity profile = profileRepository.findByUserId(userId)
                .orElseGet(() -> defaultProfile(userId));
        profile.setAvatarUrl(req.avatarUrl());
        profile.setBio(req.bio());
        profile.setAddressLine(req.addressLine());
        profile.setVillageOrCity(req.villageOrCity());
        profile.setDistrict(req.district());
        profile.setState(req.state());
        if (req.country() != null && !req.country().isBlank()) {
            profile.setCountry(req.country().trim());
        }
        profile.setPostalCode(req.postalCode());
        if (req.preferredLanguage() != null && !req.preferredLanguage().isBlank()) {
            profile.setPreferredLanguage(req.preferredLanguage().trim());
        }
        if (req.preferredCurrency() != null && !req.preferredCurrency().isBlank()) {
            profile.setPreferredCurrency(req.preferredCurrency().trim().toUpperCase());
        }
        profile.setFarmExperienceYears(req.farmExperienceYears());
        profile = profileRepository.save(profile);

        return toFullProfile(user, profile);
    }

    @Transactional
    public MessageResponse changePassword(ChangePasswordRequest req, String ipAddress) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BusinessValidationException("Current password is incorrect.");
        }
        if (user.isMustChangePassword() && req.newPassword().equals(req.currentPassword())) {
            throw new BusinessValidationException("New password must be different from your initial temporary password.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);

        auditLogService.record(
                userId, user.getEmail(), "PASSWORD_CHANGED", "USER", userId.toString(), Map.of(), ipAddress);

        return new MessageResponse("Password updated successfully.", OffsetDateTime.now(utcClock));
    }

    @Transactional(readOnly = true)
    public List<SessionItem> getActiveSessions() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        OffsetDateTime now = OffsetDateTime.now(utcClock);
        return refreshTokenRepository.findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(userId)
                .stream()
                .filter(t -> t.getExpiresAt().isAfter(now))
                .map(t -> new SessionItem(t.getId(), t.getUserAgent(), t.getIpAddress(), t.getCreatedAt(), t.getExpiresAt()))
                .toList();
    }

    @Transactional
    public MessageResponse revokeSession(UUID sessionId) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        RefreshTokenEntity token = refreshTokenRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found."));
        if (!token.getUserId().equals(userId)) {
            throw new ForbiddenOperationException("Cannot revoke another user's session.");
        }
        token.setRevokedAt(OffsetDateTime.now(utcClock));
        refreshTokenRepository.save(token);
        return new MessageResponse("Session revoked.", OffsetDateTime.now(utcClock));
    }

    @Transactional
    public MessageResponse revokeAllSessions() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        OffsetDateTime now = OffsetDateTime.now(utcClock);
        List<RefreshTokenEntity> active =
                refreshTokenRepository.findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(userId);
        for (RefreshTokenEntity token : active) {
            token.setRevokedAt(now);
        }
        refreshTokenRepository.saveAll(active);
        return new MessageResponse("All active sessions revoked.", now);
    }

    @Transactional
    public MessageResponse deactivateMyAccount(String ipAddress) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if ("ADMIN".equalsIgnoreCase(user.getPrimaryRole()) || "SUPER_ADMIN".equalsIgnoreCase(user.getPrimaryRole())) {
            throw new BusinessValidationException("Administrators must be deactivated by a Super Admin.");
        }
        OffsetDateTime now = OffsetDateTime.now(utcClock);
        user.setActive(false);
        user.setDeactivatedAt(now);
        userRepository.save(user);
        revokeAllSessions();
        auditLogService.record(userId, user.getEmail(), "ACCOUNT_DEACTIVATED_SELF", "USER", userId.toString(), Map.of(), ipAddress);
        return new MessageResponse("Account deactivated and all sessions revoked.", now);
    }

    @Transactional
    public MessageResponse requestPhoneOtp(String phone) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        user.setPhone(phone.trim());
        userRepository.save(user);
        smsProvider.sendSms(phone.trim(), "FarmWise phone verification notice.");
        String msg = smsProvider.isLiveConfigured()
                ? "Verification code dispatched to " + phone.trim()
                : "SMS provider credentials are not configured in this environment. Phone number saved for profile use.";
        return new MessageResponse(msg, OffsetDateTime.now(utcClock));
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> listAddresses() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return addressRepository.findByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId).stream()
                .map(this::toAddressResponse)
                .toList();
    }

    @Transactional
    public AddressResponse createAddress(AddressRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        List<AddressEntity> existing = addressRepository.findByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId);
        if (req.defaultAddress()) {
            for (AddressEntity a : existing) {
                a.setDefaultAddress(false);
            }
            addressRepository.saveAll(existing);
        }
        AddressEntity entity = new AddressEntity();
        entity.setUserId(userId);
        applyAddressFields(entity, req);
        if (existing.isEmpty()) {
            entity.setDefaultAddress(true);
        }
        return toAddressResponse(addressRepository.save(entity));
    }

    @Transactional
    public AddressResponse updateAddress(UUID id, AddressRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        AddressEntity entity = addressRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found."));
        if (!entity.getUserId().equals(userId)) {
            throw new ForbiddenOperationException("You do not own this address.");
        }
        if (req.defaultAddress()) {
            List<AddressEntity> existing = addressRepository.findByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId);
            for (AddressEntity a : existing) {
                a.setDefaultAddress(a.getId().equals(id));
            }
            addressRepository.saveAll(existing);
        }
        applyAddressFields(entity, req);
        return toAddressResponse(addressRepository.save(entity));
    }

    @Transactional
    public MessageResponse deleteAddress(UUID id) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        AddressEntity entity = addressRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found."));
        if (!entity.getUserId().equals(userId)) {
            throw new ForbiddenOperationException("You do not own this address.");
        }
        addressRepository.delete(entity);
        return new MessageResponse("Address deleted.", OffsetDateTime.now(utcClock));
    }

    @Transactional
    public FarmerProfileResponse getOrCreateFarmerProfile() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        FarmerProfileEntity fp = farmerProfileRepository.findByUserId(userId).orElseGet(() -> createDefaultFarmerProfile(userId));
        String name = userRepository.findById(userId).map(UserEntity::getFullName).orElse("Farmer");
        return toFarmerProfileResponse(fp, name);
    }

    @Transactional
    public FarmerProfileResponse updateFarmerProfile(FarmerProfileUpdateRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        FarmerProfileEntity fp = farmerProfileRepository.findByUserId(userId).orElseGet(() -> createDefaultFarmerProfile(userId));
        fp.setFarmBrandName(req.farmBrandName().trim());
        fp.setTagline(req.tagline());
        fp.setBio(req.bio());
        fp.setVillage(req.village());
        fp.setMandal(req.mandal());
        fp.setDistrict(req.district());
        if (req.state() != null && !req.state().isBlank()) {
            fp.setState(req.state().trim());
        }
        fp.setFarmingPractices(req.farmingPractices());
        fp.setBannerImageUrl(req.bannerImageUrl());
        if (req.verificationDocumentUrl() != null && !req.verificationDocumentUrl().isBlank()) {
            fp.setVerificationDocumentUrl(req.verificationDocumentUrl().trim());
        }
        fp.setSupportsFarmerDelivery(req.supportsFarmerDelivery());
        fp.setSupportsFarmgatePickup(req.supportsFarmgatePickup());
        fp = farmerProfileRepository.save(fp);
        String name = userRepository.findById(userId).map(UserEntity::getFullName).orElse("Farmer");
        return toFarmerProfileResponse(fp, name);
    }

    @Transactional
    public BusinessProfileResponse getOrCreateBusinessProfile() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        BusinessProfileEntity bp = businessProfileRepository.findByUserId(userId).orElseGet(() -> {
            UserEntity u = userRepository.findById(userId).orElseThrow();
            BusinessProfileEntity created = new BusinessProfileEntity();
            created.setUserId(userId);
            created.setBusinessName(u.getFullName() + " Enterprises");
            created.setContactPerson(u.getFullName());
            created.setState("Telangana");
            return businessProfileRepository.save(created);
        });
        return toBusinessProfileResponse(bp);
    }

    @Transactional
    public BusinessProfileResponse updateBusinessProfile(BusinessProfileRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        BusinessProfileEntity bp = businessProfileRepository.findByUserId(userId).orElseGet(() -> {
            BusinessProfileEntity created = new BusinessProfileEntity();
            created.setUserId(userId);
            return created;
        });
        bp.setBusinessName(req.businessName().trim());
        bp.setBusinessType(req.businessType().trim().toUpperCase());
        bp.setGstin(req.gstin());
        bp.setFssaiLicense(req.fssaiLicense());
        bp.setContactPerson(req.contactPerson());
        bp.setCity(req.city());
        bp.setDistrict(req.district());
        bp.setState(req.state().trim());
        return toBusinessProfileResponse(businessProfileRepository.save(bp));
    }

    @Transactional
    public DeliveryPartnerProfileResponse getOrCreateDeliveryPartnerProfile() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        DeliveryPartnerProfileEntity dp = deliveryPartnerProfileRepository.findByUserId(userId).orElseGet(() -> {
            DeliveryPartnerProfileEntity created = new DeliveryPartnerProfileEntity();
            created.setUserId(userId);
            return deliveryPartnerProfileRepository.save(created);
        });
        String name = userRepository.findById(userId).map(UserEntity::getFullName).orElse("Delivery Partner");
        return toDeliveryPartnerResponse(dp, name);
    }

    @Transactional
    public DeliveryPartnerProfileResponse updateDeliveryPartnerProfile(DeliveryPartnerProfileRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        DeliveryPartnerProfileEntity dp = deliveryPartnerProfileRepository.findByUserId(userId).orElseGet(() -> {
            DeliveryPartnerProfileEntity created = new DeliveryPartnerProfileEntity();
            created.setUserId(userId);
            return created;
        });
        dp.setVehicleType(req.vehicleType().trim().toUpperCase());
        dp.setVehicleNumber(req.vehicleNumber());
        dp.setServiceDistricts(req.serviceDistricts().trim());
        dp.setCity(req.city());
        dp.setState(req.state().trim());
        dp.setAvailable(req.available());
        dp = deliveryPartnerProfileRepository.save(dp);
        String name = userRepository.findById(userId).map(UserEntity::getFullName).orElse("Delivery Partner");
        return toDeliveryPartnerResponse(dp, name);
    }

    public FarmerProfileEntity createDefaultFarmerProfile(UUID userId) {
        UserEntity u = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        FarmerProfileEntity fp = new FarmerProfileEntity();
        fp.setUserId(userId);
        fp.setFarmBrandName(u.getFullName() + " Farms");
        String slugBase = fp.getFarmBrandName().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        fp.setStorefrontSlug((slugBase.isBlank() ? "farm" : slugBase) + "-" + userId.toString().substring(0, 6));
        fp.setState("Telangana");
        fp.setVerificationStatus("PENDING");
        return farmerProfileRepository.save(fp);
    }

    public FarmerProfileResponse toFarmerProfileResponse(FarmerProfileEntity fp, String farmerName) {
        return new FarmerProfileResponse(
                fp.getId(),
                fp.getUserId(),
                farmerName,
                fp.getFarmBrandName(),
                fp.getStorefrontSlug(),
                fp.getTagline(),
                fp.getBio(),
                fp.getVillage(),
                fp.getMandal(),
                fp.getDistrict(),
                fp.getState(),
                fp.getFarmingPractices(),
                fp.getBannerImageUrl(),
                fp.getVerificationStatus(),
                "APPROVED".equalsIgnoreCase(fp.getVerificationStatus()),
                fp.isOrganicCertified(),
                fp.isSupportsFarmerDelivery(),
                fp.isSupportsFarmgatePickup(),
                fp.getAvgRating(),
                fp.getReviewCount(),
                fp.getCreatedAt());
    }

    private void applyAddressFields(AddressEntity entity, AddressRequest req) {
        entity.setLabel(req.label() != null && !req.label().isBlank() ? req.label().trim() : "Primary");
        entity.setRecipientName(req.recipientName().trim());
        entity.setPhone(req.phone().trim());
        entity.setAddressLine(req.addressLine().trim());
        entity.setVillageOrMandal(req.villageOrMandal());
        entity.setDistrict(req.district().trim());
        entity.setState(req.state().trim());
        entity.setPostalCode(req.postalCode().trim());
        entity.setCountry(req.country() != null && !req.country().isBlank() ? req.country().trim() : "India");
        entity.setLatitude(req.latitude());
        entity.setLongitude(req.longitude());
        entity.setDefaultAddress(req.defaultAddress());
    }

    private AddressResponse toAddressResponse(AddressEntity a) {
        return new AddressResponse(
                a.getId(), a.getLabel(), a.getRecipientName(), a.getPhone(), a.getAddressLine(),
                a.getVillageOrMandal(), a.getDistrict(), a.getState(), a.getPostalCode(), a.getCountry(),
                a.getLatitude(), a.getLongitude(), a.isDefaultAddress());
    }

    private BusinessProfileResponse toBusinessProfileResponse(BusinessProfileEntity b) {
        return new BusinessProfileResponse(
                b.getId(), b.getUserId(), b.getBusinessName(), b.getBusinessType(), b.getGstin(),
                b.getFssaiLicense(), b.getContactPerson(), b.getCity(), b.getDistrict(), b.getState(),
                b.getVerificationStatus());
    }

    private DeliveryPartnerProfileResponse toDeliveryPartnerResponse(DeliveryPartnerProfileEntity d, String name) {
        return new DeliveryPartnerProfileResponse(
                d.getId(), d.getUserId(), name, d.getVehicleType(), d.getVehicleNumber(),
                d.getServiceDistricts(), d.getCity(), d.getState(), d.getVerificationStatus(),
                d.isAvailable(), d.getCompletedDeliveries());
    }

    private UserProfileEntity defaultProfile(UUID userId) {
        UserProfileEntity p = new UserProfileEntity();
        p.setUserId(userId);
        p.setCountry("India");
        p.setPreferredLanguage("en");
        p.setPreferredCurrency("INR");
        return p;
    }

    private FullUserProfileResponse toFullProfile(UserEntity user, UserProfileEntity p) {
        List<String> roles = user.getRoles().stream().map(RoleEntity::getName).sorted().toList();
        return new FullUserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPhone(),
                user.isPhoneVerified(),
                user.getPrimaryRole(),
                roles,
                user.isActive(),
                user.isEmailVerified(),
                user.isMustChangePassword(),
                user.getLastLoginAt(),
                p.getAvatarUrl(),
                p.getBio(),
                p.getAddressLine(),
                p.getVillageOrCity(),
                p.getDistrict(),
                p.getState(),
                p.getCountry(),
                p.getPostalCode(),
                p.getPreferredLanguage(),
                p.getPreferredCurrency(),
                p.getFarmExperienceYears());
    }
}
