package com.farmwise.backend.recommendation;

import com.farmwise.backend.common.ExportUtils;
import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.farm.FarmService;
import com.farmwise.backend.marketprice.MarketPriceEntity;
import com.farmwise.backend.marketprice.MarketPriceRepository;
import com.farmwise.backend.recommendation.RecommendationDtos.AgronomyProfileSummary;
import com.farmwise.backend.recommendation.RecommendationDtos.RecommendationCompareResponse;
import com.farmwise.backend.recommendation.RecommendationDtos.RecommendationItemDto;
import com.farmwise.backend.recommendation.RecommendationDtos.RecommendationRequest;
import com.farmwise.backend.recommendation.RecommendationDtos.RecommendationResponse;
import com.farmwise.backend.recommendation.RecommendationDtos.WeatherRefreshResponse;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.soil.SoilRecordEntity;
import com.farmwise.backend.soil.SoilRecordRepository;
import com.farmwise.backend.weather.WeatherDtos.WeatherResponse;
import com.farmwise.backend.weather.WeatherProvider;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
public class CropRecommendationService {

    private static final String OFFICIAL_DISCLAIMER =
            "Agronomic & economic outputs are explainable planning estimates derived from validated crop ranges, "
                    + "farmer-supplied soil/water inputs, live Open-Meteo weather (when available), and reference mandi price bands. "
                    + "They are NOT guarantees of harvest yield or profit. Consult local Telangana/state agriculture extension officers before major capital allocation.";

    private final CropAgronomyProfileRepository profileRepository;
    private final CropRecommendationRepository recommendationRepository;
    private final RecommendationItemRepository itemRepository;
    private final SoilRecordRepository soilRecordRepository;
    private final MarketPriceRepository marketPriceRepository;
    private final FarmService farmService;
    private final WeatherProvider weatherProvider;
    private final ObjectMapper objectMapper;
    private final Clock utcClock;

    public CropRecommendationService(
            CropAgronomyProfileRepository profileRepository,
            CropRecommendationRepository recommendationRepository,
            RecommendationItemRepository itemRepository,
            SoilRecordRepository soilRecordRepository,
            MarketPriceRepository marketPriceRepository,
            FarmService farmService,
            WeatherProvider weatherProvider,
            ObjectMapper objectMapper,
            Clock utcClock) {
        this.profileRepository = profileRepository;
        this.recommendationRepository = recommendationRepository;
        this.itemRepository = itemRepository;
        this.soilRecordRepository = soilRecordRepository;
        this.marketPriceRepository = marketPriceRepository;
        this.farmService = farmService;
        this.weatherProvider = weatherProvider;
        this.objectMapper = objectMapper;
        this.utcClock = utcClock;
    }

    @Transactional(readOnly = true)
    public List<AgronomyProfileSummary> listAgronomyProfiles() {
        return profileRepository.findAllByOrderByCropNameAsc().stream()
                .map(p -> new AgronomyProfileSummary(
                        p.getId(), p.getCropName(), p.getCategory(), p.getPriorityStates(),
                        p.getSuitableSoilTypes(), p.getWaterRequirement(), p.getSeasons(),
                        p.getSowingWindow(), p.getDurationDaysMin(), p.getDurationDaysMax()))
                .toList();
    }

    @Transactional
    public RecommendationResponse generateRecommendation(RecommendationRequest req) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        if (req.farmId() != null) {
            farmService.requireOwnedFarm(req.farmId());
        }

        // Fill optional soil metrics from latest farm soil record if omitted, without inventing values
        SoilRecordEntity latestSoil = req.farmId() != null
                ? soilRecordRepository.findByFarmerIdAndFarmIdOrderByTestDateDesc(farmerId, req.farmId())
                        .stream().findFirst().orElse(null)
                : null;

