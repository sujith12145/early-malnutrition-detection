// ============================================================
// NutriScan AI — AI Counselling Script Generator
// Generates field-worker talking points for caregiver counselling
// Based on: nutrition status, age, risk factors, mother's BMI
// ============================================================

import type { ChildProfile, CounsellingPoint, NutritionStatus, TrendResult } from '../types/index.js';

// -------------------------------------------------------
// Talk point templates
// -------------------------------------------------------

const SCRIPTS: Record<NutritionStatus, Record<string, CounsellingPoint>> = {
    SAM: {
        urgency: {
            title: '🚨 Urgent Action Needed',
            script: `Your child has severe acute malnutrition. This is a medical emergency. ` +
                `Please take your child to the nearest health facility immediately. ` +
                `Do not wait — without treatment, severe malnutrition can be life-threatening.`,
            priority: 'high',
        },
        rutf: {
            title: '🥜 RUTF (Therapeutic Food) Instructions',
            script: `Your child will receive RUTF sachets — a special peanut-based paste that has everything needed for recovery. ` +
                `Give 200 kcal per kg of body weight per day, spread across 5–6 feeds. ` +
                `Do not replace RUTF with other foods. Always offer clean water alongside RUTF.`,
            priority: 'high',
        },
        breastfeeding: {
            title: '🤱 Continue Breastfeeding',
            script: `If your child is still breastfeeding, please continue. Breast milk provides essential antibodies and nutrition ` +
                `that work alongside RUTF. Breastfeed before offering RUTF.`,
            priority: 'high',
        },
        hygiene: {
            title: '🧼 Hand Hygiene is Critical',
            script: `Children with SAM are very vulnerable to infection. Always wash hands with soap before preparing food or feeding your child. ` +
                `Use clean water for all food preparation. Do not share utensils with sick family members.`,
            priority: 'medium',
        },
        monitoring: {
            title: '📅 Weekly Check-ups Required',
            script: `Please bring your child back every week for weight and MUAC measurement. ` +
                `Watch for danger signs: swollen feet or face (oedema), unconsciousness, or seizures — go to hospital immediately if these occur.`,
            priority: 'high',
        },
    },
    MAM: {
        supplementation: {
            title: '🌽 Supplementary Food (CSB+ / Plumpy\'Sup)',
            script: `Your child is receiving supplementary food sachets. Give the recommended quantity every day, in addition to regular family meals. ` +
                `Do not share the supplementary food with other family members — it is specifically formulated for your child's needs.`,
            priority: 'high',
        },
        diversity: {
            title: '🥗 Increase Food Diversity',
            script: `Try to include at least 5 different food groups each day: cereals (porridge, rice), proteins (eggs, beans, fish), ` +
                `dairy (milk, yogurt), fruits, and vegetables. Even small amounts from each group make a big difference.`,
            priority: 'high',
        },
        frequency: {
            title: '⏰ Feed More Often',
            script: `Children recovering from malnutrition have small stomachs. Feed your child 5–6 small meals per day ` +
                `instead of 2–3 large ones. Each meal should be energy-dense — add a teaspoon of oil or groundnut paste to porridge.`,
            priority: 'medium',
        },
        monitoring: {
            title: '📅 Bi-weekly Check-ups',
            script: `Please bring your child to the health post every two weeks. We will measure MUAC and weight to track progress. ` +
                `Your child should graduate from this programme when MUAC reaches 12.5 cm.`,
            priority: 'medium',
        },
        illness: {
            title: '💊 Treat Illness Promptly',
            script: `Illness like diarrhoea or fever can quickly worsen malnutrition. ` +
                `If your child has diarrhoea, give oral rehydration solution (ORS). Seek medical care within 24 hours for fever, diarrhoea, or difficulty breathing.`,
            priority: 'medium',
        },
    },
    Normal: {
        prevention: {
            title: '✅ Maintain Good Nutrition',
            script: `Your child's nutrition is currently good. Keep up the diverse, balanced diet. ` +
                `Continue breastfeeding if applicable (WHO recommends up to 2 years and beyond).`,
            priority: 'low',
        },
        diversity: {
            title: '🥗 Food Group Diversity',
            script: `Aim for 5 or more food groups daily: grains, protein foods (eggs, meat, fish, legumes), dairy, fruits, and vegetables. ` +
                `Vitamin A-rich foods (orange/yellow vegetables and fruits) are especially important for immunity.`,
            priority: 'low',
        },
        hygiene: {
            title: '🧼 Water, Sanitation & Hygiene',
            script: `Good hygiene prevents illness that can lead to malnutrition. Wash hands before feeding, use clean water, ` +
                `and ensure your home and cooking area are clean.`,
            priority: 'low',
        },
        schedule: {
            title: '📅 Regular Growth Monitoring',
            script: `Even though your child is healthy now, please come back in 3 months for a growth check. ` +
                `Regular monitoring catches early problems before they become serious.`,
            priority: 'low',
        },
    },
};

