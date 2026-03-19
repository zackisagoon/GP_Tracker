/* ----------------------------------------------------------------
   STATE
---------------------------------------------------------------- */
let chart = null;

let currentRangeDays = 7;


// Add more colors here.

const CHART_COLORS = [
  "#7c6af7",  // purple  (accent)
  "#6af7a8",  // green
  "#f7c46a",  // amber
  "#f76a6a",  // red
  "#6ab8f7",  // sky blue
  "#f76ab8",  // pink
  "#a8f76a",  // lime
  "#f7a86a",  // orange
  "#6af7f0",  // cyan
  "#c46af7",  // violet
];


/* ----------------------------------------------------------------
   RANGE SELECTOR
---------------------------------------------------------------- */
function selectRange(btn) {
  document.querySelectorAll(".range-btn").forEach((b) => b.classList.remove("active"));

  btn.classList.add("active");

  currentRangeDays = parseInt(btn.dataset.range, 10);

  renderOverview();
}


/* ----------------------------------------------------------------
   DATA PREPARATION
---------------------------------------------------------------- */
function buildChartData(records, startDate, endDate) {
  const recordMap = {};
  records.forEach((r) => {
    recordMap[r.date] = r.counts;
  });

  const dates = [];
  let cursor = startDate;
  while (cursor <= endDate) {
    dates.push(cursor);
    cursor = offsetDate(cursor, 1);
  }

    const series = ITEMS.map((itemName, itemIndex) => {
    const data = dates.map((date) => {
      const counts = recordMap[date];
      return counts && counts[itemIndex] != null ? counts[itemIndex] : 0;
    });

    return {
      name: itemName,
      type: "line",
      smooth: true,
      areaStyle: {
        opacity: 0.15,
      },
      emphasis: {
        focus: "series",
      },
      data,
    };
  });

  return { dates, series };
}


/* ----------------------------------------------------------------
   CHART INITIALIZATION
---------------------------------------------------------------- */
function initChart() {
  if (chart) return;  // Already initialized — don't create a second one

  const container = document.getElementById("overviewChart");

  /*
    echarts.init(element, theme)
    Creates an ECharts instance bound to the container div.
    We pass null for theme — we'll define all colors manually.
  */
  chart = echarts.init(container, null, {
    renderer: "canvas",   // Canvas is faster than SVG for mobile
  });

  /*
    When the window resizes (e.g. orientation change on iPhone),
    tell ECharts to resize itself to fit the new container size.
  */
  window.addEventListener("resize", () => {
    if (chart) chart.resize();
  });
}


/* ----------------------------------------------------------------
   CHART RENDERING
---------------------------------------------------------------- */
async function renderOverview() {
  const loadingEl = document.getElementById("chartLoading");
  loadingEl.style.display = "block";

  initChart();

  const endDate   = todayString();
  const startDate = offsetDate(endDate, -currentRangeDays + 1);

  const records = await loadDateRange(startDate, endDate);

  const { dates, series } = buildChartData(records, startDate, endDate);

  loadingEl.style.display = "none";

  const option = {
    backgroundColor: "transparent",

    color: CHART_COLORS,

    tooltip: {
      trigger:     "axis",
      axisPointer: { type: "cross", label: { backgroundColor: "#1a1a24" } },
      backgroundColor: "#1a1a24",
      borderColor:     "#2e2e42",
      textStyle:       { color: "#e8e8f0", fontFamily: "Courier New, monospace", fontSize: 12 },
    },

    legend: {
      type:      "scroll",
      bottom:    0,
      textStyle: { color: "#7a7a99", fontFamily: "Courier New, monospace", fontSize: 11 },
      pageTextStyle: { color: "#7a7a99" },
      pageIconColor:         "#7c6af7",
      pageIconInactiveColor: "#2e2e42",
    },

    grid: {
      left:          "2%",
      right:         "2%",
      bottom:        "15%",
      top:           "5%",
      containLabel:  true,
    },

    xAxis: {
      type:        "category",
      boundaryGap: false,
      data:        dates,
      axisLine:    { lineStyle: { color: "#2e2e42" } },
      axisLabel: {
        color:      "#7a7a99",
        fontFamily: "Courier New, monospace",
        fontSize:   10,
        rotate:     currentRangeDays > 30 ? 45 : 0,
        interval:   currentRangeDays <= 7  ? 0  :
                    currentRangeDays <= 30 ? 6  :
                    currentRangeDays <= 90 ? 13 :
                    currentRangeDays <= 180 ? 29 :
                    currentRangeDays <= 270 ? 29 : 59,
        formatter: (value) => {
          const d = new Date(value + "T12:00:00");
          return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        },
      },
      splitLine: { show: false },
    },

    yAxis: {
      type:      "value",
      axisLine:  { show: false },
      axisTick:  { show: false },
      axisLabel: {
        color:      "#7a7a99",
        fontFamily: "Courier New, monospace",
        fontSize:   10,
      },
      splitLine: { lineStyle: { color: "#2e2e42", type: "dashed" } },
    },

    series,
  };

  chart.setOption(option, true);

  chart.resize();
}

/* ----------------------------------------------------------------
   CSV EXPORT
---------------------------------------------------------------- */
async function exportCSV() {
  const allRecords = await loadDateRange("0000-01-01", "9999-12-31");

  if (allRecords.length === 0) {
    alert("No data saved yet to export.");
    return;
  }

  const header = ["Date", ...ITEMS].join(",");

  const rows = allRecords.map((record) => {
    const counts = ITEMS.map((_, i) => (record.counts[i] != null ? record.counts[i] : 0));
    return [record.date, ...counts].join(",");
  });

  const csvContent = [header, ...rows].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });

  const url = URL.createObjectURL(blob);

  const filename = `tracker-export-${todayString()}.csv`;

  const link = document.createElement("a");
  link.href     = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}