        Double ph = req.soilPh() != null ? req.soilPh() : (latestSoil != null ? latestSoil.getPh() : null);
        Double nitrogen = req.nitrogen() != null ? req.nitrogen() : (latestSoil != null ? latestSoil.getNitrogen() : null);
        Double phosphorus = req.phosphorus() != null ? req.phosphorus() : (latestSoil != null ? latestSoil.getPhosphorus() : null);
        Double potassium = req.potassium() != null ? req.potassium() : (latestSoil != null ? latestSoil.getPotassium() : null);
        Double ec = req.ecDsM() != null ? req.ecDsM() : (latestSoil != null ? latestSoil.getEcDsM() : null);
        Double oc = req.organicCarbonPct() != null
                ? req.organicCarbonPct()
                : (latestSoil != null ? latestSoil.getOrganicCarbonPct() : null);

        List<String> missingNotes = new ArrayList<>();
        if (ph == null) missingNotes.add("Soil pH omitted — pH scoring used neutral tolerance assumption.");
        if (nitrogen == null || phosphorus == null || potassium == null) {
            missingNotes.add("One or more Soil NPK values omitted — nutrient match marked partial; manual soil nutrient testing advised.");
        }
        if (ec == null) missingNotes.add("Soil EC (dS/m) not provided — salinity risk could not be verified.");
        if (req.budgetInr() == null) missingNotes.add("Target budget (INR) not provided — cost comparison skipped.");
        if (req.latitude() == null || req.longitude() == null) {
            missingNotes.add("Exact GPS coordinates omitted — district-level weather geocoding attempted.");
        }

        // Pull live weather snapshot cleanly if available
        String locationQuery = req.district().trim() + ", " + req.state().trim() + ", India";
        WeatherResponse weather = weatherProvider.fetchCurrentAndForecast(
                req.farmId(), locationQuery, req.latitude(), req.longitude());
        String weatherSummary = weather.liveDataAvailable()
                ? String.format(Locale.ROOT, "%.1f°C, %.0f%% RH, %.1f mm rain (%s) as of %s",
                        safeNum(weather.temperatureC()), safeNum(weather.humidityPct()),
                        safeNum(weather.rainfallMm()), weather.conditionSummary(), weather.observedAt())
                : weather.statusMessage();

        // Map reference market prices
        Map<String, MarketPriceEntity> marketByCrop = marketPriceRepository.findAllByOrderByPriceDateDescCommodityAsc()
                .stream()
                .collect(Collectors.toMap(
                        m -> normalizeCropKey(m.getCommodity()),
                        m -> m,
                        (a, b) -> a));

        String areaUnit = req.areaUnit() != null && !req.areaUnit().isBlank()
                ? req.areaUnit().trim().toUpperCase()
                : "ACRES";
        double acres = areaUnit.startsWith("HECTARE") ? req.farmSize() * 2.47105 : req.farmSize();
        boolean irrigationAvailable = req.irrigationAvailable() == null || req.irrigationAvailable();
        String waterAvail = req.waterAvailability() != null && !req.waterAvailability().isBlank()
                ? req.waterAvailability().trim().toUpperCase()
                : (irrigationAvailable ? "MODERATE" : "LOW");
        String investPref = req.investmentPreference() != null && !req.investmentPreference().isBlank()
                ? req.investmentPreference().trim().toUpperCase()
                : "BALANCED";
        String riskPref = req.riskPreference() != null && !req.riskPreference().isBlank()
                ? req.riskPreference().trim().toUpperCase()
                : "MODERATE";
        String laborAvail = req.laborAvailability() != null && !req.laborAvailability().isBlank()
                ? req.laborAvailability().trim().toUpperCase()
                : "MODERATE";

        List<CropAgronomyProfileEntity> profiles = profileRepository.findAllByOrderByCropNameAsc();
        if (profiles.isEmpty()) {
            throw new BusinessValidationException("Agronomy knowledge base is empty; contact administrator.");
        }

        List<ScoredCrop> scored = new ArrayList<>();
        for (CropAgronomyProfileEntity profile : profiles) {
            scored.add(scoreCrop(
                    profile, req, ph, nitrogen, phosphorus, potassium, ec, oc,
                    irrigationAvailable, waterAvail, investPref, riskPref, acres,
                    weather, marketByCrop.get(normalizeCropKey(profile.getCropName()))));
        }

