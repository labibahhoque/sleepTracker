'use client';

import { useEffect, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement, Title, Tooltip, Legend);

interface Record {
  date: string;
  amount: number;
  text: string;
  caffeineIntake?: number;
  exerciseDuration?: number;
  stressLevel?: number;
  screenTime?: number;
  alcoholIntake?: number;
  roomTemp?: number;
  mealTiming?: number;
  sleepQuality?: number;
}

const PredictiveSleep = () => {
  const [predictions, setPredictions] = useState<number[]>([]);
  const [confidenceLower, setConfidenceLower] = useState<number[]>([]);
  const [confidenceUpper, setConfidenceUpper] = useState<number[]>([]);
  const [accuracy, setAccuracy] = useState<number>(0);
  const [factorImportance, setFactorImportance] = useState<{ name: string; impact: number; }[]>([]);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [sleepScore, setSleepScore] = useState<number>(0);
  const [trend, setTrend] = useState<'improving' | 'declining' | 'stable'>('stable');
  const [avgSleep, setAvgSleep] = useState<number>(0);
  const [scenarioFactors, setScenarioFactors] = useState({
    caffeine: 3,
    exercise: 45,
    stress: 5,
    screenTime: 60,
    alcohol: 2,
    roomTemp: 20,
    mealTiming: 3,
  });
  const [scenarioPredictions, setScenarioPredictions] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAndPredict = async () => {
      try {
        console.log('Fetching records from API...');
        const response = await fetch('/api/records');
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `Failed to fetch records: ${response.status}`);
        }
        
        const { records }: { records: Record[] } = await response.json();
        console.log('Records fetched:', records.length);

        if (!records || records.length === 0) {
          setError('No sleep records found. Add some records to see predictions.');
          setLoading(false);
          return;
        }

        if (records.length < 2) {
          setError('Not enough data for prediction. Add at least 2 sleep records.');
          setLoading(false);
          return;
        }

        // Use only last 30 days for better accuracy
        const recentRecords = records.slice(-30);
        
        // Normalize function: scale values to 0-1 range
        const normalize = (value: number, min: number, max: number): number => {
          return (value - min) / (max - min);
        };
        
        // Extract and normalize features for each record
        const features = recentRecords.map((r, i) => [
          normalize(i, 0, recentRecords.length),                    // Day index (trend)
          normalize(r.caffeineIntake ?? 0, 0, 10),                 // Caffeine (0-10)
          normalize(r.exerciseDuration ?? 0, 0, 120),              // Exercise (0-120 min)
          normalize(r.stressLevel ?? 5, 1, 10),                    // Stress (1-10)
          normalize(r.screenTime ?? 0, 0, 180),                    // Screen time (0-180 min)
          normalize(r.alcoholIntake ?? 0, 0, 10),                  // Alcohol (0-10)
          normalize(r.roomTemp ?? 20, 15, 25),                     // Room temp (15-25°C)
          normalize(10 - (r.mealTiming ?? 3), 0, 10),              // Meal timing (inverse)
          normalize(r.sleepQuality ?? 5, 1, 10)                    // Quality (1-10)
        ]);
        
        // Calculate averages for future predictions
        const avgFeatures = features[0].map((_, colIndex) => {
          const sum = features.reduce((acc, row) => acc + row[colIndex], 0);
          return sum / features.length;
        });
        
        console.log('Feature averages:', avgFeatures);
        
        const xs = tf.tensor2d(features);
        const ys = tf.tensor1d(recentRecords.map(r => r.amount));

        // Calculate mean for baseline prediction
        const avgSleep = recentRecords.reduce((sum, r) => sum + r.amount, 0) / recentRecords.length;
        
        // Deep neural network for multi-factor analysis (9 input features)
        const model = tf.sequential();
        model.add(tf.layers.dense({ units: 16, inputShape: [9], activation: 'relu' }));
        model.add(tf.layers.dropout({ rate: 0.2 }));
        model.add(tf.layers.dense({ units: 8, activation: 'relu' }));
        model.add(tf.layers.dense({ units: 1 }));
        model.compile({ optimizer: tf.train.adam(0.01), loss: 'meanSquaredError' });

        // Train model
        console.log('Training model with multi-factor analysis...');
        await model.fit(xs, ys, { epochs: 200, verbose: 0, shuffle: true });

        // Predict next 7 days using average factors from recent history
        // Assumes future factors will be similar to recent averages
        const futureData: number[][] = Array.from({ length: 7 }, (_, i) => {
          const futureFeatures = [...avgFeatures];
          futureFeatures[0] = normalize(recentRecords.length + i, 0, recentRecords.length + 7); // Update day index
          return futureFeatures;
        });
        const futureXs = tf.tensor2d(futureData);
        const preds = model.predict(futureXs) as tf.Tensor;
        const predValues = await preds.data();
        
        // Clamp predictions to realistic sleep ranges (3-12 hours) and apply smoothing
        const predArray = Array.from(predValues).map((val, idx) => {
          // Weight towards average to prevent extreme predictions
          const weighted = val * 0.6 + avgSleep * 0.4;
          // Clamp between 3 and 12 hours
          return Math.max(3, Math.min(12, weighted));
        });
        
        console.log('Predictions:', predArray);
        console.log('Average sleep:', avgSleep);
        setPredictions(predArray);
        setAvgSleep(avgSleep);

        // Calculate confidence intervals (±15% range based on historical variance)
        const variance = recentRecords.reduce((sum, r) => sum + Math.pow(r.amount - avgSleep, 2), 0) / recentRecords.length;
        const stdDev = Math.sqrt(variance);
        const confidenceMargin = stdDev * 1.5; // 1.5 std devs for ~87% confidence
        const lower = predArray.map(p => Math.max(3, p - confidenceMargin));
        const upper = predArray.map(p => Math.min(12, p + confidenceMargin));
        setConfidenceLower(lower);
        setConfidenceUpper(upper);

        // Calculate model accuracy (based on variance)
        const accuracyScore = Math.max(0, Math.min(100, 100 - (stdDev / avgSleep) * 100));
        setAccuracy(Math.round(accuracyScore));

        // Calculate factor importance using correlation analysis
        const factorNames = ['Trend', 'Caffeine', 'Exercise', 'Stress', 'Screen Time', 'Alcohol', 'Room Temp', 'Meal Timing', 'Sleep Quality'];
        const correlations = avgFeatures.map((_, idx) => {
          const factorValues = features.map(f => f[idx]);
          const sleepValues = recentRecords.map(r => r.amount);
          
          // Calculate Pearson correlation
          const meanFactor = factorValues.reduce((a, b) => a + b, 0) / factorValues.length;
          const meanSleep = sleepValues.reduce((a, b) => a + b, 0) / sleepValues.length;
          
          const numerator = factorValues.reduce((sum, val, i) => sum + (val - meanFactor) * (sleepValues[i] - meanSleep), 0);
          const denomFactor = Math.sqrt(factorValues.reduce((sum, val) => sum + Math.pow(val - meanFactor, 2), 0));
          const denomSleep = Math.sqrt(sleepValues.reduce((sum, val) => sum + Math.pow(val - meanSleep, 2), 0));
          
          const correlation = denomFactor && denomSleep ? numerator / (denomFactor * denomSleep) : 0;
          return Math.abs(correlation);
        });

        const importance = factorNames
          .map((name, idx) => ({ name, impact: correlations[idx] * 100 }))
          .filter(f => f.name !== 'Trend')
          .sort((a, b) => b.impact - a.impact)
          .slice(0, 5);
        setFactorImportance(importance);

        // Generate personalized recommendations
        const recs: string[] = [];
        const avgFactors = {
          caffeine: avgFeatures[1] * 10,
          exercise: avgFeatures[2] * 120,
          stress: avgFeatures[3] * 9 + 1,
          screenTime: avgFeatures[4] * 180,
          alcohol: avgFeatures[5] * 10,
          roomTemp: avgFeatures[6] * 10 + 15,
        };

        if (avgFactors.caffeine > 5) recs.push(`Reduce caffeine intake (currently ${avgFactors.caffeine.toFixed(1)}/10) to improve sleep quality by ~0.5-1 hour`);
        if (avgFactors.exercise < 30) recs.push(`Increase exercise to 30-60 min daily (currently ${avgFactors.exercise.toFixed(0)} min) to improve deep sleep`);
        if (avgFactors.stress > 6) recs.push(`Your stress levels are high (${avgFactors.stress.toFixed(1)}/10). Try meditation or breathing exercises before bed`);
        if (avgFactors.screenTime > 90) recs.push(`Reduce screen time before bed (currently ${avgFactors.screenTime.toFixed(0)} min) - aim for <60 min for better melatonin production`);
        if (avgFactors.alcohol > 3) recs.push(`Limit alcohol intake (currently ${avgFactors.alcohol.toFixed(1)}/10) as it disrupts REM sleep cycles`);
        if (avgSleep < 7) recs.push(`Your average sleep (${avgSleep.toFixed(1)} hrs) is below recommended 7-9 hours. Prioritize consistent bedtime routine`);
        if (recs.length === 0) recs.push(`Great job! Your sleep habits are optimal. Maintain your current routine for best results`);
        setRecommendations(recs);

        // Calculate sleep score (0-100)
        let score = 50; // base score
        score += (avgSleep >= 7 && avgSleep <= 9) ? 20 : (avgSleep >= 6 && avgSleep <= 10) ? 10 : -10;
        score += Math.max(-15, Math.min(15, (30 - avgFactors.exercise) / 2)); // exercise bonus
        score += Math.max(-10, Math.min(10, (5 - avgFactors.caffeine) * 2)); // caffeine penalty
        score += Math.max(-15, Math.min(0, (6 - avgFactors.stress) * 2.5)); // stress penalty
        score += Math.max(-10, Math.min(0, (60 - avgFactors.screenTime) / 6)); // screen time penalty
        score = Math.max(0, Math.min(100, score));
        setSleepScore(Math.round(score));

        // Calculate trend (compare recent 7 days to previous 7 days)
        if (recentRecords.length >= 14) {
          const recent7 = recentRecords.slice(-7).reduce((sum, r) => sum + r.amount, 0) / 7;
          const previous7 = recentRecords.slice(-14, -7).reduce((sum, r) => sum + r.amount, 0) / 7;
          const diff = recent7 - previous7;
          setTrend(diff > 0.3 ? 'improving' : diff < -0.3 ? 'declining' : 'stable');
        } else {
          setTrend('stable');
        }

        // Store model and features for scenario planning
        (window as any).sleepModel = { model, avgFeatures, normalize, avgSleep };

        // Cleanup
        xs.dispose();
        ys.dispose();
        futureXs.dispose();
        preds.dispose();
        // Don't dispose model yet - needed for scenario planning
        
        setLoading(false);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        console.error('Prediction error:', err);
        setError(`Error: ${errorMessage}`);
        setLoading(false);
      }
    };

    fetchAndPredict();
  }, []);

  // Scenario planning: recalculate predictions when factors change
  useEffect(() => {
    const updateScenario = async () => {
      const modelData = (window as any).sleepModel;
      if (!modelData) return;

      const { model, avgFeatures, normalize } = modelData;
      
      // Update features with scenario values
      const scenarioFeatures = [...avgFeatures];
      scenarioFeatures[1] = normalize(scenarioFactors.caffeine, 0, 10);
      scenarioFeatures[2] = normalize(scenarioFactors.exercise, 0, 120);
      scenarioFeatures[3] = normalize(scenarioFactors.stress, 1, 10);
      scenarioFeatures[4] = normalize(scenarioFactors.screenTime, 0, 180);
      scenarioFeatures[5] = normalize(scenarioFactors.alcohol, 0, 10);
      scenarioFeatures[6] = normalize(scenarioFactors.roomTemp, 15, 25);
      scenarioFeatures[7] = normalize(10 - scenarioFactors.mealTiming, 0, 10);

      const futureData = Array.from({ length: 7 }, (_, i) => {
        const features = [...scenarioFeatures];
        features[0] = normalize(30 + i, 0, 37);
        return features;
      });

      const futureXs = tf.tensor2d(futureData);
      const preds = model.predict(futureXs) as tf.Tensor;
      const predValues = await preds.data();
      const predArray = Array.from(predValues).map(val => Math.max(3, Math.min(12, val * 0.6 + avgSleep * 0.4)));
      
      setScenarioPredictions(predArray);
      
      futureXs.dispose();
      preds.dispose();
    };

    updateScenario();
  }, [scenarioFactors, avgSleep]);

  const handleFactorChange = (factor: string, value: number) => {
    setScenarioFactors(prev => ({ ...prev, [factor]: value }));
  };

  if (loading) {
    return (
      <div className="bg-white shadow-lg rounded-lg p-8 w-full">
        <h3 className="text-2xl font-bold text-center mb-6 bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 bg-clip-text text-transparent">
          Predictive Sleep Forecasting
        </h3>
        <div className="text-center text-gray-600">Loading predictions...</div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-white shadow-lg rounded-lg p-8 w-full">
        <h3 className="text-2xl font-bold text-center mb-6 bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 bg-clip-text text-transparent">
          Predictive Sleep Forecasting
        </h3>
        <div className="text-red-600 text-center">{error}</div>
      </div>
    );
  }

  const data = {
    labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'],
    datasets: [
      {
        label: 'Predicted Sleep (hours)',
        data: predictions,
        borderColor: 'rgba(75, 192, 192, 1)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.4,
        fill: false,
      },
      {
        label: 'Confidence Upper Bound',
        data: confidenceUpper,
        borderColor: 'rgba(75, 192, 192, 0.3)',
        backgroundColor: 'rgba(75, 192, 192, 0.1)',
        tension: 0.4,
        fill: '+1',
        pointRadius: 0,
        borderDash: [5, 5],
      },
      {
        label: 'Confidence Lower Bound',
        data: confidenceLower,
        borderColor: 'rgba(75, 192, 192, 0.3)',
        backgroundColor: 'rgba(75, 192, 192, 0.1)',
        tension: 0.4,
        fill: '-1',
        pointRadius: 0,
        borderDash: [5, 5],
      },
      ...(scenarioPredictions.length > 0 ? [{
        label: 'Scenario Prediction',
        data: scenarioPredictions,
        borderColor: 'rgba(255, 159, 64, 1)',
        backgroundColor: 'rgba(255, 159, 64, 0.2)',
        tension: 0.4,
        borderDash: [10, 5],
      }] : []),
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { display: true },
      title: { display: true, text: 'Predicted Sleep for Next 7 Days' },
    },
    scales: {
      y: { beginAtZero: true, title: { display: true, text: 'Hours' } },
    },
  };

  return (
    <div className="bg-gray-100 flex items-center justify-center">
      <div className="bg-white shadow-lg rounded-lg p-8 w-full space-y-6">
        {/* Header with Sleep Score */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 bg-clip-text text-transparent">
            Predictive Sleep Forecasting
          </h3>
          <div className="text-right">
            <div className="text-sm text-gray-600">Sleep Score</div>
            <div className="flex items-center gap-2">
              <span className={`text-3xl font-bold ${sleepScore >= 80 ? 'text-green-600' : sleepScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                {sleepScore}
              </span>
              <span className="text-gray-400">/100</span>
              <span className="text-2xl">
                {trend === 'improving' ? '↑' : trend === 'declining' ? '↓' : '→'}
              </span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {trend === 'improving' ? 'Improving' : trend === 'declining' ? 'Declining' : 'Stable'}
            </div>
          </div>
        </div>

        {/* Model Accuracy */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-blue-900">Model Accuracy</span>
            <span className="text-lg font-bold text-blue-600">{accuracy}%</span>
          </div>
          <div className="mt-2 bg-blue-200 rounded-full h-2">
            <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${accuracy}%` }}></div>
          </div>
        </div>

        {/* Prediction Chart */}
        <div className="bg-white rounded-lg">
          <Line data={data} options={options} />
        </div>

        {/* Factor Importance */}
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-6">
          <h4 className="text-lg font-bold text-gray-800 mb-4">Factor Impact Analysis</h4>
          <div className="space-y-3">
            {factorImportance.map((factor, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700 w-32">{factor.name}</span>
                <div className="flex-1 bg-gray-200 rounded-full h-4 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-purple-500 to-pink-500 h-4 rounded-full transition-all"
                    style={{ width: `${Math.min(100, factor.impact)}%` }}
                  ></div>
                </div>
                <span className="text-sm font-bold text-gray-600 w-12 text-right">{factor.impact.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Personalized Recommendations */}
        <div className="bg-green-50 rounded-lg p-6">
          <h4 className="text-lg font-bold text-gray-800 mb-4">💡 Personalized Recommendations</h4>
          <ul className="space-y-2">
            {recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-green-600 mt-0.5">✓</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Scenario Planning */}
        <div className="bg-orange-50 rounded-lg p-6">
          <h4 className="text-lg font-bold text-gray-800 mb-4">🔮 What-If Scenario Planning</h4>
          <p className="text-sm text-gray-600 mb-4">Adjust factors to see how they affect your sleep predictions:</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'caffeine', label: 'Caffeine Intake', min: 0, max: 10, unit: '/10' },
              { key: 'exercise', label: 'Exercise Duration', min: 0, max: 120, unit: ' min' },
              { key: 'stress', label: 'Stress Level', min: 1, max: 10, unit: '/10' },
              { key: 'screenTime', label: 'Screen Time', min: 0, max: 180, unit: ' min' },
              { key: 'alcohol', label: 'Alcohol Intake', min: 0, max: 10, unit: '/10' },
              { key: 'roomTemp', label: 'Room Temperature', min: 15, max: 25, unit: '°C' },
              { key: 'mealTiming', label: 'Hours Before Bed (Last Meal)', min: 1, max: 6, unit: ' hrs' },
            ].map(({ key, label, min, max, unit }) => (
              <div key={key}>
                <label className="text-xs font-medium text-gray-700 mb-1 block">
                  {label}: <span className="font-bold text-orange-600">{scenarioFactors[key as keyof typeof scenarioFactors]}{unit}</span>
                </label>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={scenarioFactors[key as keyof typeof scenarioFactors]}
                  onChange={(e) => handleFactorChange(key, Number(e.target.value))}
                  className="w-full h-2 bg-orange-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
            ))}
          </div>
          
          {scenarioPredictions.length > 0 && (
            <div className="mt-4 p-3 bg-white rounded border border-orange-200">
              <p className="text-sm font-medium text-gray-700">
                Scenario Impact: Average sleep would be{' '}
                <span className={`font-bold ${
                  scenarioPredictions.reduce((a, b) => a + b, 0) / scenarioPredictions.length > avgSleep ? 'text-green-600' : 'text-red-600'
                }`}>
                  {(scenarioPredictions.reduce((a, b) => a + b, 0) / scenarioPredictions.length).toFixed(1)} hours
                </span>
                {' '}({((scenarioPredictions.reduce((a, b) => a + b, 0) / scenarioPredictions.length) - avgSleep > 0 ? '+' : '')
                  }{((scenarioPredictions.reduce((a, b) => a + b, 0) / scenarioPredictions.length) - avgSleep).toFixed(1)} hrs from current)
              </p>
            </div>
          )}
        </div>

        {/* Historical Accuracy Note */}
        <div className="text-center text-xs text-gray-500 italic">
          Note: Predictions are based on your historical sleep patterns. Track your actual sleep to improve model accuracy over time.
        </div>
      </div>
    </div>
  );
};

export default PredictiveSleep;