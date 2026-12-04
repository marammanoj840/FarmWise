package com.farmwise.backend;

import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.farmwise.backend.config.AdminBootstrapRunner;
import com.farmwise.backend.config.AdminBootstrapRunner.BootstrapResult;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminBootstrapIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AdminBootstrapRunner adminBootstrapRunner;

    @Autowired
    private UserRepository userRepository;

    @Test
    void adminBootstrapProvisioningSecurityAndFirstLoginPasswordRotationWork() throws Exception {
        // 1. Public registration MUST forbid ADMIN and SUPER_ADMIN roles
        for (String forbiddenRole : new String[]{"ADMIN", "SUPER_ADMIN"}) {
            mockMvc.perform(post("/api/v1/auth/register")
                            .header("X-Forwarded-For", "198.51.100.20")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "fullName": "Unauthorized Admin Attempt",
                                      "email": "unauth.%s@example.in",
                                      "password": "StrongPassword#2026",
                                      "role": "%s"
                                    }
                                    """.formatted(forbiddenRole.toLowerCase(), forbiddenRole)))
                    .andExpect(status().isUnprocessableEntity());
        }

        // 2. Reject invalid email or weak password
        assertThrows(IllegalArgumentException.class,
                () -> adminBootstrapRunner.provisionAdminIfNeeded("bad-email", null, null, false));
        assertThrows(IllegalArgumentException.class,
                () -> adminBootstrapRunner.provisionAdminIfNeeded("ops.admin@farmwise.in", "short", null, false));

        // 3. Provision admin with auto-generated strong password
        BootstrapResult firstRun = adminBootstrapRunner.provisionAdminIfNeeded(
                "ops.admin@farmwise.in", null, "FarmWise Principal Admin", false);
        assertTrue(firstRun.provisioned());
        assertTrue(firstRun.passwordGenerated());
        assertNotNull(firstRun.generatedPassword());
        assertTrue(firstRun.generatedPassword().length() >= 16);

        UserEntity adminEntity = userRepository.findByEmailIgnoreCase("ops.admin@farmwise.in").orElseThrow();
        assertNotEquals(firstRun.generatedPassword(), adminEntity.getPasswordHash());
        assertTrue(adminEntity.getPasswordHash().startsWith("$2"));
        assertTrue(adminEntity.isMustChangePassword());
        assertEquals(1, userRepository.countAuthorizedAdmins());

        // 4. Repeated execution is idempotent and never duplicates admins
        BootstrapResult secondRun = adminBootstrapRunner.provisionAdminIfNeeded(
                "ops.admin@farmwise.in", null, "FarmWise Principal Admin", false);
        assertFalse(secondRun.provisioned());
        assertEquals(1, userRepository.countAuthorizedAdmins());

        // 5. Admin login succeeds with mustChangePassword=true and unlocks /api/v1/admin/stats
        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", "198.51.100.20")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "ops.admin@farmwise.in",
                                  "password": "%s"
                                }
                                """.formatted(firstRun.generatedPassword())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken", notNullValue()))
                .andExpect(jsonPath("$.user.primaryRole").value("ADMIN"))
                .andExpect(jsonPath("$.user.mustChangePassword").value(true))
                .andReturn();

        String adminToken = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                .get("accessToken").asText();

        mockMvc.perform(get("/api/v1/admin/stats")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUsers").isNumber());

        // 6. Changing password cannot reuse initial temporary password; new strong password clears mustChangePassword
        mockMvc.perform(put("/api/v1/users/me/password")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "%s",
                                  "newPassword": "%s"
                                }
                                """.formatted(firstRun.generatedPassword(), firstRun.generatedPassword())))
                .andExpect(status().isUnprocessableEntity());

        String rotatedPassword = "RotatedAdminPass#2026!";
        mockMvc.perform(put("/api/v1/users/me/password")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "%s",
                                  "newPassword": "%s"
                                }
                                """.formatted(firstRun.generatedPassword(), rotatedPassword)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", "198.51.100.20")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "ops.admin@farmwise.in",
                                  "password": "%s"
                                }
                                """.formatted(rotatedPassword)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.mustChangePassword").value(false));
    }
}
