// 자가진단 결과 보고서 팝업 (진단결과 조회 yh_rcd020_001)
// 보고서 내용은 yh_rcd020_002.html 의 .rptPages 를 처음 열 때 불러옴
// 쪽(1588×2246)을 팝업 폭에 맞춰 축소해서 보여주고, 인쇄는 쪽마다 A4 한 장
var rptUrl = "/startkosmes-preview/yh_rcd020_002.html"; // 운영에서는 보고서 주소로 교체
var rptCharts = [];

function lfn_openReport() {
	var $pages = $(".rptPop .rptPages");
	lpOpen(".rptPop");
	if ($pages.children().length) {
		lfn_fitReport();
		return;
	}
	$pages.load(rptUrl + " .rptPages > *", function () {
		lfn_fitReport();
		lfn_drawReportCharts(this);
	});
}

function lfn_fitReport() {
	var $pages = $(".rptPop .rptPages");
	// 축소된 자기 폭을 다시 재면 원래 크기(1588)가 나와 배율이 1이 되므로, 바깥 팝업 폭 기준
	$pages.css("zoom", $pages.parent().width() / 1588);
}
$(window).on("resize", function () {
	if ($(".rptPop").hasClass("on")) lfn_fitReport();
});

function lfn_drawReportCharts(scope) {
	// 산점도 : data-y 가 점수 (점 높이 · 상자 숫자), data-x 는 가로 위치
	$(scope).find(".rptMindScatter").each(function () {
		var canvas = this;
		var $c = $(canvas);
		var labels = String($c.attr("data-labels")).split("|");
		var numbers = function (key) { return String($c.attr(key)).split("|").map(Number); };
		var xs = numbers("data-x");
		var ys = numbers("data-y");
		var colors = ["#9b70ff", "#052aa4"];
		var existing = Chart.getChart(canvas);
		if (existing) {
			existing.destroy();
			rptCharts = rptCharts.filter(function (chart) { return chart !== existing; });
		}
		rptCharts.push(new Chart(canvas, {
			type: "scatter",
			data: {
				datasets: labels.map(function (label, i) {
					return { label: label, data: [{ x: xs[i], y: ys[i] }], backgroundColor: colors[i], pointRadius: 6, pointHoverRadius: 6, pointBorderWidth: 0 };
				}),
			},
			options: {
				responsive: false,
				animation: false,
				devicePixelRatio: 2,
				plugins: { legend: { display: false }, tooltip: { enabled: false } },
				scales: {
					x: { type: "linear", min: 0, max: 5, ticks: { stepSize: 0.5, autoSkip: false, maxRotation: 0, padding: 13, color: "#666", font: { family: "Pretendard", size: 17 } }, grid: { color: "#d9d9d9", drawTicks: false }, border: { display: false } },
					y: { min: 0, max: 5, ticks: { stepSize: 1, autoSkip: false, padding: 20, color: "#666", font: { family: "Pretendard", size: 17 } }, grid: { color: "#d9d9d9", drawTicks: false }, border: { display: false } },
				},
			},
			plugins: [{ id: "rptScatterValue", afterDatasetsDraw: function (chart) {
				var ctx = chart.ctx;
				ctx.save();
				ctx.font = "15px Pretendard";
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				chart.data.datasets.forEach(function (dataset, datasetIndex) {
					chart.getDatasetMeta(datasetIndex).data.forEach(function (point, i) {
						var text = dataset.data[i].y.toFixed(2);
						var width = ctx.measureText(text).width + 24;
						var left = Math.max(chart.chartArea.left, Math.min(point.x - width / 2, chart.chartArea.right - width));
						var top = point.y + 12;
						if (top + 31 > chart.chartArea.bottom) top = point.y - 43;
						ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
						ctx.beginPath();
						ctx.roundRect(left, top, width, 31, 5);
						ctx.fill();
						ctx.fillStyle = "#fff";
						ctx.fillText(text, left + width / 2, top + 15.5);
					});
				});
				ctx.restore();
			} }],
		}));
	});

	// 막대 차트 : canvas 의 data-labels · data-prev · data-curr 값(| 구분)으로 그림
	$(scope).find(".rptBarChart").each(function () {
		var $c = $(this);
		var labels = String($c.data("labels")).split("|");
		var num = function (v) { return String(v).split("|").map(Number); };
		var bars = { borderRadius: { topLeft: 8, topRight: 8 }, borderSkipped: "bottom", barThickness: Number($c.data("bar")) };
		rptCharts.push(
			new Chart(this, {
				type: "bar",
				data: {
					labels: labels,
					datasets: [
						$.extend({ label: "이전 사업", data: num($c.data("prev")), backgroundColor: "#9a9a9a" }, bars),
						$.extend({ label: "현재 사업", data: num($c.data("curr")), backgroundColor: "#f47a00" }, bars),
					],
				},
				options: {
					responsive: false,
					animation: false,
					devicePixelRatio: 2,
					layout: { padding: { top: 13 } },
					plugins: { legend: { display: false }, tooltip: { enabled: false } },
					scales: {
						y: { min: 0, max: 6, ticks: { stepSize: 1, padding: 20, color: "#666", font: { family: "Pretendard", size: 17 } }, grid: { color: "#d9d9d9", drawTicks: false }, border: { display: false } },
						x: { ticks: { padding: 13, color: "#666", font: { family: "Pretendard", size: 17, weight: 700 } }, grid: { display: false }, border: { color: "#d9d9d9" } },
					},
				},
				// 한 범주 안 두 막대 사이 12px (시안) : 막대를 좌우로 6px 씩 벌림
				plugins: [{ id: "rptBarGap", afterDatasetsUpdate: function (chart) { $.each(chart.getDatasetMeta(0).data, function () { this.x -= 6; }); $.each(chart.getDatasetMeta(1).data, function () { this.x += 6; }); } }],
			})
		);
	});

	// 레이더 차트 : data-labels(| 구분, ~ 는 줄바꿈) · data-values, 꼭짓점마다 점수 상자 (시안)
	$(scope).find(".rptRadar").each(function () {
		var $c = $(this);
		var labels = $.map(String($c.data("labels")).split("|"), function (v) { return [v.split("~")]; });
		var values = String($c.data("values")).split("|").map(Number);
		rptCharts.push(
			new Chart(this, {
				type: "radar",
				data: {
					labels: labels,
					datasets: [{ data: values, backgroundColor: "rgba(252, 191, 44, 0.3)", borderColor: "#ff6a00", borderWidth: 2, pointRadius: 5, pointBackgroundColor: "#ff6a00", pointBorderWidth: 0 }],
				},
				options: {
					responsive: false,
					animation: false,
					devicePixelRatio: 2,
					plugins: { legend: { display: false }, tooltip: { enabled: false } },
					scales: {
						r: {
							min: 0,
							max: 5,
							ticks: { stepSize: 1, color: "#9a9a9a", font: { family: "Pretendard", size: 13 }, showLabelBackdrop: false },
							grid: { color: "#c8c8c8" },
							angleLines: { display: false },
							pointLabels: { padding: 10, color: "#1f1f1f", font: { family: "Pretendard", size: 20, weight: 700 } },
						},
					},
				},
				plugins: [{ id: "rptRadarValue", afterDatasetsDraw: function (chart) {
					var ctx = chart.ctx;
					var cy = chart.scales.r.yCenter;
					ctx.save();
					ctx.font = "15px Pretendard";
					ctx.textAlign = "center";
					ctx.textBaseline = "middle";
					$.each(chart.getDatasetMeta(0).data, function (i) {
						var text = values[i].toFixed(2);
						var w = ctx.measureText(text).width + 24;
						var top = this.y > cy + 10 ? this.y - 9 - 31 : this.y + 9; // 가운데보다 아래 꼭짓점은 상자를 위로
						ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
						ctx.beginPath();
						ctx.roundRect(this.x - w / 2, top, w, 31, 5);
						ctx.fill();
						ctx.fillStyle = "#fff";
						ctx.fillText(text, this.x, top + 15.5);
					});
					ctx.restore();
				} }],
			})
		);
	});
}

// 인쇄 : 보고서 파일을 숨긴 iframe 으로 불러와 그 안에서 인쇄 (목록 화면 · 팝업 틀은 빠지고 보고서만)
$("#rptPrint").on("click", function () {
	var $btn = $(this).prop("disabled", true);
	var $frame = $('<iframe class="rptPrintFrame" title="보고서 인쇄" aria-hidden="true"></iframe>').appendTo("body");
	$frame.on("load", function () {
		var win = this.contentWindow;
		// 웹폰트를 다 받은 뒤 인쇄 (차트는 보고서 파일이 열리면서 그림)
		win.document.fonts.ready.then(function () {
			win.focus();
			win.print();
			$btn.prop("disabled", false);
			setTimeout(function () {
				$frame.remove();
			}, 1000);
		});
	});
	$frame.attr("src", rptUrl);
});
