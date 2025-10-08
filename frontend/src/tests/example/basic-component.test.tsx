/**
 * 기본 컴포넌트 테스트 예제
 *
 * 의도: 새로운 테스트 환경 검증을 위한 간단한 예제
 * 범위: MSW, 접근성, 한국어, 반응형 테스트 기능 확인
 */

import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { koreanTestHelpers } from '../../../tests/setup-enhanced';

// 간단한 테스트 컴포넌트
const TestButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
}> = ({ children, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700
                 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      data-testid="test-button"
    >
      {children}
    </button>
  );
};

const TestInput: React.FC = () => {
  const [value, setValue] = React.useState('');

  return (
    <div>
      <label htmlFor="test-input" className="block text-sm font-medium text-gray-700">
        테스트 입력
      </label>
      <input
        id="test-input"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="한국어를 입력하세요"
        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md
                   focus:ring-blue-500 focus:border-blue-500"
        data-testid="test-input"
      />
      <div data-testid="char-count" className="text-sm text-gray-600 mt-1">
        {value.length}자
      </div>
    </div>
  );
};

describe('기본 컴포넌트 테스트', () => {
  describe('한국어 UI 테스트', () => {
    it('한국어 텍스트가 올바르게 표시되어야 함', () => {
      render(<TestButton>테스트 버튼</TestButton>);

      const button = screen.getByTestId('test-button');
      expect(button).toHaveTextContent('테스트 버튼');
      expect(button.textContent).toBeValidKoreanText();
    });

    it('한국어 입력이 올바르게 처리되어야 함', async () => {
      const user = userEvent.setup();

      render(<TestInput />);

      const input = screen.getByTestId('test-input');

      await user.type(input, '안녕하세요');

      expect(input).toHaveValue('안녕하세요');
      expect(screen.getByTestId('char-count')).toHaveTextContent('5자');
    });

    it('한국어 IME 조합이 올바르게 처리되어야 함', async () => {
      render(<TestInput />);

      const input = screen.getByTestId('test-input') as HTMLInputElement;

      await koreanTestHelpers.simulateKoreanIME(input, '한글');

      expect(input).toHaveValue('한글');
      expect(screen.getByTestId('char-count')).toHaveTextContent('2자');
    });
  });

  describe('접근성 테스트', () => {
    it('버튼이 접근성 기준을 충족해야 함', async () => {
      const { container } = render(<TestButton>접근성 테스트</TestButton>);

      await expect(container).toBeAccessible();
    });

    it('입력 필드가 적절한 라벨을 가져야 함', () => {
      render(<TestInput />);

      const input = screen.getByLabelText('테스트 입력');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('id', 'test-input');
    });

    it('키보드 네비게이션이 올바르게 동작해야 함', async () => {
      const user = userEvent.setup();

      render(
        <div>
          <TestInput />
          <TestButton>테스트</TestButton>
        </div>
      );

      // Tab으로 포커스 이동
      await user.tab();
      expect(screen.getByTestId('test-input')).toHaveFocus();

      await user.tab();
      expect(screen.getByTestId('test-button')).toHaveFocus();
    });
  });

  describe('반응형 테스트', () => {
    it('모바일 화면에서 적절한 크기를 가져야 함', () => {
      koreanTestHelpers.resizeViewport(375, 667);

      render(<TestInput />);

      const input = screen.getByTestId('test-input');
      expect(input).toBeResponsive('mobile');
    });

    it('데스크톱 화면에서 적절한 크기를 가져야 함', () => {
      koreanTestHelpers.resizeViewport(1440, 900);

      render(<TestInput />);

      const input = screen.getByTestId('test-input');
      expect(input).toBeResponsive('desktop');
    });
  });

  describe('테마 지원 테스트', () => {
    it('라이트 테마를 지원해야 함', () => {
      koreanTestHelpers.switchTheme('light');

      const { container } = render(<TestButton>라이트 테마</TestButton>);

      expect(container.firstChild).toSupportTheme('light');
    });

    it('다크 테마를 지원해야 함', () => {
      koreanTestHelpers.switchTheme('dark');

      const { container } = render(<TestButton>다크 테마</TestButton>);

      expect(container.firstChild).toSupportTheme('dark');
    });
  });

  describe('성능 테스트', () => {
    it('렌더링 성능이 적절해야 함', () => {
      const startTime = performance.now();

      render(
        <div>
          <TestInput />
          <TestButton>성능 테스트</TestButton>
        </div>
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      expect(renderTime).toBeLessThan(50); // 50ms 이내
    });
  });
});