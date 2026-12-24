// src/features/tools/daily-schedule/components/charts/register-charts.ts
/** Registers only the Chart.js parts the Habit Tracker uses, so the bundle stays small. */
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
);

// Mid-grey text and grid lines stay readable on both the light and the dark theme.
Chart.defaults.color = "#8a8a8a";
Chart.defaults.borderColor = "rgba(128, 128, 128, 0.2)";