        scored.sort(Comparator.comparingInt(ScoredCrop::score).reversed()
                .thenComparing(s -> s.profile().getCropName()));
        List<ScoredCrop> top5 = scored.stream().limit(5).toList();

        List<String> assumptions = List.of(
                String.format(Locale.ROOT, "Land converted to %.2f effective acres (input: %.2f %s).", acres, req.farmSize(), areaUnit),
                "Cultivation cost & yield bands represent typical regional management benchmarks; actual farm outcomes vary by hybrid selection, rainfall distribution, and pest pressure.",
                "Economic figures show indicative revenue & gross margin before land lease, family labor imputation, and transport deductions.");

        String weatherDate = LocalDate.now(utcClock).toString();
        List<String> dataSources = new ArrayList<>();
        dataSources.add("FarmWise Validated Crop Agronomy Matrix (v1.0, Telangana & Pan-India benchmarks)");
        dataSources.add(weather.liveDataAvailable()
                ? "Weather: Open-Meteo live telemetry & 5-day forecast (" + weather.observedAt() + ")"
                : "Weather: Live weather unavailable (" + weather.providerName() + ", checked " + weatherDate + ")");
        dataSources.add("Market Price Reference: FarmWise Mandi Reference Benchmarks (see Market Intelligence for provider status & dates)");

        CropRecommendationEntity rec = new CropRecommendationEntity();
        rec.setFarmerId(farmerId);
        rec.setFarmId(req.farmId());
        rec.setState(req.state().trim());
        rec.setDistrict(req.district().trim());
        rec.setMandal(trimOrNull(req.mandal()));
        rec.setVillage(trimOrNull(req.village()));
        rec.setLatitude(req.latitude() != null ? req.latitude() : weather.latitude());
        rec.setLongitude(req.longitude() != null ? req.longitude() : weather.longitude());
        rec.setFarmSize(req.farmSize());
        rec.setAreaUnit(areaUnit);
        rec.setSoilType(req.soilType().trim());
        rec.setSoilPh(ph);
        rec.setNitrogen(nitrogen);
        rec.setPhosphorus(phosphorus);
        rec.setPotassium(potassium);
        rec.setEcDsM(ec);
        rec.setOrganicCarbonPct(oc);
        rec.setPreviousCrop(trimOrNull(req.previousCrop()));
        rec.setCurrentCrop(trimOrNull(req.currentCrop()));
        rec.setIrrigationAvailable(irrigationAvailable);
        rec.setWaterSource(trimOrNull(req.waterSource()));
        rec.setWaterAvailability(waterAvail);
        rec.setIrrigationMethod(trimOrNull(req.irrigationMethod()));
        rec.setSeason(req.season().trim().toUpperCase());
        rec.setPlannedSowingDate(req.plannedSowingDate());
        rec.setBudgetInr(req.budgetInr());
        rec.setInvestmentPreference(investPref);
        rec.setRiskPreference(riskPref);
        rec.setLaborAvailability(laborAvail);
        rec.setWeatherSummary(weatherSummary);
        rec.setWeatherProvider(weather.providerName());
        rec.setMissingDataNotes(String.join(" ", missingNotes));
        rec.setAssumptionsJson(writeJson(assumptions));
        rec.setDataSourcesJson(writeJson(dataSources));
        rec.setDisclaimer(OFFICIAL_DISCLAIMER);
        rec = recommendationRepository.save(rec);

        List<RecommendationItemEntity> savedItems = new ArrayList<>();
        for (int i = 0; i < top5.size(); i++) {
            ScoredCrop sc = top5.get(i);
            RecommendationItemEntity item = sc.toEntity(rec.getId(), i + 1);
            savedItems.add(itemRepository.save(item));
        }

