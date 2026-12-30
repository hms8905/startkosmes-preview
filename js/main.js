// mainpage script start (2026.12.01 Figma 메인)
$(document).ready(function () {
	// header scroll event
	headerScroll();
	$(window).scroll(function () {
		headerScroll();
	});

	function headerScroll() {
		if ($(window).scrollTop() > 0) $(".headerWrap").removeClass("transparent");
		else $(".headerWrap").addClass("transparent");
	}

	// 비주얼 슬라이드 : 재도전성공학교 · 재도전성공패키지 · 재도전응원프로젝트 (배경 도형은 고정, 인물 · 문구만 전환)
	var mvSwiper = new Swiper(".mvSlider", {
		effect: "fade",
		noSwipingSelector: ".mvQuickWrap", // 모바일 바로가기 메뉴(안쪽 슬라이드)를 밀 때 비주얼이 같이 넘어가지 않게
		fadeEffect: { crossFade: true },
		speed: 1000,
		on: {
			slideChange: function () {
				$(".mvTab li").removeClass("on").eq(this.activeIndex).addClass("on");
			},
			slideChangeTransitionStart: function () {
				var $visual = $(".mainVisual").addClass("mvChange");
				$visual[0].offsetWidth;
				$visual.removeClass("mvChange");
			},
		},
	});
	$(".mvTab button").on("click", function () {
		mvSwiper.slideTo($(this).parent().index());
	});

	// 기업 우수사례 : 가운데 카드 강조
	new Swiper(".storySwiper", {
		slidesPerView: "auto",
		centeredSlides: false,
		loop: true,
		spaceBetween: 20,
		autoplay: {
			delay: 3000,
			disableOnInteraction: false,
		},
		breakpoints: {
			769: { spaceBetween: 40, centeredSlides: true },
		},
	});

	// 연계지원사업 카드
	var linkedSwiper = new Swiper(".linkedSwiper", {
		slidesPerView: "auto",
		spaceBetween: 14,
		navigation: {
			prevEl: ".linkedPrev",
			nextEl: ".linkedNext",
		},
		breakpoints: {
			769: { spaceBetween: 20 },
		},
	});
	var $linkedSlides = $(".linkedSwiper .swiper-slide").clone();

	// 모바일에서만 가로 슬라이드 + 화살표 : 비주얼 바로가기 메뉴, 연계지원사업 분류 탭 (PC는 기존 배치)
	var mobileSwipers = [];
	function mobileSwiperToggle() {
		var isMobile = window.matchMedia("(max-width: 768px)").matches;
		if (isMobile && !mobileSwipers.length) {
			$(".mvQuickSwiper, .linkedTabSwiper").each(function () {
				var isQuick = $(this).hasClass("mvQuickSwiper");
				var $wrap = $(this).parent();
				mobileSwipers.push(
					new Swiper(this, {
						wrapperClass: isQuick ? "mvQuick" : "linkedTab",
						slideClass: isQuick ? "mvQuickItem" : "linkedTabItem",
						slideActiveClass: "itemActive", // 비주얼 페이드의 swiper-slide-active 클릭 처리와 겹치지 않게
						slidesPerView: "auto",
						navigation: {
							prevEl: $wrap.children(".mvQuickPrev, .linkedTabPrev")[0],
							nextEl: $wrap.children(".mvQuickNext, .linkedTabNext")[0],
						},
					})
				);
			});
		} else if (!isMobile && mobileSwipers.length) {
			$.each(mobileSwipers, function () {
				this.destroy(true, true);
			});
			mobileSwipers = [];
		}
	}
	mobileSwiperToggle();
	$(window).on("resize", mobileSwiperToggle);

	// 연계지원사업 분류 탭 : 선택한 분류의 카드만 다시 구성 (전체는 모두)
	$(".linkedTab button").on("click", function () {
		var category = $(this).text();
		$(".linkedTab li").removeClass("on").find("button").attr("aria-selected", "false");
		$(this).attr("aria-selected", "true").parent().addClass("on");

		linkedSwiper.removeAllSlides();
		linkedSwiper.appendSlide(
			$linkedSlides
				.filter(function () {
					return category === "전체" || $(this).data("category") === category;
				})
				.clone()
				.get()
		);
		linkedSwiper.slideTo(0, 0);
	});
});

