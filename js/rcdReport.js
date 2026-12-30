// 결과 보고서 팝업 (진단결과 조회 yh_rcd020_001 · 재도전 진단 관리 yh_rcd030_001)
// 보고서 내용은 보고서 파일(기본 yh_rcd020_002.html)의 .rptPages 를 처음 열 때 불러옴
// 쪽(1588×2246)을 팝업 폭에 맞춰 축소해서 보여주고, 인쇄는 쪽마다 A4 한 장
var rptUrl = "/startkosmes-preview/yh_rcd020_002.html"; // 운영에서는 보고서 주소로 교체
var rptCharts = [];

// url · title 을 주면 그 보고서를 엶 (없으면 rptUrl · 팝업 기본 제목). 다른 보고서를 열면 새로 불러옴
var rptCurUrl = rptUrl;
function lfn_openReport(url, title) {
	var $pages = $(".rptPop .rptPages");
	var $title = $(".rptPop .rptTop .title");
	if (!$title.data("base")) $title.data("base", $title.text());
	url = url || rptUrl;
	$title.text(title || $title.data("base"));
	lpOpen(".rptPop");
	if ($pages.children().length && url === rptCurUrl) {
		lfn_fitReport();
		return;
	}
	rptCharts.forEach(function (chart) { chart.destroy(); });
	rptCharts = [];
	rptCurUrl = url;
	$pages.empty().load(url + " .rptPages > *", function () {
		lfn_fitReport();
		lfn_drawReportCharts(this);
		lfn_reportDeco(this);
	});
}

function lfn_fitReport() {
	var $pages = $(".rptPop .rptPages");
	// 스크롤 상자(.rptPages)는 그대로 두고 쪽만 축소, 세로 스크롤바를 뺀 안쪽 폭 기준
	$pages.children().css("zoom", $pages[0].clientWidth / 1588);
}
$(window).on("resize", function () {
	if ($(".rptPop").hasClass("on")) lfn_fitReport();
});

// 최종 점검 달성 차트의 축 크기 (시안) : 세로축 눈금 47px · 첫 눈금선 위 13px, 가로축 이름 39px
// Chart.js 기본값은 눈금 간격을 위아래 여백에도 더해 그림 영역이 시안보다 작아짐
function lfn_checkChartY(scale) {
	scale.width = 47;
	scale.paddingTop = 13;
	scale.paddingBottom = 0;
}
function lfn_checkChartX(scale) {
	scale.height = 39;
	scale.paddingLeft = 0;
	scale.paddingRight = 0;
}

// 쪽 아래 배경 그림(.rptDeco) : 본문 끝 ~ 꼬리말 사이 빈 곳이 600px(쪽 원래 크기 기준) 이상일 때만 보임
// 팝업에서는 쪽이 축소돼 있어 쪽 높이(2246) 대비 비율로 환산. 팝업을 채운 뒤 · 인쇄 직전(웹폰트 받은 뒤)에 잼
function lfn_reportDeco(scope) {
	$(scope).find(".rptDeco").each(function () {
		var $page = $(this).closest(".rptPage");
		var page = $page[0].getBoundingClientRect();
		var body = $page.children(".rptBody")[0].getBoundingClientRect();
		var foot = $page.children(".rptFoot")[0].getBoundingClientRect();
		$(this).toggle((foot.top - body.bottom) * (2246 / page.height) >= 600);
	});
}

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

	// 최종 점검 달성 차트 (유형 3) : data-target(목표, 주황) · data-result(최종 달성, 회색) · data-max · data-step
	// data-mode="line" 이면 목표를 꺾은선으로 겹치고, 아니면 막대 두 개. data-pad 만큼 양 끝에 빈 칸 (시안처럼 막대를 가운데로 모음)
	$(scope).find(".rptCheckChart").each(function () {
		var $c = $(this);
		var pad = Number($c.data("pad")) || 0;
		var num = function (v) { return String(v).split("|").map(Number); };
		var fill = function (arr) { var e = []; for (var i = 0; i < pad; i++) e.push(null); return e.concat(arr, e); };
		var labels = fill(String($c.data("labels")).split("|")).map(function (v) { return v === null ? "" : v; });
		var line = $c.data("mode") === "line";
		var bar = { borderRadius: { topLeft: 8, topRight: 8 }, borderSkipped: "bottom", minBarLength: 11 };
		var datasets = line
			? [
					{ type: "line", label: "목표수치", data: fill(num($c.data("target"))), borderColor: "#f47a00", borderWidth: 4, backgroundColor: "#f47a00", pointRadius: 5, pointHoverRadius: 5, pointBorderWidth: 0, tension: 0 },
					$.extend({ label: "달성수치", data: fill(num($c.data("result"))), backgroundColor: "#c8c8c8", barThickness: 32 }, bar),
				]
			: [
					$.extend({ label: "목표수치", data: fill(num($c.data("target"))), backgroundColor: "#f47a00", barThickness: 34 }, bar),
					$.extend({ label: "달성율", data: fill(num($c.data("result"))), backgroundColor: "#9a9a9a", barThickness: 34 }, bar),
				];
		var existing = Chart.getChart(this);
		if (existing) existing.destroy();
		rptCharts.push(
			new Chart(this, {
				type: "bar",
				data: { labels: labels, datasets: datasets },
				options: {
					responsive: false,
					events: [], // 보고서 차트라 마우스 반응(호버 색 바뀜) 없음
					animation: false,
					devicePixelRatio: 2,
					plugins: { legend: { display: false }, tooltip: { enabled: false } },
					scales: {
						y: { min: 0, max: Number($c.data("max")), ticks: { stepSize: Number($c.data("step")), crossAlign: "far", color: "#666", font: { family: "Pretendard", size: 17 } }, grid: { color: "#cecece", drawTicks: false }, border: { color: "#cecece" }, afterFit: lfn_checkChartY },
						x: { offset: !pad, ticks: { padding: 13, color: "#666", font: { family: "Pretendard", size: 17, weight: 700 } }, grid: { display: false, drawTicks: false }, border: { color: "#cecece" }, afterFit: lfn_checkChartX },
					},
				},
				// 두 막대 사이 12px (시안)
				plugins: line ? [] : [{ id: "rptCheckGap", afterDatasetsUpdate: function (chart) { $.each(chart.getDatasetMeta(0).data, function () { this.x -= 6; }); $.each(chart.getDatasetMeta(1).data, function () { this.x += 6; }); } }],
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
			lfn_reportDeco(win.document);
			win.focus();
			win.print();
			$btn.prop("disabled", false);
			setTimeout(function () {
				$frame.remove();
			}, 1000);
		});
	});
	$frame.attr("src", rptCurUrl);
});