        return toResponse(rec, savedItems);
    }

    @Transactional(readOnly = true)
    public List<RecommendationResponse> listMyRecommendations() {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        return recommendationRepository.findByFarmerIdOrderByCreatedAtDesc(farmerId).stream()
                .map(r -> toResponse(r, itemRepository.findByRecommendationIdOrderByRankOrderAsc(r.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public RecommendationResponse getRecommendation(UUID id) {
        CropRecommendationEntity rec = recommendationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop recommendation not found."));
        SecurityUtils.assertOwnerOrAdmin(rec.getFarmerId(), "crop recommendation");
        return toResponse(rec, itemRepository.findByRecommendationIdOrderByRankOrderAsc(rec.getId()));
    }

    @Transactional
    public MessageResponse deleteRecommendation(UUID id) {
        CropRecommendationEntity rec = recommendationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop recommendation not found."));
        SecurityUtils.assertOwnerOrAdmin(rec.getFarmerId(), "crop recommendation");
        recommendationRepository.delete(rec);
        return new MessageResponse("Crop recommendation deleted.", OffsetDateTime.now(utcClock));
    }

    @Transactional(readOnly = true)
    public RecommendationCompareResponse compareRecommendations(List<UUID> ids) {
        if (ids == null || ids.size() < 2 || ids.size() > 4) {
            throw new BusinessValidationException("Provide between 2 and 4 recommendation IDs to compare.");
        }
        List<RecommendationResponse> reports = ids.stream().map(this::getRecommendation).toList();
        return new RecommendationCompareResponse(
                reports,
                "Comparison across " + reports.size() + " saved recommendation runs showing soil/season inputs and top crops.");
    }

    @Transactional
    public WeatherRefreshResponse refreshWeatherAndReevaluate(UUID id) {
        CropRecommendationEntity existing = recommendationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop recommendation not found."));
        SecurityUtils.assertOwnerOrAdmin(existing.getFarmerId(), "crop recommendation");

        String locationQuery = existing.getDistrict() + ", " + existing.getState() + ", India";
        WeatherResponse live = weatherProvider.fetchCurrentAndForecast(
                existing.getFarmId(), locationQuery, existing.getLatitude(), existing.getLongitude());
        if (!live.liveDataAvailable()) {
            return new WeatherRefreshResponse(
                    false,
                    "Live weather feed unavailable right now (" + live.statusMessage() + "). Existing recommendation preserved.",
                    getRecommendation(id));
        }

        double rain5d = live.dailyForecast() == null
                ? 0.0
                : live.dailyForecast().stream()
                        .map(d -> d.precipitationMm() != null ? d.precipitationMm() : 0.0)
                        .mapToDouble(Double::doubleValue)
                        .sum();
        boolean meaningfulChange = (live.temperatureC() != null && (live.temperatureC() >= 36.0 || live.temperatureC() <= 16.0))
                || rain5d >= 15.0
                || existing.getWeatherSummary() == null
                || !existing.getWeatherSummary().contains(live.conditionSummary());

        if (!meaningfulChange) {
            return new WeatherRefreshResponse(
                    false,
                    "Current Open-Meteo conditions remain consistent with your saved recommendation.",
                    getRecommendation(id));
        }

        RecommendationRequest refreshReq = new RecommendationRequest(
                existing.getFarmId(),
                existing.getState(),
                existing.getDistrict(),
                existing.getMandal(),
                existing.getVillage(),
                existing.getLatitude(),
                existing.getLongitude(),
                existing.getFarmSize(),
                existing.getAreaUnit(),
                existing.getSoilType(),
                existing.getSoilPh(),
                existing.getNitrogen(),
                existing.getPhosphorus(),
                existing.getPotassium(),
                existing.getEcDsM(),
                existing.getOrganicCarbonPct(),
                existing.getPreviousCrop(),
                existing.getCurrentCrop(),
                existing.isIrrigationAvailable(),
                existing.getWaterSource(),
                existing.getWaterAvailability(),
                existing.getIrrigationMethod(),
                existing.getSeason(),
                existing.getPlannedSowingDate(),
                existing.getBudgetInr(),
                existing.getInvestmentPreference(),
                existing.getRiskPreference(),
                existing.getLaborAvailability());
        RecommendationResponse updated = generateRecommendation(refreshReq);
        return new WeatherRefreshResponse(
                true,
                String.format(Locale.ROOT, "Updated recommendations using live %s weather (%.1f°C, %.1f mm 5-day rain).",
                        live.locationName(), safeNum(live.temperatureC()), rain5d),
                updated);
    }

    @Transactional(readOnly = true)
    public byte[] exportRecommendation(UUID id, String format) {
        RecommendationResponse rec = getRecommendation(id);
        List<String> headers = List.of(
                "Rank", "Crop", "Score", "Soil Fit", "Climate Fit", "Water Fit",
                "Sowing Window", "Est Yield", "Cultivation Cost", "Est Profit Range", "Major Risks");
        List<List<String>> rows = rec.recommendations().stream()
                .map(item -> List.of(
                        String.valueOf(item.rankOrder()),
                        item.cropName(),
                        item.suitabilityScore() + "/100",
                        item.soilCompatibility(),
                        item.climateCompatibility(),
                        item.waterCompatibility(),
                        item.sowingWindow(),
                        item.estYieldRange(),
                        item.cultivationCostRange(),
                        item.estProfitRange(),
                        item.majorRisks()))
                .toList();

        if ("CSV".equalsIgnoreCase(format)) {
            return ExportUtils.toCsvBytes(headers, rows);
        }
        String subtitle = String.format(Locale.ROOT, "%s, %s | %.2f %s | Soil: %s | Season: %s",
                rec.district(), rec.state(), rec.farmSize(), rec.areaUnit(), rec.soilType(), rec.season());
        return ExportUtils.toPdfBytes("Crop Recommendation Report", subtitle, headers, rows, rec.disclaimer());
    }

    private ScoredCrop scoreCrop(
            CropAgronomyProfileEntity p,
            RecommendationRequest req,
            Double ph,
            Double n,
            Double phos,
            Double k,
            Double ec,
            Double oc,
            boolean irrigationAvailable,
            String waterAvail,
            String investPref,
            String riskPref,
            double acres,
            WeatherResponse weather,
            MarketPriceEntity refMandi) {

        int score = 35; // baseline agronomic eligibility
        List<String> reasons = new ArrayList<>();
        List<String> limitations = new ArrayList<>();

        // 1. State / regional suitability (up to +14)
        if (containsToken(p.getPriorityStates(), req.state())) {
            score += 14;
            reasons.add("Well-established commercial belt in " + req.state());
        } else {
            score += 4;
            limitations.add(req.state() + " is outside the crop's primary belt (" + p.getPriorityStates() + ")");
        }

        // 2. Season compatibility (up to +18 / penalty -15)
        String seasonMatch;
        if (containsToken(p.getSeasons(), req.season())) {
            score += 18;
            seasonMatch = "HIGH";
            reasons.add("Ideal fit for " + req.season() + " season");
        } else {
            score -= 14;
            seasonMatch = "LOW";
            limitations.add("Selected season (" + req.season() + ") falls outside recommended seasons: " + p.getSeasons());
        }

        // 3. Soil type + pH + NPK + EC (up to +20)
        int soilScore = 0;
        if (soilMatches(p.getSuitableSoilTypes(), req.soilType())) {
            soilScore += 10;
            reasons.add(req.soilType() + " aligns with preferred soils");
        } else {
            limitations.add("Soil type '" + req.soilType() + "' differs from ideal (" + p.getSuitableSoilTypes() + ")");
        }

        if (ph != null) {
            if (ph >= p.getPhMin() && ph <= p.getPhMax()) {
                soilScore += 6;
            } else if (ph >= p.getPhMin() - 0.5 && ph <= p.getPhMax() + 0.5) {
                soilScore += 2;
                limitations.add(String.format(Locale.ROOT, "Soil pH %.1f is slightly outside optimal %.1f-%.1f", ph, p.getPhMin(), p.getPhMax()));
            } else {
                score -= 8;
                limitations.add(String.format(Locale.ROOT, "Soil pH %.1f requires amendment for %.1f-%.1f range", ph, p.getPhMin(), p.getPhMax()));
            }
        }
        if (n != null && phos != null && k != null) {
            boolean nOk = n >= p.getNitrogenMin() * 0.75;
            boolean pOk = phos >= p.getPhosphorusMin() * 0.75;
            boolean kOk = k >= p.getPotassiumMin() * 0.75;
            if (nOk && pOk && kOk) {
                soilScore += 4;
            } else {
                limitations.add("Nutrient deficit detected — follow targeted basal NPK correction");
            }
        }
        if (ec != null && ec > 2.0 && ("Spice".equalsIgnoreCase(p.getCategory()) || "Pulse".equalsIgnoreCase(p.getCategory()))) {
            score -= 6;
            limitations.add(String.format(Locale.ROOT, "Elevated EC (%.2f dS/m) can stress salt-sensitive roots", ec));
        }
        if (oc != null && oc < 0.4) {
            limitations.add("Low organic carbon (<0.4%) — incorporate FYM/compost before sowing");
        }
        score += soilScore;
        String soilCompat = soilScore >= 14 ? "HIGH" : (soilScore >= 8 ? "MODERATE" : "LOW");

        // 4. Water & irrigation match (up to +12 / penalty)
        String waterCompat;
        String reqWater = p.getWaterRequirement().toUpperCase();
        if ("HIGH".equals(reqWater)) {
            if (irrigationAvailable && ("HIGH".equals(waterAvail) || "ADEQUATE".equals(waterAvail))) {
                score += 12;
                waterCompat = "HIGH";
            } else if (irrigationAvailable && "MODERATE".equals(waterAvail)) {
                score += 3;
                waterCompat = "MODERATE";
                limitations.add("High-water crop under moderate water availability — schedule carefully or use SRI/AWD");
            } else {
                score -= 22;
                waterCompat = "LOW";
                limitations.add("Insufficient water/irrigation for a high-water crop");
            }
        } else if ("MODERATE".equals(reqWater)) {
            if (irrigationAvailable || !"LOW".equals(waterAvail)) {
                score += 10;
                waterCompat = "HIGH";
            } else {
                score += 2;
                waterCompat = "MODERATE";
                limitations.add("Supplemental life-saving irrigation strongly advised during flowering/pod filling");
            }
        } else {
            score += 11;
            waterCompat = "HIGH";
            reasons.add("Tolerates low-to-moderate moisture regimes well");
        }

        // 5. Climate check using live weather when available (up to +8)
        String climateCompat = seasonMatch;
        if (weather.liveDataAvailable() && weather.temperatureC() != null) {
            double t = weather.temperatureC();
            if (t >= p.getTempMinC() && t <= p.getTempMaxC()) {
                score += 6;
                climateCompat = "HIGH";
            } else {
                score -= 5;
                climateCompat = "MODERATE";
                limitations.add(String.format(Locale.ROOT, "Current temperature (%.1f°C) is near boundary of ideal %.0f-%.0f°C",
                        t, p.getTempMinC(), p.getTempMaxC()));
            }
        } else {
            limitations.add("Live local weather unavailable at runtime — climate fit reflects seasonal norms only");
        }

        // 6. Rotation bonus (+4 if distinct from previous/current crop)
        String prev = req.previousCrop() != null ? req.previousCrop().trim().toLowerCase() : "";
        String curr = req.currentCrop() != null ? req.currentCrop().trim().toLowerCase() : "";
        String cropLower = p.getCropName().toLowerCase();
        if (!prev.isBlank() && !cropLower.contains(prev) && !prev.contains(cropLower.split(" ")[0])) {
            score += 4;
            reasons.add("Supports healthy crop rotation after " + req.previousCrop());
        } else if (!prev.isBlank() || !curr.isBlank()) {
            limitations.add("Avoid continuous monocropping with the same crop family to curb soil-borne pests");
        }

        // 7. Budget & investment preference check
        double minCostTotal = p.getCostPerAcreMinInr().doubleValue() * acres;
        double maxCostTotal = p.getCostPerAcreMaxInr().doubleValue() * acres;
        if (req.budgetInr() != null && req.budgetInr().doubleValue() > 0) {
            if (req.budgetInr().doubleValue() >= maxCostTotal) {
                score += 5;
            } else if (req.budgetInr().doubleValue() >= minCostTotal) {
                score += 2;
            } else {
                score -= 10;
                limitations.add(String.format(Locale.ROOT, "Budget INR %.0f is below estimated cultivation cost INR %.0f",
                        req.budgetInr().doubleValue(), minCostTotal));
            }
        }
        if ("LOW".equals(riskPref) && ("Spice".equalsIgnoreCase(p.getCategory()) || "Vegetable".equalsIgnoreCase(p.getCategory()))) {
            score -= 5;
            limitations.add("Higher price/pest volatility compared to low-risk pulses/grains");
        }
        if ("LOW_COST".equals(investPref) && p.getCostPerAcreMinInr().doubleValue() <= 18000) {
            score += 4;
        }

        int finalScore = Math.max(15, Math.min(98, score));

        // Scale economics by acres
        double yieldMin = p.getYieldPerAcreMinQuintal() * acres;
        double yieldMax = p.getYieldPerAcreMaxQuintal() * acres;
        BigDecimal unitPrice = (refMandi != null && refMandi.getModalPriceInr() != null)
                ? refMandi.getModalPriceInr()
                : p.getIndicativePricePerQuintalInr();
        String priceLabel = refMandi != null
                ? String.format(Locale.ROOT, "INR %.0f / quintal (Ref mandi %s, %s)",
                        unitPrice.doubleValue(), refMandi.getMarketName(), refMandi.getPriceDate())
                : String.format(Locale.ROOT, "INR %.0f / quintal (Agronomy benchmark)", unitPrice.doubleValue());

        double revMin = yieldMin * unitPrice.doubleValue();
        double revMax = yieldMax * unitPrice.doubleValue();
        double profitMin = revMin - maxCostTotal;
        double profitMax = revMax - minCostTotal;

        if (reasons.isEmpty()) {
            reasons.add("Moderate multi-factor fit for regional soil and farming conditions");
        }
        if (limitations.isEmpty()) {
            limitations.add("Validate local seed variety availability and micro-level field drainage prior to sowing.");
        }

        return new ScoredCrop(
                p,
                finalScore,
                soilCompat,
                climateCompat,
                waterCompat,
                String.join(". ", reasons) + ".",
                String.format(Locale.ROOT, "%.1f - %.1f quintals (across %.2f acres)", yieldMin, yieldMax, acres),
                String.format(Locale.ROOT, "INR %,d - %,d", Math.round(minCostTotal), Math.round(maxCostTotal)),
                priceLabel,
                String.format(Locale.ROOT, "INR %,d - %,d", Math.round(revMin), Math.round(revMax)),
                String.format(Locale.ROOT, "INR %,d - %,d", Math.round(profitMin), Math.round(profitMax)),
                String.join("; ", limitations));
    }

    private record ScoredCrop(
            CropAgronomyProfileEntity profile,
            int score,
            String soilCompatibility,
            String climateCompatibility,
            String waterCompatibility,
            String explanation,
            String estYieldRange,
            String costRange,
            String indicativePrice,
            String revenueRange,
            String profitRange,
            String limitations) {

        RecommendationItemEntity toEntity(UUID recommendationId, int rank) {
            RecommendationItemEntity e = new RecommendationItemEntity();
            e.setRecommendationId(recommendationId);
            e.setRankOrder(rank);
            e.setCropName(profile.getCropName());
            e.setCategory(profile.getCategory());
            e.setSuitabilityScore(score);
            e.setSoilCompatibility(soilCompatibility);
            e.setClimateCompatibility(climateCompatibility);
            e.setWaterCompatibility(waterCompatibility);
            e.setExplanation(explanation);
            e.setSowingWindow(profile.getSowingWindow());
            e.setCropDuration(profile.getDurationDaysMin() + "-" + profile.getDurationDaysMax() + " days");
            e.setWaterRequirement(profile.getWaterRequirement());
            e.setNutrientRequirements(profile.getNutrientGuidance());
            e.setEstYieldRange(estYieldRange);
            e.setCultivationCostRange(costRange);
            e.setIndicativeSellingPrice(indicativePrice);
            e.setIndicativeRevenueRange(revenueRange);
            e.setEstProfitRange(profitRange);
            e.setMajorRisks(profile.getRiskNotes());
            e.setLimitations(limitations);
            return e;
        }
    }

    private RecommendationResponse toResponse(CropRecommendationEntity r, List<RecommendationItemEntity> items) {
        return new RecommendationResponse(
                r.getId(), r.getFarmId(), r.getState(), r.getDistrict(), r.getMandal(), r.getVillage(),
                r.getLatitude(), r.getLongitude(), r.getFarmSize(), r.getAreaUnit(), r.getSoilType(),
                r.getSoilPh(), r.getNitrogen(), r.getPhosphorus(), r.getPotassium(), r.getEcDsM(),
                r.getOrganicCarbonPct(), r.getPreviousCrop(), r.getCurrentCrop(),
                r.isIrrigationAvailable(), r.getWaterSource(), r.getWaterAvailability(), r.getIrrigationMethod(),
                r.getSeason(), r.getPlannedSowingDate(), r.getBudgetInr(), r.getInvestmentPreference(),
                r.getRiskPreference(), r.getLaborAvailability(), r.getWeatherSummary(), r.getWeatherProvider(),
                r.getMissingDataNotes(), readJsonList(r.getAssumptionsJson()), readJsonList(r.getDataSourcesJson()),
                r.getDisclaimer(),
                items.stream().map(i -> new RecommendationItemDto(
                        i.getId(), i.getRankOrder(), i.getCropName(), i.getCategory(), i.getSuitabilityScore(),
                        i.getSoilCompatibility(), i.getClimateCompatibility(), i.getWaterCompatibility(),
                        i.getExplanation(), i.getSowingWindow(), i.getCropDuration(), i.getWaterRequirement(),
                        i.getNutrientRequirements(), i.getEstYieldRange(), i.getCultivationCostRange(),
                        i.getIndicativeSellingPrice(), i.getIndicativeRevenueRange(), i.getEstProfitRange(),
                        i.getMajorRisks(), i.getLimitations())).toList(),
                r.getCreatedAt());
    }

    private static boolean containsToken(String listCsv, String needle) {
        if (listCsv == null || needle == null || needle.isBlank()) {
            return false;
        }
        String n = needle.trim().toLowerCase();
        String hay = listCsv.toLowerCase();
        return hay.contains(n);
    }

    private static boolean soilMatches(String suitableCsv, String soilType) {
        if (suitableCsv == null || soilType == null) {
            return false;
        }
        String hay = suitableCsv.toLowerCase();
        for (String word : soilType.toLowerCase().split("[\\s,/()-]+")) {
            if (word.length() >= 3 && !word.equals("soil") && hay.contains(word)) {
                return true;
            }
        }
        return hay.contains(soilType.trim().toLowerCase());
    }

    private static String normalizeCropKey(String name) {
        if (name == null) return "";
        return name.toLowerCase().replaceAll("\\(.*?\\)", "").trim();
    }

    private static String trimOrNull(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }

    private static double safeNum(Double d) {
        return d != null ? d : 0.0;
    }

    private String writeJson(List<String> items) {
        try {
            return objectMapper.writeValueAsString(items);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private List<String> readJsonList(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(raw, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of(raw);
        }
    }
}
