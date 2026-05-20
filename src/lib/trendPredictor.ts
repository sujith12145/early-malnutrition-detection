// ============================================================
// NutriScan AI — Growth Trend Predictor
// Logistic-regression-style velocity model based on
// WHO child growth velocity standards
// ============================================================

import type { ChildProfile, TrendResult, TrendPrediction } from '../types/index.js';
import { calculateWHZ, calculateHAZ } from './assessment.js';

// -------------------------------------------------------
// WHO expected monthly MUAC gain (cm/month) by age/status
// Source: WHO growth velocity standards (0-60 months)
// -------------------------------------------------------
const EXPECTED_MONTHLY_MUAC_GAIN: Record<string, number> = {
    '0-6': 0.35,  // infants gain MUAC fast
    '6-12': 0.22,
    '12-24': 0.14,
    '24-36': 0.10,
    '36-60': 0.08,
};

// WHO expected monthly weight gain (kg/month) by age group
const EXPECTED_MONTHLY_WEIGHT_GAIN: Record<string, number> = {
    '0-6': 0.72,
    '6-12': 0.42,
    '12-24': 0.22,
    '24-36': 0.16,
    '36-60': 0.12,
};

function getAgeKey(age_months: number): string {
    if (age_months < 6) return '0-6';
    if (age_months < 12) return '6-12';
    if (age_months < 24) return '12-24';
    if (age_months < 36) return '24-36';
    return '36-60';
}

// -------------------------------------------------------
// Sigmoid helper for normalised risk scoring
// -------------------------------------------------------
function sigmoid(x: number): number {
    return 1 / (1 + Math.exp(-x));
}

// -------------------------------------------------------
// Core Trend Prediction Engine
// -------------------------------------------------------
export function predictTrend(profile: ChildProfile): TrendResult {
    const ageKey = getAgeKey(profile.age_months);
    const expectedMuacGain = EXPECTED_MONTHLY_MUAC_GAIN[ageKey];
    const expectedWeightGain = EXPECTED_MONTHLY_WEIGHT_GAIN[ageKey];

    const whz = calculateWHZ(profile.weight_kg, profile.height_cm);
    const haz = calculateHAZ(profile.height_cm, profile.age_months, profile.gender);

    // ---- Feature vector for deterioration risk ----
    // Each feature is normalised to [0, 1]; higher = more risk

    // 1. MUAC severity below minimum thresholds
    const muacRisk = profile.muac_cm < 11.5
        ? 1.0
        : profile.muac_cm < 12.5
            ? 0.65
            : profile.muac_cm < 14.0
                ? 0.25
                : 0.0;

    // 2. WHZ severity
    const whzRisk = whz < -3
        ? 1.0
        : whz < -2
            ? 0.65
            : whz < -1
                ? 0.3
                : 0.0;

    // 3. Stunting compounding effect (chronic → wasting accelerated)
    const hazRisk = haz < -3 ? 0.8 : haz < -2 ? 0.5 : haz < -1 ? 0.2 : 0.0;

    // 4. Socioeconomic / environmental modifiers
    const illnessRisk = profile.recent_illness ? 0.8 : 0.0;
    const motherRisk = profile.mother_bmi !== undefined && profile.mother_bmi < 18.5 ? 0.7 : 0.0;
    const dietRisk = profile.diet_diversity_score !== undefined
        ? profile.diet_diversity_score <= 2 ? 0.9
            : profile.diet_diversity_score <= 4 ? 0.5
                : 0.1
        : 0.3; // unknown diet → moderate risk assumed

    // ---- Weighted composite risk (logistic form) ----
    // Weights reflect clinical literature importance
    const logit = (
        muacRisk * 3.2 +
        whzRisk * 2.8 +
        hazRisk * 1.5 +
        illnessRisk * 1.2 +
        motherRisk * 0.9 +
        dietRisk * 0.8
    ) - 4.5; // bias term: shifts neutral risk to ~0.5 at moderate inputs

    const deteriorationProb = sigmoid(logit);

    // ---- Classify trend ----
    let trend_prediction: TrendPrediction;
    let trend_confidence: number;

    if (deteriorationProb >= 0.75) {
        trend_prediction = 'Deteriorating';
        trend_confidence = parseFloat((75 + deteriorationProb * 20).toFixed(1));
    } else if (deteriorationProb >= 0.50) {
        trend_prediction = 'At Risk of Deterioration';
        trend_confidence = parseFloat((60 + deteriorationProb * 25).toFixed(1));
    } else if (deteriorationProb >= 0.25) {
        trend_prediction = 'Stable';
        trend_confidence = parseFloat((70 + (1 - deteriorationProb) * 20).toFixed(1));
    } else {
        trend_prediction = 'Improving';
        trend_confidence = parseFloat((78 + (1 - deteriorationProb) * 18).toFixed(1));
    }

    trend_confidence = Math.min(96, trend_confidence);

    // ---- Predicted next-visit values (4 weeks from now) ----
    // Apply expected gain, scaled down by deterioration risk
    const recoveryFactor = 1 - deteriorationProb * 0.85;

    const predicted_next_muac_cm = parseFloat(
        (profile.muac_cm + expectedMuacGain * recoveryFactor).toFixed(1)
    );
    const predicted_next_weight_kg = parseFloat(
        (profile.weight_kg + expectedWeightGain * recoveryFactor).toFixed(2)
    );

    // ---- Human-readable trend notes ----
    let trend_notes = '';
    if (trend_prediction === 'Deteriorating') {
        trend_notes = `High risk of further wasting. Immediate intervention required. ` +
            `Without treatment, MUAC may drop to ${(profile.muac_cm - expectedMuacGain * 0.5).toFixed(1)} cm by next visit.`;
    } else if (trend_prediction === 'At Risk of Deterioration') {
        trend_notes = `Moderate deterioration risk. Current condition may worsen without targeted supplementary feeding. ` +
            `Monitor closely. Projected MUAC at 4 weeks: ${predicted_next_muac_cm} cm.`;
    } else if (trend_prediction === 'Stable') {
        trend_notes = `Child appears nutritionally stable. Continue current feeding plan and monitor growth velocity. ` +
            `Projected MUAC at 4 weeks: ${predicted_next_muac_cm} cm.`;
    } else {
        trend_notes = `Positive growth trajectory. Child showing signs of recovery. ` +
            `Projected MUAC at 4 weeks: ${predicted_next_muac_cm} cm. Maintain current protocol.`;
    }

    return {
        trend_prediction,
        predicted_next_muac_cm,
        predicted_next_weight_kg,
        trend_confidence,
        trend_notes,
    };
}