// 2026.12.21 추가 - 지원사업 찾기 팝업
// 개발 : .finderForm 의 action 에 추천 결과 조회 주소(.do) 입력. 응답 resultSVO { bizNm, bizUrl, list: [{ iconUrl, title, desc }] }
//        action 이 비어 있으면 마크업의 예시 결과를 그대로 보여줌
function lfn_openFinder() {
	var $pop = $(".finderPop");
	$pop.find(".finderResult").removeClass("on");
	$pop.find(".finderGroup").addClass("on").children(".finderGroupHead").attr("aria-expanded", "true");
	lfn_finderFields();
	lpOpen(".finderPop");
}

// 기업 상태에 맞는 지원 분야만 표출, 숨긴 항목은 선택 해제
function lfn_finderFields() {
	var state = $(".finderForm [name=companyState]:checked").val();
	$(".finderForm [name=supportField]").each(function () {
		var $li = $(this).closest("li");
		var show = (" " + $li.data("state") + " ").indexOf(" " + state + " ") > -1;
		$li.prop("hidden", !show);
		if (!show) this.checked = false;
	});
	lfn_finderCheck();
}

function lfn_finderCheck() {
	var $form = $(".finderForm");
	var ready = $form.find("[name=companyState]:checked").length && $form.find("[name=supportField]:checked").length;
	$form.find(".finderSubmit").prop("disabled", !ready);
}

function lfn_finderToggle($group, open) {
	$group.toggleClass("on", open).children(".finderGroupHead").attr("aria-expanded", String(open));
	$group.find(".finderPicked").html(
		$group
			.find("input:checked")
			.map(function () {
				return "<span>" + $(this).parent().text() + "</span>";
			})
			.get()
			.join("")
	);
}

function lfn_finderShowResult() {
	var url = $(".finderForm").attr("action");
	if (!url) {
		lfn_finderResultOpen();
		return;
	}
	$.ajax({
		type: "post",
		url: url,
		data: $(".finderForm").serialize(),
		dataType: "json",
		success: function (data) {
			if (data.resultSVO.resultCode != "") {
				alert(data.resultSVO.resultMsg);
				return;
			}
			lfn_finderRender(data.resultSVO);
		},
		error: function (request, status, error) {
			alert("추천 결과 조회 중 오류가 발생했습니다.\n(오류코드:" + error + ")");
		},
	});
}

// 서버 글자는 text() 로 넣어 태그가 실행되지 않게
function lfn_finderRender(res) {
	var $result = $(".finderResult");
	$result.find(".bizName").text(res.bizNm);
	$result.find(".more").attr("href", res.bizUrl);
	$result.find(".finderList").empty().append(
		$.map(res.list, function (item) {
			return $("<li>").append(
				$('<span class="ico">').append($('<img alt="">').attr("src", item.iconUrl)),
				$("<p>").append($("<strong>").text(item.title), document.createTextNode(item.desc))
			);
		})
	);
	lfn_finderResultOpen();
}

function lfn_finderResultOpen() {
	var $result = $(".finderResult").addClass("on");
	lfn_finderPage($result, 0);
	if (window.matchMedia("(max-width: 768px)").matches) {
		$(".finderGroup").each(function () {
			lfn_finderToggle($(this), false);
		});
	}
}

function lfn_finderPage($result, page) {
	var $items = $result.find(".finderList > li");
	var last = Math.ceil($items.length / 3) - 1;
	page = Math.max(0, Math.min(page, last));
	$result.data("page", page);
	$items.removeClass("on").slice(page * 3, (page + 1) * 3).addClass("on");
	$result.find(".finderPage").toggle(last > 0);
	$result.find(".finderPage .prev").prop("disabled", page === 0);
	$result.find(".finderPage .next").prop("disabled", page === last);
}

// 기업 상태를 바꾸면 지원 분야 선택을 모두 풀고 다시 표출, 추천 결과도 닫음
$(document).on("change", ".finderForm [name=companyState]", function () {
	$(".finderForm [name=supportField]").prop("checked", false);
	$(".finderResult").removeClass("on");
	lfn_finderFields();
});
$(document).on("change", ".finderForm [name=supportField]", lfn_finderCheck);
$(document).on("click", ".finderGroupHead", function () {
	var $group = $(this).parent();
	lfn_finderToggle($group, !$group.hasClass("on"));
});
$(document).on("submit", ".finderForm", function (e) {
	e.preventDefault();
	lfn_finderShowResult();
});
$(document).on("click", ".finderPage button", function () {
	var $result = $(this).closest(".finderResult");
	lfn_finderPage($result, $result.data("page") + ($(this).hasClass("next") ? 1 : -1));
});
// mainpage script end
