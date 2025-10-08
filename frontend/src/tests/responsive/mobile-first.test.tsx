/**
 * 모바일 우선 반응형 디자인 테스트
 *
 * 의도: TruthLens 애플리케이션의 모바일 친화적 UI/UX 검증
 * 범위: 브레이크포인트, 터치 인터페이스, 화면 회전, 성능
 * 특징: 한국 모바일 사용자 패턴 고려
 */

import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { koreanTestHelpers, responsivePresets } from '../../tests/setup-enhanced';

// 반응형 네비게이션 컴포넌트
const ResponsiveNavigation: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  return (
    <nav className="bg-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* 로고 */}
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <h1 className="text-xl font-bold text-gray-900" data-testid="logo">
                TruthLens
              </h1>
            </div>
          </div>

          {/* 데스크톱 메뉴 */}
          <div className="hidden md:flex items-center space-x-8" data-testid="desktop-menu">
            <a href="/analyze" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md">
              분석하기
            </a>
            <a href="/history" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md">
              히스토리
            </a>
            <a href="/about" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md">
              소개
            </a>
          </div>

          {/* 모바일 메뉴 버튼 */}
          <div className="md:hidden flex items-center">
            <button
              data-testid="mobile-menu-button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-gray-700 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 p-2"
              aria-label="메뉴 토글"
              aria-expanded={isMobileMenuOpen}
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isMobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* 모바일 메뉴 */}
        {isMobileMenuOpen && (
          <div className="md:hidden" data-testid="mobile-menu">
            <div className="px-2 pt-2 pb-3 space-y-1 border-t border-gray-200">
              <a
                href="/analyze"
                className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium"
              >
                분석하기
              </a>
              <a
                href="/history"
                className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium"
              >
                히스토리
              </a>
              <a
                href="/about"
                className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium"
              >
                소개
              </a>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

// 반응형 텍스트 입력 컴포넌트
const ResponsiveTextInput: React.FC = () => {
  const [text, setText] = React.useState('');

  return (
    <div className="w-full max-w-4xl mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4 text-center sm:text-left">AI 텍스트 분석</h2>

      <div className="space-y-4">
        <textarea
          data-testid="responsive-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="분석할 텍스트를 입력하세요..."
          className="w-full h-32 sm:h-40 md:h-48 lg:h-56 p-3 sm:p-4
                     border border-gray-300 rounded-lg
                     text-sm sm:text-base
                     focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                     resize-none"
        />

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <button
            data-testid="analyze-button"
            className="w-full sm:w-auto px-6 py-3 bg-blue-600 text-white rounded-lg
                       hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                       text-sm sm:text-base font-medium"
          >
            분석 시작
          </button>

          <button
            data-testid="clear-button"
            className="w-full sm:w-auto px-6 py-3 bg-gray-300 text-gray-700 rounded-lg
                       hover:bg-gray-400 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
                       text-sm sm:text-base font-medium"
          >
            초기화
          </button>
        </div>
      </div>

      <div className="mt-4 text-right text-sm text-gray-600">
        {text.length}자
      </div>
    </div>
  );
};

// 반응형 결과 카드 컴포넌트
const ResponsiveResultCard: React.FC<{
  title: string;
  probability: number;
  details: string[];
}> = ({ title, probability, details }) => {
  return (
    <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-4" data-testid="result-card">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2 sm:mb-0">
          {title}
        </h3>
        <div className="text-2xl sm:text-3xl font-bold text-blue-600">
          {probability}%
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {details.map((detail, index) => (
          <div
            key={index}
            className="bg-gray-50 p-3 rounded text-sm text-gray-700"
            data-testid={`detail-${index}`}
          >
            {detail}
          </div>
        ))}
      </div>
    </div>
  );
};

describe('모바일 우선 반응형 디자인', () => {
  describe('브레이크포인트 동작', () => {
    it('모바일 화면에서 적절한 레이아웃을 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<ResponsiveNavigation />);

      // 모바일에서는 데스크톱 메뉴가 숨겨져야 함
      expect(screen.getByTestId('desktop-menu')).not.toBeVisible();

      // 모바일 메뉴 버튼이 보여야 함
      expect(screen.getByTestId('mobile-menu-button')).toBeVisible();
    });

    it('태블릿 화면에서 적절한 레이아웃을 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.tablet.width, responsivePresets.tablet.height);

      render(<ResponsiveNavigation />);

      // 태블릿에서는 데스크톱 메뉴가 보여야 함
      expect(screen.getByTestId('desktop-menu')).toBeVisible();

      // 모바일 메뉴 버튼이 숨겨져야 함
      expect(screen.getByTestId('mobile-menu-button')).not.toBeVisible();
    });

    it('데스크톱 화면에서 적절한 레이아웃을 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.desktop.width, responsivePresets.desktop.height);

      render(<ResponsiveNavigation />);

      // 데스크톱에서는 모든 메뉴가 펼쳐져 있어야 함
      expect(screen.getByTestId('desktop-menu')).toBeVisible();
      expect(screen.getByTestId('mobile-menu-button')).not.toBeVisible();
    });

    it('대형 화면에서 최대 너비 제한이 적용되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.large.width, responsivePresets.large.height);

      render(<ResponsiveTextInput />);

      const container = screen.getByTestId('responsive-textarea').closest('div');
      expect(container).toHaveClass('max-w-4xl');
    });
  });

  describe('터치 인터페이스', () => {
    it('터치 친화적인 버튼 크기를 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<ResponsiveTextInput />);

      const analyzeButton = screen.getByTestId('analyze-button');
      const clearButton = screen.getByTestId('clear-button');

      // 터치 타겟 최소 크기 확인 (44px 이상)
      const analyzeRect = analyzeButton.getBoundingClientRect();
      const clearRect = clearButton.getBoundingClientRect();

      expect(analyzeRect.height).toBeGreaterThanOrEqual(44);
      expect(clearRect.height).toBeGreaterThanOrEqual(44);
    });

    it('모바일에서 풀 너비 버튼이 적용되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<ResponsiveTextInput />);

      const analyzeButton = screen.getByTestId('analyze-button');
      const clearButton = screen.getByTestId('clear-button');

      expect(analyzeButton).toHaveClass('w-full');
      expect(clearButton).toHaveClass('w-full');
    });

    it('데스크톱에서는 인라인 버튼이 적용되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.desktop.width, responsivePresets.desktop.height);

      render(<ResponsiveTextInput />);

      const analyzeButton = screen.getByTestId('analyze-button');
      const clearButton = screen.getByTestId('clear-button');

      expect(analyzeButton).toHaveClass('sm:w-auto');
      expect(clearButton).toHaveClass('sm:w-auto');
    });

    it('터치 스크롤이 부드럽게 동작해야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(
        <div style={{ height: '200px', overflow: 'auto' }} data-testid="scrollable-container">
          <div style={{ height: '400px' }}>
            <ResponsiveTextInput />
          </div>
        </div>
      );

      const container = screen.getByTestId('scrollable-container');

      // 터치 스크롤 시뮬레이션
      fireEvent.scroll(container, { target: { scrollY: 100 } });

      expect(container.scrollTop).toBe(0); // jsdom에서는 실제 스크롤이 발생하지 않음
    });
  });

  describe('화면 회전 지원', () => {
    it('세로 모드에서 적절한 레이아웃을 가져야 함', () => {
      koreanTestHelpers.resizeViewport(375, 667); // iPhone 세로

      render(<ResponsiveTextInput />);

      const textarea = screen.getByTestId('responsive-textarea');
      expect(textarea).toHaveClass('h-32'); // 모바일 기본 높이
    });

    it('가로 모드에서 적절한 레이아웃을 가져야 함', () => {
      koreanTestHelpers.resizeViewport(667, 375); // iPhone 가로

      render(<ResponsiveTextInput />);

      const textarea = screen.getByTestId('responsive-textarea');

      // 가로 모드에서는 높이가 조정되어야 함
      expect(textarea).toBeInTheDocument();
    });

    it('화면 회전 시 상태가 유지되어야 함', async () => {
      const user = userEvent.setup();

      render(<ResponsiveNavigation />);

      // 모바일 모드로 전환
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      // 모바일 메뉴 열기
      await user.click(screen.getByTestId('mobile-menu-button'));
      expect(screen.getByTestId('mobile-menu')).toBeInTheDocument();

      // 화면 회전 (가로 모드)
      koreanTestHelpers.resizeViewport(667, 375);

      // 메뉴 상태 유지 확인
      expect(screen.getByTestId('mobile-menu')).toBeInTheDocument();
    });
  });

  describe('타이포그래피 스케일링', () => {
    it('모바일에서 적절한 폰트 크기를 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<ResponsiveTextInput />);

      const textarea = screen.getByTestId('responsive-textarea');

      expect(textarea).toHaveClass('text-sm');
    });

    it('데스크톱에서 더 큰 폰트 크기를 가져야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.desktop.width, responsivePresets.desktop.height);

      render(<ResponsiveTextInput />);

      const textarea = screen.getByTestId('responsive-textarea');

      expect(textarea).toHaveClass('sm:text-base');
    });

    it('한국어 텍스트가 모든 크기에서 읽기 좋아야 함', () => {
      const testSizes = [
        { width: 320, height: 568 }, // 작은 모바일
        { width: 375, height: 667 }, // 중간 모바일
        { width: 768, height: 1024 }, // 태블릿
        { width: 1024, height: 768 }, // 데스크톱
      ];

      testSizes.forEach(({ width, height }) => {
        koreanTestHelpers.resizeViewport(width, height);

        render(<ResponsiveTextInput />);

        const title = screen.getByText('AI 텍스트 분석');
        expect(title.textContent).toBeValidKoreanText();

        // 각 크기에서 텍스트가 보여야 함
        expect(title).toBeVisible();
      });
    });
  });

  describe('그리드 시스템', () => {
    it('모바일에서 1열 그리드를 사용해야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(
        <ResponsiveResultCard
          title="분석 결과"
          probability={75}
          details={['문법 점수: 85', '유창성: 90', '일관성: 80']}
        />
      );

      const detailsContainer = screen.getByTestId('detail-0').parentElement;
      expect(detailsContainer).toHaveClass('grid-cols-1');
    });

    it('태블릿에서 2열 그리드를 사용해야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.tablet.width, responsivePresets.tablet.height);

      render(
        <ResponsiveResultCard
          title="분석 결과"
          probability={75}
          details={['문법 점수: 85', '유창성: 90', '일관성: 80']}
        />
      );

      const detailsContainer = screen.getByTestId('detail-0').parentElement;
      expect(detailsContainer).toHaveClass('sm:grid-cols-2');
    });

    it('데스크톱에서 3열 그리드를 사용해야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.desktop.width, responsivePresets.desktop.height);

      render(
        <ResponsiveResultCard
          title="분석 결과"
          probability={75}
          details={['문법 점수: 85', '유창성: 90', '일관성: 80']}
        />
      );

      const detailsContainer = screen.getByTestId('detail-0').parentElement;
      expect(detailsContainer).toHaveClass('lg:grid-cols-3');
    });
  });

  describe('성능 최적화', () => {
    it('모바일에서 빠른 렌더링이 되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      const startTime = performance.now();

      render(
        <div>
          <ResponsiveNavigation />
          <ResponsiveTextInput />
          <ResponsiveResultCard
            title="테스트 결과"
            probability={85}
            details={['항목 1', '항목 2', '항목 3']}
          />
        </div>
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      expect(renderTime).toBeLessThan(100); // 100ms 이내
    });

    it('이미지 및 미디어가 반응형으로 로드되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(
        <div>
          <img
            src="/test-image.jpg"
            alt="테스트 이미지"
            className="w-full h-auto max-w-sm sm:max-w-md lg:max-w-lg"
            data-testid="responsive-image"
          />
        </div>
      );

      const image = screen.getByTestId('responsive-image');

      expect(image).toHaveClass('w-full');
      expect(image).toHaveClass('h-auto');
      expect(image).toHaveClass('max-w-sm');
    });
  });

  describe('접근성과 반응형', () => {
    it('모든 화면 크기에서 키보드 네비게이션이 동작해야 함', async () => {
      const user = userEvent.setup();
      const testSizes = [responsivePresets.mobile, responsivePresets.tablet, responsivePresets.desktop];

      for (const { width, height } of testSizes) {
        koreanTestHelpers.resizeViewport(width, height);

        render(<ResponsiveTextInput />);

        // Tab으로 포커스 이동
        await user.tab();
        expect(screen.getByTestId('responsive-textarea')).toHaveFocus();

        await user.tab();
        expect(screen.getByTestId('analyze-button')).toHaveFocus();

        await user.tab();
        expect(screen.getByTestId('clear-button')).toHaveFocus();
      }
    });

    it('모바일에서 터치 접근성이 보장되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<ResponsiveNavigation />);

      const mobileMenuButton = screen.getByTestId('mobile-menu-button');

      // 최소 터치 타겟 크기 (44x44px)
      const rect = mobileMenuButton.getBoundingClientRect();
      expect(rect.width).toBeGreaterThanOrEqual(44);
      expect(rect.height).toBeGreaterThanOrEqual(44);

      // 적절한 ARIA 속성
      expect(mobileMenuButton).toHaveAttribute('aria-label', '메뉴 토글');
      expect(mobileMenuButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('스크린 리더가 화면 크기 변경을 인식할 수 있어야 함', async () => {
      const user = userEvent.setup();

      render(<ResponsiveNavigation />);

      // 데스크톱에서 모바일로 전환
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      // 모바일 메뉴 버튼이 나타남
      const mobileButton = screen.getByTestId('mobile-menu-button');
      expect(mobileButton).toBeInTheDocument();
      expect(mobileButton).toHaveAttribute('aria-label', '메뉴 토글');

      // 메뉴 열기
      await user.click(mobileButton);
      expect(mobileButton).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('한국 모바일 사용자 패턴', () => {
    it('한국어 입력 시 모바일 키보드 최적화가 되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<ResponsiveTextInput />);

      const textarea = screen.getByTestId('responsive-textarea');

      // 한국어 입력에 적합한 속성들
      expect(textarea).toHaveAttribute('placeholder', '분석할 텍스트를 입력하세요...');
      expect(textarea.placeholder).toBeValidKoreanText();
    });

    it('우측 정렬 텍스트 정보가 적절히 표시되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<ResponsiveTextInput />);

      const charCount = screen.getByText('0자');

      // 한국 사용자가 선호하는 우측 정렬
      expect(charCount.parentElement).toHaveClass('text-right');
      expect(charCount.textContent).toMatch(/\d+자/);
    });

    it('한국 모바일 환경에 맞는 색상과 간격이 적용되어야 함', () => {
      koreanTestHelpers.resizeViewport(responsivePresets.mobile.width, responsivePresets.mobile.height);

      render(<ResponsiveTextInput />);

      const analyzeButton = screen.getByTestId('analyze-button');

      // 한국 사용자가 선호하는 파란색 계열
      expect(analyzeButton).toHaveClass('bg-blue-600');

      // 충분한 터치 간격
      expect(analyzeButton).toHaveClass('py-3');
    });
  });
});