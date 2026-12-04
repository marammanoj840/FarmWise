package com.farmwise.backend.config;

import com.farmwise.backend.admin.AuditLogService;
import com.farmwise.backend.entity.RoleEntity;
import com.farmwise.backend.notification.NotificationPreferenceEntity;
import com.farmwise.backend.notification.NotificationPreferenceRepository;
import com.farmwise.backend.repository.RoleRepository;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserProfileEntity;
import com.farmwise.backend.user.UserProfileRepository;
import com.farmwise.backend.user.UserRepository;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Idempotent administrator account bootstrap using environment variables:
 * ADMIN_EMAIL and ADMIN_INITIAL_PASSWORD.
 *
 * Never stores plaintext passwords and never logs passwords to application logs.
 */
@Service
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);
    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,63}$");
    private static final String UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String LOWER = "abcdefghijkmnopqrstuvwxyz";
    private static final String DIGITS = "23456789";
    private static final String SYMBOLS = "!@#$%^&*-_+=";
    private static final String ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS;
    private static final SecureRandom RANDOM = new SecureRandom();

    public record BootstrapResult(
            boolean provisioned,
            String email,
            boolean passwordGenerated,
            String generatedPassword,
            String statusMessage) {
    }

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final Clock utcClock;
    private final String configuredEmail;
    private final String configuredInitialPassword;
    private final String configuredFullName;
    private final boolean explicitProvision;

    public AdminBootstrapRunner(
            UserRepository userRepository,
            RoleRepository roleRepository,
            UserProfileRepository profileRepository,
            NotificationPreferenceRepository preferenceRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            Clock utcClock,
            @Value("${app.admin.bootstrap.email:}") String configuredEmail,
            @Value("${app.admin.bootstrap.initial-password:}") String configuredInitialPassword,
            @Value("${app.admin.bootstrap.full-name:FarmWise Administrator}") String configuredFullName,
            @Value("${app.admin.bootstrap.explicit:false}") boolean explicitProvision) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.profileRepository = profileRepository;
        this.preferenceRepository = preferenceRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.utcClock = utcClock;
        this.configuredEmail = configuredEmail;
        this.configuredInitialPassword = configuredInitialPassword;
        this.configuredFullName = configuredFullName;
        this.explicitProvision = explicitProvision;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        BootstrapResult result = provisionAdminIfNeeded(
                configuredEmail, configuredInitialPassword, configuredFullName, explicitProvision);
        if (result.provisioned()) {
            log.info("Administrator bootstrap provisioned account: {}", maskEmail(result.email()));
        } else {
            log.info("Administrator bootstrap check: {}", result.statusMessage());
        }
    }

    @Transactional
    public BootstrapResult provisionAdminIfNeeded(
            String emailInput,
            String initialPasswordInput,
            String fullNameInput,
            boolean allowWhenOtherAdminExists) {

        long existingAdmins = userRepository.countAuthorizedAdmins();
        if (emailInput == null || emailInput.isBlank()) {
            String msg = existingAdmins > 0
                    ? "Authorized administrator already exists (" + existingAdmins + "); no bootstrap email configured."
                    : "No administrator exists and ADMIN_EMAIL is not configured; skipping auto-provisioning.";
            return new BootstrapResult(false, null, false, null, msg);
        }

        String normalizedEmail = emailInput.trim().toLowerCase();
        if (normalizedEmail.length() > 255 || !EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            throw new IllegalArgumentException("Configured ADMIN_EMAIL is invalid.");
        }

        var existingByEmail = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (existingByEmail.isPresent()) {
            UserEntity existing = existingByEmail.get();
            boolean isAdmin = "ADMIN".equalsIgnoreCase(existing.getPrimaryRole())
                    || "SUPER_ADMIN".equalsIgnoreCase(existing.getPrimaryRole())
                    || existing.getRoles().stream().anyMatch(
                            r -> "ADMIN".equalsIgnoreCase(r.getName()) || "SUPER_ADMIN".equalsIgnoreCase(r.getName()));
            if (isAdmin) {
                return new BootstrapResult(
                        false, normalizedEmail, false, null,
                        "Configured administrator already exists; bootstrap skipped idempotently.");
            }
            throw new IllegalStateException(
                    "Refusing admin bootstrap because configured ADMIN_EMAIL belongs to a non-admin account.");
        }

        if (existingAdmins > 0 && !allowWhenOtherAdminExists) {
            return new BootstrapResult(
                    false, normalizedEmail, false, null,
                    "Authorized administrator already present; explicit flag not set.");
        }

        RoleEntity adminRole = roleRepository.findByName("ADMIN")
                .orElseThrow(() -> new IllegalStateException("ADMIN role not initialized in database."));

        boolean generated = false;
        String rawPassword;
        if (initialPasswordInput != null && !initialPasswordInput.isBlank()) {
            rawPassword = initialPasswordInput;
            if (rawPassword.length() < 12) {
                throw new IllegalArgumentException(
                        "ADMIN_INITIAL_PASSWORD must be at least 12 characters.");
            }
        } else {
            rawPassword = generateStrongPassword(20);
            generated = true;
        }

        OffsetDateTime now = OffsetDateTime.now(utcClock);
        UserEntity admin = new UserEntity();
        admin.setEmail(normalizedEmail);
        admin.setPasswordHash(passwordEncoder.encode(rawPassword));
        admin.setFullName(
                fullNameInput != null && !fullNameInput.isBlank()
                        ? fullNameInput.trim()
                        : "FarmWise Administrator");
        admin.setPrimaryRole("ADMIN");
        admin.setActive(true);
        admin.setEmailVerified(true);
        admin.setEmailVerifiedAt(now);
        admin.setMustChangePassword(true);
        admin.getRoles().add(adminRole);
        admin = userRepository.save(admin);

        UserProfileEntity profile = new UserProfileEntity();
        profile.setUserId(admin.getId());
        profile.setCountry("India");
        profile.setPreferredLanguage("en");
        profile.setPreferredCurrency("INR");
        profileRepository.save(profile);

        NotificationPreferenceEntity prefs = new NotificationPreferenceEntity();
        prefs.setUserId(admin.getId());
        preferenceRepository.save(prefs);

        auditLogService.record(
                admin.getId(),
                admin.getEmail(),
                "ADMIN_BOOTSTRAP_CREATED",
                "USER",
                admin.getId().toString(),
                Map.of("role", "ADMIN", "passwordGenerated", generated, "mustChangePassword", true),
                "bootstrap");

        return new BootstrapResult(
                true,
                normalizedEmail,
                generated,
                generated ? rawPassword : null,
                "Administrator account created successfully with mustChangePassword=true.");
    }

    static String generateStrongPassword(int length) {
        int size = Math.max(16, length);
        StringBuilder sb = new StringBuilder(size);
        sb.append(UPPER.charAt(RANDOM.nextInt(UPPER.length())));
        sb.append(LOWER.charAt(RANDOM.nextInt(LOWER.length())));
        sb.append(DIGITS.charAt(RANDOM.nextInt(DIGITS.length())));
        sb.append(SYMBOLS.charAt(RANDOM.nextInt(SYMBOLS.length())));
        for (int i = 4; i < size; i++) {
            sb.append(ALL_CHARS.charAt(RANDOM.nextInt(ALL_CHARS.length())));
        }
        char[] chars = sb.toString().toCharArray();
        for (int i = chars.length - 1; i > 0; i--) {
            int j = RANDOM.nextInt(i + 1);
            char tmp = chars[i];
            chars[i] = chars[j];
            chars[j] = tmp;
        }
        return new String(chars);
    }

    private static String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) {
            return "***";
        }
        return email.charAt(0) + "***" + email.substring(at);
    }
}
