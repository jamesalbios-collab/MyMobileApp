import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getMeals,
  MEAL_TOTALS,
  type Meal,
  type MealGender,
  type MealGoal,
} from '@/data/meals';
import { MEAL_GOALS } from '@/constants/fitness';
import { PALETTE } from '@/utils/fitness';
import { useLogs } from '@/components/LogProvider';
import { useAuth } from '@/context/AuthContext';
import { logMealEntry, type MealLog } from '@/services/database';
import { Card, SectionTitle, Chip, ProgressBar, EmptyState, Button } from '@/components/ui-kit';
import { MacroSummary } from '@/components/Macros';

export default function MealsScreen() {
  const [gender, setGender] = useState<MealGender>('men');
  const [goal, setGoal] = useState<MealGoal>('fatLoss');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [logName, setLogName] = useState('');
  const [logCalories, setLogCalories] = useState(200);
  const { addEntry, waterMl, entries } = useLogs();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const dateKey = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  })();

  const meals = useMemo(() => getMeals(gender, goal), [gender, goal]);
  const totals = MEAL_TOTALS[gender][goal];
  const waterGoal = gender === 'women' ? 2000 : 2500;
  const mealEntries = entries.filter((entry) => entry.date === dateKey && entry.type === 'meal');
  const consumed = mealEntries.reduce((sum, entry) => sum + (entry.calories ?? 0), 0);

  const logMeal = async () => {
    if (!userId || !logName.trim()) return;
    const now = Date.now();
    const log: MealLog = {
      id: `${Date.now()}-meal`,
      userId,
      date: dateKey,
      mealSlot: 'Snack',
      foodName: logName.trim(),
      calories: Math.max(0, Math.round(logCalories)),
      protein: 0,
      carbs: 0,
      fats: 0,
      createdAt: now,
    };
    await logMealEntry(log);
    await addEntry({
      id: log.id,
      date: dateKey,
      type: 'meal',
      label: log.foodName,
      calories: log.calories,
      createdAt: now,
    });
    setLogName('');
  };

  const logWater = async (milliliters: number) => {
    if (!userId) return;
    const { logWaterIntake } = await import('@/services/database');
    await logWaterIntake(userId, dateKey, milliliters, waterGoal);
    await addEntry({
      id: `${Date.now()}-water-${milliliters}`,
      date: dateKey,
      type: 'water',
      label: `Water +${milliliters}ml`,
      waterMl: milliliters,
      createdAt: Date.now(),
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Nutrition</Text>
            <Text style={styles.title}>Meal Plan</Text>
          </View>
          <View style={styles.tabRow}>
            <TouchableOpacity style={[styles.tab, gender === 'men' && styles.tabActive]} onPress={() => setGender('men')}>
              <Text style={[styles.tabText, gender === 'men' && { color: '#0F172A' }]}>Men</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tab, gender === 'women' && styles.tabActive]} onPress={() => setGender('women')}>
              <Text style={[styles.tabText, gender === 'women' && { color: '#0F172A' }]}>Women</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.goalRow}>
          {MEAL_GOALS.map((value) => (
            <Chip
              key={value}
              label={value === 'fatLoss' ? 'Fat Loss' : 'Muscle Gain'}
              active={goal === value}
              color={PALETTE.accent}
              onPress={() => setGoal(value as MealGoal)}
            />
          ))}
        </View>

        <Card>
          <SectionTitle
            title="Daily Plan"
            subtitle={`${gender === 'men' ? "Men's" : "Women's"} · ${goal === 'fatLoss' ? 'Fat Loss' : 'Muscle Gain'}`}
          />
          <MacroSummary calories={totals.calories} protein={totals.protein} carbs={totals.carbs} fat={totals.fat} />
          <View style={{ marginTop: 12 }}>
            <ProgressBar
              label="Plan calories"
              progress={Math.min(1, totals.calories / 2600)}
              color={PALETTE.accent}
              valueLabel={`${Math.round(totals.calories)} kcal · P ${totals.protein}g · C ${totals.carbs}g · F ${totals.fat}g`}
            />
          </View>
        </Card>

        <Card>
          <SectionTitle title="Hydration Tracker" subtitle={`Daily goal ${waterGoal} ml`} />
          <ProgressBar
            label="Water"
            progress={Math.min(1, waterMl / waterGoal)}
            color="#38BDF8"
            valueLabel={`${waterMl} / ${waterGoal} ml`}
          />
          <View style={styles.waterRow}>
            <TouchableOpacity style={styles.waterButton} onPress={() => logWater(250)}>
              <Ionicons name="water-outline" size={18} color="#0F172A" />
              <Text style={styles.waterButtonText}>+250ml</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.waterButton} onPress={() => logWater(500)}>
              <Ionicons name="water-outline" size={18} color="#0F172A" />
              <Text style={styles.waterButtonText}>+500ml</Text>
            </TouchableOpacity>
            <Text style={styles.waterCount}>{waterMl} ml logged</Text>
          </View>
        </Card>

        {meals.map((meal) => (
          <MealCard
            key={meal.id}
            meal={meal}
            expanded={expandedId === meal.id}
            onToggle={() => setExpandedId(expandedId === meal.id ? null : meal.id)}
          />
        ))}

        <Card>
          <SectionTitle title="Custom Meal Logger" subtitle="Add any food or meal with calories" />
          <View style={styles.formRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Meal name (e.g. Chicken salad)"
              placeholderTextColor={PALETTE.muted}
              value={logName}
              onChangeText={setLogName}
            />
          </View>
          <View style={styles.formRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Calories"
              placeholderTextColor={PALETTE.muted}
              keyboardType="numeric"
              value={`${logCalories}`}
              onChangeText={(text) => setLogCalories(Number.parseInt(text.replace(/[^0-9]/g, '') || '0', 10))}
            />
          </View>
          <Button title="Log Meal" onPress={logMeal} />
        </Card>

        <Card>
          <SectionTitle title="Logged Meals" subtitle={`${consumed} kcal logged today`} />
          {mealEntries.length === 0 ? (
            <EmptyState title="No meals logged" hint="Log the plan or a custom meal to track intake." icon="🥗" />
          ) : (
            mealEntries.map((entry) => (
              <View key={entry.id} style={styles.logRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.logLabel}>{entry.label}</Text>
                  <Text style={styles.logMeta}>MEAL</Text>
                </View>
                <Text style={styles.logValue}>{entry.calories ?? 0} kcal</Text>
              </View>
            ))
          )}
        </Card>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const MealCard: React.FC<{ meal: Meal; expanded: boolean; onToggle: () => void }> = ({ meal, expanded, onToggle }) => (
  <Card>
    <TouchableOpacity style={styles.mealHeader} onPress={onToggle} activeOpacity={0.85}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.mealRole}>{meal.role}</Text>
        <Text style={styles.mealName}>{meal.name}</Text>
        <Text style={styles.mealMacro}>
          {Math.round(meal.calories)} kcal · P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
        </Text>
      </View>
      <Ionicons name={expanded ? 'chevron-up-outline' : 'chevron-down-outline'} size={20} color={PALETTE.muted} />
    </TouchableOpacity>
    {expanded ? (
      <View style={styles.mealBody}>
        <Text style={styles.mealSubLabel}>Ingredients</Text>
        {meal.ingredients.map((ingredient) => (
          <View key={ingredient} style={styles.bulletRow}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.bulletText}>{ingredient}</Text>
          </View>
        ))}
        <Text style={styles.mealSubLabel}>Prep Steps</Text>
        {meal.steps.map((step, index) => (
          <View key={`${step}-${index}`} style={styles.stepRow}>
            <Text style={styles.stepNumber}>{index + 1}</Text>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
        <Text style={styles.mealMeta}>Prep: {meal.prepMinutes} min</Text>
        {meal.tips ? <Text style={styles.mealTip}>Tip: {meal.tips}</Text> : null}
      </View>
    ) : null}
  </Card>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.bg },
  content: { padding: 18, gap: 14, paddingBottom: 140 },
  header: { gap: 12, paddingTop: 8 },
  eyebrow: { color: PALETTE.burn, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: PALETTE.text, fontSize: 28, fontWeight: '900' },
  tabRow: { flexDirection: 'row', gap: 8 },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: PALETTE.cardElevated,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  tabActive: { backgroundColor: PALETTE.accent, borderColor: PALETTE.accent },
  tabText: { color: PALETTE.muted, fontSize: 13, fontWeight: '800' },
  goalRow: { flexDirection: 'row', gap: 8 },
  formRow: { marginBottom: 10 },
  textInput: {
    backgroundColor: '#0B1220',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: PALETTE.text,
    fontSize: 14,
    fontWeight: '700',
  },
  waterRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 },
  waterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PALETTE.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  waterButtonText: { color: '#0F172A', fontWeight: '900', fontSize: 13 },
  waterCount: { color: PALETTE.muted, fontSize: 12, fontWeight: '700', width: '100%' },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mealRole: { color: PALETTE.burn, fontSize: 11, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' },
  mealName: { color: PALETTE.text, fontSize: 17, fontWeight: '900' },
  mealMacro: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
  mealBody: { marginTop: 12, gap: 8, borderTopWidth: 1, borderTopColor: PALETTE.border, paddingTop: 12 },
  mealSubLabel: { color: PALETTE.text, fontSize: 13, fontWeight: '900', marginTop: 4 },
  bulletRow: { flexDirection: 'row', gap: 8 },
  bullet: { color: PALETTE.accent, fontWeight: '900' },
  bulletText: { color: PALETTE.muted, fontSize: 13, lineHeight: 19, flex: 1 },
  stepRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stepNumber: {
    color: '#0F172A',
    backgroundColor: PALETTE.accent,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
    fontWeight: '900',
  },
  stepText: { color: PALETTE.muted, fontSize: 13, lineHeight: 19, flex: 1 },
  mealMeta: { color: PALETTE.muted, fontSize: 12, fontWeight: '700', marginTop: 4 },
  mealTip: { color: PALETTE.burn, fontSize: 12, lineHeight: 18, fontWeight: '700' },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  logLabel: { color: PALETTE.text, fontSize: 14, fontWeight: '700' },
  logMeta: { color: PALETTE.muted, fontSize: 11, marginTop: 2 },
  logValue: { color: PALETTE.muted, fontSize: 13, fontWeight: '900' },
});