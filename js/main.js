// mainpage script start (2026.12.01 Figma 메인)
$(document).ready(function () {
	// header scroll event
	headerScroll();
	$(window).scroll(function () {
		headerScroll();
	});

	function headerScroll() {
		if ($(window).scrollTop() > 100) $(".headerWrap").removeClass("transparent");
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
// mainpage script end
