(async function () {
  const tableau = window.tableau;

  tableau.extensions.initializeAsync().then(() => {
    const dashboard = tableau.extensions.dashboardContent.dashboard;
    const worksheets = dashboard.worksheets;

    // Choose a worksheet to pull data from
    const targetSheet = worksheets[0]; // or use a config

    targetSheet.getSummaryDataAsync({ ignoreSelection: true }).then(dataTable => {
      const data = parseData(dataTable);
      renderCharts(data);
    });
  });

  function parseData(dataTable) {
    const columns = dataTable.columns.map(col => col.fieldName);
    return dataTable.data.map(row => {
      const obj = {};
      row.forEach((cell, i) => {
        obj[columns[i]] = cell.value;
      });
      return obj;
    });
  }

  function renderCharts(data) {
    const container = document.getElementById("chartTable");
    container.innerHTML = "";

    Object.keys(chartConfig).forEach(measure => {
      const chartType = chartConfig[measure];
      const chartData = prepareChartData(data, measure, chartType);

      const cell = document.createElement("div");
      cell.className = "chartCell";

      const canvas = document.createElement("canvas");
      canvas.id = `chart-${measure}`;
      cell.appendChild(canvas);
      container.appendChild(cell);

      if (chartType === "pie") {
        new Chart(canvas, {
          type: "pie",
          data: chartData
        });
      } else if (chartType === "spaghetti") {
        new Chart(canvas, {
          type: "line",
          data: chartData,
          options: { elements: { line: { tension: 0.3 } } }
        });
      } else if (chartType === "nominal") {
        canvas.outerHTML = `<div>${chartData.labels.join(", ")}</div>`;
      }
    });
  }

  function prepareChartData(data, measure, chartType) {
    if (chartType === "pie") {
      const grouped = {};
      data.forEach(row => {
        const category = row["Category"] || "Other";
        grouped[category] = (grouped[category] || 0) + row[measure];
      });
      return {
        labels: Object.keys(grouped),
        datasets: [{
          data: Object.values(grouped),
          backgroundColor: ["#FF6384", "#36A2EB", "#FFCE56"]
        }]
      };
    }

    if (chartType === "spaghetti") {
      const grouped = {};
      data.forEach(row => {
        const entity = row["Entity"];
        const date = row["Date"];
        if (!grouped[entity]) grouped[entity] = {};
        grouped[entity][date] = row[measure];
      });

      const labels = [...new Set(data.map(row => row["Date"]))].sort();
      const datasets = Object.keys(grouped).map(entity => ({
        label: entity,
        data: labels.map(date => grouped[entity][date] || 0),
        fill: false,
        borderColor: getRandomColor()
      }));

      return { labels, datasets };
    }

    if (chartType === "nominal") {
      const labels = data.map(row => row[measure]);
      return { labels };
    }
  }

  function getRandomColor() {
    return "#" + Math.floor(Math.random()*16777215).toString(16);
  }
})();