// -------------------------------------------------------
// Dynamic script additions based on risk factors
// -------------------------------------------------------
function getRiskSpecificPoints(
    profile: ChildProfile,
    status: NutritionStatus,
    trend: TrendResult
): CounsellingPoint[] {
    const points: CounsellingPoint[] = [];

    // Mother underweight → household food security concern
    if (profile.mother_bmi !== undefined && profile.mother_bmi < 18.5) {
        points.push({
            title: '👩 Mother\'s Nutrition Matters',
            script: `Your own nutrition affects your child's health, especially if breastfeeding. ` +
                `Please visit the adult nutrition programme at this facility. A well-nourished mother provides better breast milk and is better able to care for her child.`,
            priority: 'high',
        });
    }

    // Recent illness
    if (profile.recent_illness) {
        points.push({
            title: '🤒 Recovery After Illness',
            script: `Children often lose weight and muscle mass during illness. Now that the illness is over, ` +
                `your child needs extra food to recover — at least 25% more calories than usual. ` +
                `Offer frequent small meals with high-energy foods like eggs, groundnut paste, and fortified porridge.`,
            priority: status === 'SAM' ? 'high' : 'medium',
        });
    }

    // Poor diet diversity
    if (profile.diet_diversity_score !== undefined && profile.diet_diversity_score <= 3) {
        points.push({
            title: '🌈 Improve Dietary Diversity',
            script: `Your child is currently eating only a few types of food. A diet with more variety prevents micronutrient deficiencies. ` +
                `Even local, affordable foods like dark leafy greens, orange-fleshed sweet potato, lentils, and small fish can dramatically improve nutrition.`,
            priority: 'high',
        });
    }

    // Deteriorating trend
    if (trend.trend_prediction === 'Deteriorating' || trend.trend_prediction === 'At Risk of Deterioration') {
        points.push({
            title: '📉 Trend Alert: Worsening Risk',
            script: `Our analysis suggests your child\'s nutrition may worsen without intervention. ` +
                `The estimated MUAC at your next visit could be ${trend.predicted_next_muac_cm} cm. ` +
                `Please follow all dietary advice strictly and return in ` + (status === 'SAM' ? '1 week' : '2 weeks') + `.`,
            priority: 'high',
        });
    }

    return points;
}

// -------------------------------------------------------
// Main Counselling Script Generator
// -------------------------------------------------------
export function generateCounsellingScript(
    profile: ChildProfile,
    status: NutritionStatus,
    trend: TrendResult
): CounsellingPoint[] {
    const base = SCRIPTS[status];

    // Select the most relevant base points (max 4)
    const basePoints: CounsellingPoint[] = Object.values(base).slice(0, 4);

    // Add risk-specific dynamic points
    const dynamicPoints = getRiskSpecificPoints(profile, status, trend);

    // Combine and sort by priority (high first)
    const all = [...basePoints, ...dynamicPoints];
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    all.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

    // Return top 5 unique points
    return all.slice(0, 5);
}
