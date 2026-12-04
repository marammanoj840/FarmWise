package com.farmwise.backend.diagnosis;

import com.farmwise.backend.config.IntegrationConfig.IntegrationProperties;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ConfigurableDiseaseDetectionProvider implements DiseaseDetectionProvider {

    private static final Logger log = LoggerFactory.getLogger(ConfigurableDiseaseDetectionProvider.class);

    private static final String SAFETY_DISCLAIMER =
            "FarmWise AI Crop Doctor provides screening assistance only. Never apply restricted pesticides or high-dose chemical sprays "
                    + "solely from an automated or preliminary screening result. Confirm with a verified Agronomist or local KVK specialist.";

    private final IntegrationProperties properties;
    private final RestClient restClient;

    public ConfigurableDiseaseDetectionProvider(IntegrationProperties properties, RestClient restClient) {
        this.properties = properties;
        this.restClient = restClient;
    }

    @Override
    @SuppressWarnings("unchecked")
    public DiagnosisPrediction analyze(
            String cropName, String symptomsNote, String contentType, byte[] imageBytes, String imageUrl) {
        if (!properties.getAi().isConfigured() || properties.getAi().getApiUrl().isBlank()) {
            return unconfiguredFallback(cropName, symptomsNote, "unconfigured",
                    "External Computer Vision / Plant Pathology AI provider is not configured in this environment.");
        }

        try {
            String base64 = imageBytes != null && imageBytes.length > 0
                    ? Base64.getEncoder().encodeToString(imageBytes)
                    : "";
            Map<String, Object> body = Map.of(
                    "model", properties.getAi().getModel().isBlank() ? "plant-vision" : properties.getAi().getModel(),
                    "crop", cropName,
                    "symptoms", symptomsNote != null ? symptomsNote : "",
                    "imageContentType", contentType != null ? contentType : "image/jpeg",
                    "imageBase64", base64,
                    "imageUrl", imageUrl != null ? imageUrl : "");

            Map<String, Object> response = restClient.post()
                    .uri(properties.getAi().getApiUrl())
                    .header("Authorization", "Bearer " + properties.getAi().getApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("predictedIssue") != null) {
                double conf = response.get("confidenceScore") instanceof Number n ? n.doubleValue() : 0.0;
                boolean uncertain = conf < 0.65;
                return new DiagnosisPrediction(
                        properties.getAi().getProvider(),
                        true,
                        uncertain ? "LOW_CONFIDENCE_REVIEW" : "AI_ANALYZED",
                        String.valueOf(response.get("predictedIssue")),
                        conf,
                        String.valueOf(response.getOrDefault("severity", uncertain ? "UNDETERMINED" : "MODERATE")),
                        String.valueOf(response.getOrDefault("explanation", "Vision model analysis completed.")),
                        String.valueOf(response.getOrDefault("safeGuidance",
                                "Isolate heavily symptomatic plants, inspect underside of leaves, and avoid overhead irrigation during humid evenings.")),
                        String.valueOf(response.getOrDefault("recommendedNextSteps",
                                "Book a FarmWise Expert Consultation for targeted field verification before chemical intervention.")),
                        SAFETY_DISCLAIMER);
            }
        } catch (Exception ex) {
            log.warn("Configured DiseaseDetectionProvider call failed cleanly: {}", ex.getMessage());
        }

        return unconfiguredFallback(cropName, symptomsNote, properties.getAi().getProvider(),
                "Configured AI vision endpoint did not return a confident structured diagnosis. Falling back to manual review protocol.");
    }

    private DiagnosisPrediction unconfiguredFallback(
            String cropName, String symptomsNote, String providerName, String reason) {
        String symptomHint = (symptomsNote != null && !symptomsNote.isBlank())
                ? "Recorded farmer observation for " + cropName + ": '" + symptomsNote.trim() + "'."
                : "No written symptom description provided alongside the leaf image.";

        List<String> checklist = List.of(
                "1) Inspect both upper and lower leaf surfaces for lesions, chlorosis halos, powdery spores, or sucking insects (whitefly/thrips/aphids).",
                "2) Check stem base and collar zone for water-soaking or vascular browning before applying foliar sprays.",
                "3) Verify recent soil moisture/nitrogen applications since nutrient toxicity/deficiency often mimics blight.",
                "4) Submit the uploaded photo directly to a verified FarmWise Agricultural Expert for confirmed diagnosis.");

        return new DiagnosisPrediction(
                providerName,
                false,
                "AI_VISION_UNCONFIGURED",
                "Visual Verification Pending (No Automated Disease Claim)",
                0.0,
                "UNDETERMINED",
                reason + " " + symptomHint + " Confidence is 0% because no blind guess was fabricated.",
                "Safe Non-Chemical Immediate Precautions: Avoid spraying unverified fungicide/insecticide cocktails; maintain field sanitation, "
                        + "remove severely necrotic debris where appropriate, and avoid spraying under high heat or wind.",
                String.join(" ", checklist),
                SAFETY_DISCLAIMER);
    }
}
